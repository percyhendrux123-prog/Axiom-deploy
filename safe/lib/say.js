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

// Enough letters these English rules can read. Without them, "nothing found" would mean nothing.
export function readable(text) {
  const letters = String(text ?? '').normalize('NFKC').match(/\p{L}/gu) ?? [];
  const latin = letters.filter((letter) => /\p{Script=Latin}/u.test(letter)).length;
  return latin > 0 && latin * 2 >= letters.length;
}
