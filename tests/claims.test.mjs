// A1395 (Percy 12-28: "our claims of protecting our own is true"): every line that says we protect, hold, block,
// keep private or record something names what is behind it, in tests/fixtures/protection-claims.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CLAIM, REGISTER, claims, pages } from '../scripts/claims.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const register = JSON.parse(read(REGISTER));

test('every protection line on the site names what is behind it', () => {
  const missing = [], stale = [];
  const all = pages();
  assert.ok(all.length > 40, 'pages found');
  for (const path of all) {
    const found = claims(path), listed = register.pages[path] ?? {};
    for (const line of found) if (!Object.hasOwn(listed, line)) missing.push(`${path}: ${line}`);
    for (const line of Object.keys(listed)) if (!found.includes(line)) stale.push(`${path}: ${line}`);
  }
  for (const path of Object.keys(register.pages)) assert.ok(all.includes(path), `${path} is registered but not published`);
  assert.deepEqual(missing, [], 'new claims with no backing named');
  assert.deepEqual(stale, [], 'registered lines that are no longer on the page');
});

test('each backing is a real file, a public repository, a dated record, or is marked as a written rule', () => {
  const used = new Set(Object.values(register.pages).flatMap((lines) => Object.values(lines).flat()));
  assert.deepEqual([...used].sort(), Object.keys(register.backings).sort());
  for (const [name, backing] of Object.entries(register.backings)) {
    const kinds = ['files', 'repo', 'record', 'rule', 'none'].filter((kind) => backing[kind]);
    assert.equal(kinds.length, 1, `${name}: one kind of backing`);
    assert.ok(backing.why, `${name}: says why`);
    for (const file of backing.files ?? []) {
      assert.ok(existsSync(new URL(file, root)), `${name}: ${file}`);
      if (backing.without) assert.doesNotMatch(read(file), new RegExp(backing.without), `${name}: ${file} can send or save`);
    }
    if (backing.repo) {
      assert.match(backing.path, /^[\w./-]+\.\w+$/, `${name}: names the file`);
      assert.ok((read('llms.txt') + read('plugins/index.html') + read('results/index.html')).includes(`https://github.com/${backing.repo}`), `${name}: ${backing.repo} is on our public list`);
    }
    if (backing.record) assert.ok(read(backing.record).includes(backing.says), `${name}: ${backing.record} still carries "${backing.says}"`);
    if (backing.rule) assert.equal(backing.rule, 'written rule');
    if (backing.none) assert.equal(backing.none, 'not a claim');
  }
});

test('a made-up claim is noticed', () => {
  for (const line of ['We block every bad message.', 'Your data never leaves your phone.', 'All calls are recorded.', 'We never sell your number.', 'Nothing you type is saved.', 'Your files are encrypted.', 'Our providers may not use it to train their models.', 'Nobody can tamper with the log.', 'The gate holds it for your yes.', 'We log all approvals.', 'We record every approval.', 'We keep a record of all sends.', 'It does nothing without your permission.', 'The agent asks first.', 'Your message history is private.', 'A retry cannot text the client twice.']) assert.match(line, CLAIM, line);
});

test('a claim is found wherever a page can carry it', () => {
  const line = 'Your files are encrypted.';
  for (const html of [`<p>${line}</p>`, '<p>Your files are <em>encrypted</em>.</p>', '<li><b>Files</b><span>Your files are encrypted.</span></li>', `<meta name="description" content="${line}">`, `<meta name='description' content='${line}'>`, `<img alt="${line}">`, `<script type="application/ld+json">{"a":[{"text":"${line}"}]}</script>`, `<script type='application/ld+json'>{"text":"${line}"}</script>`]) assert.deepEqual(claims('x.html', html), [line], html);
  assert.deepEqual(claims('x.txt', `# Site\n- One.\n${line}`), [line]);
  for (const q of ["'", '"', '`']) assert.deepEqual(claims('x.js', `const say=${q}${line}${q};`), [line], q);
});

test('wording we took back stays off the site, on every page that carried it', () => {
  // "fails closed" for the escalation desk is not here: that line returns once the new version is running.
  const retired = [/contracts that do not permit/i, /least-privilege/i, /then delete it\. We protect/i, /written rules run on our own agents and on every client/i, /rulebook runs on our own agents/i, /can(?:'|’|&rsquo;|&#x27;)t tell from the real thing/i, /quietly edit/i, /every action an agent was refused/i, /every refusal/i, /Nothing leaves without the gate/i, /every (?:client )?send or post/i, /never prints or forwards/i, /laid out today/i, /Every call is saved/i, /every call written down/i];
  for (const path of [...pages(), 'README.md', 'PRODUCT.md', 'DESIGN.md']) for (const phrase of retired) assert.doesNotMatch(read(path), phrase, path);
});

test('the home footer gives short links a full tap target, outside the signal-colour stylesheet', () => {
  assert.match(read('index.html'), /axioma\.css\?v=\d+">\n<link rel="stylesheet" href="\/assets\/home\.css\?v=1">/);
  assert.match(read('assets/home.css'), /\.footer-links a\{min-width:44px\}/);
  assert.ok(read('netlify.toml').includes('cp assets/home.css dist/assets/'));
});
