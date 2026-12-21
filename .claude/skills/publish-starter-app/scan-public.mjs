#!/usr/bin/env node
/**
 * Refuses (exit 1) when a public starter repo would leak anything private.
 *
 * Usage: node scan-public.mjs <public-repo-dir> [--deny <denylist-file>]
 *
 * Checks every file git would publish (tracked or staged plus untracked-but-not-ignored), and the
 * repo's commit history:
 *   - private files: specs, handoffs, agent instructions, IDE folders, local secrets, Wrangler state;
 *   - the docs' wording rules: no internals of how the API is built, no retired API or headers;
 *   - anything that looks like a secret;
 *   - every term in the denylist: the customer's name, ids, domains, people. One term per line,
 *     `#` comments allowed, matched case-insensitively as a whole word. Keep the denylist OUTSIDE the
 *     public repo (the scratchpad or the private source repo): a committed denylist is itself the leak.
 *   - history: more than one commit, or any commit message or author that matches the denylist.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const repo = args[0];
const denyIndex = args.indexOf('--deny');
if (!repo || repo.startsWith('--')) {
  console.error('Usage: node scan-public.mjs <public-repo-dir> [--deny <denylist-file>]');
  process.exit(2);
}

const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const files = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const deny = denyIndex === -1 ? [] : readFileSync(args[denyIndex + 1], 'utf8')
  .split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean)
  .map((term) => ({ name: `denylist "${term}"`, re: new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`, 'iu') }));

const PRIVATE_PATHS = [
  /^specs\//, /^handoffs\//, /^guides\//, /^docs\/domain\//, /^\.claude\//, /(^|\/)CLAUDE\.md$/, /^AGENTS\.md$/,
  /^\.idea\//, /^\.vscode\//, /^\.wrangler\//, /(^|\/)\.dev\.vars$/, /(^|\/)\.env(\.(?!example$)[^/]*)?$/,
  /(^|\/)node_modules\//, /^dist\//, /\.pem$/, /credentials/i,
];
const RULES = [
  { name: 'internal component', re: /(?<!payment |sms )\bgateways?\b/i },
  { name: 'internal component', re: /\bapi-v[12]\b/i },
  { name: 'retired API', re: /(?<!widgets)\/v1\b(?!\/loader)/i },
  { name: 'retired auth header', re: /\bX-ZOOZA-[A-Z-]+\b/i },
  { name: 'internal wiring', re: /\b(forwarded|forwarding|upstream)\b/i },
  { name: 'process reference', re: /\b(spec_id|handoff_id):|\b[A-Z]{3}-\d{8}-\d{3}\b|\bhandoffs?\b/i },
  { name: 'local stack', re: /localhost:8089|postman|docker stack/i },
  { name: 'secret', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[opsu]_[A-Za-z0-9]{20,}|\bzk_(live|test)_[A-Za-z0-9]{6,}|client_secret"?\s*[:=]\s*"?[A-Za-z0-9_-]{12,}/ },
  { name: 'personal workers.dev', re: /\b[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\b/i },
  ...deny,
];
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|xlsx|zip)$/i;

const findings = [];
for (const rel of files) {
  if (PRIVATE_PATHS.some((re) => re.test(rel))) findings.push(`${rel}: private file`);
  for (const rule of deny) if (rule.re.test(rel)) findings.push(`${rel}: path matches ${rule.name}`);
  if (BINARY.test(rel) || rel.endsWith('package-lock.json')) continue;
  let text;
  try { text = readFileSync(join(repo, rel), 'utf8'); } catch { continue; }
  text.split('\n').forEach((line, i) => {
    for (const rule of RULES) if (rule.re.test(line)) findings.push(`${rel}:${i + 1}: ${rule.name}: ${line.trim().slice(0, 120)}`);
  });
}

// package-lock.json only for the deny terms (registry URLs would trip the wording rules)
for (const rel of files.filter((f) => f.endsWith('package-lock.json'))) {
  const text = readFileSync(join(repo, rel), 'utf8');
  for (const rule of deny) if (rule.re.test(text)) findings.push(`${rel}: ${rule.name}`);
}

let commits = [];
try { commits = git('log', '--format=%H%x09%an <%ae>%x09%s').split('\n').filter(Boolean); } catch { /* no commits yet */ }
if (commits.length > 1) findings.push(`history: ${commits.length} commits; a public starter is published as one fresh commit`);
for (const c of commits) for (const rule of [...deny, RULES.find((r) => r.name === 'process reference')]) {
  if (rule.re.test(c.split('\t').slice(1).join(' '))) findings.push(`history: ${rule.name}: ${c.slice(41, 160)}`);
}

if (findings.length) {
  console.error(`[scan-public] refusing: ${findings.length} finding(s)\n  ${findings.join('\n  ')}`);
  process.exit(1);
}
console.log(`[scan-public] clean: ${files.length} files${commits.length ? `, ${commits.length} commit` : ''}${deny.length ? `, ${deny.length} denylist terms` : ''}`);
