// Pause card. Everything stays in this browser (localStorage). No network.
import { emptyCard, loadCard, saveCard, cleanCard, telHref, unusableRow, LIMITS } from '../lib/pausecard.js';
import { say } from '../lib/say.js';

const $ = (id) => document.getElementById(id);
const store = (() => { try { return window.localStorage; } catch { return null; } })();
let card = loadCard(store) || emptyCard();

function numRow(entry, i) {
  const li = document.createElement('li');
  const name = document.createElement('input');
  name.type = 'text'; name.maxLength = LIMITS.name; name.spellcheck = false; name.placeholder = 'Name'; name.value = entry.name; name.setAttribute('aria-label', `Name ${i + 1}`);
  const num = document.createElement('input');
  num.type = 'tel'; num.maxLength = LIMITS.number; num.spellcheck = false; num.placeholder = 'Phone number'; num.value = entry.number; num.setAttribute('aria-label', `Number ${i + 1}`);
  name.addEventListener('input', () => { card.numbers[i].name = name.value; });
  num.addEventListener('input', () => { card.numbers[i].number = num.value; });
  li.append(name, num);
  return li;
}

function renderForm() {
  $('word').value = card.word;
  const ul = $('nums');
  ul.replaceChildren(...card.numbers.map(numRow));
  $('add-num').disabled = card.numbers.length >= LIMITS.rows;
}

function renderNumbers(ul) {
  const list = cleanCard(card).numbers;
  ul.replaceChildren(...list.map((n) => {
    const li = document.createElement('li');
    const href = telHref(n.number);
    const a = document.createElement(href ? 'a' : 'div'); // a number that can't be dialed is shown, not linked
    a.className = 'call'; if (href) a.href = href;
    a.textContent = n.name || 'Call';
    const s = document.createElement('span'); s.textContent = n.number;
    a.append(s); li.append(a); return li;
  }));
  return list.length;
}

// Keep the keyboard and screen readers on the steps while they are open.
function setBehind(inert) {
  for (const part of document.body.children) if (part.id !== 'now') part.inert = inert;
}

function openNow() {
  const count = renderNumbers($('now-nums'));
  $('now-empty').classList.toggle('hidden', count > 0);
  const w = cleanCard(card).word;
  $('now-word').textContent = w;
  $('now-word').classList.add('hidden');
  $('show-word').classList.toggle('hidden', !w);
  $('now-word-h').classList.toggle('hidden', !w);
  $('now').classList.remove('hidden');
  document.body.classList.add('locked');
  setBehind(true);
  $('now').scrollTop = 0;
  $('now-title').focus({ preventScroll: true });
}

$('word').addEventListener('input', (e) => { card.word = e.target.value; });
$('add-num').addEventListener('click', () => { card.numbers.push({ name: '', number: '' }); renderForm(); });
$('save').addEventListener('click', () => {
  const bad = unusableRow(card);
  $('save-note').textContent = bad ? say('pause', 'badNumber', { row: bad.row }).text : say('pause', saveCard(store, card) ? 'saved' : 'notSaved').text;
});
$('wipe').addEventListener('click', () => {
  if (!confirm('Delete your word and numbers from this phone?')) return;
  let gone = false;
  try { store.removeItem('axiom.pausecard'); gone = store.getItem('axiom.pausecard') === null; } catch { /* not confirmed */ }
  card = emptyCard(); renderForm();
  const result = say('pause', gone ? 'deleted' : 'unknown');
  $('save-note').textContent = [result.text, result.note].filter(Boolean).join(' ');
});
$('open-now').addEventListener('click', openNow);
function closeNow() { $('now').classList.add('hidden'); document.body.classList.remove('locked'); setBehind(false); $('open-now').focus(); }
$('close-now').addEventListener('click', closeNow);
$('show-word').addEventListener('click', () => { $('now-word').classList.remove('hidden'); $('show-word').classList.add('hidden'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('now').classList.contains('hidden')) closeNow(); });
$('print').addEventListener('click', () => {
  const c = cleanCard(card);
  $('print-word-line').textContent = $('print-word').checked ? c.word : '';
  const box = $('print-nums');
  box.replaceChildren(...(c.numbers.length ? c.numbers : [{ name: '', number: '' }, { name: '', number: '' }, { name: '', number: '' }]).map((n) => {
    const d = document.createElement('div'); d.className = 'line'; d.textContent = n.name ? `${n.name}: ${n.number}` : ''; return d;
  }));
  window.print();
});

renderForm();
// Opened from the home screen icon, or with #now: go straight to the steps.
const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
if (standalone || location.hash === '#now') openNow();
