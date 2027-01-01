import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import clsx from 'clsx';
import { plain } from '@site/scripts/lib/changelog-view';
import { Badges, EntryBody, FeedLinks, Text, useToday } from './Entry';
import styles from './styles.module.css';

/** /changelog/<id>: the permanent page of one entry. */
export default function EntryPage({ data }) {
  const { pathname } = useLocation();
  const { entries, operations } = data;
  const entry = entries[pathname.split('/').filter(Boolean).at(-1)];
  const today = useToday(data.today);
  return (
    <Layout title={plain(entry.title)} description={plain(entry.summary)}>
      <FeedLinks />
      <main className={clsx('container', 'markdown', styles.page)}>
        <p>
          <Link to="/changelog/">← All changes</Link>
        </p>
        <h1>
          <Text>{entry.title}</Text>
        </h1>
        <Badges entry={entry} />
        <EntryBody entry={entry} operations={operations} today={today} all />
      </main>
    </Layout>
  );
}
