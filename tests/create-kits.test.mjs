import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A719: /create/ entertainment kits. Noindex and unlinked until Percy reads them.
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const kits = ['pull-up-flyer', 'same-look-every-post', 'drop-day-gif', 'group-chat-stickers', 'drop-week'];
const pages = ['create/index.html', ...kits.map((k) => `create/${k}/index.html`)];
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const banned = [/\bSMB\b/, /workflow/i, /automation/i, /\bprompt/i, /funnel/i, /AI-generated/i, /\bSora\b/i, /openai logo/i, /endorse/i, /\$\s?\d/, /guarantee/i, /(?![©®™])\p{Extended_Pictographic}/u];

test('every /create/ page is noindex, carries the mark, og image, phone-only line and not-OpenAI line', () => {
  for (const p of pages) {
    const h = read(p);
    assert.ok(h.includes('<meta name="robots" content="noindex,follow">'), `${p}: noindex`);
    assert.ok(h.includes('class="kit-mark"'), `${p}: triangle mark`);
    assert.ok(h.includes('og:image" content="https://deployaxiom.com/assets/og.png'), `${p}: og image`);
    const t = strip(h);
    assert.ok(t.includes('Phone only, free ChatGPT, no computer.'), `${p}: phone line`);
    assert.ok(t.includes("this is my kit, not OpenAI's"), `${p}: disclaimer`);
    for (const r of banned) assert.ok(!r.test(t), `${p}: ${r}`);
  }
});

test('each kit has a copy box; drop pages say what drop means; hub links all five', () => {
  for (const k of kits) {
    const h = read(`create/${k}/index.html`);
    assert.ok(h.includes(`<pre id="p-${k}">`) && h.includes(`data-copy="p-${k}"`), `${k}: copy box`);
    if (k.startsWith('drop')) assert.ok(strip(h).includes('Drop here means your release or your show'), `${k}: drop meaning`);
  }
  const hub = read('create/index.html');
  for (const k of kits) assert.ok(hub.includes(`href="/create/${k}/"`), `hub links ${k}`);
});

test('/create/ ships but stays unlinked: not in sitemap, nav, home or free AI help', () => {
  assert.ok(read('netlify.toml').includes('cp -R create dist/create'));
  for (const p of ['sitemap.xml', 'index.html', 'baton-rouge/free-ai-help/index.html', 'baton-rouge/index.html', 'llms.txt']) {
    assert.ok(!read(p).includes('/create/'), `${p} does not link /create/`);
  }
});
