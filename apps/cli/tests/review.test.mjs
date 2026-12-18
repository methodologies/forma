import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, native } from './fixture.mjs';
import { print } from '../src/print.mjs';

const folder = 'forma/delivery';
const file = folder + '/vocabulary.json';
const reason = 'Both histories end before the service can lose the key.';
const confirm = (...names) => ['confirm', 'delivery', 'experiment', ...names, '--because', reason];

async function start(t) {
  const f = fixture(t);
  await f.doIt('init', 'delivery', '--example');
  const vocabulary = JSON.parse(f.read(file));
  vocabulary.subjects[0].watch = ['policy.md'];
  f.write('policy.md', 'Keep request keys for seven days.');
  f.write(file, vocabulary);
  return f;
}

test('one reviewed premise can cover named experiments without renewing a dependent finding', native, async (t) => {
  const { doIt, read, write, root, run } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  await doIt('find', 'delivery', 'retention', '--on', 'once,retry', '--conclusion', 'A stored key prevents a second change.',
    '--because', 'The retry carries the same key.', '--reopen', 'Keys expire earlier.');
  const before = read(folder + '/runs/lost-reply.json');
  write('policy.md', 'Keep request keys for eight days.');
  const { result: review, selection } = await run(['review']);
  assert.equal(review.work.length, 3);
  assert.deepEqual(review.shared, [{ theory: folder, experiments: ['once', 'retry'], reasons: ['watched file policy.md'] }]);
  const text = print('review', review, selection);
  assert.match(text, /Shared change.*once, retry/);
  assert.match(text, /confirm delivery experiment once retry --because TEXT/);
  assert.match(text, /finding retention.*reopen/);
  for (const name of ['once', 'absent', 'forget']) {
    await assert.rejects(doIt(...confirm('once', name)), /each item exactly once|matching execution/);
    assert(!existsSync(join(root, folder, 'reviews')));
  }
  await assert.rejects(doIt('confirm', 'delivery', 'finding', 'retention', 'retention-two', '--because', reason), /one finding/);
  await assert.rejects(doIt('confirm', 'delivery', 'link', 'first', 'second', '--because', reason), /one finding/);
  const result = await doIt(...confirm('retry', 'once'));
  assert.deepEqual(result.reviews.map((v) => v.id), ['retry', 'once']);
  for (const r of result.reviews) {
    assert.equal(r.because, reason);
    assert.deepEqual(JSON.parse(read(folder + '/reviews/' + r.id + '.json')), r);
  }
  assert.equal(read(folder + '/runs/lost-reply.json'), before);
  const after = await doIt('review');
  assert.deepEqual(after.work.map((w) => w.kind), ['finding']);
  assert(!after.shared);
  write('policy.md', 'Keep request keys for one minute.');
  assert.equal((await doIt('review')).work.length, 3);
});

test('identical file names and review reasons cannot join different original inputs', native, async (t) => {
  const { doIt, write, root } = await start(t);
  await doIt('run', 'delivery', 'once', '--name', 'week');
  write('policy.md', 'Keep keys for a day.');
  await doIt('run', 'delivery', 'retry', '--name', 'day');
  write('policy.md', 'Keep keys for an hour.');
  const review = await doIt('review');
  const pair = review.work.filter((w) => w.state === 'review');
  assert.equal(pair.length, 2);
  assert.deepEqual(pair[0].reasons, pair[1].reasons);
  assert(!review.shared);
  await assert.rejects(doIt(...confirm('once', 'retry')), /separate judgements/);
  assert(!existsSync(join(root, folder, 'reviews')));
});

test('an edited declaration still needs its own judgement alongside a shared change', native, async (t) => {
  const { doIt, write, read, root } = await start(t);
  await doIt('run', 'delivery', '--name', 'lost-reply');
  write('policy.md', 'Keep keys for a day.');
  assert((await doIt('review')).shared);
  const q = folder + '/analysis/retry.json';
  write(q, { ...JSON.parse(read(q)), scope: 'One lost reply and one retry.' });
  await assert.rejects(doIt(...confirm('once', 'retry')), /separate judgements/);
  assert(!existsSync(join(root, folder, 'reviews')));
  const one = await doIt(...confirm('once'));
  assert.equal(one.id, 'once');
  assert.deepEqual((await doIt('review')).work.map((w) => w.id), ['retry']);
});
