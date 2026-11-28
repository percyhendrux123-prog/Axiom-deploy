import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const kits = ['estimate-follow-up', 'missed-call-text-back', 'review-ask'];
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('each free kit carries the Axiom mark, a copyable prompt and the not-OpenAI line', () => {
  for (const k of kits) {
    const h = read(`baton-rouge/free-ai-help/kits/${k}/index.html`);
    assert.ok(h.includes('class="kit-mark"'), `${k}: triangle mark`);
    assert.ok(h.includes('og:image" content="https://deployaxiom.com/assets/og.png'), `${k}: og image`);
    assert.ok(/<pre id="p-[a-z-]+">/.test(h) && h.includes('data-copy='), `${k}: prompt + copy`);
    assert.ok(strip(h).includes("this is my kit, not OpenAI's"), `${k}: disclaimer`);
    for (const r of [/\$\s?\d/, /guarantee/i, /openai logo/i]) assert.ok(!r.test(strip(h)), `${k}: ${r}`);
  }
});

test('one-task read is a Netlify form with four answers and a received page', () => {
  const h = read('baton-rouge/free-ai-help/one-task-read/index.html');
  assert.ok(h.includes('name="br-one-task-read"') && h.includes('data-netlify="true"'));
  for (const f of ['name', 'business', 'email', 'task']) assert.ok(h.includes(`name="${f}"`), f);
  assert.ok(read('baton-rouge/free-ai-help/one-task-read/received/index.html').includes('noindex'));
});

test('free help page links every kit and the read', () => {
  const h = read('baton-rouge/free-ai-help/index.html');
  for (const k of kits) assert.ok(h.includes(`/baton-rouge/free-ai-help/kits/${k}/`));
  assert.ok(h.includes('/baton-rouge/free-ai-help/one-task-read/') && h.includes('id="kits"'));
});
