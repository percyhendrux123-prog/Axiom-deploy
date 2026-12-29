// Finds every line on the site that says we protect, hold, block, keep private or write something down.
// tests/claims.test.mjs checks each one against tests/fixtures/protection-claims.json, so a new claim fails until
// someone names what is behind it. It matches wording, not meaning: a claim that uses none of these words gets past.
//   node scripts/claims.mjs            list the lines that are not in the register
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
export const REGISTER = 'tests/fixtures/protection-claims.json';

// Folders in the repo that are never published.
const NOT_SITE = /^(?:\.|node_modules\/|dist\/|qa\/|docs\/|tests\/|scripts\/|release-packets\/|src\/|netlify\/)/;
export const pages = () => readdirSync(root, { recursive: true }).map(String).filter((path) => !NOT_SITE.test(path) && (path.endsWith('.html') || path === 'llms.txt' || path === 'assets/notes/one-front-door-v2.js')).sort();

const YES = '(?:you|your|the owner|the founder|a person|a yes|my yes|Percy)';
export const CLAIM = new RegExp([
  String.raw`\b(?:protect\w*|encrypt\w*|sandbox\w*|allowlist|least-privilege|confidential\w*|secur(?:e|ely|ed)|safeguard\w*|guard(?:s|ed|rails?)?|access controls?|privately|tamper\w*|canary|canaries)\b`,
  String.raw`\b(?:refus(?:e|es|ed|al|als)|block(?:s|ed)?|den(?:y|ies|ied)|default-deny|fails? closed|gates?|gatekeeper|hard stops?|enforce\w*|locked sandbox)\b`,
  String.raw`\b(?:never|not|no|nothing|nowhere|without|isn['’]t|doesn['’]t|don['’]t|can['’]t|cannot)\b[^.]{0,60}\b(?:sent|sends?|sav(?:e|es|ed)|stor(?:e|es|ed)|upload(?:s|ed)?|shared?|sold|sell|track(?:s|ing|ers?)?|cookies?|analytics|acts?|leaves?|go(?:es)? out|train|prints?|forwards?|payment|pay|see|contacted)\b`,
  String.raw`\b(?:never leaves?|stays? on|stays? with|kept private|keep\w* [^.]{0,40}\bprivate|(?:is|are|stays?|remains?) (?:completely |always )?private|only (?:on|in) (?:this|your)|(?:saved?|saves|checked|made|kept) on (?:this|your) (?:device|phone)|on-device|only after you ask|only when you ask)\b`,
  String.raw`\b(?:waits?|held|holds?|stops?|asks?) (?:and waits? )?(?:for|until|before) ${YES}`,
  String.raw`\bneeds? (?:the owner|the gate holder|my|your)['’]?s? yes\b|\bapproved? in advance\b|\breserved to\b|\bhuman approval\b|\bowner['’]s approval\b`,
  String.raw`\b(?:in code|code checks|checks? (?:every|each)|checked (?:before|by code|against)|passes a check|clears consent)\b`,
  String.raw`\b(?:every|each|all|calls?|refusals?)\b[^.]{0,50}\b(?:logged|logs|recorded|written down|saved)\b|\b(?:logs?|records?|writes? down|saves?) (?:every|the|each|all|any)\b|\b(?:cannot|can['’]t|never) \w+ [^.]{0,40}\btwice\b|\bwrit(?:es|ten) down\b|\b(?:keep|keeps|kept|leaves?) (?:a |an |the |every |full |written |complete )*(?:records?|logs?|copy|trail)\b|\bwithout (?:your|my|the owner['’]s) (?:yes|ok|approval|permission)\b|\basks? (?:you )?first\b`,
  String.raw`\bSTOP\b|\bopt-outs?\b|\bquiet[- ]hours?\b`,
  String.raw`\b(?:train|trained|training) (?:on|their|AI|any|models)\b|\bsay about training\b|\bdelete (?:it|yours|your)\b|\bshows an edit\b`,
].join('|'), 'i');

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', middot: '·', darr: '↓', uarr: '↑', rarr: '→', mdash: '—', ndash: '–', copy: '©', trade: '™', times: '×', hellip: '…' };
const decode = (text) => text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : NAMED[name] ?? all);
const strings = (value) => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

function blocks(path, source) {
  if (path.endsWith('.txt')) return source.split('\n');
  if (path.endsWith('.js')) return [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/\\u([\da-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))));
  const found = [];
  for (const [, json] of source.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) found.push(...strings(JSON.parse(json)));
  const body = source.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  for (const [, a, b] of body.matchAll(/\b(?:content|alt|aria-label|title|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) found.push(a ?? b);
  // A bold label followed straight away by its text is two pieces, not one word.
  found.push(...body.replace(/<\/(?:b|strong|span)>(?=<(?:b|strong|span|em)\b)/gi, '$&\n').replace(/<(?=\/?(?:p|li|ul|ol|h\d|div|section|figcaption|figure|dt|dd|td|th|tr|br|button|summary|label|main|header|footer|nav|title|option)\b)/gi, '\n<').replace(/<[^>]+>/g, (tag) => /^<\/?(?:a|b|strong|span|i|code|time|em|small)\b/i.test(tag) ? '' : ' ').split('\n'));
  return found.map(decode);
}

export function claims(path, source = read(path)) {
  const found = new Set();
  for (const block of blocks(path, source)) {
    for (const line of block.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["”’)]?)\s+(?=["“(]?[A-Z0-9])/)) if (line.includes(' ') && CLAIM.test(line)) found.add(line);
  }
  return [...found];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const register = existsSync(new URL(REGISTER, root)) ? JSON.parse(read(REGISTER)).pages : {};
  for (const path of pages()) for (const line of claims(path)) if (!register[path]?.[line]) console.log(`${path}\t${line}`);
}
