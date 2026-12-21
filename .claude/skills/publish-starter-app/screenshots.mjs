#!/usr/bin/env node
/**
 * Takes the docs screenshots of a starter app running locally against a real Zooza company, with every
 * identifying value replaced by a fictional one BEFORE the page renders it.
 *
 * It intercepts the app's own JSON API in the browser (the routes the page calls, e.g. /api/sessions) and
 * rewrites the fields the config names. Each distinct real value maps to one fictional value for the whole
 * run, so a person keeps the same pseudonym across views and the report stays consistent.
 *
 * Usage: node screenshots.mjs <config.json> --playwright <dir-with-node_modules/playwright>
 *
 * config.json (keep it in the scratchpad, not in any repo):
 * {
 *   "baseUrl": "http://localhost:8787",
 *   "outDir": "/abs/path/api-docs/static/img/starter-apps/<app>",
 *   "viewport": { "width": 1440, "height": 900 },
 *   "routes": {                       // URL path → { "dotted.path[]": kind }
 *     "/api/sessions": { "sessions[].class_name": "class", "sessions[].trainer": "person" }
 *   },
 *   "fixed": { "/api/config": { "title": "Attendance", "subtitle": "Corporate English · Northwind Language School" } },
 *   "fixedTime": "2026-11-03T10:00:00",   // optional: the browser's "now"
 *   "shots": [ { "file": "participants.png", "steps": [ { "click": "#v-classes" }, { "wait": 500 } ] } ]
 * }
 * kinds: person | trainer | class | org | place | email | phone | text
 *
 * After it runs, LOOK at every image before committing it: the rewrite covers only the fields named.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const args = process.argv.slice(2);
const config = JSON.parse(readFileSync(args[0], 'utf8'));
const pwDir = args[args.indexOf('--playwright') + 1];
const { chromium } = createRequire(join(pwDir, 'noop.js'))('playwright');

const POOLS = {
  person: ['Chloé Durand', 'Ben Abbott', 'Ana Ruiz', 'Liam Novak', 'Priya Shah', 'Tom Becker', 'Mia Rossi', 'Noah Fischer',
    'Ella Jansen', 'Omar Haddad', 'Lucy Moore', 'Jakub Horn', 'Sara Lind', 'Daniel Price', 'Zoe Martin', 'Felix Wagner',
    'Hana Kato', 'Adam Wright', 'Ivy Chen', 'Leo Costa', 'Nina Berg', 'Max Keller', 'Grace Bell', 'Oskar Holm', 'Ruby Hart',
    'Samuel Ortiz', 'Emma Vidal', 'Theo Grant', 'Alice Dunn', 'Marco Silva', 'Lena Vogel', 'Jonas Eriksen', 'Isla Reid',
    'Victor Lang', 'Maya Patel', 'Hugo Blanc', 'Clara Weiss', 'Ethan Cole', 'Sofia Marin', 'Paul Kerr'],
  // No weekdays or times in class names: the app shows the real schedule next to them.
  class: ['Business English B1', 'Business English B2', 'Conversation C1', 'English for Managers', 'Beginners A1',
    'Presentation Skills', 'Business German A2', 'Intensive B2', 'Writing Skills', 'Pre-intermediate A2',
    'Negotiation English', 'Advanced C1', 'Spanish A1', 'French for Travel', 'Exam Prep B2', 'Grammar Clinic',
    'Pronunciation Lab', 'Email English'],
  // Instructors get their own pool: in test companies one real person is often both instructor and client.
  trainer: ['Sam Taylor', 'Rachel Kim', 'Jonathan Hale', 'Marta Novak', 'Owen Price', 'Laura Stein', 'David Ferreira',
    'Helen Brooks', 'Karim Aziz', 'Sophie Laurent', 'Martin Dahl', 'Julia Weber', 'Pedro Alves', 'Anna Sato', 'Chris Doyle'],
  org: ['Northwind Language School', 'Contoso Ltd', 'Fabrikam Group'],
  place: ['Main Office, Room 2', 'Riverside Campus', 'Online'],
  text: ['Sample text'],
};
const maps = {};
function pseudonym(kind, value) {
  if (value === null || value === undefined || value === '') return value;
  if (kind === 'email') return `person${hash(value) % 1000}@example.com`;
  if (kind === 'phone') return '+44 20 7946 0000';
  const map = (maps[kind] ??= new Map());
  if (!map.has(value)) {
    const pool = POOLS[kind] ?? POOLS.text;
    const n = map.size;
    map.set(value, n < pool.length ? pool[n] : `${pool[n % pool.length]} ${Math.floor(n / pool.length) + 1}`);
  }
  return map.get(value);
}
function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

/** Rewrite obj at a dotted path where `[]` means every element of an array. */
function rewrite(obj, path, fn) {
  const [head, ...rest] = path.split('.');
  const isArray = head.endsWith('[]');
  const key = isArray ? head.slice(0, -2) : head;
  if (obj == null || !(key in obj)) return;
  if (rest.length === 0) {
    if (isArray) obj[key] = obj[key].map(fn); else obj[key] = fn(obj[key]);
    return;
  }
  const next = obj[key];
  if (isArray) for (const item of next ?? []) rewrite(item, rest.join('.'), fn);
  else rewrite(next, rest.join('.'), fn);
}

const outDir = config.outDir;
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: config.viewport ?? { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
const page = await context.newPage();
// "fixedTime": freeze the browser's clock (ISO date), e.g. so the app opens on a period with data.
if (config.fixedTime) await page.clock.setFixedTime(new Date(config.fixedTime));

await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  const fields = config.routes?.[url.pathname];
  const fixed = config.fixed?.[url.pathname];
  if (!fields && !fixed) return route.continue();
  let response;
  try { response = await route.fetch(); } catch { return; } // the page or browser closed mid-request
  let body;
  try { body = await response.json(); } catch { return route.fulfill({ response }); }
  for (const [path, kind] of Object.entries(fields ?? {})) rewrite(body, path, (v) => pseudonym(kind, v));
  for (const [path, value] of Object.entries(fixed ?? {})) rewrite(body, path, () => value);
  return route.fulfill({ response, json: body });
});

for (const shot of config.shots) {
  await page.goto(config.baseUrl + (shot.path ?? '/'), { waitUntil: 'networkidle' });
  if (shot.waitFor) await page.waitForSelector(shot.waitFor, { timeout: 60_000 });
  for (const step of shot.steps ?? []) {
    if (step.click) await page.click(step.click);
    if (step.fill) await page.fill(step.fill[0], step.fill[1]);
    if (step.select) await page.selectOption(step.select[0], step.select[1]);
    if (step.wait) await page.waitForTimeout(step.wait);
    if (step.waitFor) await page.waitForSelector(step.waitFor, { timeout: 60_000 });
    // [selector, text]: wait until the element's text starts with it, e.g. a "Loaded at" status line.
    // Generous timeout: on a low API tier the app may be waiting out a 429.
    if (step.waitForText) {
      await page.waitForFunction(([sel, text]) => document.querySelector(sel)?.textContent?.startsWith(text), step.waitForText, { timeout: 180_000 });
    }
  }
  await page.waitForTimeout(shot.settle ?? 400);
  const target = shot.clip ? page.locator(shot.clip) : page;
  await target.screenshot({ path: join(outDir, shot.file), fullPage: !shot.clip && (shot.fullPage ?? false) });
  console.log(`[screenshots] ${shot.file}`);
}
await browser.close();
console.log(`[screenshots] pseudonymised ${Object.entries(maps).map(([k, m]) => `${m.size} ${k}`).join(', ') || 'nothing'}`);
