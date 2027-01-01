import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const home = read('index.html');
const diagram = home.match(/<section class="section wrap system"[\s\S]*?<\/section>/)?.[0] || '';

test('A295 adds an explainer map after the untouched gate, with five gates on their edges', () => {
  assert.ok(diagram, 'the interactive diagram section exists');
  assert.ok(home.indexOf('class="gate"') < home.indexOf('id="system"'));
  assert.ok(home.indexOf('id="system"') < home.indexOf('id="story"'));
  for (const key of ['owner', 'operator', 'workers', 'axioma', 'gatekeeper', 'standing', 'tripwire', 'handydandy']) {
    assert.ok(diagram.includes(`data-system-node="${key}"`), key);
    assert.ok(diagram.includes(`id="system-${key}-info"`), `${key}: static fallback`);
  }
  for (const label of ['orders', 'evidence', 'refused', 'handoff']) assert.ok(diagram.includes(`>${label}<`));
  assert.match(diagram, /advises; it never blocks/);
  assert.doesNotMatch(diagram, /in the catalog|accepted into|9 of 9|prices|\$\d/i);
});

test('new life accents use the same conductor and stop on visibility changes', () => {
  const home = read('assets/axioma/home.js');
  for (const id of ['diagram-arrival', 'head-arrival', 'rule-breath', 'braille-shimmer', 'link-response']) assert.ok(home.includes(`'${id}'`), id);
  assert.ok(home.includes("addEventListener('visibilitychange'"));
  assert.ok(home.includes('cancelAnimationFrame'));
});

test('A298 updates reference art deliberately while preserving the remaining homepage', () => {
  const original = home.replace(/<script defer src=\"https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\"[^>]*><\/script>\n?/g, '').replace(diagram + '\n\n', '').replace('home.js?v=10', 'home.js?v=4').replace('chain-terminal.js?v=2', 'chain-terminal.js?v=1').replace('<div class="page-texture" aria-hidden="true"><span class="page-texture__tile"></span></div>\n', '');
  const normalized = original.replace(/<link rel="stylesheet"[^>]*>/g, '').replace(/ role="group"/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(createHash('sha256').update(read('assets/axioma/caduceus.js')).digest('hex'), '235810aad7f9594a2e6f1146e17f2e08cd01a5149ad42857de36807985ca36fa');
  // A405 deliberately adds the unseen-triangle mark to the hero and the Euclid I.1 section (#elements) before the unchanged gate.
  // A409 deliberately adds the who-it's-for line, founder line, booking-first CTAs and insurance labels; caduceus untouched.
  // A384 deliberately replaces the contact mailto composer with the brief form and points the founder line at it.
  // 2026-11-14 deliberately retires the sales line number; call CTAs point to the free booking page.
  // A339 deliberately updates ledger numbers/labels/date, founder agent count, title and share image; art stays locked.
  // A414 deliberately adds the ™ notices (header lockup, hero mark), the © Deploy Axiom LLC footer line and the kit link-preview image.
  // A418 deliberately adds the Organization/ProfessionalService/Person JSON-LD graph, the 'Deploy Axiom builds AI agents.' line under the headline and the Facts footer link.
  // A423 also widens the homepage meta, og and twitter descriptions to the same fields.
  // A423 (Percy, 11-14: "no exclusions") deliberately widens the who-it's-for line and JSON-LD description to several fields and adds the #fields row before Limits.
  // 2026-11-22 (Percy: "put the link up") deliberately adds the Paper or running? footer link.
  // A603 (Percy yes 11-23) deliberately rewrites the JSON-LD descriptions, adds slogans and the founder's @officialpercyk sameAs; visible copy unchanged.
  // A719 (Percy conditional go 11-28, AXIOM review passed) deliberately adds the Create footer link; nothing else changes.
  // A771 (Percy's Dec 2 go, ship rule passed) deliberately adds one hidden, nofollow link to /stacks/0 (robots-disallowed security trap); nothing visible changes.
  // A855 (Percy, 12-04: "Deployaxiom hold lifted") deliberately makes one audience list (adds fitness studios to the hero, meta and JSON-LD to match the fields row and /facts/), adds the founder's LinkedIn sameAs and a hasOfferCatalog (client-care agents; agent security testing as scoping calls); caduceus untouched.
  // A912 (Percy, 12-06: "of course they go live at deployaxiom.com/safe/") deliberately adds the Safe tools footer link; nothing else changes.
  // A914 (Percy, 12-06: "yes. you have the go") deliberately adds the How we test footer link; nothing else changes.
  // A927 (Percy, 12-06: the kit's name is "Axiom Safe Tools") deliberately renames the Safe tools footer link to Axiom Safe Tools; nothing else changes.
  // 2026-12-08 (Percy: "team of insurance agents is more accurate") deliberately renames the insurance note and listing labels and neutralizes the pronoun; nothing else changes.
  // A1048 (Percy 12-10: "add to both sites") deliberately adds the text-only line in #contact and the Text footer link (12-11: hold note in the HTML comment updated at publish); nothing else changes.
  // One Front Door v2 (Percy 12-13: "update deployaxiom.com/notes/one-front-door to /one-front-door-v2") deliberately points the Findings note row at /notes/one-front-door-v2/ and retitles it "One Front Door, v2"; nothing else changes.
  // A1179 (Percy 12-15: "it goes on the site") deliberately swaps the Findings Essay row from Weights to "I applied for a job I already have"; nothing else changes.
  // A1181 (Percy 12-16: "your call") deliberately adds the Readiness scorecard footer link after Paper or running?; nothing else changes.
  // A1222 (Percy 12-17, H125 fix card) deliberately updates: owner-yes rule split (per action vs a routine approved by name), H2 status line in JSON-LD, defense-tools roster and Halo in Work, thirteen-plugin link, seventeen-agent roster plus the orchestrator as of Dec 17, ledger refreshed to Dec 17 (1180 / 259 / 166, docs/ledger-count.md), Handydandy line, WebPage/tool nodes in JSON-LD.
  // A1223 (Percy 12-17 resume-lens card) deliberately updates: 16 catalog plugins (20 merged PRs plus three direct commits; review fix 12-17), ledger at the resume v3 cut (1,174 / 259 / 166), Gatekeeper and Standing in Public code, founder jobTitle/description in JSON-LD, catalog line in the Organization description.
  // A1227 (Percy 12-17 ~9:10 PM: "your pick on the name", pick yes) deliberately adds Person alternateName "Percy Keith Stewart" in JSON-LD; nothing else changes.
  // A1235 (Percy 12-18: "ship if it pass", A1234 F2) deliberately removes the internal A1048 HTML comment in #contact and moves JSON-LD dateModified to 2026-12-18; nothing else changes.
  // A1253 (site drift 12-20, card-relay accepted 12-19) deliberately updates: 17 catalog plugins from 21 merged PRs plus three direct commits (as of Dec 20, 2026) in Work and the Organization description, and JSON-LD dateModified to 2026-12-20; nothing else changes.
  // A1350 (site drift 12-28) deliberately updates: 23 merged PRs (as of Dec 28, 2026) in Work and the Organization description, and JSON-LD dateModified to 2026-12-28; nothing else changes.
  // A1392 (Percy 12-28: tan is never a ground) deliberately adds ?v=2 to the Axiom Explained poster, redrawn stone on ink; nothing else changes.
  // A1395 (Percy 12-28: our protection claims must be true) deliberately changes, and nothing else: tripwire "Logs every action an agent was refused" to
  // "Logs the refusals Hermes reports" (also in the refusal-log, tripwire and text versions of the chain); very-scary-canaries to "made by the same code as the real items ... shows an edit when checked against a copy kept elsewhere";
  // the escalation desk's "a gate that fails closed" to "a permission gate"; "it a worker agent's" to "a worker agent's"; and home.css for the footer tap target.
  // A1427 (site drift 2027-01-01) deliberately updates: fifteen AI agents plus the orchestrator (as of Jan 1, 2027; two seats retired) in Work, the founder line and the Organization description, and JSON-LD dateModified to 2027-01-01; nothing else changes.
  assert.equal(createHash('sha256').update(normalized).digest('hex'), 'd4962e4f8f8cdebc9fe45de2efd2a86ab4a4c0760855e1c93cec5d8bf1f2fefc');
});
