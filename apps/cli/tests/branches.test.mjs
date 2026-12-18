import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, native, repository, request } from './fixture.mjs';
import { sealed } from '../../../library/src/record/json.mjs';

test('two Git branches keep distinct run files, pins and selectors after the merge', native, async (t) => {
  const { doIt, root, read } = fixture(t);
  const git = repository(root);
  const save = (name) => { git('add', 'forma'); git('commit', '-m', name); };
  await doIt('init', 'delivery', '--example');
  await doIt('run', '--name', 'baseline', 'delivery', 'once');
  save('Create a shared theory');
  git('branch', 'second');
  const make = async (id, conclusion) => {
    const run = await doIt('run', '--name', id, 'delivery', id);
    assert.equal(run.id, id);
    await doIt('find', 'delivery', id, '--on', id, '--conclusion', conclusion,
      '--because', 'The server can receive a retry.', '--reopen', 'An attempt can race another one.');
    save('Record ' + id);
    return run;
  };
  const left = await make('retry', 'A second request can reuse a receipt.');
  git('switch', '--quiet', 'second');
  const right = await make('forget', 'Forgetting the receipt admits two changes.');
  git('merge', '--no-edit', 'first');
  assert.equal(git('status', '--short'), '');
  assert.equal(readdirSync(join(root, 'forma/delivery/runs')).length, 3);
  const result = await doIt('read', 'delivery');
  assert.equal(result.findings.length, 2);
  for (const run of [left, right]) {
    const pin = result.findings.find((f) => f.id === run.answers[0].id).pins[0];
    assert.equal(pin.available, true);
    assert.equal(pin.run, run.id);
    assert.equal(pin.digest, run.digest);
    assert.deepEqual(JSON.parse(read('forma/delivery/runs/' + run.id + '.json')), run);
    assert.deepEqual(await doIt('read', 'delivery', '--run', run.id), run);
  }
  assert.deepEqual(result.review, []);
  assert.deepEqual(left.after, right.after);
  assert.equal(left.after.length, 1);
  await assert.rejects(doIt('read', 'delivery', '--run', '2'), /run name/);
  await assert.rejects(doIt('compare', 'delivery', 'retry', 'delivery', 'forget', '--left-run', '2'), /run name/);
  const pair = await doIt('compare', 'delivery', 'retry', 'delivery', 'forget', '--left-run', left.id, '--right-run', right.id);
  assert.equal(pair.firstDifference.step, 2);
  assert.deepEqual(await doIt('compare', 'delivery', 'retry', 'delivery', 'forget'), pair);
  const repeated = await doIt('run', '--name', 'recheck', 'delivery', 'retry');
  assert(repeated.after.includes(left.digest) && repeated.after.includes(right.digest));
  assert.deepEqual((await doIt('review')).work, []);
});

test('a same-name Git merge cannot attach or overwrite the review of the other result', native, async (t) => {
  const { define, save, doIt, root, read, run } = fixture(t);
  const git = repository(root);
  const commit = (title) => { git('add', 'forma'); git('commit', '-m', title); };
  const folder = 'forma/count';
  const doc = define(folder, [request('safe', 'check')]);
  const path = folder + '/runs/two-steps.json', note = folder + '/reviews/safe.json';
  commit('Share the design');
  git('branch', 'second');
  const original = await doIt('run', 'count', '--name', 'two-steps');
  doc.experiments[0].limits.push('The initial value is zero.');
  save(folder, doc);
  const confirm = () => doIt('confirm', 'count', 'experiment', 'safe', '--because', 'The counter starts at zero.');
  const first = await confirm();
  commit('Confirm the starting value');
  git('switch', '--quiet', 'second');
  const chosen = await doIt('run', 'count', '--name', 'two-steps');
  assert.notEqual(chosen.digest, original.digest);
  commit('Save the other result');
  assert.throws(() => git('merge', '--no-edit', 'first'), (error) => error.status === 1);
  assert.equal(git('diff', '--name-only', '--diff-filter=U'), path);
  git('checkout', '--ours', '--', path);
  git('add', path);
  assert.deepEqual(JSON.parse(read(note)), first);
  const { result, exit } = await run(['review', 'count', '--strict']);
  assert.equal(exit, 1);
  const problem = result.work.find((w) => w.kind === 'review');
  assert.equal(problem.id, 'safe');
  assert.equal(problem.run, 'two-steps');
  assert.equal(problem.runDigest, original.digest);
  assert.match(problem.reasons[0], /reviews\/safe.json.*different run/);
  assert.match(problem.action, /Restore/);
  assert((await doIt('read', 'count', 'safe')).review.some((w) => w.kind === 'review'));
  assert.deepEqual((await doIt('read', 'count')).runs, [chosen]);
  assert.deepEqual((await doIt('runs', 'count')).unmatched, [problem]);
  assert.deepEqual((await doIt('prune', 'count')).unmatched, [problem]);
  await assert.rejects(confirm(), /reviews\/safe.json.*different run/);
  await assert.rejects(doIt('prune', 'count', '--release', 'two-steps'), /reviews\/safe.json.*different run/);
  assert.deepEqual(JSON.parse(read(note)), first);
  git('restore', '--source=HEAD', '--staged', '--worktree', '--', note);
  git('commit', '--no-edit');
  assert.deepEqual(JSON.parse(git('show', 'first:' + note)), first);
  const replacement = await confirm();
  assert.equal(replacement.runDigest, chosen.digest);
  assert.equal((await run(['review', 'count', '--strict'])).exit, 0);
  assert.equal((await doIt('runs', 'count')).unmatched, undefined);
});

test('Git can merge a contrast from the losing branch without a conflict in the reason file', native, async (t) => {
  const { doIt, root, read } = fixture(t);
  const git = repository(root);
  const save = (name) => { git('add', 'forma'); git('commit', '-m', name); };
  await doIt('init', 'delivery', '--example');
  save('Share one design');
  git('branch', 'second');
  const run = 'forma/delivery/runs/lost-reply.json';
  const note = 'forma/delivery/contrasts/lost-reply.json';
  const original = await doIt('run', 'delivery', 'forget', '--name', 'lost-reply');
  await doIt('keep', 'delivery', 'lost-reply', '--because', 'The key is missing at the second attempt.');
  save('Keep the fault');
  git('switch', '--quiet', 'second');
  const chosen = await doIt('run', 'delivery', 'retry', '--name', 'lost-reply');
  save('Record a successful retry');
  assert.throws(() => git('merge', '--no-edit', 'first'), (error) => error.status === 1);
  assert.equal(git('diff', '--name-only', '--diff-filter=U'), run);
  assert.equal(JSON.parse(read(note)).runDigest, original.digest);
  git('checkout', '--ours', '--', run);
  git('add', run);
  assert.deepEqual(JSON.parse(read(run)), chosen);
  await assert.rejects(doIt('read', 'delivery'), /remove it from the merge/);
  git('restore', '--source=HEAD', '--staged', '--worktree', '--', note);
  git('commit', '--no-edit');
  assert.equal(JSON.parse(git('show', 'first:' + note)).runDigest, original.digest);
  assert.deepEqual((await doIt('read', 'delivery')).runs, [chosen]);
  const repeated = await doIt('run', 'delivery', 'forget', '--name', 'receipt-lost');
  assert.notEqual(repeated.digest, original.digest);
  const kept = await doIt('keep', 'delivery', 'receipt-lost', '--because', 'Losing the receipt permits a second change.');
  assert.equal(kept.runDigest, repeated.digest);
});

test('different facts on parallel runs with the same inputs require an explicit new answer', native, async (t) => {
  const { doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const first = await doIt('run', '--name', 'shared', 'delivery');
  const find = ['find', 'delivery', 'receipt', '--on', 'once', '--conclusion', 'One server change.',
    '--because', 'The receipt survives the retry.', '--reopen', 'The service loses the receipt.'];
  await doIt(...find);
  const other = structuredClone(first);
  other.answers[0].properties[0].name = 'Alternative::claim';
  other.id = 'other-branch';
  write('forma/delivery/runs/' + other.id + '.json', sealed(other));
  const compare = ['compare', 'delivery', 'once', 'delivery', 'once'];
  await assert.rejects(doIt(...compare), (e) =>
    e.message.includes('--left-run ' + first.id) && e.message.includes('--left-run ' + other.id));
  await assert.rejects(doIt(...compare, '--left-run', first.id), /--right-run/);
  const work = await doIt('review');
  assert.equal(work.work.length, 2);
  assert.match(work.work[0].reasons[0], /Parallel runs .* different evidence/);
  await assert.rejects(doIt(...find, '--replace'), /current interpretation/);
  await doIt('run', '--name', 'after-merge', 'delivery', 'once');
  const remaining = (await doIt('review')).work;
  assert.equal(remaining.length, 1);
  assert.match(remaining[0].reasons[0], /different evidence/);
  const preview = await doIt('prune', 'delivery');
  const history = await doIt('prune', 'delivery', '--apply', preview.plan);
  const dispute = history.retained.find((r) => r.id === other.id);
  assert(dispute.reasons.includes('Disagreement with receipt'));
  assert.deepEqual((await doIt('review')).work, remaining);
  await doIt(...find, '--replace');
  assert.deepEqual((await doIt('review')).work, []);
});

test('a saved run needs a name even before the first save', async (t) => {
  const { doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  for (const id of ['000001', '3am', 'Lost-reply', 'lost_reply']) {
    await assert.rejects(doIt('read', 'delivery', '--run', id), /run name/);
    await assert.rejects(doIt('keep', 'delivery', id, '--because', 'Compare the second attempt.'), /run name/);
  }
  await assert.rejects(doIt('keep', 'delivery', 'lost-reply', '--because', 'Compare the second attempt.'), /No run lost-reply/);
});

test('each named run records an ordered set of predecessor digests', native, async (t) => {
  const { doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const run = await doIt('run', '--name', 'original', 'delivery', 'once');
  const path = 'forma/delivery/runs/original.json';
  assert.deepEqual(run.after, []);
  const a = 'a'.repeat(64);
  const b = 'b'.repeat(64);
  for (const after of [undefined, ['unknown'], [a, a], [b, a]]) {
    write(path, sealed({ ...run, after }));
    await assert.rejects(doIt('read', 'delivery'), /Invalid run original/);
  }
});
