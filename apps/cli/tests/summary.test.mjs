import assert from 'node:assert/strict';
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { print } from '../src/print.mjs';
import { fixture, request } from './fixture.mjs';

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
  const { show, doIt, write, read } = reminders(t);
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
  // A statement that is there to fail never reads like a promise, even while
  // it waits for a new run.
  const queue = 'forma/attempts/implementations/queue.spock';
  write(queue, read(queue) + '\n');
  assert.match(await show('handoff', 'attempts'), /\nduplicate {2}check duplicate {2}\[stale\][^\n]*\n(?: {4}[^\n]*\n)* {2}Expected to fail · The scheduler sends/);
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
  // Every word has to match, in any order, in the ID or in the sentence.
  const found = async (words) => (await doIt('checks', words)).checks.map((c) => c.check.id);
  assert.deepEqual(await found('minutes SNOOZED exactly'), [id]);
  assert.deepEqual(await found('snoozed exactly minutes'), [id]);
  assert.deepEqual(await found('snoozed scheduler'), []);
  assert.deepEqual(await doIt('checks', '--json'), await doIt('checks', '--all', '--json'));
  await assert.rejects(doIt('checks', '--all', '--linked'), /Choose/);
});

test('the impact of a possible edit includes links through experiments while review stays clear', async (t) => {
  const { show, doIt } = reminders(t);
  const impact = await show('impact', 'src/scheduler/scheduler.js');
  assert.match(impact, /2 through affected experiments · 0 through Intent/);
  assert.match(impact, /collect fresh observations/);
  assert.match(impact, /trace · .*asks for a review/);
  assert.match(impact, /test · .*asks for a new run/);
  assert.match(await show('impact', 'forma/attempts/implementations/queue.spock'), /Spock source/);
  assert.match(await show('impact', 'forma/attempts/conformance/driver.mjs'), /test · driver · asks for a new run/);
  assert.match(await show('impact', 'forma/attempts/conformance/retry.ndjson'), /trace · observation · asks for a new run/);
  assert.deepEqual((await doIt('review')).work, []);
});

test('a shared exchange leaves a refinement open, unrelated designs do not', async (t) => {
  const { root, doIt, write, read, show } = reminders(t);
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
  assert.deepEqual(open.map((g) => g.kind), ['conformance', 'refinement']);
  assert.match(open[1].message, /provider/);
  assert.match(await show('read', 'occurrences', '--model', 'observer'), /with promise, provider\. Nothing compares it with a simpler model here/);
  // The theory says what its models are about, unless one says it for itself.
  // The source of one of them can go missing without a word lost about the
  // others.
  delete observer.about;
  write(path, header);
  const source = 'forma/occurrences/designs/receipt.spock', design = read(source);
  rmSync(join(root, source));
  assert.deepEqual(await gaps(), open);
  observer.about = ['snooze'];
  write(path, header);
  assert.deepEqual((await gaps()).map((g) => g.kind), ['conformance']);
  write(source, design);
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

test('the later lines of a text stand deeper than the details below it', async (t) => {
  const { doIt, write, save, define, show } = { ...reminders(t) };
  const doc = define('forma/lines', [request('once', 'check')]);
  doc.subjects = [{ id: 'assumption:own', meaning: 'The disk keeps it.\nFails when · It never does.', failsWhen: 'A power cut.\nAssumes · nothing else.' }];
  doc.models[0].assumes = ['own'];
  doc.experiments[0].statement = 'Two at most.\nchecked · everything';
  save('forma/lines', doc);
  for (const args of [['assumptions'], ['subject', 'assumption:own'], ['read', 'lines', 'once'], ['read', 'lines'], ['handoff', 'lines'], ['map', 'lines'], ['read', 'lines', '--model', 'main']]) {
    const rows = (await show(...args)).split('\n'), depth = (line) => /^ */.exec(line)[0].length;
    for (const [i, line] of rows.entries()) if (/It never does|nothing else\.|checked · everything/.test(line)) {
      assert.ok(!rows[i + 1] || depth(rows[i + 1]) < depth(line), args.join(' ') + ' · ' + line);
    }
  }
});
