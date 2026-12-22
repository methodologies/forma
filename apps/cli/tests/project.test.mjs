import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { print } from '../src/print.mjs';
import { command } from '../src/commands.mjs';
import { definition } from '../../../library/src/definition.mjs';
import { boundary, discover, inside } from '../../../library/src/project.mjs';
import { assessment } from '../../../library/src/reading.mjs';
import { fixture, starter } from './fixture.mjs';

test('a title is enough to begin, without an installed tool', async (t) => {
  const { root, doIt, run, read } = fixture(t);
  await doIt('init', 'retry', 'Delivery after a retry');
  assert.deepEqual(JSON.parse(read('forma/retry/theory.json')), { format: 4, title: 'Delivery after a retry' });
  assert.deepEqual((await doIt('read', 'retry')).experiments, []);
  assert.equal((await run(['review', '--strict'])).exit, 1);
  assert.equal((await run(['review'])).exit, 0);
  assert.equal(boundary(join(root, 'forma/retry')), root);
  assert.deepEqual(readdirSync(join(root, 'forma/retry')), ['theory.json']);
  await assert.rejects(doIt('init', 'retry'), /already exists/);
  await assert.rejects(doIt('run', '--name', 'empty', 'retry'), /Add an experiment/);
});

test('areas, nearest plain owner and enclosing Git boundaries preserve full addresses', async (t) => {
  const { root, doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('init', 'delivery', '--area', 'apps/front end/forma');
  const key = 'apps/front end/forma/delivery';
  const nested = join(root, key);
  assert.equal(boundary(nested), root); // The project owns both areas, even before Git.
  mkdirSync(join(root, '.git'));
  assert.equal(boundary(nested), root);
  for (const dir of ['vendor', 'target', 'node_modules', 'build', '.hidden', 'other']) write(dir + '/forma/ignored/theory.json', {});
  write('other/.git', 'gitdir: repo');
  write('unrelated/forma/random/file.md', 'No marker');
  symlinkSync(join(root, 'apps'), join(root, 'mirror'));
  assert.deepEqual(discover(root).selection.map((t) => t.key), [key, 'forma/delivery']);
  assert.equal((await command(['read', 'delivery', '--area', 'apps/front end/forma'], nested)).result.key, key);
  assert.equal((await doIt('read', 'forma/delivery')).experiments.length, 3);
  await assert.rejects(doIt('read', 'delivery'), /Ambiguous/);
  await assert.rejects(doIt('--area', 'other/forma', 'init', 'new'), /^Error: other\/forma crosses into a nested Git project/);
  await assert.rejects(doIt('init', 'new', '--area', 'mirror/forma'), /symbolic link/);
  assert.equal((await doIt('areas')).areas.length, 2);
});

test('plain projects use real collection markers and ignore neighbouring clones and links', async (t) => {
  const { root, write } = fixture(t);
  const here = join(root, 'new');
  mkdirSync(here);
  write('forma/.git', 'gitdir: some-checkout');
  write('forma/base/theory.json', {});
  write('intent/README.md', 'A sibling checkout');
  write('other/forma/private/theory.json', { title: 'Unrelated' });
  assert.equal(boundary(here), here);
  const { result } = await command(['init', 'first'], here);
  assert.equal(result.theory, 'forma/first');
  assert.deepEqual((await command(['areas'], here)).result.areas, [{ area: 'forma', theories: ['forma/first'] }]);
  const app = join(root, 'app'), nested = join(app, 'src');
  mkdirSync(nested, { recursive: true });
  write('app/forma/.local-copy/theory.json', {});
  write('app/forma/book/README.md', 'No marker');
  write('app/forma/copy/theory.json', {});
  write('app/forma/copy/.git', 'gitdir: nested');
  symlinkSync(join(root, 'forma/base/theory.json'), join(app, 'forma/book/theory.json'));
  assert.equal(boundary(nested), nested);
  write('app/intent/intent.json', {});
  assert.equal(boundary(nested), app);
  write('app/src/forma/orders/theory.json', 'malformed');
  assert.equal(boundary(nested), nested);
  assert.equal((await command(['review'], nested)).result.work[0].state, 'blocked');
  assert.equal(boundary(nested, '..'), app);
});

test('copied commands keep the project and complete address from the calling directory', async (t) => {
  const { root, write } = fixture(t);
  const name = "-Pat's app";
  write('.git/HEAD', 'ref: refs/heads/main');
  write(name + '/src/readme', 'Test project.');
  const project = join(root, name);
  const show = ({ cmd, result, selection }) => print(cmd, result, selection);
  const prefix = ['--project', './' + name];
  const init = await command([...prefix, 'init', 'delivery', '--example', '--area=-shop/forma'], root);
  // Parse only our own controlled fixture through a POSIX shell. Reuse
  // the resulting arguments with the CLI in the original directory.
  const parse = (line) => {
    const args = execFileSync('/bin/sh', ['-c', `set -- ${line}; printf '%s\\0' "$@"`],
      { cwd: root, encoding: 'utf8' }).split('\0').slice(0, -1);
    assert.deepEqual(args.splice(0, 3), ['forma', ...prefix]);
    return args;
  };
  const copy = (line) => command([...prefix, ...parse(line)], root);
  const address = '-shop/forma/delivery';
  assert.equal(init.result.theory, address);
  assert.deepEqual(parse(show(init).trim().split('Try it · ').at(-1)), ['trial', './-shop/delivery']);
  const fromMap = show(await command([...prefix, 'map'], root)).trim().split('limits · ').at(-1);
  assert.equal((await copy(fromMap)).result.key, address);
  const qualified = await command([...prefix, 'read', './-shop/delivery', '--model', 'service'], root);
  assert.equal(qualified.result.theory, address);
  const { work } = (await command([...prefix, 'review'], root)).result;
  assert.match(work[0].command, / trial \.\/-shop\/delivery once$/);
  const nested = await command(['--project', '..', 'review'], join(project, 'src'));
  assert.equal(nested.result.work[0].command, 'forma --project .. trial ./-shop/delivery once');
});

test('suggested commands omit a redundant prefix and qualify a root name when another area adopts it', async (t) => {
  const { root } = fixture(t);
  const show = async (...args) => {
    const { cmd, result, selection } = await command(args, root);
    return print(cmd, result, selection);
  };
  await show('root', 'Dispatch');
  assert.match(await show('init', 'delivery', '--example'), /\nTry it · forma trial delivery\n/);
  assert.match(await show('read', 'delivery'), /forma read delivery once/);
  assert.match(await show('review'), /forma trial delivery once/);
  await show('--area', 'app/forma', 'init', 'delivery', '--example');
  await assert.rejects(show('read', 'delivery'), /Ambiguous/);
  const rootView = await show('--area', 'forma', 'read', 'delivery');
  assert.match(rootView, /forma read \.\/delivery once/);
  assert.match(await show('review'), /forma trial app\/delivery once/);
  assert.match(await show('gaps', './delivery'), /Use forma gaps without a theory for the whole project\./);
  assert.equal((await command(['read', './delivery', 'once'], root)).result.theory, 'forma/delivery');
  assert.equal((await command(['read', 'app/delivery', 'once'], root)).result.theory, 'app/forma/delivery');
});

test('managed paths refuse traversal, links and unowned roots', async (t) => {
  const { root, doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  for (const bad of ['..', '/tmp', './foo', 'a/../b', 'a\\b', '.git/hooks', 'a//b', 'C:/x']) {
    assert.throws(() => inside(root, bad), /Unsafe/);
  }
  await assert.rejects(doIt('init', '../escape'), /Invalid/);
  await assert.rejects(doIt('init', 'escape', '--area', 'forma/inner/forma'), /area/);
  write('outside/item', 'harmless');
  symlinkSync(join(root, 'outside'), join(root, 'forma/delivery/runs'));
  await assert.rejects(doIt('read', 'delivery'), /symbolic link/);
  assert.equal((await doIt('review')).work[0].state, 'blocked');
  assert.deepEqual(readdirSync(join(root, 'outside')), ['item']);
});

test('rejects repeated JSON keys, duplicate subject IDs and unknown fields', async (t) => {
  const { doIt, write } = fixture(t);
  write('forma/bad/theory.json', '{"title":"A","format":3,"t\\u0069tle":"B"}');
  await assert.rejects(doIt('read', 'bad'), /Duplicate JSON field/);
  const cases = [
    { title: '' }, { format: 0 }, { tools: [] }, { subjects: null }, { models: [starter.models[0], starter.models[0]] },
    { subjects: [...starter.subjects, ...starter.subjects] }, { subjects: [{ id: 'bad', meaning: 'X' }] },
    { transitions: [{ from: 'state:a', action: 'x', to: 'state:b' }] },
    { subjects: [{ ...starter.subjects[0], dependsOn: ['assumption:retention'] }] },
    { models: [{ ...starter.models[0], imports: ['not-a-model'] }] },
  ];
  for (const change of cases) assert.throws(() => definition({ ...starter, ...change }));
  for (const change of [
    { operation: 'simulate' }, { operation: 'test' }, { operation: 'prove', expect: 'matches' }, { engine: 'other' },
    { limits: [] }, { target: '-flag' }, { watch: ['../a'] }, { uses: ['entity:x'] }, { model: 'absent' },
    { operation: 'refine', refinement: { against: 'here' } }, { operation: 'trace', observes: [] },
    { control: { kind: 'fault', for: 'once', name: 'missing' } },
  ]) {
    const doc = structuredClone(starter);
    Object.assign(doc.experiments[0], change);
    assert.throws(() => definition(doc), Error, JSON.stringify(change));
  }
});

test('text that no font draws is no text, and every kind of line break ends a title', () => {
  const read = (change) => () => definition({ ...starter, ...change }), code = (text) => text.at(-1).codePointAt().toString(16);
  for (const text of ['\u200b', '\u2060', '\u00ad', '\ufeff', '\u3000', 'One\ud800']) {
    assert.throws(read({ title: text }), /title needs a single line of text/, code(text));
    assert.throws(read({ context: text }), /context needs text/, code(text));
  }
  for (const end of ['\n', '\v', '\u0085', '\u2028', '\u2029']) assert.throws(read({ title: 'One' + end + 'Two' }), /title needs a single line of text/, code(end));
  assert.doesNotThrow(read({ title: 'One\u200bTwo', context: 'One.\nTwo.' }));
});

test('a field that is missing is named together with the item that lacks it', () => {
  const [model] = starter.models, [term, ...terms] = starter.subjects, [once, ...others] = starter.experiments;
  const { target, ...aimless } = once, { file, ...homeless } = model;
  const observed = { ...aimless, target, id: 'seen', observes: ['seen'] };
  const experiment = (q) => ({ experiments: [...starter.experiments, q] });
  for (const [change, missing] of [
    [{ models: [homeless] }, 'service.file'],
    [{ subjects: [{ ...term, bindings: [{ term: 'fn', experiments: ['once'] }] }, ...terms] }, 'property:one-change binding file'],
    [{ experiments: [aimless, ...others] }, 'once.target'],
    [experiment({ ...observed, operation: 'trace' }), 'seen.trace'],
    [experiment({ ...observed, operation: 'trace', trace: 'conformance/seen.ndjson', recorder: { runtime: 'node' } }), 'seen.recorder.entry'],
    [experiment({ ...observed, operation: 'test', watch: ['app.js'], driver: 'drive.mjs' }), 'seen.test'],
    [experiment({ ...observed, operation: 'test', watch: ['app.js'], test: 'drive' }), 'seen.driver'],
  ]) assert.throws(() => definition({ ...starter, ...change }), { message: missing + ' needs text.' });
});

test('controls require the named violation or witness, independently of native expectations', () => {
  for (const q of starter.experiments.slice(1)) {
    const named = q.control.name;
    const result = (name) => ({ outcome: q.control.kind === 'fault' ? 'counterexample' : 'witness',
      native: { passed: true, witnesses: [{ name }], outcome: { name } } });
    assert.equal(assessment(q, result('other')).asExpected, false);
    assert.equal(assessment(q, result(named)).asExpected, true);
  }
});

test('CLI option errors refuse ambiguous intent before writing', async (t) => {
  const { doIt, root } = fixture(t);
  for (const args of [
    ['init', 'retry', '--allow-exec'], ['init', 'retry', '--area', 'forma', '--area', 'x/forma'],
    ['read', '--run', '0'], ['run', 'item', '--source', 'unsafe'], ['find', 'item'], ['generate', 'item', 'q', '--steps', '-1'],
  ]) await assert.rejects(doIt(...args));
  assert.deepEqual(readdirSync(root), []);
  assert.match((await doIt('help', 'compare')).text, /--left-run/);
  const release = readFileSync(new URL('../../../VERSION', import.meta.url), 'utf8').trim();
  assert.match((await doIt('version')).version.replace(release, 'N'), /^N\+[a-f0-9]{12}$/);
});

test('strict review cannot silently accept the wrong boundary', async (t) => {
  const { doIt, run } = fixture(t);
  assert.equal((await run(['review', '--strict'])).exit, 1);
  await doIt('init', 'delivery', '--example');
  assert.equal((await run(['review', '--strict', '--area', 'unused/forma'])).exit, 1);
  assert.equal((await run(['review', '--area', 'unused/forma'])).exit, 0);
});

test('impact follows declared dependencies even before a missing file is restored', async (t) => {
  const { doIt, save } = fixture(t);
  const doc = structuredClone(starter);
  doc.subjects.find((s) => s.id === 'assumption:retention').watch = ['src/expiry.js'];
  save('api/forma/delivery', doc);
  const source = await doIt('impact', 'api/forma/delivery/designs/delivery.spock');
  assert.deepEqual(source.affected.map((q) => q.experiment), ['once', 'retry', 'forget']);
  assert.ok(source.affected.every((q) => q.effect === 'rerun' && q.state === 'blocked'));
  const watched = await doIt('impact', 'api/src/expiry.js');
  assert.deepEqual(watched.affected.map((q) => q.experiment), ['once', 'retry']);
  assert.deepEqual(watched.unresolved, []);
  assert.deepEqual((await doIt('impact', 'src/expiry.js')).affected, []);
});

test('implicit initialization stays here and an excluded working copy cannot escape to the enclosing checkout', async (t) => {
  const { root, write, doIt } = fixture(t);
  mkdirSync(join(root, '.git'));
  await doIt('init', 'root');
  for (const place of ['packages/editor', '.local-copy/branch/editor', 'build/copy']) {
    const cwd = join(root, place);
    write(place + '/src/item.js', '');
    const run = async (...args) => (await command(args, cwd)).result;
    const visible = place === 'packages/editor';
    const prefix = visible ? place + '/' : '';
    const first = await run('init', 'delivery', '--example');
    assert.equal(first.theory, prefix + 'forma/delivery');
    assert.equal(existsSync(join(cwd, 'forma/delivery/theory.json')), true);
    assert.equal(existsSync(join(root, 'forma/delivery')), false);
    assert.equal((await run('areas')).root, visible ? root : cwd);
    const model = (await run('read', 'delivery')).models[0];
    const path = 'forma/delivery/' + model.file;
    const changed = await run('impact', path);
    assert.equal(changed.path, prefix + path);
    assert.equal(changed.affected.length, 3);
    const more = await command(['init', 'another'], join(cwd, 'forma/delivery'));
    assert.equal(more.result.theory, prefix + 'forma/another');
    if (!visible) assert.equal((await run('read')).theories.length, 2);
  }
});

test('a model or recording outside its role directory cannot supply evidence', () => {
  const model = { ...starter.models[0], file: 'delivery.spock' };
  assert.throws(() => definition({ ...starter, models: [model] }), /specifications or designs or implementations/);
  const trace = { id: 'sample', statement: 'The client retries.', operation: 'trace', scope: 'One request.',
    limits: ['One server.'], model: model.id, target: 'delivery', trace: 'request.ndjson', observes: ['seen'] };
  const theory = { format: 4, title: 'Delivery', models: starter.models, experiments: [trace] };
  assert.throws(() => definition(theory), /file in conformance/);
  trace.trace = 'conformance/request.ndjson';
  assert.doesNotThrow(() => definition(theory));
});

test('the format is checked before reading any experiment', async (t) => {
  const { doIt, write } = fixture(t);
  write('forma/delivery/theory.json', { format: 0, title: 'Delivery' });
  write('forma/delivery/analysis/once.json', '{');
  await assert.rejects(doIt('map', 'delivery'), /Use format 4 in theory.json/);
});

test('the definition follows each experiment file and refuses silent omissions', async (t) => {
  const { doIt, read, write, root } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const dir = 'forma/delivery/';
  const path = dir + 'analysis/once.json';
  const doc = JSON.parse(read(path));
  const theory = await doIt('read', 'delivery');
  assert.equal(theory.format, 4);
  assert.equal(theory.experiments[0].id, 'once');
  assert.equal(theory.experiments[0].definition, path);
  assert.deepEqual((await doIt('impact', path)).affected.map((a) => a.experiment), ['once']);
  assert.deepEqual((await doIt('impact', dir + 'vocabulary.json')).affected.map((a) => a.experiment), ['once', 'retry', 'forget']);
  write(path, { ...doc, id: 'other' });
  await assert.rejects(doIt('read', 'delivery'), /agree with its experiment ID/);
  write(path, { ...doc, operation: 'refine' });
  await assert.rejects(doIt('read', 'delivery'), /requires check or prove/);
  write(path, doc);
  write(dir + 'refinements/once.json', { ...doc, operation: 'refine' });
  await assert.rejects(doIt('read', 'delivery'), /forma\/delivery\/refinements\/once\.json — analysis\/once\.json has the same ID\./);
  rmSync(join(root, dir, 'refinements'), { recursive: true });
  write(dir + 'theory.json', starter);
  await assert.rejects(doIt('read', 'delivery'), /Move subjects out of theory.json/);
  await doIt('init', 'another');
  symlinkSync(join(root, dir, 'analysis'), join(root, 'forma/another/analysis'));
  await assert.rejects(doIt('read', 'another'), /symbolic link/);
  assert.equal((await doIt('review')).work.length, 2);
});
