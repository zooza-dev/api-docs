import React from 'react';
import Link from '@docusaurus/Link';
import doc from '@site/static/zooza_api_v3.json';
import { sdkMethods } from '@site/scripts/lib/sdk-methods';

const slug = (tag) => tag.toLowerCase().replace(/\s+/g, '-');

/** Every SDK method with the API call it makes, linked to the reference. */
export default function SdkMethods() {
  return (
    <table>
      <thead>
        <tr>
          <th>Method</th>
          <th>What it does</th>
          <th>Request</th>
        </tr>
      </thead>
      <tbody>
        {sdkMethods(doc).map((r) => (
          <tr key={r.name}>
            <td>
              <code>{r.name}</code>
              {r.all && (
                <>
                  <br />
                  <code>{r.all}</code>
                </>
              )}
            </td>
            <td>
              <Link to={`/api/reference#tag/${slug(r.tag)}/${r.method}${r.path}`}>{r.summary}</Link>
            </td>
            <td>
              <code>
                {r.method} /v3{r.path}
              </code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
