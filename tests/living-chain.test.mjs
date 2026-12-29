import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const hash = s => createHash('sha256').update(s).digest('hex');
const home = read('index.html');
const js = read('assets/axioma/home.js');

test('A298 deliberately updates the reference art, entrance and static gate locks', () => {
  assert.equal(hash(read('assets/axioma/caduceus.js')), '235810aad7f9594a2e6f1146e17f2e08cd01a5149ad42857de36807985ca36fa');
  assert.equal(hash(js.match(/  function caduceusLife\(section\) \{[\s\S]*?\n  }/)[0]), '4d5bf162fea79a652ff99646284eb409ba550c3d89e1c295be1bca9c2524df52');
  assert.equal(hash(home.match(/<section class="gate"[\s\S]*?<\/section>/)[0]), '3d2eecd46ad7299288c85a71e66741be7ef4b00a1f5820cd693161e867c0637a');
  // A1395 deliberately changes two lines here: the refusal log and tripwire now say they record the refusals Hermes reports.
  assert.equal(hash(home.match(/<div class="system__details"[\s\S]*?<\/div>\n<\/div>/)[0]), '09ec82fea83f88af5a6ff8f4f07e48185fcd2388b6457b71fa6b0903d40e82c7');
});

test('order has five 1.5s stops, ordered gates and a 10–14s active-time budget', () => {
  const values = name => JSON.parse(js.match(new RegExp('var ' + name + ' = (\\[[^\\n]+\\])'))[1].replaceAll("'", '"'));
  assert.deepEqual(values('orderKeys'), ['owner', 'operator', 'workers', 'axioma', 'gatekeeper', 'standing', 'tripwire', 'handydandy', 'owner']);
  const holds = values('orderHold');
  assert.deepEqual(holds.slice(3, 8), Array(5).fill(1500));
  const duration = [...values('orderTravel'), ...holds].reduce((sum, n) => sum + n, 0);
  assert.ok(duration >= 10000 && duration <= 14000, duration);
});

test('living accents stay on the existing scheduler, without extra timers or CSS loops', () => {
  assert.equal((js.match(/requestAnimationFrame\(/g) || []).length, 3);
  assert.equal((js.match(/setTimeout\(/g) || []).length, 1);
  assert.doesNotMatch(js, /setInterval/);
  assert.doesNotMatch(read('assets/axioma/axioma.css'), /@keyframes|animation:[^;]*infinite/);
  for (const id of ['chain-life', 'divider-breath']) assert.ok(js.includes(`id: '${id}'`));
});
