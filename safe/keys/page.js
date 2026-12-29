import { LIMITS } from './scan.js';
import { say } from '../lib/say.js';

// The one address a worker may be started from. Browsers with Trusted Types refuse any other.
const WORKER = new URL('./worker.js', import.meta.url).href;
const workerAddress = globalThis.trustedTypes
  ? trustedTypes.createPolicy('key-leash-worker', { createScriptURL: () => WORKER }).createScriptURL('')
  : WORKER;
const SCAN_TIME = 60_000;

const providers = [
  ['OpenAI', 'https://platform.openai.com/settings/organization/limits', 'Check the key, project or organization that pays for it. Under Spend, check the monthly budget. If your account shows a hard-limit option, verify it is on; if it only offers alerts, leave this unchecked.'],
  ['Anthropic (Claude)', 'https://platform.claude.com/spending/spend-limits', 'Check the monthly spend limit for the workspace or organization that pays for this key.'],
  ['Google (Gemini)', 'https://aistudio.google.com/spend', 'Select the right project in AI Studio and verify its Monthly spend cap. This control is experimental: charges can go over before it stops requests.'],
  ['xAI (Grok)', 'https://console.x.ai/team/default/billing', 'Select the right team. Under API spend management, check the invoiced limit and any prepaid auto top-up limit. An auto top-up limit by itself does not cap invoiced spend.'],
  ['OpenRouter', 'https://openrouter.ai/settings/keys', 'Open the exact key, check its credit limit and reset period, and check whether it covers any external provider keys you brought.'],
  ['Other provider', null, 'Open this provider’s billing or spend settings yourself. Leave this unchecked if only alerts or request limits are available.'],
];
const $ = (id) => document.getElementById(id);
const make = (tag, text) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return el;
};
const provider = $('provider');
const purpose = $('purpose');
const list = $('key-list');
let serial = 0;
providers.forEach(([name], index) => provider.add(new Option(name, index)));
$('checklist').hidden = false;

function keyStatus() {
  const total = list.children.length;
  const confirmed = list.querySelectorAll('input:checked').length;
  $('key-status').textContent = total ? `You confirmed caps for ${confirmed} of ${total} listed keys.` : 'No keys listed.';
  $('clear-keys').disabled = !total;
}

$('add').addEventListener('click', () => {
  const [name, url, help] = providers[provider.selectedIndex];
  const keyName = `${name} · ${purpose.options[purpose.selectedIndex].text} #${++serial}`;
  const row = make('li');
  row.className = 'card';
  const heading = make('h3', keyName);
  heading.tabIndex = -1;
  row.append(heading);
  if (url) {
    const link = make('a', `Open ${name} spend settings (new tab)`);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    row.append(link);
  }
  row.append(make('p', help));
  const label = make('label');
  label.className = 'check';
  const box = make('input');
  box.type = 'checkbox';
  box.autocomplete = 'off';
  box.setAttribute('aria-label', `I confirmed a spending cap for ${keyName}`);
  box.addEventListener('change', keyStatus);
  label.append(box, 'I confirmed a spending cap for this key.');
  const remove = make('button', 'Remove key');
  remove.type = 'button';
  remove.className = 'btn ghost';
  remove.setAttribute('aria-label', `Remove key: ${keyName}`);
  remove.addEventListener('click', () => {
    row.remove();
    $('add').focus();
    keyStatus();
  });
  const actions = make('div');
  actions.className = 'row';
  actions.append(remove);
  row.append(label, actions);
  list.append(row);
  keyStatus();
  heading.focus();
});

function clearKeys() {
  list.replaceChildren();
  serial = 0;
  provider.selectedIndex = 0;
  purpose.selectedIndex = 0;
  keyStatus();
}
$('clear-keys').addEventListener('click', () => {
  clearKeys();
  $('add').focus();
});

const own = $('owns-files');
const folder = $('folder');
const files = $('files');
const pickFolder = $('pick-folder');
const pickFiles = $('pick-files');
const clear = $('clear-scan');
const status = $('scan-status');
const scanReport = $('scan-report');
const findings = $('findings');
let scan;
let timer;

function updatePickers() {
  pickFolder.hidden = !('webkitdirectory' in folder);
  pickFolder.disabled = !own.checked;
  pickFiles.disabled = !own.checked;
}
function clearScan(message = '') {
  clearTimeout(timer);
  status.className = '';
  scan?.terminate();
  scan = undefined;
  folder.value = '';
  files.value = '';
  findings.replaceChildren();
  scanReport.hidden = true;
  clear.disabled = true;
  status.textContent = message;
}

function checkFiles(input) {
  const count = input.files.length;
  if (!own.checked || !count) { input.value = ''; return; }
  // The picker clears its live FileList; hold a bounded snapshot of the File objects first.
  const selected = Array.from({ length: Math.min(count, LIMITS.files + 1) }, (_, i) => input.files[i]);
  clearScan('Checking the selected files on this device…');
  clear.disabled = false;
  const failure = `${say('keys', 'unknown').text} The scan couldn’t finish. Try selecting fewer files or using a newer browser.`;
  try {
    const current = new Worker(workerAddress, { type: 'module' });
    scan = current;
    timer = setTimeout(() => { if (scan === current) clearScan(failure); }, SCAN_TIME);
    current.onmessage = ({ data }) => {
      if (scan !== current) return;
      if (!data) { clearScan(failure); return; }
      current.terminate();
      clearTimeout(timer);
      scan = undefined;
      try { renderScan(data, count); } catch { clearScan(failure); }
    };
    current.onmessageerror = () => { if (scan === current) clearScan(failure); };
    current.onerror = (event) => {
      event.preventDefault();
      if (scan === current) clearScan(failure);
    };
    current.postMessage(selected);
  }
  catch {
    clearScan(failure);
  }
}

function renderScan(report, count) {
  const { checked, skipped, limited, findings: rows } = report;
  const unchecked = count - checked - skipped;
  const summary = [`Checked ${checked} of ${count} selected files.`];
  if (skipped) summary.push(`Skipped ${skipped} (folder exclusions, too large, unreadable or not plain text).`);
  if (unchecked) summary.push(`${unchecked} not reached.`);
  if (limited) summary.push('A scan or results limit was reached. Try a smaller selection.');
  const missed = skipped + unchecked;
  const clear = checked < 1 ? 'unknown' : missed || limited ? 'nonePartly' : 'none';
  const result = say('keys', rows.length === 1 ? 'foundOne' : rows.length ? 'found' : clear, { n: rows.length || missed || 'some' });
  if (!rows.length && !checked) summary.push('No text was checked.');
  status.className = `line ${result.tone}`;
  status.textContent = [...summary, result.text, result.note].filter(Boolean).join(' ');
  for (const row of rows) {
    const item = make('li');
    item.append(make('b', `${row.path} · line ${row.line}`), ` — ${row.kind} ${row.masked}`);
    findings.append(item);
  }
  scanReport.hidden = !rows.length;
}

own.checked = false;
updatePickers();
$('scan-controls').hidden = false;
own.addEventListener('change', () => {
  if (!own.checked) clearScan();
  updatePickers();
});
pickFolder.addEventListener('click', () => folder.click());
pickFiles.addEventListener('click', () => files.click());
folder.addEventListener('change', () => checkFiles(folder));
files.addEventListener('change', () => checkFiles(files));
clear.addEventListener('click', () => {
  clearScan('Scan cleared.');
  pickFiles.focus();
});
window.addEventListener('pagehide', () => {
  clearKeys();
  clearScan();
  own.checked = false;
  updatePickers();
});
