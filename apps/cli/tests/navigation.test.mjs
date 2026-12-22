import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFile } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, linkSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { readNavigation, readProject } from '../../../library/src/index.mjs';
import { consequences, dependencies } from '../../../library/src/dependencies.mjs';
import { projectMap } from '../../../library/src/map.mjs';
import { allReadings } from '../../../library/src/reading.mjs';
import { directory } from '../../../library/src/navigation/index.mjs';
import { format } from '../../../library/src/navigation/schema.mjs';
import { decodeText, discover } from '../../../library/src/project.mjs';
import { unseal } from '../../../library/src/record/json.mjs';
import { fixture, repository } from './fixture.mjs';

const projectPath = 'forma/.index/forma.sqlite';
const indexPath = (root) => join(root, projectPath);
const sample = (t) => {
  const f = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), f.root,
    { recursive: true, filter: (path) => !path.endsWith('/.index') });
  f.write('forma/view.json', { format: 1, title: 'Reminders' });
  return f;
};
const impact = (project, theories, paths) => consequences(project, theories, paths, dependencies(project, theories));
const execute = promisify(execFile);
const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));

test('one ignored SQLite file contains file roles and relationships, without native payloads', async (t) => {
  const { root, doIt } = sample(t);
  const git = repository(root);
  const first = await doIt('index');
  assert.equal(first.state, 'refreshed');
  assert.equal(first.file, projectPath);
  assert.deepEqual(first.counts, { accounts: 3, behaviours: 4, properties: 3, assumptions: 5,
    participants: 8, interactions: 5, theories: 2, models: 5, experiments: 21, findings: 5, check_links: 3, meanings: 9, files: 78 });
  assert.equal(git('check-ignore', '--', projectPath), projectPath);
  assert(!git('status', '--porcelain', '--untracked-files=all').includes('.index/'));
  const before = readFileSync(indexPath(root));
  const db = new DatabaseSync(indexPath(root), { readOnly: true });
  const count = (table) => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
  try {
    for (const name of ['evidence', 'citations', 'refinements', 'subject_uses', 'model_imports', 'experiment_files',
      'check_files', 'finding_files', 'declarations', 'members', 'branches', 'branch_members']) assert(count(name), name);
    assert.equal(db.prepare("SELECT count(*) n FROM experiment_files WHERE path='src/scheduler/scheduler.js' AND effect='rerun'").get().n, 2);
    assert.equal(db.prepare("SELECT count(*) n FROM sqlite_schema WHERE name IN ('runs', 'theories_snapshot', 'recordings')").get().n, 0);
  } finally { db.close(); }
  for (const term of ['"episodes":', '"native":', 'action interrupt(self)', root]) assert(!before.includes(term), term);
  assert.equal((await doIt('index')).state, 'reused');
  const project = discover(root), data = allReadings(project);
  const expected = projectMap(project, data);
  assert.deepEqual(await doIt('map'), expected);
  assert.deepEqual(readProject(root).map, expected);
  for (const s of dependencies(project, data.theories).subjects) {
    assert.deepEqual(readNavigation(root, { kind: 'subject', subject: s.id }).meanings, s.meanings);
  }
  const paths = [...expected.files.map((f) => f.path).reverse(), 'unused'];
  assert.deepEqual(readNavigation(root, { kind: 'impact', paths }), { issues: [], ...impact(project, data.theories, paths) });
  assert.deepEqual(readFileSync(indexPath(root)), before);
  assert.equal((await doIt('index', '--rebuild')).state, 'refreshed');
  assert.equal((await doIt('index')).state, 'reused');
});

test('a theory has navigable declarations before any experiment uses them', async (t) => {
  const { root, doIt, save, write } = sample(t);
  await doIt('init', 'refunds', '--area', 'billing/forma');
  const key = 'billing/forma/theories/refunds';
  const term = 'assumption:duplicate';
  const file = key + '/vocabulary.json';
  const model = key + '/designs/fees.spock';
  const app = 'src/notify/notifier.js';
  const local = 'billing/policy.md';
  save(key, { format: 4, title: 'Refunds after a duplicate reminder', models: [
    { id: 'ledger', file: 'designs/fees.spock', meaning: 'A complaint opens one ledger entry.' },
  ] });
  write(model, '// Ledger design');
  write(local, 'One refund per occurrence.');
  write(file, { subjects: [{ id: term, meaning: 'A duplicate can be identified.',
    watch: ['policy.md', 'project:' + app] }] });
  const files = async () => (await doIt('view', 'files', '--theory', 'refunds')).groups;
  const groups = await files();
  assert.deepEqual(groups.map((g) => [g.name, g.items.map((x) => x.id)]), [
    ['Watched files', [local, app]], ['Models', [model]], ['Definitions', [key + '/theory.json', file]],
  ]);
  assert.deepEqual(groups[0].items[0].theories, [key]);
  assert(groups[0].items[1].theories.includes(key));
  const result = await doIt('impact', local);
  assert.deepEqual(result.affected, []);
  assert.deepEqual(result.unused, []);
  assert.deepEqual(result.declarations, [{ path: local, file, id: term, field: 'watch' }]);
  const shared = await doIt('impact', app);
  assert(shared.declarations.some((v) => v.id === term));
  assert(!shared.affected.some((v) => v.theory === key));
  assert.equal((await doIt('impact', model)).declarations[0].id, 'ledger');
  assert.equal((await doIt('index')).state, 'reused');
  write(local, 'One refund per charge.');
  assert.equal((await doIt('index')).state, 'refreshed');
  assert.deepEqual((await doIt('impact', local)).affected, []);
  const project = discover(root);
  assert.deepEqual((await doIt('map')).files, dependencies(project, allReadings(project).theories).files);
  write('src/notify/forma/view.json', { format: 1 });
  assert(!(await files()).flatMap((g) => g.items).some((r) => r.id === app));
  rmSync(join(root, file));
  assert.deepEqual((await doIt('impact', local)).unused, [local]);
  assert.deepEqual((await files()).flatMap((g) => g.items.map((v) => v.id)), [model, key + '/theory.json']);
});

test('edits with preserved times, external link changes and removed declarations refresh file and subject lookups', async (t) => {
  const { root, doIt, read, write } = sample(t);
  const check = async (state = 'refreshed') => assert.equal((await doIt('index')).state, state);
  await check();
  const app = 'src/scheduler/scheduler.js';
  const source = read(app);
  const before = statSync(join(root, app));
  const edited = source.replace('late', 'LATE');
  assert.notEqual(edited, source);
  write(app, edited);
  utimesSync(join(root, app), before.atime, before.mtime);
  assert((await doIt('impact', app)).affected.some((v) => v.state === 'stale'));
  await check('reused');
  write(app, source);
  await check();
  const checkFile = 'intent/behavior/snoozed-reminder-comes-back-once.md';
  const originalCheck = read(checkFile);
  write(checkFile, originalCheck.replace('notifies exactly', 'notifies promptly and exactly'));
  const work = await doIt('view', 'review');
  assert(work.groups.some((g) => g.name === 'Check links' && g.items.length === 2));
  const updated = await doIt('view', 'checks', '--filter', 'promptly');
  assert.equal(updated.groups[0].items.length, 1);
  assert.match(updated.groups[0].items[0].detail, /promptly/);
  assert((await doIt('map')).theories.some((t) => t.links.some((l) => l.savedClaim?.includes('notifies exactly'))));
  await check('reused');
  const editedAccount = (await doIt('view')).issues;
  assert.deepEqual(editedAccount.map((v) => [v.id, v.state]), [['behaviour/snooze', 'review']]);
  assert.match(editedAccount[0].reasons[0], /once-after-ten-minutes changed/);
  write(checkFile, originalCheck);
  await check();
  assert.deepEqual((await doIt('view')).issues, []);
  const exp = 'forma/attempts/conformance/after-stop.json';
  const moved = join(root, 'forma/attempts/conformance/earlier.json');
  renameSync(join(root, exp), moved);
  assert((await doIt('view')).issues.some((v) => v.theory === 'forma/attempts'));
  const vocabulary = 'forma/attempts/vocabulary.json';
  const terms = read(vocabulary);
  write(vocabulary, terms.replace('"after-stop"', '"earlier"'));
  const ids = async () => (await doIt('impact', app)).affected.map((q) => q.experiment);
  assert((await ids()).includes('earlier'));
  assert(!(await ids()).includes('after-stop'));
  rmSync(moved);
  write(vocabulary, terms.replace(/"after-stop",\s*/, ''));
  assert(!(await ids()).includes('earlier'));
  assert.deepEqual((await doIt('view')).issues, []);
  const run = 'forma/attempts/runs/retry-after-stop.json', contents = read(run);
  write(run, contents.slice(0, -1) + ' ');
  assert((await doIt('view')).issues.some((v) => v.theory === 'forma/attempts'));
  write(run, contents);
  assert.deepEqual((await doIt('view')).issues, []);
  await check('reused');
});

test('an obsolete index is rebuilt from project files, including each model meaning', async (t) => {
  const { doIt, root, write, read } = sample(t);
  const file = 'forma/attempts/theory.json';
  const doc = JSON.parse(read(file));
  doc.models.push({ id: 'wire', file: 'implementations/requests.spock', meaning: 'Wire format for retries.' });
  write(file, doc);
  const expected = await doIt('view', '--tree');
  const db = new DatabaseSync(indexPath(root));
  db.exec('ALTER TABLE properties RENAME TO unused_edges; DROP TABLE branches; ALTER TABLE models DROP COLUMN meaning');
  db.exec('PRAGMA user_version = ' + (format - 1));
  db.close();
  const rebuilt = await doIt('index');
  assert.equal(rebuilt.state, 'refreshed');
  assert.equal(rebuilt.format, format);
  assert.deepEqual(await doIt('view', '--tree'), expected);
  const matches = async (filter) => (await doIt('view', '--filter', filter)).groups.flatMap((g) =>
    g.items.flatMap((v) => (v.matchedModels ?? []).map((m) => m.id)));
  assert.deepEqual(await matches('wire format'), ['wire']);
  assert.deepEqual(await matches('notifier receives'), ['requests']);
  const current = new DatabaseSync(indexPath(root), { readOnly: true });
  assert.equal(current.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'unused_edges'").get(), undefined);
  current.close();
  assert.equal((await doIt('index')).state, 'reused');
});

test('an index is used again only by the same program, inside the same boundary and after a complete scan', async (t) => {
  const { root, doIt, read, write } = sample(t);
  const twice = async () => [(await doIt('index')).state, (await doIt('index')).state];
  assert.deepEqual(await twice(), ['refreshed', 'reused']);
  write('elsewhere/forma/view.json', { format: 1, title: 'A project of its own' });
  assert.deepEqual(await twice(), ['refreshed', 'reused']);
  // Another version can read the same files in another way.
  const home = join(import.meta.dirname, '../../..'), other = fixture(t).root;
  for (const path of ['library', 'base', 'apps/cli/package.json', 'apps/cli/src']) cpSync(join(home, path), join(other, path), { recursive: true });
  const theirs = async () => JSON.parse((await execute(process.execPath, [join(other, 'apps/cli/src/cli.mjs'), 'index', '--json'], { cwd: root })).stdout).state;
  assert.equal(await theirs(), 'reused', 'a copy of this program');
  appendFileSync(join(other, 'library/src/version.mjs'), '// Another version.\n');
  assert.equal(await theirs(), 'refreshed');
  // A second fault in a file would hide behind the first one.
  const entry = 'forma/components/queue/assumptions/extra.json', problem = async () => (await doIt('index')).issues[0].reasons[0];
  write(entry, '{');
  assert.doesNotMatch(await problem(), /needs/);
  write(entry, { title: 'Extra' });
  assert.match(await problem(), /statement needs text/);
  rmSync(join(root, entry));
  const lost = 'forma/attempts/analysis/possibilities.json';
  write(lost, { ...JSON.parse(read(lost)), examines: ['queue/nothing'] });
  assert.deepEqual(await twice(), ['refreshed', 'refreshed']);
});

test('a change while the index is built is never kept as what was there before', (t) => {
  const { root, read, write } = sample(t);
  const app = 'src/scheduler/scheduler.js', source = read(app);
  // The history is read after the files have been compared.
  directory(discover(root), () => (data, label) => {
    write(app, source + '// In between.\n');
    return unseal(decodeText(data), label);
  });
  write(app, source);
  const project = discover(root);
  assert.deepEqual(readNavigation(root, { kind: 'impact', paths: [app] }), { issues: [], ...impact(project, allReadings(project).theories, [app]) });
});

test('only a recognised, disposable index can be replaced', async (t) => {
  const { doIt, root } = sample(t);
  const expected = await doIt('view', '--tree');
  const file = indexPath(root);
  for (const change of [
    'PRAGMA application_id = 42',
    'PRAGMA user_version = ' + (format + 1),
    'PRAGMA user_version = 0',
    'DROP TABLE reading',
    'CREATE TABLE personal_notes (position INTEGER, body TEXT)',
    'CREATE VIEW notes AS SELECT * FROM reading',
  ]) {
    const db = new DatabaseSync(file);
    db.exec('PRAGMA user_version = ' + (format - 1));
    db.exec(change);
    db.close();
    const bytes = readFileSync(file);
    assert.equal((await doIt('index')).state, 'memory', change);
    assert.deepEqual(await doIt('view', '--tree'), expected);
    assert.deepEqual(readFileSync(file), bytes);
    rmSync(file);
    assert.equal((await doIt('index')).state, 'refreshed');
  }
});

test('a database that somebody else keeps in this place is read around and never written', async (t) => {
  const { root, doIt } = sample(t);
  const expected = await doIt('view', '--tree'), file = indexPath(root);
  const notes = "CREATE TABLE notes (body TEXT); INSERT INTO notes VALUES ('Leave this alone');";
  // A stranger first, then a copy of Forma's own index that is no longer one.
  for (const [mine, change] of [
    [false, notes], [false, notes + 'PRAGMA user_version = 3'], [false, notes + 'PRAGMA user_version = ' + format], [false, 'PRAGMA application_id = 77'],
    [true, 'PRAGMA application_id = 77'], [true, notes + 'CREATE TRIGGER tidy AFTER INSERT ON notes BEGIN DELETE FROM notes; END'],
  ]) {
    rmSync(file);
    if (mine) assert.equal((await doIt('index')).state, 'refreshed');
    const db = new DatabaseSync(file);
    db.exec(change);
    db.close();
    const bytes = readFileSync(file);
    assert.equal((await doIt('index')).state, 'memory', change);
    assert.deepEqual(await doIt('view', '--tree'), expected);
    assert.deepEqual(readFileSync(file), bytes, change);
  }
  // Behind a link the index of another project would be rewritten for this one.
  const other = join(fixture(t).root, 'other.sqlite');
  for (const link of [symlinkSync, linkSync]) {
    rmSync(file);
    assert.equal((await doIt('index', '--rebuild')).state, 'refreshed');
    const db = new DatabaseSync(file);
    db.exec("UPDATE reading SET inputs = 'another project'");
    db.close();
    renameSync(file, other);
    link(other, file);
    const bytes = readFileSync(other);
    assert.equal((await doIt('index')).state, 'memory', link.name);
    assert.deepEqual(readFileSync(other), bytes, link.name);
  }
});

test('an index never keeps a reading of files that changed while they were read', async (t) => {
  const { root, doIt, read, write } = sample(t);
  const app = 'src/scheduler/scheduler.js';
  // The reader asks how to decode a record after it has listed the files.
  const reading = directory(discover(root), () => write(app, read(app) + '// A later edit\n'));
  assert.equal(reading.theories.length, 2);
  assert.equal(reading.stamp, null);
  const db = new DatabaseSync(indexPath(root), { readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM reading').get().n, 0);
  db.close();
  assert.equal((await doIt('index')).state, 'refreshed');
});

test('a damaged row, missing cache, foreign file or link never wins over the project files', async (t) => {
  const { root, doIt, write, read } = sample(t);
  const view = await doIt('view');
  const path = indexPath(root);
  const db = new DatabaseSync(path);
  db.exec("UPDATE items SET label = 'Incorrect title' WHERE page = 'theories'");
  db.close();
  assert.deepEqual(await doIt('view'), view);
  assert.equal((await doIt('index')).state, 'reused');
  rmSync(path);
  assert.equal((await doIt('index')).state, 'refreshed');
  rmSync(path);
  write(projectPath, 'An unrelated file');
  assert.equal((await doIt('index')).state, 'memory');
  assert.equal(read(projectPath), 'An unrelated file');
  rmSync(path);
  write('external', 'Leave this file intact');
  for (const link of [symlinkSync, linkSync]) {
    link(join(root, 'external'), path);
    assert.equal((await doIt('index')).state, 'memory');
    assert.deepEqual(await doIt('view'), view);
    assert.equal(read('external'), 'Leave this file intact');
    rmSync(path);
  }
  const { stdout } = await execute(process.execPath, [cli, 'index', '--json'], { cwd: root, env: { ...process.env, FORMA_INDEX: 'off' } });
  assert.equal(JSON.parse(stdout).state, 'memory');
  assert(!existsSync(path));
  const other = fixture(t);
  rmSync(join(root, 'forma/.index'), { recursive: true });
  symlinkSync(other.root, join(root, 'forma/.index'));
  assert.equal((await doIt('index')).state, 'memory');
  assert(!existsSync(join(other.root, '.gitignore')));
  assert(!existsSync(join(other.root, 'forma.sqlite')));
});

test('reading evidence leaves both indexes untouched even after a change to a model', async (t) => {
  const { root, doIt, read, write } = sample(t);
  const checks = [
    ['areas'], ['read'], ['read', 'attempts'], ['read', 'attempts', '--run', 'retry-after-stop'],
    ['review'], ['checks'], ['handoff', 'attempts'], ['gaps'], ['map', 'attempts'],
    ['view', 'files', '--area', 'forma'], ['explore', '--json', '--area', 'forma'],
  ];
  const file = 'forma/attempts/implementations/requests.spock';
  const db = indexPath(root);
  const inspect = async (before) => {
    for (const args of checks) {
      await doIt(...args);
      assert.deepEqual(existsSync(db) ? readFileSync(db) : null, before, args.join(' '));
      assert(!existsSync(join(root, 'intent/.index')), args.join(' '));
    }
  };
  await inspect(null);
  await doIt('view', '--tree');
  const before = readFileSync(db);
  write(file, read(file) + '\n');
  await inspect(before);
  assert((await doIt('review')).work.length > 0);
  await doIt('map');
  assert(!readFileSync(db).equals(before));
  assert.equal((await doIt('index')).state, 'reused');
});

test('explore refreshes a whole-project index and index refuses an area selection', async (t) => {
  const { root, doIt, write } = sample(t);
  const db = indexPath(root);
  await assert.rejects(doIt('index', '--area', 'forma'), /whole project.*Omit --area/);
  assert(!existsSync(db));
  const graph = await doIt('explore', '--json');
  assert.equal(graph.map.view.title, 'Reminders');
  assert(existsSync(db));
  assert.equal((await doIt('index')).state, 'reused');

  const before = readFileSync(db);
  write('forma/view.json', { format: 1, title: 'Notifications' });
  const { stdout } = await execute(process.execPath, [cli, 'explore', '--json'], {
    cwd: root, env: { ...process.env, FORMA_INDEX: 'off' }, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(JSON.parse(stdout).map.view.title, 'Notifications');
  assert.deepEqual(readFileSync(db), before);
  assert.equal((await doIt('explore')).map.view.title, 'Notifications');
  assert(!readFileSync(db).equals(before));
  assert.equal((await doIt('index')).state, 'reused');
  assert(!existsSync(join(root, 'intent/.index')));
});

test('parallel cold readers agree, nested roots and selected areas never replace the whole-project index', async (t) => {
  const { root, doIt, write } = sample(t);
  const run = async (...args) => JSON.parse((await execute(process.execPath, [cli, ...args, '--json'], { cwd: root })).stdout);
  const views = await Promise.all(Array.from({ length: 5 }, () => run('view', 'files')));
  assert(views.every((v) => v.groups.length === 9 && v.groups.at(-1).name === 'Component accounts'));
  for (const v of views) assert.deepEqual(v, views[0]);
  assert.equal((await doIt('index')).state, 'reused');
  await doIt('init', 'sender', '--area', 'worker/forma');
  assert.equal((await doIt('index')).counts.theories, 3);
  assert.equal((await doIt('view', '--area', 'worker/forma')).groups[0].items.length, 1);
  assert.equal((await doIt('index')).state, 'reused');
  write('worker/forma/view.json', { format: 1, title: 'Independent' });
  assert.equal((await doIt('index')).counts.theories, 2);
  const nested = await run('--project', 'worker', 'index');
  assert.equal(nested.counts.theories, 1);
  assert(!readFileSync(indexPath(join(root, 'worker'))).includes('attempts'));
  assert.equal((await doIt('index')).state, 'reused');
});
