// A1392 (Percy, 12-28: "thats not the first time it's shown up like this and i want it to be the last"):
// tan, cream or stone is never a ground. The rule itself lives in scripts/no-tan.mjs.
// SITE_ROOT points the same checks at another copy of the site (used once to show them failing on the old one).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { colour, files, GROUND, hash, isLight, isPaper, lightGrounds, pictures, previews, say, tooLight } from '../scripts/no-tan.mjs';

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
    for (const [, theme] of page.matchAll(/<meta name="theme-color" content="([^"]+)"/g)) if (isLight(colour(theme) ?? [0, 0, 0], GROUND)) hits.push(`${f}: browser bar ${theme}`);
  }
  assert.deepEqual(hits, [], list(hits));
});

test('every picture was measured, and none has a tan, cream or white ground', () => {
  const measured = JSON.parse(readFileSync(new URL('./fixtures/pictures.json', import.meta.url), 'utf8'));
  const found = pictures(root);
  assert.ok(found.length > 25, 'pictures found');
  const hits = found.filter((p) => measured[p]?.sha256 !== hash(join(root, p))).map((p) => `${p}: new or changed, run npm run tan`);
  for (const [p, m] of Object.entries(measured)) if (tooLight(p, m)) hits.push(say(p, m));
  assert.deepEqual(hits, [], list(hits));
});

test('every link-preview picture is a file on this site, so the picture check covers it', () => {
  const found = new Set(pictures(root)); let n = 0;
  for (const f of files(root, /\.html$/)) for (const address of previews(read(f))) {
    const url = new URL(address, 'https://deployaxiom.com/' + f); n++;
    assert.match(url.hostname, /^(www\.)?deployaxiom\.com$/, `${f}: ${address}`);
    assert.ok(found.has(decodeURIComponent(url.pathname.slice(1))), `${f}: ${address}`);
  }
  assert.ok(n > 60, 'preview tags found');
});

test('the check itself knows a ground from a button, a line of text and a printed page', () => {
  const bad = ['body{background:#F1EDE4}', 'body{background:tan center / cover}', '.x{background:#8C7350}', '.card{background-color:rgb(242, 238, 230)}', ':root{--paper:#ebe7dc}.x{background:var(--paper)}', '.a,.button{background:#fbf9f5}',
    '.x{background:linear-gradient(#fffaf0,#121316)}', 'main{background:ivory}', '.masthead{background:#fff}', '.button-row{background:#f1ede4}', '.button .panel{background:#f1ede4}', '.card:hover{background:#f1ede4}', '.next{background:#f1ede4}', '@media (max-width:640px){.x{background:#f2eee6}}',
    '@media (min-width:1440px){.essay{background:#f1ede4;& a{color:inherit}}}', '.essay{@media (min-width:1px){background:#f1ede4}}', '.x{background:rgb(98% 96% 91%)}', '.x{background:hsl(40 50% 94%)}', '.x{background:oklch(.96 .02 85)}', '.x{background:color(display-p3 .95 .92 .86)}', '.x{background:color-mix(in srgb,white,tan)}'];
  const good = ['body{background:#121316;color:#F1EDE4}', '.button{background:#F1EDE4}', '.x .button:hover{background:#fff}', 'button[aria-pressed="true"]{background:#fff}', '@media print{body{background:#fff}}', '@media print{@supports(display:grid){.sheet{background:white}}}', '.x{background:#fff;-webkit-background-clip:text;background-clip:text}',
    '.x{background:rgba(255,255,255,.08)}', '/* body{background:#fff} */.x{background:none}', '.card{background:url("/assets/white-noise.png") center/cover #121316}', ':root{--ink:#fff}.x{--ink:#121316;background:var(--ink)}', '.x{background:oklch(.2 .01 85)}', '.x{background:#FF453A}'];
  for (const css of bad) assert.equal(lightGrounds(css).length > 0, true, css);
  for (const css of good) assert.deepEqual(lightGrounds(css), [], css);
  assert.deepEqual(previews(`<meta content="/a.png" property="og:image"><meta property='og:image:secure_url' content='b.png'><meta property="og:image:alt" content="words">`), ['/a.png', 'b.png']);
  for (const c of [[140, 115, 80], [210, 180, 140], [241, 237, 228], [255, 255, 255]]) assert.ok(isPaper(c), `${c}`);
  for (const c of [[18, 19, 22], [120, 118, 112], [255, 69, 58]]) assert.ok(!isPaper(c), `${c}`);
  assert.ok(tooLight('a.png', { light: 0.1, solid: 0.09 }), 'a strip of paper'); assert.ok(!tooLight('a.png', { light: 0.15, solid: 0 }), 'thin rules'); assert.ok(tooLight('a.gif', { light: 0, solid: 0, moving: true }));
});
