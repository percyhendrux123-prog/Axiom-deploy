// The ground rule, in code: tan, cream or stone is never a ground on this site (DESIGN.md).
// Shared by tests/no-tan.test.mjs, tests/browser/no-tan.test.mjs and scripts/measure-pictures.mjs.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const LIMIT = 0.12; // share of a picture that may be light. Stone text and lines stay well under it.
// The mark itself: three stone discs on ink. Its discs are the picture, so it gets its own limit.
export const MARK = { limit: 0.15, files: ['assets/apple-touch-icon.png', 'safe/assets/icon-180.png', 'safe/assets/icon-192.png', 'safe/assets/icon-512.png'] };
export const limitFor = (path) => (MARK.files.includes(path) ? MARK.limit : LIMIT);
// Any light neutral or warm colour: paper, cream, stone, white.
export const isLight = ([r, g, b]) => Math.min(r, g, b) >= 190 && r >= b - 6;

const SKIP = new Set(['node_modules', 'dist', '.git', '.netlify', 'qa', 'release-packets', 'docs', 'tests', 'fonts']);
export function files(root, ext) {
  const out = [];
  (function walk(dir) {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.isDirectory()) { if (!SKIP.has(f.name)) walk(join(dir, f.name)); } else if (ext.test(f.name)) out.push(relative(root, join(dir, f.name)));
    }
  })(root);
  return out.sort();
}
export const pictures = (root) => files(root, /\.(png|jpe?g|webp|gif|avif)$/i);
export const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

export function colour(text) {
  const s = text.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
    if (h.length === 8 && parseInt(h.slice(6), 16) < 128) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const n = m[1].split(/[\s,/]+/).filter(Boolean).map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : +v));
    return n[3] !== undefined && n[3] < 0.5 ? null : n.slice(0, 3);
  }
  return { white: [255, 255, 255], ivory: [255, 255, 240], beige: [245, 245, 220], linen: [250, 240, 230], cornsilk: [255, 248, 220], snow: [255, 250, 250], seashell: [255, 245, 238], oldlace: [253, 245, 230], floralwhite: [255, 250, 240], antiquewhite: [250, 235, 215], whitesmoke: [245, 245, 245], wheat: [245, 222, 179], bisque: [255, 228, 196], papayawhip: [255, 239, 213], blanchedalmond: [255, 235, 205] }[s] ?? null;
}
// Small things that may be filled with stone on ink: buttons and controls, their pressed states, and small marks.
const CONTROL = /button|\.btn|-btn$|nav-cta|\.skip|:hover|:active|:checked|aria-pressed|aria-selected|::|\.por-(go|again)$|-fill$|\.cursor$|\.explained-mark$|\.next$|\.call$/i;

export function lightGrounds(css, shared = '') {
  // Paper is white when a page is printed, so print rules are left out.
  const clean = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media print\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const text = clean(css);
  const vars = {};
  for (const [, k, v] of (clean(shared) + text).matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) (vars[k] ??= new Set()).add(v.trim());
  const expand = (v, depth = 0) => {
    const m = v.match(/var\((--[\w-]+)(?:,([^()]*))?\)/);
    if (!m || depth > 5) return [v];
    return [...(vars[m[1]] ?? [m[2] ?? ''])].flatMap((x) => expand(v.replace(m[0], x), depth + 1));
  };
  const hits = [];
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const grounds = selector.split(',').filter((s) => !CONTROL.test(s.trim()));
    if (!grounds.length || /background-clip\s*:\s*text/.test(body)) continue; // light clipped to letters is text
    for (const [, value] of body.matchAll(/(?<![\w-])background(?:-color|-image)?\s*:\s*([^;}]+)/g)) {
      for (const v of expand(value)) for (const [part] of v.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b[a-z]+\b/gi)) {
        const c = colour(part);
        if (c && isLight(c)) hits.push(`${grounds[0].trim()} { background: ${value.trim()} } (${part})`);
      }
    }
  }
  return [...new Set(hits)];
}

// A shape that covers a quarter of the drawing and is light is a ground.
export function lightSvg(svg) {
  const box = svg.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number);
  if (!box) return [];
  return [...svg.matchAll(/<rect\b[^>]*>/g)].map((m) => m[0]).filter((r) => {
    const n = (k, full) => { const v = r.match(new RegExp(`\\s${k}="([^"]+)"`))?.[1] ?? '0'; return v.endsWith('%') ? parseFloat(v) / 100 * full : +v; };
    const c = colour(r.match(/\sfill="([^"]+)"/)?.[1] ?? '');
    return c && isLight(c) && n('width', box[2]) * n('height', box[3]) > box[2] * box[3] / 4;
  });
}
