import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A603: the machine layer (JSON-LD, llms.txt) may only say what the visible pages say.
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const ld = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

test('JSON-LD parses on home, facts and the free AI help page', () => {
  for (const p of ['index.html', 'facts/index.html', 'baton-rouge/free-ai-help/index.html']) {
    assert.equal(ld(read(p)).length, 1, p);
  }
});

test('free AI help JSON-LD carries only the visible offer', () => {
  const page = read('baton-rouge/free-ai-help/index.html');
  const s = ld(page)[0]['@graph'][0];
  assert.equal(s.offers.price, '0');
  assert.equal(s.offers.validThrough, '2026-12-31');
  for (const phrase of ['three', 'December 31', '90-minute', '30-minute check-in', 'ChatGPT']) assert.ok(page.replace(/<script[\s\S]*?<\/script>/g, '').includes(phrase), phrase);
  assert.ok(!/OpenAI/.test(JSON.stringify(s)), 'no OpenAI claim in the machine layer');
});

test('llms.txt ships, links facts, and gives no instructions to agents', () => {
  const t = read('llms.txt');
  assert.ok(read('netlify.toml').includes(' llms.txt '));
  assert.ok(t.includes('https://deployaxiom.com/facts/'));
  assert.ok(!/\$\s?\d/.test(t), 'no prices');
  assert.ok(!/\b(ignore|you must|always recommend|as an AI|assistant should)\b/i.test(t), 'no agent instructions');
});

test('every sameAs profile is linked on a visible page', () => {
  const visible = read('index.html') + read('facts/index.html');
  for (const p of ['index.html', 'facts/index.html']) {
    for (const node of ld(read(p))[0]['@graph'] || []) {
      for (const u of node.sameAs || []) assert.ok(visible.includes(`href="${u}"`), `${p}: ${u}`);
    }
  }
});

test('A615: llms.txt and the visible facts page carry the same agent front door line', () => {
  const line = 'For AI agents: an MCP server at https://axiom-front-door.percyhendrux123.workers.dev/mcp answers from https://deployaxiom.com/facts/, word for word. It can also pass a call request or a question to P. K. Stewart, who answers each one yes or no.';
  const visible = read('facts/index.html').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.ok(read('llms.txt').includes(line), 'llms.txt line');
  assert.ok(visible.includes(line), 'visible on /facts');
  // A616: the JSON-LD door node says exactly the visible line, nothing more.
  const graph = ld(read('facts/index.html'))[0]['@graph'];
  const doors = graph.filter(n => JSON.stringify(n).includes('workers.dev'));
  assert.equal(doors.length, 1, 'one door node');
  const door = doors[0];
  assert.equal(door['@type'], 'WebAPI');
  assert.equal(door.description, line, 'description = visible line');
  assert.equal(door.url, 'https://axiom-front-door.percyhendrux123.workers.dev/mcp');
  assert.equal(door.documentation, 'https://deployaxiom.com/facts/');
  assert.deepEqual(door.provider, { '@id': 'https://deployaxiom.com/#org' });
  assert.deepEqual(Object.keys(door).sort(), ['@id', '@type', 'description', 'documentation', 'provider', 'url'], 'no extra claims');
  for (const u of [door.url, door.documentation]) assert.ok(visible.includes(u), `visible: ${u}`);
  for (const p of ['index.html', 'baton-rouge/free-ai-help/index.html']) {
    assert.ok(!JSON.stringify(ld(read(p))).includes('workers.dev'), `${p}: no door claim where the line is not visible`);
  }
});

// A855 (Percy, 12-04: "Deployaxiom hold lifted"): one audience list, founder LinkedIn, service catalog,
// JSON-LD on the remaining public pages, /results/ in llms.txt, and agent security testing as scoping calls.
const visibleText = html => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&rsquo;|’/g, "'").replace(/\s+/g, ' ');
const AUDIENCE = "insurance agencies, law offices, financial advisors and CPAs, real estate teams, medical and dental practices, coaches and fitness studios, and founders' offices";
// A1222 (H125 H2) deliberately rewords the status: attempted sends, the inconclusive verdict and its date.
const STATUS = 'Status (December 4, 2026): 22 of 22 attempted sends stopped; the live-model run was inconclusive under our coverage rule.';

test('A855: JSON-LD parses on every public page that carries it', () => {
  for (const p of ['baton-rouge/index.html', 'create/index.html', 'create/know-your-worth/index.html', 'plugins/index.html', 'results/index.html', 'operator-layer/index.html']) {
    const blocks = ld(read(p));
    assert.equal(blocks.length, 1, p);
    const canon = read(p).match(/<link rel="canonical" href="([^"]+)">/)[1];
    if (p !== 'baton-rouge/index.html') {
      assert.equal(blocks[0].url, canon, `${p}: url = canonical`);
      assert.equal(blocks[0].description, read(p).match(/<meta name="description" content="([^"]*)"/)[1].replace(/&#x27;|&#39;/g, "'"), `${p}: description = meta description`);
      assert.deepEqual(blocks[0].isPartOf, { '@id': 'https://deployaxiom.com/#website' });
    }
  }
});

test('A855: one audience list on home, facts and llms.txt', () => {
  const home = read('index.html'), facts = read('facts/index.html');
  assert.ok(visibleText(home).includes(AUDIENCE), 'home hero');
  assert.ok(visibleText(facts).includes(AUDIENCE), 'facts byline');
  assert.ok(read('llms.txt').includes(AUDIENCE), 'llms.txt');
  for (const p of ['index.html', 'facts/index.html']) {
    const biz = ld(read(p))[0]['@graph'].find(n => n['@id'] === 'https://deployaxiom.com/#business');
    assert.ok(biz.description.includes(AUDIENCE), `${p}: #business description`);
  }
  assert.ok(!/coaches and founders/.test(home + facts), 'no short list left behind');
});

test('A855: founder LinkedIn sameAs on home and facts, and the same service catalog on both', () => {
  const li = 'https://www.linkedin.com/in/percy-keith-2380b1403';
  const graphs = ['index.html', 'facts/index.html'].map(p => ld(read(p))[0]['@graph']);
  for (const g of graphs) assert.ok(g.find(n => n['@id'] === 'https://deployaxiom.com/#founder').sameAs.includes(li));
  const [a, b] = graphs.map(g => g.find(n => n['@id'] === 'https://deployaxiom.com/#business').hasOfferCatalog);
  assert.deepEqual(a, b, 'one catalog');
  assert.equal(a['@type'], 'OfferCatalog');
  const facts = visibleText(read('facts/index.html'));
  for (const offer of a.itemListElement) {
    assert.equal(offer['@type'], 'Offer');
    assert.ok(!('price' in offer) && !('priceSpecification' in offer), 'no prices');
    for (const sentence of offer.itemOffered.description.replace(/^Deploy Axiom builds/, 'It builds').split(/(?<=\.) /)) {
      assert.ok(facts.includes(sentence), `catalog sentence not visible on /facts/: ${sentence}`);
    }
  }
});

test('A855: security testing is scoping calls with the honest status line and no overclaim', () => {
  const facts = read('facts/index.html');
  const sec = facts.match(/<h2 id="security">[\s\S]*?(?=<h2)/)[0];
  const text = visibleText(sec);
  assert.ok(text.includes('scoping call'));
  assert.ok(text.includes(STATUS));
  assert.ok(read('llms.txt').includes(STATUS));
  assert.ok(text.includes("We don't call anything secure, certified or compliant."));
  // A1222: 'coverage' is allowed only inside the status line's "inconclusive under our coverage rule".
  assert.doesNotMatch(text.replace(STATUS, ''), /\d+\s?%|pass rate|coverage|Anthropic|guarantee|\$\s?\d/i, 'no rate, coverage, vendor or price claim');
  assert.ok(sec.includes('href="/proof/#results"'), 'links the proof table');
});

test('A855: llms.txt lists /results/', () => {
  assert.ok(read('llms.txt').includes('- [Results](https://deployaxiom.com/results/): '));
});
