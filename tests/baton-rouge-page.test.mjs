import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const page = read('baton-rouge/index.html');
const visible = page.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Baton Rouge page leads with the locked line, then the proof', () => {
  const line = visible.indexOf('Nothing in your business waits on you to remember it.');
  // A855 (Percy, 12-04) retires the AI-receptionist / missed-calls lead; the page leads with client care, follow-up and records.
  const proof = visible.indexOf('They handle client care, follow-up and records, so nothing waits on you to remember it.');
  assert.ok(line > -1 && proof > line, 'line must come first, proof second');
  assert.ok(page.includes('<link rel="canonical" href="https://deployaxiom.com/baton-rouge/">'));
  assert.ok(page.includes('https://calendar.app.google/rD42RF3YVLaRV52J6'), 'books calls through the free booking page');
  assert.ok(!/tel:|635-?8671/.test(page), 'sales line number is retired (2026-11-14)');
  assert.ok(page.includes('mailto:percy@deployaxiom.com'));
  assert.ok(!page.includes('ig.me/'), 'Instagram DM contact is retired');
  assert.ok(page.includes('/assets/firm.css'), 'uses the firm design');
});

test('Baton Rouge page makes no retired, price, or result claims', () => {
  for (const r of [/operational agents?/i, /operating lanes?/i, /\bone lane\b/i, /\bdeployments?\b/i, /sell automation/i, /\bOPERATE\b/, /contact lane/i, /\$\s?\d/, /under a second/i, /within a minute\b/i, /guarantee/i]) {
    assert.ok(!r.test(visible), `forbidden public phrase: ${r}`);
  }
});

test('call recording is labeled as a test and ships with the build', () => {
  assert.ok(visible.includes('Test call, not a customer.'));
  assert.ok(existsSync(join(root, 'assets/sales-line-test-call.m4a')));
  const toml = read('netlify.toml');
  assert.ok(toml.includes('cp -R baton-rouge dist/baton-rouge'));
  assert.ok(toml.includes('cp assets/sales-line-test-call.m4a dist/assets/'));
  assert.ok(read('sitemap.xml').includes('https://deployaxiom.com/baton-rouge/'));
  assert.ok(read('index.html').includes('href="/baton-rouge/"'));
});

test('A855: retired receptionist and missed-calls lead stays off the page, its metadata and llms.txt', () => {
  // The dated test-call transcript is a recording and keeps its own words; everything else may not.
  const outside = page.replace(/<details class="transcript">[\s\S]*?<\/details>/, ' ');
  for (const r of [/receptionist/i, /missed calls?/i, /missed-call/i, /calls you miss/i, /\bleads\b/i]) {
    assert.ok(!r.test(outside), `retired lead wording on /baton-rouge/: ${r}`);
  }
  const llmsLine = read('llms.txt').split('\n').find(l => l.includes('https://deployaxiom.com/baton-rouge/)'));
  assert.ok(llmsLine && !/receptionist|missed/i.test(llmsLine), 'llms.txt Baton Rouge line');
});
