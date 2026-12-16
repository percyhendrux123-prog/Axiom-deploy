import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const page = read('readiness/index.html');
const js = read('assets/readiness.js');

test('readiness page is canonical, wired into the build and the sitemap', () => {
  assert.ok(page.includes('<link rel="canonical" href="https://deployaxiom.com/readiness/">'));
  assert.ok(page.includes('/assets/readiness.css?v=1') && page.includes('/assets/readiness.js?v=2'));
  assert.ok(existsSync(new URL('../assets/readiness.css', import.meta.url)));
  assert.ok(read('netlify.toml').includes('cp -R readiness dist/readiness && cp assets/readiness.css assets/readiness.js dist/assets/'));
  assert.ok(read('sitemap.xml').includes('<loc>https://deployaxiom.com/readiness/</loc>'));
  assert.equal((page.match(/<h1>/g) || []).length, 1);
});

test('nine scored questions in six areas, real radios 0/1/2, each with a label', () => {
  const fieldsets = [...page.matchAll(/<fieldset class="rdy-q"/g)];
  assert.equal(fieldsets.length, 9);
  const names = [...new Set([...page.matchAll(/<input type="radio" name="([a-z]\d)"/g)].map((m) => m[1]))];
  assert.deepEqual(names, ['d1', 'd2', 'r1', 'r2', 't1', 't2', 'e1', 'j1', 's1']);
  assert.equal((page.match(/<input type="radio"/g) || []).length, 27);
  assert.equal((page.match(/<label class="rdy-opt"><input type="radio"/g) || []).length, 27, 'every radio sits inside its label');
  assert.equal((page.match(/<section class="rdy-area"/g) || []).length, 6);
  for (const label of ['No copy exists', 'A scheduled, dated copy', 'Yes, frozen and dated', 'No, a credential swap', 'Known, with rate limits written', 'Yes, one command', 'Transcript, no version', 'All three, with a channel to submit', 'One written list']) {
    assert.ok(page.includes(label), label);
  }
});

test('readable without JS: bands, six steps, owners and credit are static HTML; no text inputs', () => {
  for (const area of ['data', 'route', 'runtime', 'evidence', 'judgment', 'rules']) assert.ok(page.includes(`id="step-${area}"`), area);
  assert.ok(page.includes('0 to 6: Prototype stage') && page.includes('7 to 12: Pilot-ready with gaps') && page.includes('13 to 18: Production-ready path'));
  assert.ok(page.includes('<noscript>'));
  assert.ok(page.includes('Who owns what'));
  assert.ok(!/<textarea|<input[^>]*type="(text|email|tel|search)"|<form/.test(page), 'no field that could hold or submit data');
  assert.ok(!/DRAFT, internal|Build rules followed|call sheet/i.test(page));
});

test('credits the source by name with a link', () => {
  assert.ok(page.includes('href="https://claude.com/resources/articles/dont-let-infrastructure-slow-down-your-agent-build"'));
  assert.ok(page.includes('Alexander Bricken') && page.includes('Anthropic'));
});

test('stores nothing: no network, storage, cookie, history or location writes; no inline script or style', () => {
  assert.ok(!/fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|document\.cookie|history\.|location\.|innerHTML|\.src\s*=|import\s*\(/.test(js));
  assert.ok(!/cloudflareinsights|beacon/i.test(page), 'no analytics beacon on a page whose answers must never become data');
  assert.ok(!/style="/.test(page) && !/<style/.test(page));
  assert.equal([...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)].length, 0);
  assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon/.test(read('assets/readiness.css')));
});
