import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('one front door v2 page exists, is canonical, and loads only its own figure assets', () => {
  const page = read('notes/one-front-door-v2/index.html');
  assert.ok(page.includes('<link rel="canonical" href="https://deployaxiom.com/notes/one-front-door-v2/">'));
  assert.ok(page.includes('/assets/notes/one-front-door-v2.css?v=1'));
  assert.ok(page.includes('<script src="/assets/notes/one-front-door-v2.js?v=1" defer></script>'));
  assert.ok(existsSync(new URL('../assets/notes/one-front-door-v2.css', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/notes/one-front-door-v2.js', import.meta.url)));
  assert.equal((page.match(/<h1>/g) || []).length, 1);
  assert.ok(page.includes('href="/notes/one-front-door/"'), 'links back to version 1');
});

test('one front door v2 respects the CSP: no inline style or script', () => {
  const page = read('notes/one-front-door-v2/index.html');
  assert.ok(!/style="/.test(page), 'no inline style attribute');
  assert.ok(!/<style/.test(page), 'no style element');
  const inline = [...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)];
  assert.equal(inline.length, 0, 'no inline script');
  const js = read('assets/notes/one-front-door-v2.js');
  assert.ok(!/innerHTML|fetch\(|setInterval|setTimeout/.test(js), 'no innerHTML, network or timers');
});

test('figure is complete without JS: every node in the HTML, controls hidden until the script runs', () => {
  const page = read('notes/one-front-door-v2/index.html');
  for (const n of ['owner', 'axiom', 'board', 'spec', 'info', 'gate', 'world', 'check', 'log', 'hand', 'l1', 'l2', 'l3']) {
    assert.ok(page.includes(`data-n="${n}"`), `node ${n}`);
  }
  assert.ok(page.includes('<div class="fd-js" hidden>'));
});

test('every step in the figure script names nodes that exist on the page', () => {
  const page = read('notes/one-front-door-v2/index.html');
  const src = read('assets/notes/one-front-door-v2.js');
  const m = src.match(/const P=(\{[\s\S]*?\n\});/);
  assert.ok(m, 'path table found');
  const P = vm.runInNewContext('(' + m[1] + ')');
  assert.deepEqual(Object.keys(P), ['job', 'page', 'proof', 'gate']);
  for (const [k, steps] of Object.entries(P)) {
    assert.ok(steps.length >= 3, k);
    for (const [on, text] of steps) {
      assert.ok(text.length > 10);
      for (const n of on) assert.ok(page.includes(`data-n="${n}"`), `${k}: ${n}`);
    }
    assert.ok(page.includes(`data-path="${k}"`), `button for ${k}`);
  }
});

test('v2 is listed: archive, sitemap, homepage findings, and v1 points forward', () => {
  assert.ok(read('notes/index.html').includes('href="/notes/one-front-door-v2/"'));
  assert.ok(read('sitemap.xml').includes('https://deployaxiom.com/notes/one-front-door-v2/'));
  assert.ok(read('index.html').includes('href="/notes/one-front-door-v2/"'));
  assert.ok(read('notes/one-front-door/index.html').includes('href="/notes/one-front-door-v2/"'));
  assert.ok(read('netlify.toml').includes('cp -R notes dist/notes'));
});
