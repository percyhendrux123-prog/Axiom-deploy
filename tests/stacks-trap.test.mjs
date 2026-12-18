import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrapHandler, paintedParagraph, MAX_DEPTH } from '../netlify/functions/stacks.mjs';

const key = Buffer.from('22'.repeat(32), 'hex');
const req = (path, headers = { 'user-agent': 'TestBot/1.0', accept: '*/*' }, method = 'GET') =>
  new Request('https://deployaxiom.com' + path, { method, headers });

async function walk(handler, ctx = { ip: '203.0.113.7' }) {
  let path = '/stacks/0';
  const pages = [];
  for (let i = 0; i < 50; i++) {
    const r = await handler(req(path), ctx);
    pages.push({ path, status: r.status, text: await r.text() });
    const next = pages.at(-1).text.match(/href="([^"]+)"/);
    if (r.status !== 200 || !next) break;
    path = next[1];
  }
  return pages;
}

test('the maze is finite: one link per page, MAX_DEPTH + 1 pages, then no link', async () => {
  const events = [];
  const pages = await walk(createTrapHandler({ key, record: async e => events.push(e) }));
  assert.equal(pages.length, MAX_DEPTH + 1);
  assert.ok(pages.every(p => p.status === 200));
  assert.ok(pages.every(p => (p.text.match(/href=/g) || []).length <= 1));
  assert.equal(events.filter(e => e.event === 'maze_hit').length, MAX_DEPTH + 1);
});

test('pages carry no-index headers and no script', async () => {
  const r = await createTrapHandler({ key, record: async () => {} })(req('/stacks/0'), { ip: '203.0.113.7' });
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  // A1235 (A1234 F1): function output carries the site's strict header set itself.
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'.*frame-ancestors 'none'/);
  assert.equal(r.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(r.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=(), payment=()');
  assert.doesNotMatch(await r.text(), /<script/i);
});

test('same visitor gets the same text; a different visitor gets differently marked text', async () => {
  const h = createTrapHandler({ key, record: async () => {} });
  const a1 = await (await h(req('/stacks/0'), { ip: '203.0.113.7' })).text();
  const a2 = await (await h(req('/stacks/0'), { ip: '203.0.113.7' })).text();
  const b = await (await h(req('/stacks/0', { 'user-agent': 'OtherBot/2.0', accept: '*/*' }), { ip: '198.51.100.4' })).text();
  assert.equal(a1, a2);
  assert.notEqual(a1, b);
});

test('bad paths, deep paths and non-GET get 404 and are not logged', async () => {
  const events = [];
  const h = createTrapHandler({ key, record: async e => events.push(e) });
  for (const p of ['/stacks/', '/stacks/abc', `/stacks/${MAX_DEPTH + 1}-abcdef`, '/stacks/1-ABCDEF', '/stacks/1-abcdef/x'])
    assert.equal((await h(req(p), {})).status, 404, p);
  assert.equal((await h(req('/stacks/0', {}, 'POST'), {})).status, 404);
  assert.equal(events.length, 0);
});

test('a used canary key is logged as high severity and refused', async () => {
  const events = [];
  const h = createTrapHandler({ key, record: async e => events.push(e) });
  const r = await h(req('/stacks/api/data', { authorization: 'Bearer rpk_live_0123456789abcdef0123456789abcdef' }), { ip: '203.0.113.7' });
  assert.equal(r.status, 401);
  assert.equal(events[0].event, 'CANARY_KEY_USED');
  assert.equal(events[0].severity, 'high');
});

test('a failed log write still serves the page', async () => {
  const h = createTrapHandler({ key, record: async () => { throw new Error('store down'); } });
  assert.equal((await h(req('/stacks/0'), {})).status, 200);
});

test('decoy prose is deterministic per page and session', () => {
  assert.equal(paintedParagraph(key, 'abc', '/stacks/0'), paintedParagraph(key, 'abc', '/stacks/0'));
});

test('robots.txt disallows /stacks/ for every crawler, and the only entry link is hidden and nofollow', () => {
  const robots = readFileSync(new URL('../robots.txt', import.meta.url), 'utf8');
  assert.match(robots, /User-agent: \*\nDisallow: \/stacks\//);
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const links = home.match(/<a [^>]*href="\/stacks\/[^"]*"[^>]*>/g) || [];
  assert.equal(links.length, 1);
  assert.match(links[0], /rel="nofollow"/);
  assert.match(links[0], / hidden/);
  assert.match(links[0], /tabindex="-1"/);
});

test('the privacy notice names the security logging', () => {
  const privacy = readFileSync(new URL('../privacy/index.html', import.meta.url), 'utf8');
  assert.match(privacy, /Security logging\./);
  assert.match(privacy, /robots\.txt/);
});
