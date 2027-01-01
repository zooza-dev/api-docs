import React, { useEffect, useMemo, useRef, useState } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import { useBaseUrlUtils } from '@docusaurus/useBaseUrl';
import clsx from 'clsx';
import {
  LABELS, byEffective, byNewest, filterEntries, formatDate, isFiltered, isUpcoming, readQuery, writeQuery, yearsToLoad,
} from '@site/scripts/lib/changelog-view';
import { Badges, EntryBody, FeedLinks, Text, useToday } from './Entry';
import styles from './styles.module.css';

const PAGE = 50;
const changes = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'change' : 'changes'}`;

/**
 * The entries of the page, and older ones from the yearly feeds. `load` starts reading the years that aren't here yet;
 * `failed` is true when one couldn't be read, until `retry`.
 */
function useEntries(data) {
  const { withBaseUrl } = useBaseUrlUtils();
  const [older, setOlder] = useState([]);
  const [waiting, setWaiting] = useState(0);
  const [failed, setFailed] = useState(false);
  const asked = useRef(new Set());

  const entries = useMemo(() => {
    const byId = new Map([...data.entries, ...older].map((e) => [e.id, e]));
    return [...byId.values()].sort(byNewest);
  }, [data.entries, older]);

  function load(years) {
    for (const year of years.filter((y) => !asked.current.has(y))) {
      asked.current.add(year);
      setWaiting((n) => n + 1);
      fetch(withBaseUrl(`/changelog/${year}.json`))
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((file) => setOlder((list) => [...list, ...file.entries]))
        .catch(() => {
          asked.current.delete(year);
          setFailed(true);
        })
        .finally(() => setWaiting((n) => n - 1));
    }
  }
  return { entries, load, loading: waiting > 0, failed, retry: () => setFailed(false) };
}

/** The filters and the search, kept in the address. Undefined until the address is read, as in the built HTML. */
function useQuery(filters) {
  const location = useLocation();
  const [query, setQuery] = useState();

  useEffect(() => setQuery(readQuery(location.search, filters)), [location, filters]);

  // Not through the router: to the rest of the site a letter typed in the search isn't a visit to another page.
  useEffect(() => {
    if (!query) return undefined;
    const timer = setTimeout(() => {
      const { pathname, search, hash } = window.location;
      const next = writeQuery(search, query);
      if (next !== search) window.history.replaceState(window.history.state, '', pathname + next + hash);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return [query, setQuery];
}

function Entry({ entry, operations, today }) {
  return (
    <article className={styles.entry}>
      <h3>
        <Link to={`/changelog/${entry.id}/`} data-entry>
          <Text>{entry.title}</Text>
        </Link>
      </h3>
      <Badges entry={entry} />
      <EntryBody entry={entry} operations={operations} today={today} />
    </article>
  );
}

/** /changelog: every change, newest first, with the upcoming ones on top. */
export default function ListPage({ data }) {
  const { filters, operations, years, total } = data;
  const today = useToday(data.today);
  const [query, setQuery] = useQuery(filters);
  const { entries, load, loading, failed, retry } = useEntries(data);
  const [limit, setLimit] = useState(PAGE);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const focusAt = useRef(null);

  const filtered = Boolean(query) && isFiltered(query);
  const found = filtered ? filterEntries(entries, query) : entries;
  const upcoming = found.filter((e) => isUpcoming(e, today)).sort(byEffective);
  const past = found.filter((e) => !isUpcoming(e, today));
  const shown = past.slice(0, limit);
  const count = filtered ? Infinity : limit;
  const wanted = past.length < count ? yearsToLoad(years, entries, count + upcoming.length).join() : '';
  const hasMore = past.length > limit || (!filtered && entries.length < total);

  // A filter or a search is about every change, so the years that aren't here yet are read first.
  useEffect(() => {
    if (query && wanted && !failed) load(wanted.split(','));
  }, [query, wanted, failed]);

  // After "Show older changes" the keyboard goes on with the first entry that wasn't there.
  useEffect(() => {
    const links = listRef.current.querySelectorAll('[data-entry]');
    if (focusAt.current === null || links.length <= focusAt.current) return;
    links[focusAt.current].focus();
    focusAt.current = null;
  });

  const days = [];
  for (const entry of shown) {
    if (!days.length || days.at(-1).date !== entry.announced) days.push({ date: entry.announced, entries: [] });
    days.at(-1).entries.push(entry);
  }

  function change(key, value) {
    setQuery({ ...query, [key]: value });
    setLimit(PAGE);
    focusAt.current = null;
  }

  const visible = upcoming.length + shown.length;
  let status;
  if (loading) status = 'Loading older changes…';
  else if (filtered) status = `${found.length.toLocaleString('en')} of ${changes(total)}${visible < found.length ? `, showing the newest ${visible}` : ''}`;
  else status = visible < total ? `Showing the newest ${visible} of ${changes(total)}` : changes(total);

  return (
    <Layout title="Changelog" description="Every change to the Zooza API and its SDKs that a developer can notice, newest first, with what to do about it.">
      <FeedLinks />
      <main className={clsx('container', 'markdown', styles.page)}>
        <h1>Changelog</h1>
        <p>
          Every change to the Zooza API and SDKs that you can notice. <strong>Breaking</strong>: working code can stop
          working. <strong>Major</strong>: something new you’d want to know about, or a call that behaves differently.{' '}
          <strong>Minor</strong>: everything else.
        </p>
        <p>
          Subscribe with a feed reader: <a href="/changelog/atom.xml">all changes</a> or{' '}
          <a href="/changelog/breaking-and-major.xml">breaking and major ones</a>. For programs there is{' '}
          <a href="/changelog.json">JSON</a>.
        </p>

        <noscript>
          <style>{`.${styles.controls}, .${styles.showMore} { display: none !important; }`}</style>
        </noscript>
        <form role="search" aria-label="Changelog" className={styles.controls} onSubmit={(e) => e.preventDefault()}>
          <label className={styles.search}>
            Search
            <input ref={searchRef} type="search" value={query ? query.q : ''} disabled={!query} onChange={(e) => change('q', e.target.value)} />
          </label>
          {filters.map(({ key, name, values }) => (
            <label key={key}>
              {name}
              <select value={query ? query[key] : ''} disabled={!query} onChange={(e) => change(key, e.target.value)}>
                <option value="">All</option>
                {values.map((v) => (
                  <option key={v} value={v}>
                    {LABELS[key][v]}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {filtered && (
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setQuery(readQuery('', filters));
                setLimit(PAGE);
                searchRef.current.focus();
              }}
            >
              Clear
            </button>
          )}
        </form>
        <p role="status" className={styles.status}>
          {status}
        </p>
        {failed && (
          <p role="alert">
            Older changes couldn’t be loaded, so this list isn’t complete.{' '}
            <button type="button" className={styles.button} onClick={retry}>
              Try again
            </button>
          </p>
        )}

        <div ref={listRef}>
          {upcoming.length > 0 && (
            <section className={styles.upcoming}>
              <h2>Upcoming</h2>
              {upcoming.map((e) => (
                <Entry key={e.id} entry={e} operations={operations} today={today} />
              ))}
            </section>
          )}
          {days.map((day) => (
            <section key={day.date}>
              <h2>
                <time dateTime={day.date}>{formatDate(day.date)}</time>
              </h2>
              {day.entries.map((e) => (
                <Entry key={e.id} entry={e} operations={operations} today={today} />
              ))}
            </section>
          ))}
        </div>
        {!found.length && !loading && !failed && <p>No change matches. Try fewer words or another filter.</p>}
        {hasMore && !failed && (
          <p className={styles.showMore}>
            <button
              type="button"
              className={styles.button}
              disabled={!query}
              onClick={() => {
                focusAt.current = visible;
                setLimit(limit + PAGE);
              }}
            >
              Show older changes
            </button>
          </p>
        )}
      </main>
    </Layout>
  );
}
