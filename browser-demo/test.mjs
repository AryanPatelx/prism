#!/usr/bin/env node
/** Opens browser-demo/out in Chromium and uses it the way a visitor would. */
import { chromium } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), 'out');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', wasm: 'application/wasm', json: 'application/json', svg: 'image/svg+xml' };
const server = createServer((req, res) => {
  let file = join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const found = file.startsWith(out) && existsSync(file);
  if (!found) file = join(out, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': types[file.split('.').pop()] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
const page = await context.newPage();
const problems = [];
const check = (name, ok) => { console.log(ok ? 'ok  ' : 'FAIL', name); if (!ok) problems.push(name); };
page.on('pageerror', (e) => check(`page error: ${e.message}`, false));
context.on('response', (r) => {
  const { origin, pathname } = new URL(r.url());
  if (origin === base && r.status() >= 400 && r.fromServiceWorker()) check(`${r.status()} ${pathname}`, false);
});
const has = (text) => page.waitForFunction((t) => document.body.innerText.includes(t), text, { timeout: 20_000 }).then(() => true, () => false);
const api = (method, url, body) => page.evaluate(async ([m, u, b]) => {
  const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) });
  return { ok: r.ok, body: await r.json().catch(() => null) };
}, [method, url, body]);

const started = Date.now();
await page.goto(base);
check('opens on the dashboard', await has('Empty dishwasher'));
console.log(`     in ${((Date.now() - started) / 1000).toFixed(1)} s`);

await page.evaluate(() => { window.stayed = true; });
await page.locator('button[aria-label=Menu]').first().dispatchEvent('click');
await page.locator('nav a', { hasText: 'Chores' }).first().click();
await page.waitForURL('**/chores');
check('the menu moves without a reload', await page.evaluate(() => window.stayed === true));

const { body: { chores } } = await api('GET', '/api/chores');
const chore = chores.find((c) => c.title === 'Empty dishwasher');
const points = async () => (await api('GET', '/api/points')).body.points.find((p) => p.name === 'Emma').weekly;
const before = await points();
await api('POST', `/api/chores/${chore.id}/complete`, { completedBy: chore.assignedTo.id });
check('a finished chore earns its points', (await points()) === before + chore.pointValue);

const { body: { lists } } = await api('GET', '/api/shopping-lists');
await api('POST', '/api/shopping-items', { listId: lists[0].id, name: 'Marshmallows' });
const { body: { calendars } } = await api('GET', '/api/calendars');
const at = new Date();
at.setHours(12, 30, 0, 0);
await api('POST', '/api/events', { title: 'Tea with Gran', calendarSourceId: calendars[0].id, startTime: at.toISOString(), endTime: new Date(+at + 36e5).toISOString() });
await page.goto(`${base}/shopping`);
check('a new shopping item survives a reload', await has('Marshmallows'));
await page.goto(`${base}/calendar`);
check('a new event survives a reload', await has('Tea with Gran'));

for (const name of ['meals', 'recipes', 'tasks', 'goals', 'travel', 'weekend', 'messages', 'photos', 'wishes', 'maintenance', 'babysitter', 'help', 'settings']) {
  await page.goto(`${base}/${name}`);
  await page.waitForTimeout(900);
  const text = await page.innerText('body');
  check(`/${name}`, text.trim().length > 40 && !/went wrong|Application error|isn.t part/i.test(text));
}
await browser.close();
server.close();
if (problems.length) process.exit(1);
