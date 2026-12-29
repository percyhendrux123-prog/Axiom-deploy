// A1392 (Percy, 12-28: "thats not the first time it's shown up like this and i want it to be the last"):
// tan, cream or stone is never a ground. The rule itself lives in scripts/no-tan.mjs.
// SITE_ROOT points the same checks at another copy of the site (used once to show them failing on the old one).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { colour, files, hash, isLight, lightGrounds, lightSvg, limitFor, pictures } from '../scripts/no-tan.mjs';

const root = process.env.SITE_ROOT ?? new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const list = (hits) => '\n  ' + hits.join('\n  ');

test('no stylesheet or page paints a tan, cream or white ground', () => {
  const shell = read('assets/firm.css') + read('assets/axioma/pages.css');
  const own = /assets\/(site|sudoku\/sudoku|axioma\/axioma)\.css$/; // these bring their own colours
  const sheets = files(root, /\.css$/);
  assert.ok(sheets.length > 10, 'stylesheets found');
  const hits = sheets.flatMap((f) => lightGrounds(read(f), own.test(f) ? '' : shell).map((h) => `${f}: ${h}`));
  for (const f of files(root, /\.html$/)) {
    const page = read(f);
    for (const [, css] of page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) hits.push(...lightGrounds(css, shell).map((h) => `${f}: ${h}`));
    for (const [, theme] of page.matchAll(/<meta name="theme-color" content="([^"]+)"/g)) if (isLight(colour(theme) ?? [0, 0, 0])) hits.push(`${f}: browser bar ${theme}`);
  }
  assert.deepEqual(hits, [], list(hits));
});

test('no drawing has a tan, cream or white ground', () => {
  const hits = files(root, /\.(svg|html)$/).flatMap((f) => (f.endsWith('.svg') ? [read(f)] : read(f).match(/<svg[\s\S]*?<\/svg>/g) ?? []).flatMap((s) => lightSvg(s).map((r) => `${f}: ${r}`)));
  assert.deepEqual(hits, [], list(hits));
});

test('every picture was measured, and none has a tan, cream or white ground', () => {
  const measured = JSON.parse(readFileSync(new URL('./fixtures/pictures.json', import.meta.url), 'utf8'));
  const found = pictures(root);
  assert.ok(found.length > 10, 'pictures found');
  const hits = found.filter((p) => measured[p]?.sha256 !== hash(join(root, p))).map((p) => `${p}: new or changed, run npm run tan`);
  for (const [p, m] of Object.entries(measured)) if (m.light > limitFor(p)) hits.push(`${p}: ${Math.round(m.light * 100)}% light`);
  assert.deepEqual(hits, [], list(hits));
});

test('every link-preview picture exists on the site, so the picture check covers it', () => {
  for (const f of files(root, /\.html$/)) for (const [, path] of read(f).matchAll(/(?:og|twitter):image" content="https:\/\/deployaxiom\.com\/([^"?]+)/g)) {
    assert.ok(existsSync(join(root, path)) && pictures(root).includes(path), `${f}: ${path}`);
  }
});

test('the check itself knows a ground from a button, a line of text and a printed page', () => {
  const bad = ['body{background:#F1EDE4}', '.card{background-color:rgb(242, 238, 230)}', ':root{--paper:#ebe7dc}.x{background:var(--paper)}', '.a,.button{background:#fbf9f5}', '.x{background:linear-gradient(#fffaf0,#121316)}', 'main{background:ivory}', '.masthead{background:#fff}', '.topbar{background:#fff}', '@media (max-width:640px){.x{background:#f2eee6}}'];
  const good = ['body{background:#121316;color:#F1EDE4}', '.button{background:#F1EDE4}', '.x:hover{background:#fff}', '@media print{body{background:#fff}}', '.x{background:#fff;-webkit-background-clip:text;background-clip:text}', '.x{background:rgba(255,255,255,.08)}', '/* body{background:#fff} */.x{background:none}'];
  for (const css of bad) assert.equal(lightGrounds(css).length > 0, true, css);
  for (const css of good) assert.deepEqual(lightGrounds(css), [], css);
  assert.equal(lightSvg('<svg viewBox="0 0 100 100"><rect width="100%" height="100%" fill="#fff"/></svg>').length, 1);
  assert.equal(lightSvg('<svg viewBox="0 0 100 100"><rect width="20" height="20" fill="#fff"/></svg>').length, 0);
});
