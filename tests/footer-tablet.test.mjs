import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A719 follow-up: pages.css makes the inner-page footer one column. A leftover
// `.footer-links{grid-column:2}` in firm.css's max-width:1100px block forced a
// second implicit column, squeezing the footer line and trademark line to 0-22px
// wide on tablets (601-1100px). Keep it out.
test('inner-page footer never forces the link list into a second column', () => {
  const firm = readFileSync(new URL('../assets/firm.css', import.meta.url), 'utf8');
  assert.ok(!/\.footer-links\s*\{[^}]*grid-column\s*:\s*2/.test(firm), 'firm.css: .footer-links grid-column:2 is back');
  const pages = readFileSync(new URL('../assets/axioma/pages.css', import.meta.url), 'utf8');
  assert.ok(/\.footer-row,\.remake \.footer-row\{display:grid;grid-template-columns:minmax\(0,1fr\)/.test(pages), 'pages.css: one-column footer rule');
});
