// Every result a tool shows comes from the closed list in RULES.json, through here.
// Anything not on the list reads "Couldn't check this."
import { RESULTS } from './closed-list.js';

export function say(tool, id, values = {}) {
  const list = RESULTS[tool] ?? {};
  const known = Object.hasOwn(list, id);
  const { tone, says, note = '' } = known ? list[id] : (list.unknown ?? { tone: 'caution', says: "Couldn't check this." });
  const text = says.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
  return { id: known ? id : 'unknown', tone, text, note };
}

// Can these English rules read this at all? Every line with letters must be mostly Latin letters, and at
// least one line must have some. Without that, "nothing found" would mean nothing.
export function readable(text) {
  let any = false;
  for (const line of String(text ?? '').normalize('NFKC').split(/[\n\r\u2028\u2029]+/)) {
    const letters = line.match(/\p{L}/gu) ?? [];
    if (!letters.length) continue;
    any = true;
    if (letters.filter((letter) => /\p{Script=Latin}/u.test(letter)).length * 2 < letters.length) return false;
  }
  return any;
}
