// The ground rule, in code: tan, cream, stone or white is never a ground on this site (DESIGN.md).
// Shared by tests/no-tan.test.mjs, tests/browser/no-tan.test.mjs and scripts/measure-pictures.mjs.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// Paper, cream, stone, white, tan and brass: neutral or warm, and not dark. Strong colours are Axioma's signals.
export const isLight = ([r, g, b], from = 0.55) => {
  const max = Math.max(r, g, b);
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255 >= from && r >= b - 6 && (max - Math.min(r, g, b)) / max <= 0.5;
};
export const GROUND = 0.4; // a ground must be darker than this; a pixel in a picture counts as light from 0.55

// In a picture, brass and dark tan count too; a plain grey of the same depth is the soft edge of a line or letter.
export const isPaper = (c) => isLight(c) || (isLight(c, GROUND) && (c[0] - c[2]) / c[0] >= 0.25);

// Pictures: how much is light at all, and how much is solid light area (paper, a panel, a strip).
// Text, lines and engraving pass. The mark is three solid stone discs on ink, so its files have their own limit.
export const LIMIT = { light: 0.3, solid: 0.04 };
const MARK = { light: 0.36, solid: 0.3 };
const MARKS = /^(assets\/(apple-touch-icon\.png|avatar\.svg|favicon\.svg)|safe\/assets\/(icon-\d+\.png|mark\.svg))$/;
// Photographs of people, each looked at by hand. A new photo has to be added here by name.
const PHOTOS = new Set(['assets/founder.jpg', 'assets/two-lanes-poster.jpg']);
export const limitFor = (path) => (PHOTOS.has(path) ? { light: 0.4, solid: 0.2 } : MARKS.test(path) ? MARK : LIMIT);
export const tooLight = (path, m) => m.moving || m.light > limitFor(path).light || m.solid > limitFor(path).solid;
export const say = (path, m) => `${path}: ${m.moving ? 'moves, so one frame is not enough; use a still' : `${Math.round(m.light * 100)}% light, ${Math.round(m.solid * 100)}% in solid areas`}`;

const SKIP = new Set(['node_modules', 'dist', '.git', '.netlify', 'qa', 'release-packets', 'docs', 'tests', 'scripts']); // top level only: none is published
export function files(root, ext) {
  const out = [];
  (function walk(dir, top) {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.isDirectory()) { if (!(top && SKIP.has(f.name))) walk(join(dir, f.name), false); } else if (ext.test(f.name)) out.push(relative(root, join(dir, f.name)));
    }
  })(root, true);
  return out.sort();
}
export const pictures = (root) => files(root, /\.(png|jpe?g|webp|gif|avif|svg)$/i);
export const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

// Every link-preview address on a page, however the tag is written.
export function previews(html) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].map(([t]) => {
    const get = (k) => t.match(new RegExp(`\\s${k}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'))?.slice(2).find((v) => v !== undefined) ?? '';
    return /^(og:image(:url|:secure_url)?|twitter:image(:src)?)$/i.test(get('property') || get('name')) ? get('content') : null;
  }).filter((v) => v !== null);
}

const NAMES = { white: [255, 255, 255], tan: [210, 180, 140], ivory: [255, 255, 240], beige: [245, 245, 220], linen: [250, 240, 230], cornsilk: [255, 248, 220], snow: [255, 250, 250], seashell: [255, 245, 238], oldlace: [253, 245, 230], floralwhite: [255, 250, 240], antiquewhite: [250, 235, 215], whitesmoke: [245, 245, 245], wheat: [245, 222, 179], bisque: [255, 228, 196], papayawhip: [255, 239, 213], blanchedalmond: [255, 235, 205], moccasin: [255, 228, 181], navajowhite: [255, 222, 173], burlywood: [222, 184, 135], khaki: [240, 230, 140], palegoldenrod: [238, 232, 170], lemonchiffon: [255, 250, 205], lightyellow: [255, 255, 224], gainsboro: [220, 220, 220], lightgray: [211, 211, 211], lightgrey: [211, 211, 211], silver: [192, 192, 192], mistyrose: [255, 228, 225], honeydew: [240, 255, 240], mintcream: [245, 255, 250], ghostwhite: [248, 248, 255] };
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\((?:[^()]|\([^()]*\))*\)|\b[a-z]+\b/gi;
// Red, green, blue; null when see-through or not a colour. A form it can't work out counts as white, so it gets looked at.
export function colour(text) {
  const s = text.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return h.length === 8 && parseInt(h.slice(6), 16) < 128 ? null : [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  m = s.match(/^([a-z-]+)\((.*)\)$/s);
  if (!m) return NAMES[s] ?? null;
  const parts = m[2].split(/[\s,/]+/).filter(Boolean);
  const num = (v, full) => (v?.endsWith('%') ? parseFloat(v) / 100 * full : parseFloat(v));
  const alpha = (v) => v !== undefined && num(v, 1) < 0.5;
  if (/^rgba?$/.test(m[1])) return alpha(parts[3]) ? null : parts.slice(0, 3).map((v) => num(v, 255));
  if (/^hsla?$/.test(m[1])) {
    if (alpha(parts[3])) return null;
    const h = parseFloat(parts[0]), sat = parseFloat(parts[1]) / 100, l = parseFloat(parts[2]) / 100, a = sat * Math.min(l, 1 - l);
    return [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
  }
  if (/^(ok)?(lab|lch)$/.test(m[1])) { const l = num(parts[0], m[1].startsWith('ok') ? 1 : 100) / (m[1].startsWith('ok') ? 1 : 100); return alpha(parts[3]) ? null : [255 * l, 255 * l, 255 * l]; }
  if (m[1] === 'color') return alpha(parts[4]) ? null : parts.slice(1, 4).map((v) => num(v, 1) * 255);
  return [255, 255, 255];
}

// Small things that may be filled with stone on ink, by exact name: buttons, the play marks, answer bars,
// the cursor, two hairlines.
const CONTROL = /(^|[\s>+~])(button|summary)(?![\w-])|\.(button|btn|ol-button|nav-cta|contact-call|skip|player-btn|explained-mark|por-go|por-again|por-fill|rdy-fill|cursor|call|closing-number|player-fill|skip-inline|life-divider|life-rule)(?![\w-])|\[aria-(pressed|selected)=|:checked|::(selection|before|after|-webkit-slider|-moz-range)/;
const control = (selector) => CONTROL.test(selector.trim().split(/\s+(?![^(]*\))/).at(-1).replace(/^/, ' '));

// Rules with their own declarations, through any nesting. Print rules are left out: paper is white.
function rules(css) {
  const out = [], stack = [{ sel: '', text: '' }];
  for (const piece of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, 'none').match(/[^{};]+|[{};]/g) ?? []) {
    const top = stack.at(-1);
    if (piece === '{') { const sel = top.text.trim(); top.text = ''; stack.push({ sel, text: '', body: '', print: top.print || /^@media[^,]*\bprint\b/.test(sel), parent: top }); }
    else if (piece === '}') { if (stack.length < 2) continue; top.body += top.text; stack.pop(); if (!top.print) out.push(top); }
    else if (piece === ';') { top.body = (top.body ?? '') + top.text + ';'; top.text = ''; }
    else top.text += piece;
  }
  return out.map(({ sel, body, parent }) => { while (/^@/.test(sel) && parent?.sel) { sel = parent.sel; parent = parent.parent; } return { sel, body: body ?? '' }; });
}
const VAR = /(--[\w-]+)\s*:\s*([^;]+)/g;

export function lightGrounds(css, shared = '') {
  const own = rules(css), vars = {};
  for (const { body } of [...rules(shared), ...own]) for (const [, k, v] of body.matchAll(VAR)) (vars[k] ??= new Set()).add(v.trim());
  const hits = [];
  for (const { sel, body } of own) {
    const grounds = sel.split(',').filter((s) => s.trim() && !control(s));
    if (!grounds.length || /background-clip\s*:\s*text/.test(body)) continue; // light clipped to letters is text
    const local = Object.fromEntries([...body.matchAll(VAR)].map(([, k, v]) => [k, [v.trim()]]));
    const expand = (v, depth = 0) => {
      const m = v.match(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/);
      if (!m || depth > 5) return [v];
      return [...(local[m[1]] ?? vars[m[1]] ?? [m[2] ?? ''])].flatMap((x) => expand(v.replace(m[0], x), depth + 1));
    };
    for (const [, value] of body.matchAll(/(?<![\w-])background(?:-color|-image)?\s*:\s*([^;]+)/g)) {
      for (const v of expand(value)) for (const [part] of v.matchAll(COLOUR)) {
        const c = colour(part);
        if (c && isLight(c, GROUND)) hits.push(`${grounds[0].trim()} { background: ${value.trim()} } (${part})`);
      }
    }
  }
  return [...new Set(hits)];
}
