// A322: catalog facts supplied by AXIOM and checked against upstream entries
// on 2026-11-09. Dates for current-entry updates use UTC; initial admission stays visible.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// A413 deliberately moves the full catalog from the homepage to its own page, /plugins/; the facts are unchanged.
const plugins = readFileSync(new URL('../plugins/index.html', import.meta.url), 'utf8');
const section = plugins.match(/<section class="section wrap" id="catalog"[\s\S]*?<\/section>/)?.[0] ?? '';

const expected = [
  { name: 'tripwire', version: '0.1.3', date: '2026-10-29', label: 'Oct 29, 2026', pr: 145692, update: [151041, '2026-11-09', 'Nov 9, 2026'], repo: 'hermes-tripwire' },
  { name: 'handydandy', version: '0.4.1', date: '2026-11-02', label: 'Nov 2, 2026', pr: 146647, update: [148914, '2026-11-08', 'Nov 8, 2026'], repo: 'hermes-handydandy' },
  { name: 'hermes-axioma', version: '0.6.0', date: '2026-11-05', label: 'Nov 5, 2026', pr: 149364, update: [152275, '2026-11-10', 'Nov 10, 2026'], repo: 'hermes-axioma' },
  { name: 'hermes-standing', version: '0.1.3', date: '2026-11-09', label: 'Nov 9, 2026', pr: 150366, update: [152166, '2026-11-10', 'Nov 10, 2026'], repo: 'hermes-standing' },
  { name: 'hermes-gatekeeper', version: '0.1.0', date: '2026-11-09', label: 'Nov 9, 2026', pr: 151074, repo: 'hermes-gatekeeper' },
  { name: 'hermes-axiom-agent', version: '0.2.0', date: '2026-11-09', label: 'Nov 9, 2026', pr: 151218, update: [175234, '2026-12-28', 'Dec 28, 2026'], repo: 'hermes-axiom-agent' },
  // A1222 (H125 M1): the seven entries accepted Nov 10-26, versions as pinned upstream on 2026-12-17.
  { name: 'chiron', version: '0.2.0', date: '2026-11-10', label: 'Nov 10, 2026', pr: 152057, repo: 'hermes-chiron' },
  { name: 'send-lock', version: '2.0.0', date: '2026-11-12', label: 'Nov 12, 2026', pr: 153493, repo: 'send-lock-kit' },
  { name: 'hermes-axiom-coach', version: '0.1.1', date: '2026-11-17', label: 'Nov 17, 2026', pr: 155856, update: [157201, '2026-11-19', 'Nov 19, 2026'], repo: 'hermes-axiom-coach' },
  // A1223: repeat-pause landed as a direct commit (no PR) on 2026-11-22; the catalog entry and commit are linked instead.
  { name: 'repeat-pause', version: '0.1.0', date: '2026-11-22', label: 'Nov 22, 2026', commit: 'b81a7d1e90261147e975c1ee0a5f3b48cc06fc7b', repo: 'hermes-repeat-pause' },
  { name: 'run-receipts', version: '0.1.0', date: '2026-11-24', label: 'Nov 24, 2026', pr: 158864, repo: 'hermes-run-receipts' },
  { name: 'hermes-declines', version: '0.1.0', date: '2026-11-24', label: 'Nov 24, 2026', pr: 158865, repo: 'hermes-declines' },
  { name: 'front-desk', version: '0.2.0', date: '2026-11-26', label: 'Nov 26, 2026', pr: 160274, repo: 'hermes-front-desk' },
  { name: 'handsoff-handoff', version: '0.2.0', date: '2026-11-26', label: 'Nov 26, 2026', pr: 160317, update: [175235, '2026-12-28', 'Dec 28, 2026'], repo: 'hermes-handsoff-handoff' },
  // A1223 review fix: wet-paint and expect landed as direct commits (no PR) on 2026-12-06; both updated 2026-12-08.
  { name: 'wet-paint', version: '0.1.0', date: '2026-12-06', label: 'Dec 6, 2026', commit: '8680c80b05da750849b8a52a0bb6a1e7d3f8e2d5', repo: 'caution-wet-paint' },
  { name: 'expect', version: '0.3.2', date: '2026-12-06', label: 'Dec 6, 2026', commit: '108a8fec77845d40a09b889aa10dfb55f60790a0', repo: 'hermes-expect' },
  // A1253 (site drift 12-20): card-relay merged 2026-12-19 UTC via PR #171875; seventeen entries, 21 merged PRs.
  { name: 'card-relay', version: '0.1.0', date: '2026-12-19', label: 'Dec 19, 2026', pr: 171875, repo: 'hermes-card-relay' },
  // A1350 (site drift 12-28): 0.2.0 version bumps for hermes-axiom-agent (#175234) and handsoff-handoff (#175235), merged 2026-12-28 UTC; still seventeen entries, 23 merged PRs.
];

const items = [...section.matchAll(/<li class="catalog__item" data-plugin="([^"]+)" data-version="([^"]+)"(?: id="[^"]+")?>([\s\S]*?)<\/li>/g)];
const bodyOf = name => items.find(m => m[1] === name)?.[3] ?? '';

test('catalog lists all seventeen accepted plugins with current versions, dates, installs and sources', () => {
  assert.ok(section, 'catalog section exists');
  assert.equal((section.match(/class="catalog__item"/g) ?? []).length, expected.length);
  assert.deepEqual(items.map(m => [m[1], m[2]]), expected.map(p => [p.name, p.version]));
  items.forEach((m, i) => {
    const p = expected[i];
    const body = m[3];
    // A413: on /plugins/ each plugin name is an h2 under the page h1 (no skipped heading level).
    assert.ok(body.includes(`<h2 class="catalog__name">${p.name} <span class="catalog__ver">${p.version}</span></h2>`), `${p.name}: visible name and version`);
    assert.ok(body.includes(`<time datetime="${p.date}">${p.label}</time>`), `${p.name}: initial merge date`);
    if (p.pr) assert.ok(body.includes(`href="https://github.com/NousResearch/hermes-agent/pull/${p.pr}">PR #${p.pr}</a>`), `${p.name}: admission PR`);
    else {
      assert.ok(body.includes(`href="https://github.com/NousResearch/hermes-agent/commit/${p.commit}">`), `${p.name}: admission commit`);
      assert.ok(body.includes(`href="https://github.com/NousResearch/hermes-agent/blob/main/plugin-catalog/${p.name}.yaml">catalog entry</a>`), `${p.name}: catalog yaml`);
    }
    if (p.update) {
      const [pr, date, label] = p.update;
      assert.ok(body.includes(`<time datetime="${date}">${label}</time>`), `${p.name}: update date`);
      assert.ok(body.includes(`href="https://github.com/NousResearch/hermes-agent/pull/${pr}">PR #${pr}</a>`), `${p.name}: current-entry PR`);
    }
    assert.ok(body.includes(`href="https://github.com/percyhendrux123-prog/${p.repo}"`), `${p.name}: repo link`);
    assert.ok(body.includes(`<code>hermes plugins install ${p.name}</code>`), `${p.name}: catalog install command`);
    assert.match(body, /<p class="catalog__what">[^<]{20,}<\/p>/, `${p.name}: one plain line`);
  });
});

test('the homepage points to the plugin page instead of listing the catalog (A413)', () => {
  assert.ok(!home.includes('id="catalog"'), 'no catalog section on the homepage');
  assert.ok(home.includes('<a href="/plugins/">see the 17 plugins</a>'), 'Work links the plugin page');
  assert.match(plugins, /<link rel="canonical" href="https:\/\/deployaxiom\.com\/plugins\/">/);
  assert.equal((plugins.match(/<h1\b/g) || []).length, 1, 'one h1 on the plugin page');
  assert.ok(readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8').includes('<loc>https://deployaxiom.com/plugins/</loc>'));
  assert.ok(readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8').includes('cp -R plugins dist/plugins'));
});

test('catalog count and lookup reflect the December 28 snapshot (A1222, A1223, A1253, A1350: 17 with the three direct commits)', () => {
  assert.ok(section.includes('17 accepted, Oct 29 to Dec 19, 2026 · versions as of Dec 28, 2026'));
  // A413: section labels are plain words; the shell prompt retired with the homepage's.
  assert.ok(section.includes('<h1 id="catalog-title">In the Hermes Agent plugin catalog</h1>'));
  assert.ok(section.includes('accepted into the Hermes Agent plugin catalog'));
  assert.ok(section.includes('<span class="lookup__v">0.6.0</span>'));
  assert.ok(section.includes('c95be0baea4b4644dc622277b0aba1c085b9e792'));
  for (const p of expected) assert.ok(section.includes(`hermes plugins info ${p.name}`), `${p.name}: lookup command`);
  assert.doesNotMatch(section, /partner|endorse|official|certified|approved by/i);
  assert.doesNotMatch(section, /0\.3\.1|442374c11b3f03598ea6ff9fb6263e13af505795|six plugins|\b6 accepted/i, 'no stale November 9 snapshot');
  assert.doesNotMatch(section, /<(video|iframe|script)\b/i, 'no media or scripts in the section');
});

test('new plugin descriptions state their actual scope and limits', () => {
  assert.match(bodyOf('hermes-standing'), /proven record.*owner's approval/);
  assert.match(bodyOf('hermes-standing'), /not done until a check Standing ran itself passes/);
  assert.match(bodyOf('hermes-gatekeeper'), /owner-configured policy checks on recognized outbound messaging calls/i);
  assert.match(bodyOf('hermes-gatekeeper'), /does not inspect connector, MCP, browser or script sends/);
  assert.match(bodyOf('hermes-axiom-agent'), /nine-article Axiom Doctrine/);
  assert.match(bodyOf('hermes-axiom-agent'), /loaded and enabled/);
  assert.match(bodyOf('hermes-axiom-agent'), /only keep a log and change nothing until the owner turns enforcement on/); // A1350: 0.2.0 adds log-only checks
});
