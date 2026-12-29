// Pause card data: plain helpers, testable in Node.
export const KEY = 'axiom.pausecard';
export const LIMITS = { word: 80, name: 40, number: 30, rows: 12 };

export function emptyCard() {
  return { word: '', numbers: [{ name: '', number: '' }, { name: '', number: '' }, { name: '', number: '' }] };
}

// Trim, drop empty rows, cap sizes. Returns a new object.
export function cleanCard(card) {
  const c = card || {};
  const word = String(c.word || '').trim().slice(0, LIMITS.word);
  const numbers = (Array.isArray(c.numbers) ? c.numbers : [])
    .map((n) => ({ name: String((n && n.name) || '').trim().slice(0, LIMITS.name), number: String((n && n.number) || '').trim().slice(0, LIMITS.number) }))
    .filter((n) => n.number)
    .slice(0, LIMITS.rows);
  return { word, numbers };
}

// The number to dial, or '' when it isn't clearly one. An extension is shown but not dialed: run together
// with the number it would call somebody else.
export function telHref(number) {
  const main = String(number || '').trim().replace(/\s*(?:,|;|#|ext\.?|extension|x)\s*[\d\s#*]*$/i, '');
  if (!/^\(?\+?[\d\s()./\u2010-\u2015\u2212-]+$/.test(main)) return '';
  const digits = main.replace(/\D/g, '');
  return digits.length >= 3 ? `tel:${main.includes('+') ? '+' : ''}${digits}` : '';
}

// The first filled row whose number can't be called, so "Saved" never hides a number that was dropped.
export function unusableRow(card) {
  const rows = card.numbers.map((n, i) => ({ row: i + 1, name: String(n.name || '').trim(), number: String(n.number || '').trim() }));
  return rows.find(({ name, number }) => (name || number) && !telHref(number)) ?? null;
}

export function saveCard(store, card) {
  if (!store) return false;
  try { store.setItem(KEY, JSON.stringify(cleanCard(card))); return true; } catch { return false; }
}

export function loadCard(store) {
  if (!store) return null;
  try {
    const raw = store.getItem(KEY);
    if (!raw) return null;
    const c = cleanCard(JSON.parse(raw));
    while (c.numbers.length < 3) c.numbers.push({ name: '', number: '' });
    return c;
  } catch { return null; }
}
