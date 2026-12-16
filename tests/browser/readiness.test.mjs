// The readiness scorecard scores in the browser and stores nothing: a full set of
// answers gives the right total and band, and answering fires no network request.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname, join } from 'node:path';
import { chromium } from 'playwright';

const root = new URL('../..', import.meta.url);
const dist = resolve(root.pathname, 'dist');
let server, base;
before(async () => {
  const config = await readFile(new URL('netlify.toml', root), 'utf8');
  const csp = config.match(/Content-Security-Policy = "([^"]+)"/)[1];
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
  server = createServer(async (request, response) => {
    try {
      let file = resolve(dist, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
      if (file !== dist && !file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      response.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'content-security-policy': csp }).end(await readFile(file));
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if (server) await new Promise((done) => server.close(done)); });

const NAMES = ['d1', 'd2', 'r1', 'r2', 't1', 't2', 'e1', 'j1', 's1'];

async function open(browser, width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(base + '/readiness/', { waitUntil: 'load' });
  await page.waitForSelector('#rdy-result:not([hidden])');
  return { page, requests, errors };
}
const pick = (page, name, v) => page.check(`input[name="${name}"][value="${v}"]`);

test('full answer sets give the right total, band and step; no request fires while answering', async () => {
  const browser = await chromium.launch();
  try {
    const { page, requests, errors } = await open(browser);
    assert.equal(await page.textContent('#rdy-total'), '0 of 18');
    const before = requests.length;
    const cases = [
      { v: [0, 0, 0, 0, 0, 0, 0, 0, 0], total: 0, band: 'Prototype stage', low: 'Data' },
      { v: [1, 1, 1, 1, 1, 1, 0, 0, 0], total: 6, band: 'Prototype stage' },
      { v: [1, 1, 1, 1, 1, 1, 1, 0, 0], total: 7, band: 'Pilot-ready with gaps' },
      { v: [2, 2, 2, 2, 2, 2, 0, 0, 0], total: 12, band: 'Pilot-ready with gaps', low: 'Evidence' },
      { v: [2, 2, 2, 2, 2, 2, 1, 0, 0], total: 13, band: 'Production-ready path' },
      { v: [2, 2, 2, 2, 2, 2, 2, 2, 2], total: 18, band: 'Production-ready path', full: true },
      { v: [2, 2, 2, 2, 2, 2, 2, 2, 0], total: 16, band: 'Production-ready path', low: 'Rules' },
    ];
    for (const c of cases) {
      for (let i = 0; i < 9; i++) await pick(page, NAMES[i], c.v[i]);
      assert.equal(await page.textContent('#rdy-total'), `${c.total} of 18`);
      assert.equal(await page.textContent('#rdy-count'), '9 of 9 answered');
      const band = await page.textContent('#rdy-band');
      assert.equal(band, `${c.total} of 18: ${c.band}`);
      const step = await page.textContent('#rdy-step');
      if (c.full) assert.match(step, /full marks/);
      else if (c.low) assert.ok(step.startsWith(c.low + '.'), `${c.low} step shown, got: ${step.slice(0, 40)}`);
      assert.equal(await page.locator('#rdy-bands [aria-current]').count(), 1);
    }
    await page.reload();
    await page.waitForSelector('#rdy-result:not([hidden])');
    await page.evaluate(() => { window.__w = []; });
    for (let i = 0; i < 9; i++) await pick(page, NAMES[i], 1);
    assert.equal(await page.textContent('#rdy-total'), '9 of 18');
    // Reset clears answers.
    await page.click('#rdy-again');
    assert.equal(await page.textContent('#rdy-total'), '0 of 18');
    assert.equal(await page.locator('input[type=radio]:checked').count(), 0);
    assert.equal(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie, location.search, location.hash]).then(JSON.stringify), JSON.stringify([0, 0, '', '', '']));
    assert.deepEqual(errors, []);
    await page.close();
  } finally { await browser.close(); }
});

test('answering fires zero network requests, and nothing is stored', async () => {
  const browser = await chromium.launch();
  try {
    const { page, requests } = await open(browser);
    await page.waitForLoadState('networkidle');
    assert.ok(requests.every((u) => u.startsWith(base)), 'every load request is same-origin; no analytics host');
    const quiet = requests.length;
    for (let i = 0; i < 9; i++) await pick(page, NAMES[i], i % 3);
    await page.click('#rdy-again');
    for (let i = 0; i < 9; i++) await pick(page, NAMES[i], 2);
    await page.waitForTimeout(500);
    assert.ok(!(await page.evaluate(() => document.cookie)), 'no cookie');
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await page.goto('about:blank'); // page hide is when analytics beacons flush
    await page.waitForTimeout(500);
    assert.deepEqual(requests.slice(quiet), [], 'no request after the page settled, including on page hide');
    await page.close();
  } finally { await browser.close(); }
});

test('mobile: no horizontal overflow, 44px+ touch targets, keyboard picks an answer', async () => {
  const browser = await chromium.launch();
  try {
    const { page } = await open(browser, 360);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll at 360px');
    const small = await page.evaluate(() => [...document.querySelectorAll('.rdy-opt')].filter((l) => l.getBoundingClientRect().height < 44).length);
    assert.equal(small, 0);
    await page.focus('input[name="d1"][value="0"]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.querySelector('input[name="d1"]:checked').value), '1');
    assert.equal(await page.textContent('#rdy-total'), '1 of 18');
    await page.close();
  } finally { await browser.close(); }
});

test('with JavaScript off the questions, bands, steps and owners still read', async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(base + '/readiness/', { waitUntil: 'load' });
    assert.equal(await page.locator('input[type=radio]').count(), 27);
    assert.ok(await page.locator('#rdy-result').isHidden());
    assert.match(await page.textContent('noscript'), /needs JavaScript/);
    assert.ok(await page.locator('#step-data').isVisible());
    assert.ok(await page.locator('.rdy-owners').isVisible());
    await ctx.close();
  } finally { await browser.close(); }
});

test('A1181 copy: tied areas read as a list, and the 7-12 band does not mention zeros when there are none', async () => {
  const browser = await chromium.launch();
  try {
    const { page } = await open(browser);
    for (let i = 0; i < 9; i++) await pick(page, NAMES[i], 1);
    const step = await page.textContent('#rdy-step');
    assert.ok(step.includes('Route, Runtime, Evidence, Judgment and Rules are at the same level'), step);
    assert.ok(!/ and \w+ and /.test(step), 'no "A and B and C" chain');
    assert.match(await page.textContent('#rdy-read'), /^The agent can be built now\. Nothing scored 0/);
    await pick(page, 's1', 0);
    assert.match(await page.textContent('#rdy-read'), /The zeros are the schedule risk/);
    await page.close();
  } finally { await browser.close(); }
});
