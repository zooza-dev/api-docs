import React, { useEffect, useState } from 'react';
import Link from '@docusaurus/Link';
import Head from '@docusaurus/Head';
import clsx from 'clsx';
import { LABELS, TYPE_LABELS, formatDate, isUpcoming, parts, todayUtc } from '@site/scripts/lib/changelog-view';
import styles from './styles.module.css';

const slug = (tag) => tag.toLowerCase().replace(/\s+/g, '-');
const MANY_OPERATIONS = 4;

/** A record's text, with code in backticks. */
export const Text = ({ children }) => parts(children).map((p, i) => (p.code ? <code key={i}>{p.text}</code> : p.text));

const Paragraphs = ({ children }) => children.split(/\n+/).filter(Boolean).map((p, i) => <p key={i}><Text>{p}</Text></p>);

/** Today, first as it was in the build, so that the page matches its HTML. */
export function useToday(built) {
  const [today, setToday] = useState(built);
  useEffect(() => setToday(todayUtc()), []);
  return today;
}

/** Lets feed readers find the feeds. */
export function FeedLinks() {
  return (
    <Head>
      <link rel="alternate" type="application/atom+xml" title="All changes" href="/changelog/atom.xml" />
      <link rel="alternate" type="application/atom+xml" title="Breaking and major changes" href="/changelog/breaking-and-major.xml" />
      <link rel="alternate" type="application/json" title="All changes" href="/changelog.json" />
    </Head>
  );
}

function Operations({ ids, operations, all }) {
  const list = (
    <ul className={styles.operations}>
      {ids.map((id) => {
        const op = operations[id];
        return (
          <li key={id}>
            {/* A call that no longer exists has only its name. */}
            {op ? (
              <Link to={`/api/reference#tag/${slug(op.tag)}/${op.method}${op.path}`}>
                <code>{op.method} /v3{op.path}</code>
              </Link>
            ) : (
              <code>{id}</code>
            )}
          </li>
        );
      })}
    </ul>
  );
  if (all || ids.length <= MANY_OPERATIONS) return list;
  return (
    <details className={styles.more}>
      <summary>{ids.length} API calls</summary>
      {list}
    </details>
  );
}

export function Badges({ entry }) {
  return (
    <p className={styles.badges}>
      <span className={clsx(styles.badge, styles[entry.impact])}>{LABELS.impact[entry.impact]}</span>
      <span className={styles.badge}>{TYPE_LABELS[entry.type]}</span>
      <span className={styles.badge}>
        {LABELS.product[entry.product]}
        {entry.api_version && ` ${entry.api_version}`}
      </span>
      {entry.stage !== 'stable' && <span className={styles.badge}>{LABELS.stage[entry.stage]}</span>}
    </p>
  );
}

function when(entry, today) {
  if (!entry.effective) return 'The date isn’t set yet';
  return `${isUpcoming(entry, today) ? 'Takes effect on' : 'In effect since'} ${formatDate(entry.effective)}`;
}

/** Everything about an entry below its title. `all`: every call and both dates, for the entry's own page. */
export function EntryBody({ entry, operations, today, all }) {
  const dates = [
    (all || isUpcoming(entry, today)) && `Announced on ${formatDate(entry.announced)}`,
    (all || entry.effective !== entry.announced) && when(entry, today),
    all && entry.release && `Release ${entry.release}`,
  ].filter(Boolean);
  return (
    <>
      {dates.length > 0 && <p className={styles.dates}>{dates.join(' · ')}</p>}
      <Paragraphs>{entry.summary}</Paragraphs>
      {entry.action && (
        <div className={styles.action}>
          <strong>What to do</strong>
          <Paragraphs>{entry.action}</Paragraphs>
        </div>
      )}
      {entry.operations && <Operations ids={entry.operations} operations={operations} all={all} />}
      {entry.details && (
        <p>
          <Link to={new URL(entry.details).pathname + new URL(entry.details).hash}>More about this change</Link>
        </p>
      )}
    </>
  );
}
