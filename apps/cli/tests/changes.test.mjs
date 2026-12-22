import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { command } from '../src/commands.mjs';
import { print } from '../src/print.mjs';
import { fixture, repository, request } from './fixture.mjs';

const model = 'forma/delivery/designs/delivery.spock';

test('one or more explicit paths can be absolute, missing or relative to a nested directory', async (t) => {
  const { doIt, root, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await assert.rejects(doIt('impact'), /Git|worktree/);
  await assert.rejects(doIt('impact', '../outside'), /Unsafe path/);
  await assert.rejects(doIt('impact', model, '--base', 'HEAD'), /paths or --base/);
  const nested = join(root, 'new folder');
  mkdirSync(nested);
  symlinkSync(nested, join(root, 'alias'));
  await assert.rejects(doIt('impact', 'alias/file'), /symbolic link/);
  const { result } = await command(['impact', '../' + model, join(root, model), 'missing path'], nested);
  assert.deepEqual(result.files, [model, 'new folder/missing path']);
  assert.deepEqual(result.unused, ['new folder/missing path']);
  assert.deepEqual(result.missing, ['new folder/missing path']);
  assert.match(print('impact', result), /No regular file at "new folder\/missing path"/);
  assert.equal(result.affected.length, 3);
  assert.match(print('impact', result), /No declared dependency for 1 file/);
  assert.equal((await doIt('impact', join(root, model))).path, model);
  // Below a file there is nothing, as when a program took the place of a folder.
  assert.deepEqual((await doIt('impact', model + '/main')).missing, [model + '/main']);
  // A link above the project leads into it, even to a file that is gone.
  const above = join(fixture(t).root, 'link');
  symlinkSync(root, above);
  assert.deepEqual((await doIt('impact', join(above, model), join(above, 'gone/file'))).files, [model, 'gone/file']);
  write('worker/forma/empty/theory.json', {});
  const selected = await doIt('impact', model, 'new folder', '--area', 'forma');
  assert.equal(selected.selection.area, 'forma');
  assert.deepEqual(selected.issues, []);
  assert.equal((await doIt('impact', model, 'new folder')).issues.length, 1);
});

test('a Git change groups the affected experiments, lists both sides of a move and leaves the index alone', async (t) => {
  const { doIt, root, write, read } = fixture(t);
  const git = repository(root);
  await doIt('init', 'delivery', '--example');
  write('.gitignore', '*.ignored\n');
  write('note.ignored', 'hidden');
  const implementation = 'src/job file.js';
  write(implementation, 'start');
  git('add', '.');
  const before = await doIt('impact');
  assert.equal(before.change.commit, null);
  assert.ok(before.files.includes(model));
  assert.ok(!before.files.includes('note.ignored'));
  git('commit', '-m', 'Before');
  const first = git('rev-parse', 'HEAD');
  // A copied or touched file has a new time and the same bytes.
  utimesSync(join(root, model), new Date(), new Date(Date.now() + 5000));
  // Git would keep half of a split index in its own folder, whoever asked.
  git('config', 'core.splitIndex', 'true');
  const clean = await doIt('impact');
  assert.deepEqual(clean.files, []);
  assert.deepEqual(readdirSync(join(root, '.git')).filter((name) => name.startsWith('sharedindex')), []);
  git('config', '--unset', 'core.splitIndex');
  assert.match(print('impact', clean), /No changed files/);
  git('mv', implementation, 'worker.js');
  const path = 'forma/delivery/analysis/once.json';
  write(path, read(path) + '\n');
  write(model, read(model) + '\n');
  write('ordinary file', 'untracked');
  const index = () => readFileSync(join(root, '.git/index'));
  const original = index();
  const change = await doIt('impact');
  assert.deepEqual(index(), original);
  assert.deepEqual(change.change, { base: 'HEAD', commit: first });
  assert.deepEqual(change.files, [path, model, 'ordinary file', implementation, 'worker.js']);
  assert.deepEqual(change.unused, ['ordinary file', implementation, 'worker.js']);
  assert.equal(change.affected.length, 3);
  const once = change.affected.find((q) => q.experiment === 'once');
  assert.equal(once.effect, 'rerun');
  assert.deepEqual(once.files, [{ path, roles: ['definition'], effect: 'review' },
    { path: model, roles: ['source'], effect: 'rerun' }]);
  assert.match(print('impact', change), /Git changes since HEAD .*5 files · 3 affected experiments/);
  git('add', '.');
  git('commit', '-m', 'After');
  assert.deepEqual((await doIt('impact')).files, []);
  const earlier = await doIt('impact', '--base', 'HEAD^');
  assert.equal(earlier.change.commit, first);
  assert.deepEqual(earlier.files, change.files);
  await assert.rejects(doIt('impact', '--base', 'absent'), /No commit/);
});

test('a renamed scheduler leads back to each editable watch, including shared assumptions, once', async (t) => {
  const { root, doIt, read, write } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const from = 'src/scheduler/scheduler.js', to = 'src/scheduler/clock.js';
  renameSync(join(root, from), join(root, to));
  const before = await doIt('impact', from, to);
  assert.equal(before.affected.length, 7);
  assert.ok(before.affected.every((a) => a.state === 'blocked'));
  assert.deepEqual(before.unused, [to]);
  assert.deepEqual(before.missing, [from]);
  const dir = 'forma/attempts/';
  const terms = dir + 'vocabulary.json';
  const locations = [
    ...['after-snooze', 'after-stop', 'driver', 'one-call'].map((id) => [dir + 'conformance/' + id + '.json', id]),
    [terms, 'assumption:after-send'], [terms, 'assumption:observer'],
  ];
  assert.deepEqual(before.declarations, [
    ...locations.map(([file, id]) => ({ path: from, file, id, field: 'watch' })),
    { path: from, file: 'forma/components/scheduler/behaviours/retry.json', id: 'retry', field: 'files' },
    { path: from, file: 'forma/system.json', id: 'scheduler', field: 'files' },
  ]);
  assert.match(print('impact', before), /scheduler\.js → forma\/attempts\/vocabulary.json · assumption:observer · watch/);
  const review = (await doIt('review')).work.find((w) => w.id === 'after-snooze');
  assert.match(review.reasons[0], /after-snooze.json · after-snooze · watch.*vocabulary.json · assumption:observer · watch/);
  for (const file of new Set(before.declarations.map((d) => d.file))) {
    write(file, read(file).replaceAll(from, to));
  }
  const after = await doIt('impact', from, to);
  assert.deepEqual(after.unused, [from]);
  assert.deepEqual(after.missing, [from]);
  assert.equal(after.affected.filter((a) => a.state === 'stale').length, 2);
  assert.equal(after.affected.filter((a) => a.state === 'review').length, 5);
  assert.deepEqual(after.declarations, before.declarations.map((d) => ({ ...d, path: to })));
  const places = async (path) => (await doIt('impact', dir + 'conformance/' + path)).declarations;
  assert.deepEqual((await places('record.mjs')).map((d) => d.field), ['recorder.entry', 'recorder.entry']);
  assert.deepEqual((await places('driver.mjs')).map((d) => d.field), ['driver', 'driver']);
  assert.deepEqual((await places('retry.ndjson')).map((d) => d.field), ['trace']);
});

test('a selected area retains declaration paths in a different owner even for missing inputs', async (t) => {
  const { doIt, save, define, read, write } = fixture(t);
  const base = define('worker/forma/bound', []);
  base.subjects = [{ id: 'assumption:limit', meaning: 'Two calls at most.', watch: ['project:lib/bound.js'] }];
  base.models[0].assumes = ['limit'];
  save('worker/forma/bound', base);
  const root = 'editor/forma/delivery';
  await doIt('init', 'delivery', '--example', '--area', 'editor/forma');
  const doc = JSON.parse(read(root + '/theory.json'));
  doc.models[0].imports = ['worker/forma/bound#main'];
  save(root, doc);
  const options = ['--area', 'editor/forma'];
  const part = await doIt('impact', 'lib/bound.js', ...options);
  assert.deepEqual(part.declarations, [{ path: 'lib/bound.js', file: 'worker/forma/bound/vocabulary.json',
    id: 'assumption:limit', field: 'watch' }]);
  assert.equal(part.affected.length, 3);
  const reading = await doIt('review', ...options);
  assert.ok(reading.work.every((w) => w.reasons[0].includes('worker/forma/bound/vocabulary.json · assumption:limit · watch')));
  write('lib/bound.js', 'const bound = 2');
  const local = root + '/designs/delivery.spock';
  write(local, read(local).replace('const REMEMBER = true;', 'const REMEMBER = false;'));
  const blocked = (await doIt('review', ...options)).work.find((item) => item.id === 'once');
  assert.match(blocked.reasons[0], /Lost binding.*editor\/forma\/delivery\/vocabulary.json/);
  const files = await doIt('impact', root + '/designs/delivery.spock', ...options);
  assert.deepEqual(files.declarations.map(({ file, id, field }) => [file, id, field]), [
    [root + '/theory.json', 'service', 'file'],
    ...['assumption:retention', 'property:one-change'].map((id) => [root + '/vocabulary.json', id, 'bindings[].file']),
  ]);
});

test('a Git comparison leaves configured helpers idle and refuses an ignored project', async (t) => {
  const { doIt, root, write } = fixture(t);
  const git = repository(root);
  write('.gitignore', 'ignored/\n');
  write('ignored/notes', 'one');
  write('.gitattributes', '*.txt filter=log-test\n');
  write('version.txt', 'before');
  git('add', '.');
  git('commit', '-m', 'Before');
  git('config', 'filter.log-test.clean', 'echo called > marker && cat');
  git('config', 'filter.log-test.required', 'true');
  git('config', 'core.fsmonitor', 'echo called > marker');
  write('version.txt', 'after');
  assert.deepEqual((await doIt('impact')).files, ['version.txt']);
  assert.equal(existsSync(join(root, 'marker')), false);
  await assert.rejects(command(['--project', 'ignored', 'impact'], root), /Git ignores/);
  await assert.rejects(command(['--project', '.git', 'impact'], root), /outside a Git worktree/);
  assert.deepEqual((await command(['--project', 'ignored', 'impact', 'notes'], root)).result.files, ['notes']);
});

// A script can save, commit and edit within one second. Git then has only
// the age of its index to tell it that the times prove nothing.
test('an edit of the same size in the second of the last commit is still a change', async (t) => {
  const { root, write, doIt } = fixture(t);
  const git = repository(root), then = new Date(Math.floor(Date.now() / 1000 - 60) * 1000);
  const save = (path, text) => { write(path, text); utimesSync(join(root, path), then, then); };
  await doIt('init', 'delivery', '--example');
  git('config', 'core.trustctime', 'false');
  save('prices', '10');
  git('add', '.');
  git('commit', '-m', 'Before');
  // The index is written at the very end of that second. Rounded, its time
  // would fall into the next one.
  const late = then / 1000 + 0.9997;
  utimesSync(join(root, '.git/index'), late, late);
  save('prices', '11');
  assert.deepEqual((await doIt('impact')).files, ['prices']);
});

test('a file under another spelling leads to whatever names it, and only while the disk finds it there', async (t) => {
  const { root, doIt, define, write } = fixture(t), path = 'src/Caf\u00e9.js';
  define('forma/count', [request('main', 'check', { watch: [path] })]);
  write(path, 'export const limit = 2;');
  const others = ['src/Cafe\u0301.js', 'SRC/Caf\u00e9.js'], reached = async (name) => (await doIt('impact', name)).affected.map((v) => v.experiment);
  if (!others.every((name) => existsSync(join(root, name)))) return t.skip('This disk tells the spellings apart.');
  for (const name of [path, ...others]) assert.deepEqual(await reached(name), ['main'], name);
  rmSync(join(root, path));
  assert.deepEqual([await reached(path), await reached(others[1])], [['main'], []]);
});

test('an explicit project and a detached worktree keep changes relative to the selected directory', async (t) => {
  const { root, write } = fixture(t);
  const git = repository(root);
  write('outside.txt', 'one');
  write('shop/prices', '10');
  const local = async (...args) => (await command(['--project', 'shop', ...args], root)).result;
  await local('init', 'delivery', '--example');
  git('add', '.');
  git('commit', '-m', 'Before');
  git('checkout', '--detach', 'HEAD');
  write('outside.txt', 'two');
  write('another', 'elsewhere');
  write('shop/prices', '11');
  write('shop/untracked', 'new');
  write('shop/' + model, 'changed');
  const result = await local('impact');
  assert.deepEqual(result.files, [model, 'prices', 'untracked']);
  assert.equal(result.affected.length, 3);
  assert.equal((await local('impact', model)).path, model);
});

test('a file answers for every spelling under which the disk finds it, and for each of them once', async (t) => {
  const { root, doIt, define, write } = fixture(t);
  write('src/Store.js', 'one');
  if (!existsSync(join(root, 'src/store.js'))) return t.skip('This disk tells the two spellings apart.');
  define('forma/bounds', [request('first', 'check', { watch: ['src/Store.js'] }), request('second', 'check', { watch: ['SRC/store.js'] })]);
  const asked = async (...paths) => {
    const { affected, declarations, unused } = await doIt('impact', ...paths);
    return [affected.map((v) => v.experiment + ' ' + v.files.map((f) => f.path)), declarations.map((d) => d.path), unused];
  };
  const both = [['first src/Store.js', 'second SRC/store.js'], ['SRC/store.js', 'src/Store.js'], []];
  for (const path of ['src/Store.js', 'SRC/store.js', 'src/store.js', 'SRC/STORE.JS']) {
    const [affected, places, unused] = await asked(path);
    assert.deepEqual([affected.toSorted(), places.toSorted(), unused], both, path);
  }
  // The two ways to write an accent are two spellings as well.
  write('src/caf\u00e9.js', 'one');
  define('forma/bounds', [request('first', 'check', { watch: ['src/cafe\u0301.js'] })]);
  assert.deepEqual((await asked('src/caf\u00e9.js'))[0], ['first src/cafe\u0301.js']);
});

test('a rename of one letter keeps the old name declared and shows the new one as undeclared', async (t) => {
  const { root, doIt, define, write } = fixture(t), git = repository(root);
  write('.gitignore', '.index\n');
  write('src/math.js', 'one');
  define('forma/bounds', [request('first', 'check', { watch: ['src/math.js'] })]);
  git('add', '.');
  git('commit', '-m', 'Before');
  git('mv', 'src/math.js', 'src/Math.js');
  const { files, affected, declarations, unused } = await doIt('impact');
  assert.deepEqual(files, ['src/Math.js', 'src/math.js']);
  assert.deepEqual(affected.map((v) => v.files.map((f) => f.path)), [['src/math.js']]);
  assert.deepEqual([declarations.length, unused], [1, ['src/Math.js']]);
});

test('what Git advises can be copied, and a worktree without its repository is not taken for no worktree', async (t) => {
  const { root, doIt, write } = fixture(t);
  await assert.rejects(doIt('impact'), /^Error: Use forma --project \. impact FILE outside a Git worktree\.$/);
  const git = repository(root);
  write('app.js', 'one');
  git('add', '.');
  git('commit', '-m', 'Before');
  process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER = '1';
  t.after(() => { delete process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER; });
  await assert.rejects(doIt('impact'), (error) => {
    const advice = error.message.split('\n').find((line) => line.includes('safe.directory'));
    assert.ok(advice.trim().endsWith(root), 'the folder ends the line');
    return error.message.endsWith('\nSupply one or more paths to forma --project . impact.');
  });
  delete process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER;
  const other = fixture(t).root;
  git('worktree', 'add', '--quiet', '--force', join(other, 'linked'));
  renameSync(join(root, '.git'), join(root, 'elsewhere'));
  await assert.rejects(command(['--project', 'linked', 'impact'], other), /Cannot read Git changes\. fatal: not a git repository: .*\nSupply one or more paths/);
});
