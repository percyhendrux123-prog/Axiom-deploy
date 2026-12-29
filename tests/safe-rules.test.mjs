// A1390: /safe/ may do only what safe/RULES.json says. Fails if a page, its server header in
// netlify.toml and RULES.json disagree. The contacts are written out here so loosening the file alone fails too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const rules = JSON.parse(read('safe/RULES.json'));
const split = (policy) => Object.fromEntries(policy.split(';').map((part) => part.trim().split(/ (.*)/).slice(0, 2)));
const MAY_CONTACT = {
  package: 'https://registry.npmjs.org https://api.npmjs.org https://pypi.org',
  exposure: 'https://dns.google https://api.github.com',
};
const blocks = read('netlify.toml').split('[[headers]]').slice(1).map((block) => ({
  path: block.match(/for = "([^"]+)"/)[1],
  values: Object.fromEntries([...block.matchAll(/^ {4}([\w-]+) = "(.*)"$/gm)].map((m) => [m[1], m[2]])),
}));

test('each /safe/ page, its header and RULES.json allow the same contacts', () => {
  const folders = readdirSync(new URL('safe/', root), { recursive: true }).filter((path) => path.endsWith('.html')).map((path) => path.replace(/index\.html$/, '')).sort();
  assert.deepEqual(folders, Object.values(rules.tools).map((tool) => tool.path).sort());
  for (const [id, tool] of Object.entries(rules.tools)) {
    const allowed = MAY_CONTACT[id] ?? "'none'";
    assert.equal(tool.contacts.join(' ') || "'none'", allowed, id);
    // Netlify uses the last matching block that sets a header.
    const url = `/safe/${tool.path}`;
    const last = blocks.filter(({ path, values }) => values['Content-Security-Policy'] && (path.endsWith('*') ? url.startsWith(path.slice(0, -1)) : path === url)).at(-1);
    assert.equal(last.path, `${url}*`, id);
    const header = split(last.values['Content-Security-Policy']);
    const page = split(read(`safe/${tool.path}index.html`).match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]);
    assert.equal(header['connect-src'], allowed, id);
    assert.equal(header['default-src'], "'none'", id);
    assert.equal(header['frame-ancestors'], "'none'", id);
    for (const [name, value] of Object.entries(page)) assert.equal(header[name], value, `${id} ${name}`);
  }
});

test('no other block sets a policy anywhere under /safe/', () => {
  const setting = blocks.filter(({ path, values }) => path.startsWith('/safe') && values['Content-Security-Policy']).map(({ path }) => path);
  assert.deepEqual(setting, Object.values(rules.tools).map((tool) => `/safe/${tool.path}*`));
});

test('shared /safe/ files get the policy that allows no contact', () => {
  const shared = blocks.find(({ path }) => path === '/safe/*');
  assert.equal(split(shared.values['Content-Security-Policy'])['connect-src'], "'none'");
});
