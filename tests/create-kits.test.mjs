import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A719: /create/ entertainment kits. Copy LOCKED by Percy 2026-11-28 (CREATE-WORDING-SHEET-2026-11-28.md).
// Linked and indexed 2026-11-28 after AXIOM review (Percy's conditional go, 5:02 PM).
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const locked = {
  'pull-up-flyer': ['Pull-up flyer', 'Your show flyer, made on your phone.', 'A flyer with your date, spot, price and ticket link.'],
  'lock-your-look': ['Lock your look', 'Your face and logo, locked in every post.', 'Cover art and promo pics that always look like you.'],
  'drop-day-gif': ['Drop day GIF', "A moving post that says it's out.", 'A short loop for your Story and group chats.'],
  'stickers-for-the-group-chat': ['Stickers for the group chat', 'Turn your face and sayings into stickers.', 'A sticker pack fans can send in iMessage or WhatsApp.'],
  'drop-week-words': ['Drop week words', 'Talk it out. Get your captions.', 'Captions, your bio, and a reply for bookings.'],
};
const kits = Object.keys(locked);
const pages = ['create/index.html', ...kits.map((k) => `create/${k}/index.html`)];
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
const smallPrint = "Not made by OpenAI. Don't use another artist's face, logo or lyrics.";
// Words kept out (locked sheet) plus brand guards.
const banned = [/\bprompt/i, /AI-generated/i, /workflow/i, /automation/i, /funnel/i, /template/i, /reference image/i, /\breference\b/i,
  /\bdrop(s|ped|ping)?\b(?! (day|week))/i, /\bSMB\b/, /\bSora\b/i, /endorse/i, /\$\s?\d/, /guarantee/i, /Same look, every post/i,
  /(?![©®™])\p{Extended_Pictographic}/u];

test('every /create/ page: indexable, mark, og image, locked small print, no kept-out words', () => {
  for (const p of pages) {
    const h = read(p);
    assert.ok(!h.includes('noindex'), `${p}: indexable`);
    assert.ok(h.includes('<li><a href="/create/">Create</a></li>'), `${p}: footer link`);
    assert.ok(h.includes('class="kit-mark"'), `${p}: triangle mark`);
    assert.ok(h.includes('og:image" content="https://deployaxiom.com/assets/og.png'), `${p}: og image`);
    const t = strip(h);
    assert.ok(t.includes(smallPrint), `${p}: small print`);
    for (const r of banned) assert.ok(!r.test(t), `${p}: kept-out ${r} -> ${(t.match(r) || [''])[0]}`);
  }
});

test('hub carries locked headline, subline, five Start cards with locked name/tag/outcome', () => {
  const t = strip(read('create/index.html'));
  const h = read('create/index.html');
  assert.ok(t.includes('Make your promo on your phone.'));
  assert.ok(t.includes('Free ChatGPT. No computer. One thing at a time.'));
  assert.equal((h.match(/<span class="button">Start<\/span>/g) || []).length, 5);
  for (const [k, strs] of Object.entries(locked)) {
    assert.ok(h.includes(`href="/create/${k}/"`), `hub links ${k}`);
    for (const s of strs) assert.ok(t.includes(s), `hub: ${s}`);
  }
});

test('each kit page: locked name/tag/outcome, Step 1-3, Copy this, That\'s it. Post it.', () => {
  for (const [k, strs] of Object.entries(locked)) {
    const h = read(`create/${k}/index.html`);
    const t = strip(h);
    for (const s of strs) assert.ok(t.includes(s), `${k}: ${s}`);
    assert.ok(h.includes(`<h1 id="k-title">${strs[0]}</h1>`), `${k}: h1`);
    for (const n of [1, 2, 3]) assert.ok(t.includes(`Step ${n}.`), `${k}: Step ${n}`);
    assert.ok(!t.includes('Step 4.'), `${k}: three steps only`);
    assert.ok(h.includes(`<pre id="p-${k}">`) && h.includes(`data-copy="p-${k}">Copy this</button>`), `${k}: Copy this box`);
    assert.ok(t.includes("That's it. Post it."), `${k}: done line`);
    assert.ok(t.includes('Phone only, free ChatGPT, no computer.'), `${k}: phone line`);
    if (k.startsWith('drop')) assert.ok(/Drop (day|week) means/.test(t), `${k}: drop meaning`);
  }
});

test('/create/ is linked and indexed: sitemap, llms.txt, home footer', () => {
  assert.ok(read('netlify.toml').includes('cp -R create dist/create'));
  const sm = read('sitemap.xml');
  assert.ok(sm.includes('<loc>https://deployaxiom.com/create/</loc>'), 'sitemap hub');
  for (const k of kits) assert.ok(sm.includes(`<loc>https://deployaxiom.com/create/${k}/</loc>`), `sitemap ${k}`);
  assert.ok(read('llms.txt').includes('(https://deployaxiom.com/create/)'), 'llms.txt');
  assert.ok(read('index.html').includes('<li><a href="/create/">Create</a></li>'), 'home footer');
});
