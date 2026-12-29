import { checkMemory } from './rules.js';
import { say } from '../lib/say.js';

const text = document.querySelector('#paste');
const status = document.querySelector('#status');
const report = document.querySelector('#report');
const flags = document.querySelector('#flags');
const reasons = {
  ongoing: 'Sounds like a direction for future chats',
  override: 'Asks to ignore or bypass something',
  request: 'Sounds like a request to take an action',
};

const show = (id, before = '', after) => {
  const result = say('memory', id, { n: after });
  status.className = `line ${result.tone}`;
  status.textContent = [before, result.text, result.note].filter(Boolean).join(' ');
};

function resetReport() {
  status.className = '';
  status.textContent = '';
  report.hidden = true;
  flags.replaceChildren();
}

function clear() {
  text.value = '';
  resetReport();
}

text.addEventListener('input', resetReport);
document.querySelector('#clear').addEventListener('click', () => {
  clear();
  text.focus();
  status.textContent = 'Paste cleared.';
});
window.addEventListener('pagehide', clear);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) clear();
});
document.querySelector('#scan').addEventListener('click', () => {
  resetReport();
  let result;
  try { result = checkMemory(text.value); } catch { result = { status: 'failed' }; }
  if (result.status === 'too-long') {
    show('unknown');
    status.textContent += ' This paste is longer than 20,000 characters. No lines checked. Try a smaller batch.';
    return;
  }
  if (result.status === 'empty') {
    show('empty');
    return;
  }
  const partly = result.status === 'unreadable' && result.flags.length > 0;
  if (result.status !== 'checked' && !partly) {
    show('unknown');
    return;
  }
  const count = result.flags.length;
  const checked = `${result.checked} ${result.checked === 1 ? 'line' : 'lines'} checked.`;
  if (!count) {
    show('none', checked);
    return;
  }
  for (const flag of result.flags) {
    const li = document.createElement('li');
    li.textContent = `Line ${flag.line}: ${flag.reasons.map((reason) => reasons[reason]).join('; ')}.`;
    flags.append(li);
  }
  report.hidden = false;
  show(partly ? 'flaggedPartly' : 'flagged', checked, `${count} ${count === 1 ? 'line' : 'lines'}`);
});
clear();
document.querySelector('#memory-check').hidden = false;
