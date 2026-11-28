import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// /create/know-your-worth/: copy approved by Percy 2026-11-28; indexed, in sitemap + llms.txt. Hub guide card added on his yes.
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
const page = read('create/know-your-worth/index.html');
const text = strip(page);

test('know-your-worth: indexable, mark, og image, footer, h1, two Copy buttons', () => {
  assert.ok(!page.includes('noindex'));
  assert.ok(page.includes('class="kit-mark"'));
  assert.ok(page.includes('og:image" content="https://deployaxiom.com/assets/og.png'));
  assert.ok(page.includes('<h1 id="k-title">Know your worth</h1>'));
  for (const id of ['p-credit-ask', 'p-fee-ask']) {
    assert.ok(page.includes(`<pre id="${id}">`) && page.includes(`data-copy="${id}">Copy this</button>`), id);
  }
});

test('know-your-worth: sourced facts, five traps, under 18, honest line, tools disclaimer', () => {
  for (const s of ['MSL and The Influencer League, 2021', 'MSL survey of 550 U.S. influencers, 2023', 'Circular 52', 'Under 18', 'Not made by us. Not endorsed by us.',
    'Usage rights', 'Whitelisting', 'Exclusivity', 'Forever terms', 'exposure', 'FYPM', 'Black X', 'DealKit', 'Spleet', 'SplitChord']) {
    assert.ok(text.toLowerCase().includes(s.toLowerCase()), s);
  }
});

test('know-your-worth: banned words and no invented dollar rates', () => {
  const banned = [/protected/i, /copyrighted/i, /guarantee/i, /certified/i, /compliant/i, /operational agent/i, /deployment/i, /missed call/i, /\bleads?\b/i, /(?![©®™])\p{Extended_Pictographic}/u, /#\w/];
  for (const r of banned) assert.ok(!r.test(text), `${r}`);
  // The only dollar figures allowed are the sourced 2021 $100 / $135 pair.
  assert.deepEqual(text.match(/\$\s?\d+/g), ['$100', '$135']);
});

test('know-your-worth: in sitemap, llms.txt, and one guide card on the /create/ hub (Percy yes 2026-11-28)', () => {
  assert.ok(read('sitemap.xml').includes('<loc>https://deployaxiom.com/create/know-your-worth/</loc>'));
  assert.ok(read('llms.txt').includes('(https://deployaxiom.com/create/know-your-worth/): Check a brand deal before you say yes.'));
  const hub = read('create/index.html');
  assert.equal((hub.match(/href="\/create\/know-your-worth\/"/g) || []).length, 1);
  assert.ok(hub.includes('<h2>Before you take a brand deal</h2>') && hub.includes('<div class="kit-cards kit-guide">'));
  assert.ok(hub.indexOf('kit-guide') > hub.indexOf('5. Drop week words') && hub.indexOf('kit-guide') < hub.indexOf('How every kit works'));
  assert.ok(read('create/create.css').includes('.kit-cards.kit-guide a{grid-column:1/-1}'));
  assert.ok(!read('index.html').includes('know-your-worth'));
});
