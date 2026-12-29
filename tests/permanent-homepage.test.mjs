import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), 'utf8');
const homepage = read('index.html');
const stylesheet = () => read('assets/firm.css');
const homeStylesheet = () => read('assets/axioma/axioma.css');
const script = () => read('assets/site.js');
const archivePath = 'archive/two-business-evaluation-2026-09/index.html';
const prohibitedRootMarkers = [
  'TWO EVALUATIONS OPEN',
  'Submit one-lane application',
  'data-netlify',
  'netlify-honeypot',
  'two-business-evaluation/apply',
  'Applications close',
  'two-lanes-motion.mp4',
  'fonts.googleapis.com',
  'command@deployaxiom.com',
];

test('firm typography uses the self-hosted Cinzel brand face and keeps the live sales line', () => {
  const css = stylesheet();
  assert.match(css, /@font-face\{font-family:'Cinzel';src:url\('\/assets\/fonts\/Cinzel\.ttf'\)/);
  assert.ok(existsSync(join(root, 'assets/fonts/Cinzel.ttf')));
  assert.ok(existsSync(join(root, 'assets/fonts/OFL.txt')), 'OFL license must ship beside the font');
  assert.ok(!css.includes('fonts.googleapis.com'));
  assert.ok(!/gradient|#2f6b4f|ui-rounded/i.test(css), 'no gradients, retired green, or rounded fonts');
  assert.ok(read('netlify.toml').includes('cp -R assets/fonts assets/notes dist/assets/'));
  assert.ok(!/tel:|635-?8671/.test(homepage), 'sales line number is retired (2026-11-14)');
  assert.ok(homepage.includes('https://calendar.app.google/rD42RF3YVLaRV52J6'), 'booking page link must be present');
  assert.ok(!/style="/.test(homepage), 'CSP forbids inline styles');
});

test('homepage terminal design self-hosts its type with licenses and keeps signals out of decoration', () => {
  const css = homeStylesheet();
  for (const font of ['ibm-plex-mono-latin-400-normal.woff2', 'geist-latin-wght-normal.woff2', 'cormorant-garamond-latin-500-italic.woff2']) {
    assert.ok(css.includes(`/assets/axioma/fonts/${font}`), font);
    assert.ok(existsSync(join(root, 'assets/axioma/fonts', font)), font);
  }
  for (const license of ['LICENSE-IBM-Plex-Mono.txt', 'LICENSE-Geist.txt', 'LICENSE-Cormorant-Garamond.txt']) assert.ok(existsSync(join(root, 'assets/axioma/fonts', license)), license);
  assert.ok(existsSync(join(root, 'assets/axioma/LICENSE-Pretext.txt')), 'Pretext MIT license ships beside the bundle');
  assert.ok(!/fonts\.googleapis|@import url\(http|gradient/i.test(css), 'no remote fonts or gradients');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.ok(css.includes('overscroll-behavior-y:none'), 'no blank bounce past the footer');
  assert.ok(read('netlify.toml').includes('cp -R assets/axioma dist/assets/axioma'));
});

test('homepage states the headline, engagements, method, limits, notes and contact', () => {
  for (const marker of [
    'Nothing in your business waits on you to remember it.',
    'anything that commits the business waits for you.',
    'mailto:percy@deployaxiom.com',
    'Work', 'Clients are described rather than named',
    'Intake', 'Context', 'Preparation', 'Decision', 'Record',
    'waits for the owner', 'Limits of authority', 'A draft is never an approval.',
    '/notes/one-front-door-v2/',
  ]) assert.ok(homepage.includes(marker), `missing homepage marker: ${marker}`);
  for (const retiredLead of [/missed calls/i, /web leads/i, /answer your phones?/i]) {
    assert.ok(!retiredLead.test(homepage.replace(/<[^>]+>/g, ' ')), `retired lead language: ${retiredLead}`);
  }
  assert.ok(!/<video\b/i.test(homepage), 'homepage must not load autoplay video');
  // A384: the brief form is the one Netlify form allowed on the homepage; the closed campaign's markers stay banned everywhere else.
  const withoutBriefForm = homepage.replace(/<form[^>]*id="brief-form"[\s\S]*?<\/form>/, '');
  for (const marker of prohibitedRootMarkers) assert.ok(!withoutBriefForm.includes(marker), `stale root marker: ${marker}`);
});

test('homepage links the operator layer from the work section and footer', () => {
  // A413 deliberately moves the catalog to /plugins/; the operator-layer link now sits in Work, beside the plugin link.
  const work = homepage.match(/<section[^>]*id="work"[\s\S]*?<\/section>/)?.[0] ?? '';
  const footer = homepage.match(/<ul class="footer-links">[\s\S]*?<\/ul>/)?.[0] ?? '';
  assert.match(work, /href="\/operator-layer\/">[^<]+<\/a>/, 'visible in-page link near the plugins');
  assert.ok(footer.includes('href="/operator-layer/">Operator layer</a>'), 'plain footer label');
  assert.ok(existsSync(join(root, 'operator-layer/index.html')), 'link target ships');
});

test('note 01 is published as a static page with its diagram', () => {
  const note = read('notes/one-front-door/index.html');
  for (const marker of ['One Front Door', '/assets/notes/one-front-door.svg', 'rel="canonical"']) assert.ok(note.includes(marker), `missing note marker: ${marker}`);
  assert.ok(existsSync(join(root, 'assets/notes/one-front-door.svg')));
  assert.ok(!/style="/.test(note), 'CSP forbids inline styles');
});

test('homepage copy avoids retired internal language', () => {
  const visible = homepage.replace(/<[^>]+>/g, ' ');
  for (const retired of [/operational agents?/i, /operating lanes?/i, /\bone lane\b/i, /\bdeployments?\b/i, /sell automation/i, /One agent\. One lane\./i, /\bOPERATE\b/, /contact lane/i]) {
    assert.ok(!retired.test(visible), `retired public phrase found: ${retired}`);
  }
});

test('homepage brief form posts to Netlify Forms with a honeypot, the agreed fields and no client-side transmission', () => {
  const form = homepage.match(/<form[^>]*id="brief-form"[\s\S]*?<\/form>/)?.[0] ?? '';
  assert.ok(form, 'brief form missing');
  for (const marker of [
    'name="axiom-brief"', 'method="POST"', 'action="/brief/received/"', 'data-netlify="true"', 'netlify-honeypot="bot-field"',
    '<input type="hidden" name="form-name" value="axiom-brief">', 'name="bot-field"',
    'name="name"', 'name="business"', 'name="team-size"', 'name="reply-to"', 'name="eating-the-week"', 'name="current-help"',
    'Do not include passwords, API keys, private records, or other secrets.', 'Send the brief',
  ]) assert.ok(form.includes(marker), `missing brief form marker: ${marker}`);
  // A413 deliberately makes "what helps with it today" optional (it asked about AI spend before fit); five answers stay required.
  assert.equal((form.match(/\brequired\b/g) || []).length, 5, 'five required answers');
  assert.match(homepage, /<details id="brief-composer" open>/, 'ships open so a no-JS #contact link lands on the form (A413)');
  assert.ok(!form.includes('mailto:'), 'the brief form never routes to an inbox');
  const contact = homepage.match(/<section[^>]*id="contact"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(!contact.includes('mailto:'), 'contact section has no mailto');
  const founder = homepage.match(/<section[^>]*id="founder"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(founder.includes('href="#contact">send a brief</a>'), 'founder points to the brief');
  assert.ok(!founder.includes('mailto:'), 'founder line no longer leads with the mailbox');
  for (const marker of ['FormData', "addEventListener('submit'", 'fetch(', 'XMLHttpRequest', 'sendBeacon', 'localStorage', 'sessionStorage', 'document.cookie']) {
    assert.ok(!script().includes(marker), `site script must not transmit or persist: ${marker}`);
  }
  const received = read('brief/received/index.html');
  assert.ok(received.includes('noindex'), 'confirmation page stays out of search');
  assert.ok(received.includes('Your brief is in.'));
  assert.ok(read('netlify.toml').includes('&& cp -R brief dist/brief'), 'confirmation page ships');
  assert.ok(!read('sitemap.xml').includes('/brief/'), 'confirmation page stays off the sitemap');
});

test('archive is closed, indexed away, and preserves historical route context without an enabled application', () => {
  assert.ok(existsSync(join(root, archivePath)), 'archive page missing');
  const archive = read(archivePath);
  for (const marker of ['CLOSED', 'noindex,follow', 'Back to Deploy Axiom', 'Historical campaign archive']) {
    assert.ok(archive.includes(marker), `missing archive marker: ${marker}`);
  }
  for (const marker of ['data-netlify', 'netlify-honeypot', '<form', 'Submit one-lane application', 'TWO EVALUATIONS OPEN']) {
    assert.ok(!archive.includes(marker), `archive presents an enabled campaign marker: ${marker}`);
  }
});

test('metadata and static assets are local, canonical, and shareable', () => {
  for (const marker of [
    '<link rel="canonical" href="https://deployaxiom.com/">',
    'property="og:title"', 'property="og:description"', 'property="og:image" content="https://deployaxiom.com/assets/og.png"',
    'name="twitter:card"', 'name="twitter:image" content="https://deployaxiom.com/assets/og.png"', 'property="og:image:alt" content="Deploy Axiom: the triangle mark above the command $ python deploy.py axiom"', 'name="twitter:image:alt" content="Deploy Axiom: the triangle mark above the command $ python deploy.py axiom"', 'name="theme-color" content="#121316"', 'rel="icon" href="/assets/avatar.svg"',
  ]) assert.ok(homepage.includes(marker), `missing metadata marker: ${marker}`);
  for (const asset of ['assets/avatar.svg', 'assets/og.png', 'assets/axiom-og.png', 'assets/wordmark-ink.svg', 'assets/wordmark-stone.svg']) {
    const fullPath = join(root, asset);
    assert.ok(existsSync(fullPath), `missing asset: ${asset}`);
    assert.ok(statSync(fullPath).size > 0, `empty asset: ${asset}`);
  }
});

test('homepage loads local assets, keeps the brief form, and has a compact mobile header', () => {
  assert.match(homepage, /<link rel="stylesheet" href="\/assets\/axioma\/axioma\.css\?v=\d+">/);
  assert.match(homepage, /<script src="\/assets\/site\.js" defer><\/script>/);
  assert.ok(!/<style[ >]/i.test(homepage), 'homepage must not contain inline style');
  assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/i.test(homepage), 'homepage must not contain inline script (JSON-LD data is not script)');
  assert.match(homepage, /<nav aria-label="Main">/);
  assert.ok(homepage.includes('id="brief-form"'), 'brief form is missing');
  assert.ok(homeStylesheet().includes('.bar__nav .nav-hide-sm{display:none}'), 'mobile hides secondary nav links');
  // A409 deliberately gives the phone header to the company name and the booking button; /work and /notes hide on phones.
  // A413 deliberately sets the unseen-triangle mark beside the name, the same header as every inner page.
  assert.match(homepage, /<a class="bar__home" href="\/" aria-label="Deploy Axiom, home"><svg class="bar__mark"[^>]*aria-hidden="true"[^>]*>(?:<path [^>]*\/>){3}<\/svg>Deploy Axiom<sup class="tm">™<\/sup><\/a>/, 'company name in the header');
  assert.ok(!/\.bar__home\{display:none\}/.test(homeStylesheet()), 'company name must not hide on phones');
  assert.ok(homepage.includes('<li class="nav-hide-sm"><a href="#notes">'));
  assert.ok(homepage.includes('<li><a class="nav-cta" href="https://calendar.app.google/rD42RF3YVLaRV52J6">Book a 15-minute call</a></li>'), 'header CTA books the call');
});

test('homepage keeps the hero direct: headline, plain-English line, two actions, no media', () => {
  const hero = homepage.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(hero.includes('Nothing in your business waits on you to remember it.<span class="cursor" aria-hidden="true"></span></h1>'));
  assert.ok(hero.includes('In plain English'));
  // A409: who it's for, founder and place, booking first, brief second, insurance field report linked from the hero.
  // A413 keeps the words and stops "opt-out" and "quiet-hour" breaking at the hyphen.
  // A423 (Percy, 11-14: "no exclusions") deliberately replaces the insurance-and-sales line with examples across fields; the regulated-work clause stays.
  assert.ok(hero.includes('<p class="hero__for">Built for owner-led firms where everything waits on you: insurance agencies, law offices, financial advisors and CPAs, real estate teams, medical and dental practices, coaches and fitness studios, and founders\u2019 offices. In regulated work, every text clears consent, <span class="nowrap">opt-out</span> and <span class="nowrap">quiet-hour</span> rules before it goes.</p>'));
  // A855 deliberately aligns the hero list with the fields row and /facts/ (one audience list: fitness studios added).
  // A423: one "Who it's for" card per field, before Limits; only the insurance card links to proof.
  const fields = homepage.match(/<section[^>]*id="fields"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(homepage.indexOf('id="replay"') < homepage.indexOf('id="fields"') && homepage.indexOf('id="fields"') < homepage.indexOf('id="limits"'));
  assert.equal((fields.match(/class="limit"/g) ?? []).length, 7, 'seven field cards');
  assert.equal((fields.match(/<a /g) ?? []).length, 1, 'one proof link');
  assert.ok(fields.includes('href="/field-reports/insurance-client-care/"'));
  assert.doesNotMatch(fields, /HIPAA|leads?\b|missed call|operational agent|deployment|\$\d/i);
  assert.ok(hero.includes('<a class="button" href="https://calendar.app.google/rD42RF3YVLaRV52J6">Book a 15-minute call</a>'));
  assert.ok(hero.includes('<a class="button ghost" href="#contact">Write a short brief</a>'));
  assert.ok(hero.includes('</h1>\n<p class="hero__by">Deploy Axiom builds AI agents. <a href="#founder">P. K. Stewart</a>, founder · <span class="nowrap">Baton Rouge, Louisiana</span></p>'), 'what the page is, founder and place directly under the headline (A418: AI-search snippets read the H1 and the text right after it; A413: the name links to the founder section; the place never splits at 320px)');
  assert.ok(hero.includes('href="/field-reports/insurance-client-care/">Read the insurance field report</a>'));
  // A413 (Percy, 11-14): HIPAA may appear only in the one sentence that says compliance stays with the client.
  const HIPAA_LINE = "We work in fields where HIPAA applies. Your compliance stays with you and your systems; if you need help there, we'll point you to people who specialize in it.";
  for (const path of ['index.html', 'terms/index.html']) assert.equal(read(path).split(HIPAA_LINE).length - 1, 1, `${path}: the HIPAA line, once`);
  for (const path of ['index.html', 'terms/index.html', 'privacy/index.html', 'baton-rouge/index.html', 'field-reports/insurance-client-care/index.html', 'operator-layer/index.html', 'plugins/index.html']) {
    const rest = read(path).split(HIPAA_LINE).join('');
    assert.ok(!/HIPAA|TCPA|compliant|certified/i.test(rest), `${path}: no other regulation or compliance claim`);
  }
  assert.ok(!/<video|<img/i.test(hero), 'no media in the hero');
  assert.match(homeStylesheet(), /@media \(prefers-reduced-motion:reduce\)/);
});

test('all public pages avoid inline code and use local stylesheets', () => {
  for (const [path, css] of [['index.html', 'axioma/axioma'], ['notes/one-front-door/index.html', 'firm'], ['success.html', 'firm'], [archivePath, 'site']]) {
    const page = read(path);
    assert.match(page, new RegExp(`<link rel="stylesheet" href="/?assets/${css}\\.css(?:\\?v=[a-z0-9]+)?">`));
    assert.ok(!/<style[ >]/i.test(page), `${path} must not contain inline style`);
    assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/i.test(page), `${path} must not contain inline script`);
  }
});

test('historical success route is closed and does not imply an active submission', () => {
  const success = read('success.html');
  assert.ok(success.includes('name="robots" content="noindex,follow"'));
  assert.ok(success.includes('sponsored evaluation campaign is closed'));
  assert.ok(success.includes('href="/"'));
  assert.ok(!success.includes('Your lane is in review.'));
});

test('build copies permanent routes and assets while preserving discoverable functions and webhook source', () => {
  const config = read('netlify.toml');
  for (const marker of ['cp -R archive dist/archive', 'cp assets/favicon.svg assets/axiom-og.png assets/site.css assets/site.js dist/assets/', 'directory = "netlify/functions"', 'Content-Security-Policy', 'Strict-Transport-Security']) {
    assert.ok(config.includes(marker), `missing build/security marker: ${marker}`);
  }
  assert.ok(!config.includes("script-src 'self' 'unsafe-inline'"), 'CSP permits inline scripts');
  assert.ok(!config.includes("style-src 'self' 'unsafe-inline'"), 'CSP permits inline styles');
  assert.ok(config.includes('max-age=31536000; includeSubDomains'), 'HSTS policy missing');
  assert.ok(!config.includes('cp -R assets/.'), 'legacy motion must not be copied into permanent homepage payload');
  const webhook = read('netlify/functions/meta-webhook.mjs');
  assert.ok(webhook.includes('verifyMetaSignature'), 'signed Meta webhook source missing');
  assert.ok(existsSync(join(root, 'netlify/functions/application-submit.mjs')), 'historical application route source missing');
});

test('robots and sitemap represent the permanent public surface, not the closed campaign', () => {
  const robots = read('robots.txt');
  const sitemap = read('sitemap.xml');
  assert.ok(robots.includes('Sitemap: https://deployaxiom.com/sitemap.xml'));
  assert.ok(sitemap.includes('<loc>https://deployaxiom.com/</loc>'));
  assert.ok(!sitemap.includes('two-business-evaluation'));
});


test('product context declares web platform and preserves static conversion constraints', () => {
  const product = read('PRODUCT.md');
  assert.match(product, /## Platform\n\nweb\n/);
  assert.match(product, /## Capabilities and Constraints[\s\S]*No hosted form, database, analytics requirement, metered service, or external font dependency is required for the public conversion path\./);
});

test('notes index lists every published note and is linked from the homepage', () => {
  const idx = read('notes/index.html');
  const notes = readdirSync(join(root, 'notes')).filter((d) => statSync(join(root, 'notes', d)).isDirectory());
  assert.ok(notes.length >= 6);
  for (const d of notes) assert.ok(idx.includes(`href="/notes/${d}/"`), `notes index missing ${d}`);
  assert.match(idx, /<link rel="canonical" href="https:\/\/deployaxiom.com\/notes\/">/);
  assert.ok(homepage.includes('href="/notes/">Notes</a>'), 'footer Notes link points to the index');
  assert.ok(homepage.includes('href="/notes/">All notes</a>'));
  assert.ok(read('sitemap.xml').includes('https://deployaxiom.com/notes/</loc>'));
});

test('inner pages wear the night shell after the letterhead stylesheet, without copy changes', () => {
  const pages = ['notes/index.html', 'field-reports/insurance-client-care/index.html', 'privacy/index.html', 'terms/index.html', 'baton-rouge/index.html', 'success.html',
    ...readdirSync(join(root, 'notes')).filter((d) => statSync(join(root, 'notes', d)).isDirectory()).map((d) => `notes/${d}/index.html`)];
  for (const path of pages) {
    const page = read(path);
    const firm = page.indexOf('/assets/firm.css?v=8');
    const shell = page.indexOf('/assets/axioma/pages.css?v=');
    assert.ok(firm > 0 && shell > firm, `${path}: pages.css must follow firm.css`);
  }
  assert.ok(!read(archivePath).includes('axioma/pages.css'), 'closed archive stays on its own small stylesheet (ink ground since A1392)');
  assert.ok(existsSync(join(root, 'assets/axioma/pages.css')));
});
