import assert from 'node:assert/strict';
import { cpSync } from 'node:fs';
import { test } from 'node:test';
import { print } from '../src/print.mjs';
import { fixture } from './fixture.mjs';

function reminders(t) {
  const f = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), f.root, {
    recursive: true, filter: (p) => !p.endsWith('/.index'),
  });
  return Object.assign(f, {
    show: async (...args) => {
      const { cmd, result, selection } = await f.run(args);
      return print(cmd, result, selection);
    },
  });
}

test('a theory and its handoff share each limit once with the exact experiments it qualifies', async (t) => {
  const { show, doIt } = reminders(t);
  const q = (await doIt('read', 'attempts', 'one-call')).current;
  for (const cmd of ['read', 'handoff']) {
    const text = await show(cmd, 'attempts');
    assert.equal(text.split(q.limits[0]).length, 2);
    assert.ok(text.includes('driver, one-call'));
    assert.ok(text.includes(q.scope));
    assert.ok(text.includes('after-snooze'));
    assert.ok(text.includes('after-stop'));
  }
  const summary = await show('read', 'attempts');
  assert.match(summary, /Analysis[\s\S]*Conformance[\s\S]*Intent Checks/);
  assert.match(summary, /read attempts --finding same-requests/);
  assert.match(await show('runs', 'attempts'), /retry-after-stop · \d{4}-\d{2}-\d{2}T/);
  assert.match(await show('subject', 'state:absent'), /No declared meaning/);
});

test('the Check overview counts connections once per Check, even when two theories rely on it', async (t) => {
  const { show, doIt } = reminders(t);
  const start = await show('checks');
  assert.match(start, /6 Intent Checks · 2 linked/);
  assert.match(start, /behavior · 3 · 2 linked/);
  assert.match(start, /checks --intent-root \. behavior: --linked/);
  const id = 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes';
  assert.ok(!start.includes(id));
  for (const args of [['--all'], ['behavior:', '--linked'], [id]]) {
    assert.ok((await show('checks', ...args)).includes(id));
  }
  assert.equal((await doIt('checks', 'behavior:')).checks.length, 3);
  assert.deepEqual(await doIt('checks', '--json'), await doIt('checks', '--all', '--json'));
  await assert.rejects(doIt('checks', '--all', '--linked'), /Choose/);
});

test('the impact of a possible edit includes links through experiments while review stays clear', async (t) => {
  const { show, doIt } = reminders(t);
  const impact = await show('impact', 'src/scheduler/scheduler.js');
  assert.match(impact, /2 through affected experiments · 0 through Intent/);
  assert.match(impact, /collect fresh observations/);
  assert.match(impact, /trace · review/);
  assert.match(impact, /test · rerun/);
  assert.match(await show('impact', 'forma/attempts/implementations/queue.spock'), /Spock source/);
  assert.deepEqual((await doIt('review')).work, []);
});

test('a shared exchange leaves a refinement open, unrelated designs do not', async (t) => {
  const { doIt, write, read, show } = reminders(t);
  const path = 'forma/occurrences/theory.json';
  const header = JSON.parse(read(path));
  const file = 'implementations/observer.spock';
  const observer = { id: 'observer', file, meaning: 'A separate prediction.', about: ['snooze'] };
  header.models.push(observer);
  write('forma/occurrences/' + file, '// No experiments yet.\n');
  write(path, header);
  const gaps = async () => (await doIt('gaps', 'occurrences')).gaps.filter((g) => g.id === 'observer');
  assert.deepEqual((await gaps()).map((g) => g.kind), ['conformance']);
  observer.about = ['submit'];
  write(path, header);
  const open = await gaps();
  assert.deepEqual(open.map((g) => g.kind), ['refinement', 'conformance']);
  assert.match(open[0].message, /provider/);
  assert.match(await show('read', 'occurrences', '--model', 'observer'), /No refinement from observer/);
  const system = JSON.parse(read('forma/system.json'));
  system.participants.push({ id: 'recipient', name: 'Recipient', kind: 'actor' });
  system.interactions.push({ id: 'alert', title: 'The notifier alerts a recipient', from: 'notifier', to: 'recipient' });
  write('forma/system.json', system);
  const outside = (await doIt('gaps')).outside.map((v) => v.id);
  assert(outside.includes('recipient') && outside.includes('alert'));
  assert(!('outside' in await doIt('gaps', '--area', 'forma')));
  assert(!('outside' in await doIt('gaps', 'occurrences')));
  write('forma/other/theory.json', '{ broken');
  const incomplete = await doIt('gaps');
  assert(incomplete.issues.length);
  assert(!('outside' in incomplete));
});
