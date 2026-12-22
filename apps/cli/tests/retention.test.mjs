import { cpSync, existsSync, readdirSync, readFileSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, native, request, counter } from './fixture.mjs';
import { print } from '../src/print.mjs';
import { reservedRunNames } from '../../../library/src/record/review.mjs';
import { sealed } from '../../../library/src/record/json.mjs';
import { signature } from '../../../library/src/record/history.mjs';
import { checkInterpretation } from '../../../library/src/checks/evidence.mjs';

const ids = (list) => list.map(({ id }) => id);
const path = (name) => 'forma/delivery/runs/' + name + '.json';
const cite = ['find', 'delivery', 'durability', '--on', 'once',
  '--conclusion', 'A retried request can reuse a receipt.',
  '--because', 'The server keeps the first reply.', '--reopen', 'The receipt can expire.'];

test('a trial needs no name and a save needs a descriptive address before execution', async (t) => {
  const { doIt, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await assert.rejects(doIt('run', 'delivery'), /--name NAME.*trial/);
  for (const name of ['0', '000001', '1-example', '../drive', 'Lost reply', 'a'.repeat(65)]) {
    await assert.rejects(doIt('run', 'delivery', '--name', name), /--name NAME/);
  }
  await assert.rejects(doIt('trial', 'delivery', '--name', 'retry'), /Unexpected --name/);
  await assert.rejects(doIt('run', 'delivery', '--name', 'retry', '--keep', ' '), /keep/);
  await assert.rejects(doIt('keep', 'delivery', 'retry'), /because/);
  await assert.rejects(doIt('keep', 'delivery', 'retry', '--because', 'A missing result.'), /No run/);
  assert(!existsSync(join(root, 'forma/delivery/contrasts')));
  assert(!existsSync(join(root, 'forma/delivery/runs')));
  assert.deepEqual((await doIt('runs', 'delivery')).retained, []);
});

test('a run can keep a witness and a fault together without executing unrelated work', native, async (t) => {
  const { doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const chosen = ['delivery', 'retry', 'forget'];
  await assert.rejects(doIt('trial', ...chosen, '--target', 'retry'), /one experiment/);
  await assert.rejects(doIt('run', ...chosen, 'retry', '--name', 'controls'), /only once/);
  await assert.rejects(doIt('run', ...chosen, 'unknown', '--name', 'controls'), /unknown/i);
  assert.deepEqual(ids((await doIt('trial', ...chosen)).answers), chosen.slice(1));
  assert.deepEqual((await doIt('runs', 'delivery')).retained, []);
  const saved = await doIt('run', ...chosen, '--name', 'controls');
  assert.deepEqual(ids(saved.answers), chosen.slice(1));
  assert.equal((await doIt('read', 'delivery')).experiments.find((q) => q.id === 'once').state, 'unanswered');
});

test('a single live result retains a whole batch, then superseded records leave every default reading', native, async (t) => {
  const { doIt, root, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('trial', 'delivery', 'once');
  assert.deepEqual((await doIt('runs', 'delivery')).retained, []);
  const batch = await doIt('run', 'delivery', '--name', 'shared-baseline');
  assert.deepEqual(batch.after, []);
  await assert.rejects(doIt('run', 'delivery', '--name', 'shared-baseline'), /already exists/);
  const save = (id) => doIt('run', 'delivery', id, '--name', id + '-alone');
  await save('once');
  await save('retry');
  const visible = (await doIt('runs', 'delivery')).retained;
  assert.deepEqual(visible[0].reasons, ['Result for forget']);
  assert.equal(visible[0].results.length, 3);
  await save('forget');
  const expected = ['once-alone', 'retry-alone', 'forget-alone'];
  const file = path('shared-baseline');
  const before = read(file);
  const plan = await doIt('prune', 'delivery');
  assert.deepEqual(ids(plan.removable), ['shared-baseline']);
  const text = print('prune', plan);
  assert.match(text, /Preview only/);
  assert.match(text, /once no-counterexample/);
  assert.ok(text.trimEnd().endsWith(' --apply ' + plan.plan));
  assert.equal((await doIt('prune', 'delivery')).plan, plan.plan);
  await assert.rejects(doIt('prune', 'delivery', '--apply'), /--apply PLAN/);
  await assert.rejects(doIt('prune', 'delivery', '--apply', '--json'), /--apply PLAN/);
  assert.deepEqual(ids((await doIt('runs', 'delivery')).retained), expected);
  assert.deepEqual(ids((await doIt('read', 'delivery')).runs), expected);
  assert.deepEqual(ids((await doIt('explore', '--json')).theories[0].runs), expected);
  assert.deepEqual(await doIt('read', 'delivery', '--run', 'shared-baseline'), batch);
  assert.equal(read(file), before);
  const lock = 'forma/delivery/.write.lock';
  write(lock, '12345');
  await assert.rejects(doIt('prune', 'delivery', '--apply', plan.plan), /Another writer/);
  unlinkSync(join(root, lock));
  write(file, before + ' ');
  await assert.rejects(doIt('prune', 'delivery', '--apply', plan.plan), /digest/);
  assert.equal(read(file), before + ' ');
  write(file, before);
  const result = await doIt('prune', 'delivery', '--apply', plan.plan);
  assert(result.applied);
  assert.deepEqual(result.removable, plan.removable);
  assert.deepEqual(readdirSync(join(root, 'forma/delivery/runs')).sort(), expected.map((id) => id + '.json').sort());
  await assert.rejects(doIt('read', 'delivery', '--run', 'shared-baseline'), /No run/);
  assert.deepEqual(ids((await doIt('read', 'delivery')).runs), expected);
  assert.deepEqual((await doIt('prune', 'delivery')).removable, []);
});

test('a current successor can retire a superseded experiment review only with the exact preview', native, async (t) => {
  const { doIt, define, save, root, read, write } = fixture(t);
  const folder = 'forma/count';
  const file = folder + '/reviews/safe.json';
  const prior = folder + '/runs/baseline.json';
  const doc = define(folder, [request('safe', 'check')]);
  await doIt('run', 'count', '--name', 'baseline');
  doc.experiments[0].limits = ['One counter, reset to zero.'];
  save(folder, doc);
  const review = (why) => doIt('confirm', 'count', 'experiment', 'safe', '--because', why);
  await review('The initial value is zero.');
  const note = read(file);
  const old = read(prior);
  assert.deepEqual((await doIt('prune', 'count')).removable, []);
  const source = folder + '/implementations/count.spock';
  write(source, counter.replace('self.v < 2', 'self.v < 1'));
  await doIt('run', 'count', '--name', 'tighter');
  const selection = async () => doIt('prune', 'count');
  const before = await selection();
  assert.deepEqual(ids(before.retained), ['tighter']);
  assert.deepEqual(ids(before.removable), ['baseline']);
  assert.deepEqual(before.removable[0].reviews, [{
    id: 'safe', digest: JSON.parse(note).digest, because: 'The initial value is zero.',
  }]);
  assert.match(print('prune', before), /1 run · 2 files in total/);
  assert.match(print('prune', before), /reviews\/safe\.json · The initial value is zero/);
  assert.equal(read(file), note);
  assert.deepEqual(ids((await doIt('read', 'count')).runs), ['tighter']);
  assert.equal((await doIt('read', 'count', 'safe', '--run', 'baseline')).result.status, 'historical');

  // A revert puts the confirmation back in use. A new note then
  // changes the plan even when the same old run is eligible again.
  write(source, counter);
  assert.equal((await doIt('read', 'count')).experiments[0].confirmation.digest, JSON.parse(note).digest);
  const apply = (plan) => doIt('prune', 'count', '--apply', plan);
  await assert.rejects(apply(before.plan), /Nothing removed/);
  doc.experiments[0].limits = ['One counter with two increments at most.'];
  save(folder, doc);
  await review('Only two increments can execute.');
  doc.experiments[0].limits = ['One counter, reset to zero.'];
  save(folder, doc);
  write(source, counter.replace('self.v < 2', 'self.v < 1'));
  const revised = await selection();
  assert.deepEqual(ids(revised.removable), ['baseline']);
  assert.notEqual(revised.plan, before.plan);
  await assert.rejects(apply(before.plan), /Nothing removed/);
  assert.equal(read(prior), old);
  assert.notEqual(read(file), note);
  const reading = await doIt('read', 'count');
  const removed = await apply(revised.plan);
  assert.deepEqual(removed.removable, revised.removable);
  assert(!existsSync(join(root, file)));
  assert(!existsSync(join(root, prior)));
  assert.deepEqual(await doIt('read', 'count'), reading);
});

test('only an explicit release can retire a review of a removed experiment and a restored declaration stops it', native, async (t) => {
  const { doIt, define, save, read, write, root, run: command } = fixture(t);
  const folder = 'forma/count';
  const old = request('retired', 'check');
  const doc = define(folder, [old, request('active', 'check')]);
  await doIt('run', 'count', 'active', '--name', 'active-bound');
  await doIt('run', 'count', 'retired', '--name', 'initial-state');
  old.limits.push('Starts at zero.');
  save(folder, doc);
  const note = await doIt('confirm', 'count', 'experiment', 'retired', '--because', 'The initial state cannot be negative.');
  const review = folder + '/reviews/retired.json';
  const run = folder + '/runs/initial-state.json';
  const release = ['prune', 'count', '--release', 'initial-state'];
  const removeExperiment = () => unlinkSync(join(root, folder, 'analysis/retired.json'));
  removeExperiment();
  const regular = await doIt('prune', 'count');
  assert.deepEqual(regular.removable, []);
  assert.match(print('prune', regular), /Review of removed experiment retired/);
  const preview = await doIt(...release);
  assert.deepEqual(preview.removable[0].reviews,
    [{ id: 'retired', digest: note.digest, because: note.because, experimentRemoved: true }]);
  assert.match(print('prune', preview), /reviews\/retired.json · experiment removed · The initial state/);
  const apply = () => doIt(...release, '--apply', preview.plan);
  save(folder, doc);
  await assert.rejects(apply(), /Keep initial-state/);
  assert.equal(JSON.parse(read(review)).digest, note.digest);
  const f = await doIt('find', 'count', 'origin', '--on', 'retired', '--conclusion', 'The counter starts at zero.',
    '--because', 'The constructor sets the value.', '--reopen', 'The initial state changes.');
  removeExperiment();
  await assert.rejects(apply(), /Cited by origin/);
  assert.equal(JSON.parse(read(run)).digest, f.pins[0].digest);
  // Simulate a merge that paired the name with a different run.
  const original = read(run);
  write(run, sealed({ ...JSON.parse(original), at: '2020-01-01T00:00:00.000Z' }));
  unlinkSync(join(root, folder, 'findings/origin.json'));
  await assert.rejects(doIt(...release), /reviews\/retired.json.*different run/);
  unlinkSync(join(root, run));
  const { result: lost, exit } = await command(['review', 'count', '--strict']);
  assert.equal(exit, 1);
  assert.equal(lost.work.length, 1);
  const issue = lost.work.find((w) => w.kind === 'review');
  assert.match(print('review', lost), /reviews\/retired.json.*missing run initial-state/);
  assert.ok((await doIt('view', 'review')).groups.some((g) => g.name === 'Reviews'));
  assert.equal(issue.runDigest, note.runDigest);
  assert.match(print('runs', await doIt('runs', 'count')), /reviews\/retired.json/);
  await assert.rejects(doIt(...release), /Restore/);
  await assert.rejects(doIt('run', 'count', 'active', '--name', 'initial-state'), /reference reserves/);
  write(run, original);
  assert.equal((await command(['review', 'count', '--strict'])).exit, 0);
  assert.equal((await doIt(...release)).plan, preview.plan);
  // A run can still teach something after its experiment has been removed.
  const because = 'Keep the start state for comparison with the new constructor.';
  const kept = await doIt('keep', 'count', 'initial-state', '--because', because);
  const reason = folder + '/contrasts/initial-state.json';
  assert.deepEqual((await doIt('prune', 'count')).removable, []);
  await assert.rejects(apply(), /plan does not match/);
  const updated = await doIt(...release);
  assert.equal(updated.removable[0].noteDigest, kept.digest);
  assert.deepEqual(updated.removable[0].reviews, preview.removable[0].reviews);
  assert.equal(JSON.parse(read(reason)).because, because);
  assert.equal(read(run), original);
  assert.equal(JSON.parse(read(review)).digest, note.digest);
  const after = await doIt(...release, '--apply', updated.plan);
  assert.equal(after.applied, true);
  assert(!existsSync(join(root, reason)));
  assert(!existsSync(join(root, review)));
  assert(!existsSync(join(root, run)));
  assert.equal((await doIt('read', 'count')).experiments[0].state, 'current');
});

test('a reused experiment ID revises the old experiment and the preview shows the earlier statement', native, async (t) => {
  const { define, doIt, save, root } = fixture(t);
  const folder = 'forma/count';
  const old = request('safe', 'check');
  const doc = define(folder, [old]);
  await doIt('run', 'count', '--name', 'counter');
  old.limits.push('Two increments.');
  save(folder, doc);
  await doIt('confirm', 'count', 'experiment', 'safe', '--because', 'The guard stops at two.');
  unlinkSync(join(root, folder, 'analysis/safe.json'));
  assert.deepEqual((await doIt('prune', 'count')).removable, []);
  const next = request('safe', 'check', { statement: 'A third increment is never applied.' });
  save(folder, { ...doc, experiments: [next] });
  await doIt('run', 'count', '--name', 'third-step');
  const selection = await doIt('prune', 'count');
  const prior = selection.removable[0].reviews[0];
  assert.equal(prior.experimentRemoved, undefined);
  assert.equal(prior.previousStatement, old.statement);
  assert.match(print('prune', selection), /Earlier statement · The counter never exceeds two/);
});

test('only a current answer saved after the reviewed run can replace it', native, async (t) => {
  const { doIt, define, read, write, save, root } = fixture(t);
  const folder = 'forma/count';
  const doc = define(folder, [request('safe', 'check')]);
  const source = folder + '/implementations/count.spock';
  const file = folder + '/reviews/safe.json';
  const prior = folder + '/runs/baseline.json';
  await doIt('run', 'count', '--name', 'baseline');
  doc.experiments[0].limits = ['From zero.'];
  save(folder, doc);
  await doIt('confirm', 'count', 'experiment', 'safe', '--because', 'The counter starts at zero.');
  const note = read(file);
  const run = read(prior);
  unlinkSync(join(root, prior));
  unlinkSync(join(root, file));
  const tighter = counter.replace('self.v < 2', 'self.v < 1');
  write(source, tighter);
  await doIt('run', 'count', '--name', 'sibling');
  write(prior, run);
  write(file, note);
  const release = () => doIt('prune', 'count', '--release', 'baseline');
  await assert.rejects(release(), /Review of safe/);
  write(source, counter.replace('self.v < 2', 'self.v < 3'));
  await doIt('run', 'count', '--name', 'out-of-bounds');
  assert.equal((await doIt('read', 'count')).experiments[0].state, 'unexpected');
  await assert.rejects(release(), /Review of safe/);
  write(source, tighter);
  await doIt('run', 'count', '--name', 'merged');
  await doIt('keep', 'count', 'baseline', '--because', 'Two increments were possible.');
  assert((await doIt('runs', 'count')).retained.some((r) => r.id === 'baseline'));
  const normal = await doIt('prune', 'count');
  assert(!ids(normal.removable).includes('baseline'));
  assert(!normal.removable.some((r) => r.reviews?.some((v) => v.id === 'safe')));
  assert.equal(read(file), note);
  const preview = await release();
  assert.deepEqual(ids(preview.removable), ['baseline']);
  const [candidate] = preview.removable;
  assert.equal(candidate.reviews[0].digest, JSON.parse(note).digest);
  assert.ok(candidate.noteDigest);
  await doIt('prune', 'count', '--release', 'baseline', '--apply', preview.plan);
  for (const path of [file, prior, folder + '/contrasts/baseline.json']) assert(!existsSync(join(root, path)));
  assert.equal((await doIt('read', 'count')).experiments[0].run, 'merged');
});

test('pruning refuses added candidates, a changed use and a different checkout before removing any file', native, async (t) => {
  const { doIt, root, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const save = (id) => doIt('run', 'delivery', 'once', '--name', id);
  await save('original');
  await save('repeated');
  const preview = await doIt('prune', 'delivery');
  assert.deepEqual(ids(preview.removable), ['original']);
  const other = fixture(t);
  cpSync(join(root, 'forma'), join(other.root, 'forma'), { recursive: true });
  await assert.rejects(other.doIt('prune', 'delivery', '--apply', preview.plan), /Nothing removed/);
  assert.equal(other.read(path('original')), read(path('original')));
  await assert.rejects(doIt('prune', 'delivery', '--release', 'original', '--apply', preview.plan), /Nothing removed/);
  await save('current');
  const expanded = await doIt('prune', 'delivery');
  assert.deepEqual(ids(expanded.removable), ['original', 'repeated']);
  await assert.rejects(doIt('prune', 'delivery', '--apply', preview.plan), /Nothing removed/);
  assert.deepEqual(await doIt('prune', 'delivery'), expanded);
  await doIt('keep', 'delivery', 'original', '--because', 'The first test records the original choices.');
  await assert.rejects(doIt('prune', 'delivery', '--apply', expanded.plan), /Nothing removed/);
  const final = await doIt('prune', 'delivery');
  assert.deepEqual(ids(final.removable), ['repeated']);
  await doIt('prune', 'delivery', '--apply', final.plan);
  assert.equal(read(path('original')), other.read(path('original')));
  assert.deepEqual(ids((await doIt('runs', 'delivery')).retained), ['original', 'current']);
});

test('matching filenames cannot substitute another run or another reason for a previewed file', native, async (t) => {
  const { doIt, read, write, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('run', 'delivery', 'once', '--name', 'baseline');
  const file = path('baseline');
  const old = read(file);
  await doIt('run', 'delivery', 'once', '--name', 'current');
  const args = ['prune', 'delivery', '--release', 'baseline'];
  const preview = await doIt(...args);
  const sibling = fixture(t);
  await sibling.doIt('init', 'delivery', '--example');
  const experiment = 'forma/delivery/analysis/once.json';
  sibling.write(experiment, { ...JSON.parse(sibling.read(experiment)), target: 'forget' });
  const other = await sibling.doIt('run', 'delivery', 'once', '--name', 'baseline');
  write(file, sibling.read(file));
  assert.deepEqual(ids((await doIt(...args)).removable), ['baseline']);
  await assert.rejects(doIt(...args, '--apply', preview.plan), /Nothing removed/);
  assert.deepEqual(JSON.parse(read(file)), other);
  write(file, old);
  await doIt('keep', 'delivery', 'baseline', '--because', 'The original server keeps a receipt.');
  const note = 'forma/delivery/contrasts/baseline.json';
  const release = await doIt(...args);
  assert.deepEqual(ids(release.removable), ['baseline']);
  await assert.rejects(doIt(...args, '--apply', preview.plan), /Nothing removed/);
  unlinkSync(join(root, note));
  const revised = await doIt('keep', 'delivery', 'baseline', '--because', 'The original experiment considered one request.');
  await assert.rejects(doIt(...args, '--apply', release.plan), /Nothing removed/);
  assert.equal(read(file), old);
  assert.deepEqual(JSON.parse(read(note)), revised);
});

test('an intentional contrast needs a reason and release can only remove that one unreferenced run', native, async (t) => {
  const { doIt, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const reason = 'The original model assumes one server.';
  const old = await doIt('run', 'delivery', '--name', 'one-server', '--keep', reason);
  await doIt('run', 'delivery', '--name', 'repeated');
  await doIt('run', 'delivery', '--name', 'working-model');
  const inventory = await doIt('runs', 'delivery');
  assert.deepEqual(ids(inventory.retained), ['one-server', 'working-model']);
  assert.deepEqual(inventory.retained[0].reasons, ['Contrast · ' + reason]);
  assert.equal(old.keep, reason);
  await assert.rejects(doIt('keep', 'delivery', old.id, '--because', reason), /already has a reason/);
  assert.equal((await doIt('read', 'delivery', 'once', '--run', old.id)).result.keep, reason);
  assert.deepEqual(ids((await doIt('prune', 'delivery')).removable), ['repeated']);
  const release = ['prune', 'delivery', '--release'];
  const plan = await doIt(...release, old.id);
  assert.ok(print('prune', plan).trimEnd().endsWith(' --release one-server --apply ' + plan.plan));
  await assert.rejects(doIt(...release, 'working-model', '--apply', plan.plan), /Keep working-model/);
  await assert.rejects(doIt(...release, 'absent'), /No run/);
  assert.deepEqual(ids((await doIt(...release, old.id)).removable), [old.id]);
  await doIt(...release, old.id, '--apply', plan.plan);
  assert.equal(JSON.parse(read(path('repeated'))).id, 'repeated');
  assert.deepEqual(ids((await doIt('runs', 'delivery')).retained), ['working-model']);
});

test('after a revert a maintainer can keep an old failure without changing the selected evidence', native, async (t) => {
  const { doIt, root, read, write, define, run: invoke } = fixture(t);
  await doIt('root');
  define('forma/count', [request('safe', 'check')]);
  const source = 'forma/count/implementations/count.spock';
  const run = 'forma/count/runs/too-many.json';
  const note = 'forma/count/contrasts/too-many.json';
  await doIt('run', 'count', '--name', 'guarded');
  write(source, counter.replace('self.v < 2', 'self.v < 3'));
  const failed = await doIt('run', 'count', '--name', 'too-many');
  assert.equal(failed.answers[0].outcome, 'counterexample');
  const bytes = read(run);
  write(source, counter);
  const reading = () => doIt('read', 'count');
  const before = await reading();
  assert.deepEqual(ids(before.runs), ['guarded']);
  assert.deepEqual(ids((await doIt('prune', 'count')).removable), ['too-many']);
  assert.equal((await doIt('index')).state, 'refreshed');
  assert.equal((await doIt('index')).state, 'reused');

  const because = 'Changing the guard to three admits an extra increment.';
  const keep = () => doIt('keep', 'count', 'too-many', '--because', because);
  const kept = await keep();
  assert.equal(kept.runDigest, failed.digest);
  assert.equal(read(run), bytes);
  assert.match(print('keep', kept), /Kept too-many as a contrast/);
  await assert.rejects(keep(), /already has a reason/);
  assert.equal((await doIt('index')).state, 'refreshed');
  const after = await reading();
  assert.deepEqual(after.experiments, before.experiments);
  assert.deepEqual(after.findings, before.findings);
  assert.deepEqual(after.review, []);
  assert.deepEqual(ids(after.runs), ['guarded', 'too-many']);
  assert.match(print('read', after), /Contrast · too-many · Changing the guard/);
  const { result: handoff, selection } = await invoke(['handoff', 'count']);
  assert.deepEqual(handoff.contrasts, [{ run: 'too-many', digest: failed.digest, because, experiments: ['safe'] }]);
  assert.match(print('handoff', handoff, selection), /Contrast · too-many · Changing the guard.*read count safe --run too-many/s);
  const named = await doIt('read', 'count', 'safe', '--run', 'too-many');
  assert.equal(named.result.status, 'historical');
  assert.equal(named.result.keep, because);
  assert.deepEqual(named.result.changes, ['source implementations/count.spock']);
  assert.equal(named.result.sourceChanges.length, 1);
  assert.match(named.result.sourceChanges[0].before, /self.v < 3/);
  assert.match(named.result.sourceChanges[0].after, /self.v < 2/);
  assert.match(print('read', named), /Selected today · guarded · no-counterexample.*Under test in too-many.*First source change/s);
  assert.match(print('read', named), /Contrast · Changing the guard/);
  assert.deepEqual(await doIt('read', 'count', '--run', 'too-many'), failed);
  const exported = (await doIt('explore', '--json')).theories[0];
  assert.deepEqual(ids(exported.runs), ['guarded', 'too-many']);
  assert.equal(exported.contrasts[0].because, because);
  const none = await doIt('prune', 'count');
  assert.doesNotMatch(print('prune', none), /--apply/);
  assert.deepEqual((await doIt('prune', 'count', '--apply', none.plan)).removable, []);

  const release = ['prune', 'count', '--release', 'too-many'];
  const plan = await doIt(...release);
  assert.equal(plan.removable[0].noteDigest, kept.digest);
  assert.match(print('prune', plan), /contrasts\/too-many.json/);
  assert.equal(read(run), bytes);
  assert.deepEqual(JSON.parse(read(note)), kept);
  write(source, counter.replace('self.v < 2', 'self.v < 3'));
  await assert.rejects(doIt(...release, '--apply', plan.plan), /Keep too-many/);
  write(source, counter);
  await doIt(...release, '--apply', plan.plan);
  assert(!existsSync(join(root, run)));
  assert(!existsSync(join(root, note)));
  assert.deepEqual(await reading(), before);
  assert.deepEqual((await doIt('handoff', 'count')).contrasts, []);
});

test('a contrast cannot attach to a different run with the same name after a merge', native, async (t) => {
  const { root, doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const save = () => doIt('run', 'delivery', 'once', '--name', 'lost-reply');
  const run = path('lost-reply');
  const note = 'forma/delivery/contrasts/lost-reply.json';
  await save();
  const original = read(run);
  unlinkSync(join(root, run));
  await doIt('run', 'delivery', 'forget', '--name', 'lost-reply');
  const sibling = read(run);
  write(run, original);
  await doIt('keep', 'delivery', 'lost-reply', '--because', 'The first retry still has its receipt.');
  const kept = read(note);
  const plan = await doIt('prune', 'delivery');
  unlinkSync(join(root, run));
  await assert.rejects(save(), /Restore the matching pair/);
  assert(!existsSync(join(root, run)));
  write(run, sibling);
  await assert.rejects(doIt('read', 'delivery'), /different run.*contrasts/);
  await assert.rejects(doIt('prune', 'delivery', '--release', 'lost-reply', '--apply', plan.plan), /different run/);
  assert.equal(read(note), kept);
  assert.equal(read(run), sibling);
  write(run, original);
  write(note, kept + ' ');
  await assert.rejects(doIt('prune', 'delivery', '--apply', plan.plan), /digest/);
  write(note, kept);
  assert.equal((await doIt('runs', 'delivery')).retained[0].id, 'lost-reply');
});

test('structured references reserve run names even inside a finding, regardless of wording', () => {
  const experiment = {
    run: 'partial', compared: [{ run: 'visible' }],
    changes: ['Observed fields changed since run example — a field dropped out.'],
    because: 'The caller receives an acknowledgement in run example.',
  };
  const finding = {
    pins: [{ id: 'path', run: 'current', fieldReview: { run: 'fields', compared: [{ run: 'difference' }] } }],
    confirmation: { changes: ['path has different evidence in run example'], compared: [{ run: 'contrary' }],
      pins: [{ run: 'original', review: experiment }] },
  };
  assert.deepEqual([...reservedRunNames([finding], [])].sort(),
    ['contrary', 'current', 'difference', 'fields', 'original', 'partial', 'visible']);
  assert.deepEqual([...reservedRunNames([], [experiment])].sort(), ['partial', 'visible']);
});

test('a confirmed finding keeps the earlier interpretation when identical answers let a superseded review leave', native, async (t) => {
  const { doIt, define, save } = fixture(t);
  const folder = 'forma/count';
  const doc = define(folder, [request('safe', 'check')]);
  await doIt('run', 'count', '--name', 'original');
  doc.experiments[0].limits.push('Starting at zero.');
  save(folder, doc);
  // A citation keeps the words of the review. The record keeps its inputs.
  const { basis, ...first } = await doIt('confirm', 'count', 'experiment', 'safe', '--because', 'The initial state sets the count to zero.');
  await doIt('find', 'count', 'bound', '--on', 'safe', '--conclusion', 'The value stays below three.',
    '--because', 'The guard stops further increments.', '--reopen', 'The guard changes.');
  doc.experiments[0].limits.push('A single writer.');
  save(folder, doc);
  await doIt('run', 'count', '--name', 'one-writer');
  const f = await doIt('confirm', 'count', 'finding', 'bound', '--because', 'The counter has a single increment action.');
  assert.deepEqual(f.confirmation.pins[0].review, first);
  const plan = await doIt('prune', 'count');
  assert.equal(plan.removable[0].reviews[0].digest, first.digest);
  await doIt('prune', 'count', '--apply', plan.plan);
  const reading = await doIt('read', 'count', '--finding', 'bound');
  assert.deepEqual(reading.finding.confirmation.pins[0].review, first);
  assert.match(print('read', reading), /Earlier judgement · .*original\s+Reviewed interpretation · The initial state sets/);
  assert.equal(reading.finding.state, 'current');
  await assert.rejects(doIt('run', 'count', '--name', 'original'), /reference reserves/);
  doc.experiments[0].limits.push('No other action.');
  save(folder, doc);
  await doIt('run', 'count', '--name', 'one-action');
  const next = await doIt('confirm', 'count', 'finding', 'bound', '--because', 'An increment is the only transition.');
  assert.equal(next.confirmation.previous, f.digest);
  assert.equal(next.confirmation.pins[0].run, 'one-writer');
  assert.equal(next.confirmation.pins[0].review, undefined);
  assert.doesNotMatch(print('read', await doIt('read', 'count', '--finding', 'bound')), /initial state sets/);
  // The first record survives in version control only. No live reference reserves its name.
  const distinct = await doIt('run', 'count', '--name', 'original');
  assert.notEqual(distinct.digest, first.runDigest);
  assert.equal((await doIt('read', 'count', '--finding', 'bound')).finding.state, 'current');
});

test('a confirmation keeps the earlier file when the verdict agrees but the explored states differ', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  define('forma/count', [request('safe', 'check')]);
  await doIt('run', 'count', '--name', 'two-increments');
  await doIt('find', 'count', 'bound', '--on', 'safe', '--conclusion', 'The value stays below three.',
    '--because', 'The guard stops further increments.', '--reopen', 'The guard changes.');
  write('forma/count/implementations/count.spock', counter.replace('self.v < 2', 'self.v < 1'));
  await doIt('run', 'count', '--name', 'one-increment');
  await doIt('confirm', 'count', 'finding', 'bound', '--because', 'The tighter guard preserves the bound.');
  await assert.rejects(doIt('prune', 'count', '--release', 'two-increments'), /Earlier basis of bound/);
});

test('a confirmation keeps the earlier reference without a duplicate result and still protects citations and blocked inputs', native, async (t) => {
  const { doIt, read, write, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('run', 'delivery', '--name', 'receipt');
  await doIt(...cite);
  const file = 'forma/delivery/analysis/once.json';
  const scope = JSON.parse(read(file));
  scope.limits.push('A single in-memory server.');
  write(file, scope);
  await doIt('run', 'delivery', '--name', 'qualified');
  await doIt('confirm', 'delivery', 'finding', 'durability', '--because', 'Only the scope wording changed.');
  await doIt('run', 'delivery', '--name', 'unchanged');
  const release = async (id) => {
    const args = ['prune', 'delivery', '--release', id];
    return doIt(...args, '--apply', (await doIt(...args)).plan);
  };
  const confirmation = (await doIt('read', 'delivery')).findings[0].confirmation;
  assert.equal(confirmation.pins[0].run, 'receipt');
  assert.deepEqual(ids((await doIt('runs', 'delivery')).retained), ['qualified', 'unchanged']);
  await release('receipt');
  assert.deepEqual((await doIt('read', 'delivery')).findings[0].confirmation, confirmation);
  await assert.rejects(doIt('run', 'delivery', '--name', 'receipt'), /reference reserves/);
  await assert.rejects(release('qualified'), /Cited by durability/);
  await doIt('run', 'delivery', '--name', 'current');
  unlinkSync(join(root, 'forma/delivery/designs/delivery.spock'));
  await assert.rejects(release('unchanged'), /Blocked experiment/);
  assert.equal(readdirSync(join(root, 'forma/delivery/runs')).length, 3);
});

test('reverting an input restores the matching result and keeps other histories only by request', native, async (t) => {
  const { doIt, define, write, root } = fixture(t);
  define('forma/count', [request('safe', 'check')]);
  await doIt('run', 'count', '--name', 'bound-of-two');
  write('forma/count/implementations/count.spock', counter.replace('self.v < 2', 'self.v < 3'));
  await doIt('run', 'count', '--name', 'counterexample', '--keep', 'The old guard admits three increments.');
  write('forma/count/implementations/count.spock', counter);
  const current = (await doIt('read', 'count')).experiments[0];
  assert.equal(current.run, 'bound-of-two');
  const pair = await doIt('compare', 'count', 'safe', 'count', 'safe', '--right-run', 'counterexample');
  assert.equal(pair.left.run, 'bound-of-two');
  assert.equal(pair.right.run, 'counterexample');
  unlinkSync(join(root, 'forma/count/analysis/safe.json'));
  const cleanup = await doIt('prune', 'count');
  assert.deepEqual(ids(cleanup.removable), ['bound-of-two']);
  assert.deepEqual(ids(cleanup.retained), ['counterexample']);
});

test('a run stays when the reading would change without it, although nothing names it', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  const source = counter.replace('v: Nat,', 'v: Nat, attempt: Nat,').replace('v: 0 }', 'v: 0, attempt: 1 }');
  const trace = request('history', 'trace', { trace: 'conformance/test.ndjson', observes: ['v'] });
  const record = async (name, state, ...keep) => {
    write('forma/count/conformance/test.ndjson', JSON.stringify({ state }) + '\n');
    await doIt('run', 'count', '--name', name, ...keep);
  };
  define('forma/count', [trace], source);
  await record('narrow', { v: 0 }, '--keep', 'The first recording.');
  // The same ID asks something else for a while.
  rmSync(join((await doIt('areas')).root, 'forma/count/conformance/history.json'));
  define('forma/count', [request('history', 'check')], source);
  await doIt('run', 'count', '--name', 'between');
  rmSync(join((await doIt('areas')).root, 'forma/count/analysis/history.json'));
  define('forma/count', [trace], source);
  await record('wide', { v: 0, attempt: 1 });
  assert.equal((await doIt('read', 'count')).experiments[0].state, 'current');
  // Without it the two recordings would stand next to each other.
  const { retained, removable } = await doIt('prune', 'count');
  assert.deepEqual(retained.find((r) => r.id === 'between').reasons, ['Preserves the current reading']);
  assert.deepEqual(removable, []);
});

test('every other answer stays while the one that a conclusion cites is lost', native, async (t) => {
  const { doIt, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('run', 'delivery', 'once', '--name', 'cited');
  await doIt(...cite);
  for (const name of ['second', 'third']) await doIt('run', 'delivery', 'once', '--name', name);
  assert.deepEqual(ids((await doIt('prune', 'delivery')).removable), ['second']);
  unlinkSync(join(root, path('cited')));
  const { retained, removable } = await doIt('prune', 'delivery');
  assert.deepEqual(retained.find((r) => r.id === 'second').reasons, ['Missing citation in durability']);
  assert.deepEqual(removable, []);
  // The page of a theory counts what it still uses.
  assert.match(print('read', await doIt('read', 'delivery')), /\n2 retained runs · /);
});

const recorded = (theory, run, id) => JSON.parse(readFileSync(new URL('../../../examples/reminders/forma/' + theory + '/runs/' + run + '.json', import.meta.url), 'utf8'))
  .answers.find((a) => a.id === id);

test('two answers are the same only when the tools established the same facts', () => {
  const check = recorded('attempts', 'retry-after-stop', 'duplicate'), drive = recorded('attempts', 'retry-after-stop', 'one-call');
  const edited = (answer, edit) => { const other = structuredClone(answer); edit(other); return signature(other) === signature(answer); };
  for (const [answer, edit] of [
    [check, (a) => { a.version = '0.18.0 (Z3 4.0.0)'; }], [check, (a) => { a.fairness.push({ kind: 'weak', action: 'Queue::send' }); }],
    [check, (a) => { a.properties[0].name = 'Queue::other'; }], [check, (a) => { a.constants.push({ name: 'TOP', value: '2' }); }],
    [check, (a) => { a.restrictions.push({ kind: 'state constraint', name: 'Queue::small' }); }], [check, (a) => { a.native.distinct++; }],
    [drive, (a) => { a.episodes[0].at(-1).response.state.more = 1; }], [drive, (a) => { a.missing.push('minute'); }], [drive, (a) => { a.config.seeds++; }],
  ]) assert.equal(edited(answer, edit), false, edit.toString());
  // Another day and another machine are no other result.
  for (const [answer, edit] of [[check, (a) => { a.native.seconds = 9; }], [drive, (a) => { a.native.replay = 'elsewhere'; a.native.detail = 'In other words.'; }]]) {
    assert.equal(edited(answer, edit), true, edit.toString());
  }
});

test('a saved report is read again by the rules of today', () => {
  const drive = recorded('attempts', 'retry-after-stop', 'one-call'), trace = recorded('attempts', 'same-requests', 'after-snooze');
  const other = 'The current reader interprets the saved report differently.';
  assert.deepEqual([drive, trace].map(checkInterpretation), [undefined, undefined]);
  assert.ok(drive.failureEpisode);
  for (const answer of [{ ...drive, failureEpisode: drive.failureEpisode + 1 }, { ...drive, outcome: 'matches' }, { ...trace, missing: ['call'] }]) {
    assert.equal(checkInterpretation(answer), other);
  }
});
