// Second look page. Runs the fixed rules from lib/rules.js. Nothing is stored or sent.
import { check } from '../lib/rules.js';
import { say } from '../lib/say.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const UNKNOWN = { level: 'unknown', flags: [], nextStep: 'Treat it as unsafe for now. Check with the sender on a number you already had, not one in the message.' };

function verdict({ level, flags }) {
  const n = flags.length;
  // "No warning signs" is only for a finished check that found none.
  if (level === 'none') return say('check', n ? 'unknown' : 'none');
  if (level === 'stop' || level === 'caution') return say('check', n === 1 ? `${level}One` : level, { n });
  return say('check', 'unknown');
}

function render(r) {
  const out = $('out');
  const v = verdict(r);
  const box = el('div', `result ${v.tone}`);
  box.append(el('h2', 'verdict', v.text));
  if (v.note) box.append(el('p', null, v.note));
  // The one thing to do comes first; the reasons follow.
  const next = el('div', 'next');
  next.append(el('p', 'eyebrow', 'Your one safe next step'), el('p', null, r.nextStep));
  box.append(next);
  for (const f of r.flags) {
    const d = el('div', 'flag');
    d.append(el('h3', null, f.label), el('p', null, f.why));
    const p = el('p', 'small');
    p.append(f.id === 'lookalike' ? 'What we noticed: ' : f.id === 'long' ? 'What was read: ' : 'Words that set this off: ');
    for (const m of f.matches.slice(0, 6)) p.append(el('q', null, m));
    d.append(p);
    box.append(d);
  }
  out.replaceChildren(box);
  out.scrollIntoView({ block: 'start' });
}

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('text').value;
  if (!text.trim() && !$('from').value.trim()) { $('text').focus(); return; }
  try { render(check({ from: $('from').value, text })); } catch { render(UNKNOWN); }
});
// An answer belongs to the text it was made from. Editing takes it away.
for (const id of ['from', 'text']) $(id).addEventListener('input', () => $('out').replaceChildren());
$('clear').addEventListener('click', () => { $('from').value = ''; $('text').value = ''; $('out').replaceChildren(); $('text').focus(); });
