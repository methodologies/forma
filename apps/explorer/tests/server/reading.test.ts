import * as Schema from 'effect/Schema';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, readdirSync, renameSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProject } from '@forma/library';
import { setting, type Draft } from './fixtures.ts';
import * as Effect from 'effect/Effect';
import * as Deferred from 'effect/Deferred';
import * as Fiber from 'effect/Fiber';
import * as ManagedRuntime from 'effect/ManagedRuntime';
import { runtime } from '../../src/server/runtime.ts';
import { ProjectReader, workerLayer } from '../../src/server/compute.ts';
import { empty, advance, generations } from '../../src/server/store.ts';
import { exportReading } from './harness.ts';
import { observed } from '../../src/domain/histories.ts';
import { Snapshot } from '../../src/domain/reading.ts';
import { main } from '../../src/server/cli.ts';
import { snapshotOf } from '../../src/server/snapshot.ts';

function startReader(t: Parameters<typeof setting>[0]) {
  const worker = ManagedRuntime.make(workerLayer);
  t.after(() => worker.dispose());
  const read = (path: string, kept: string[], options?: { signal?: AbortSignal }) =>
    worker.runPromise(Effect.flatMap(ProjectReader, (reader) => reader.read(path, kept)), options);
  return read;
}

test('one checked generation flows from the CLI through a worker to a reusable reading', async (t) => {
  const { project, key, sample, set } = setting(t);
  const compute = startReader(t);
  const first = await compute(project, []);
  assert.equal(first.kind, 'computed');
  assert.equal(first.snapshot.generation, sample().generation);
  assert.equal(first.snapshot.sheet.theories[0]?.key, key);
  assert.equal(first.snapshot.theories[key]?.name, 'retry');
  assert.deepEqual(await compute(project, [first.snapshot.generation]), { kind: 'kept', generation: first.snapshot.generation });
  set('The reply arrives twice.');
  const second = await compute(project, [first.snapshot.generation]);
  assert.equal(second.kind, 'computed');
  assert.notEqual(second.snapshot.generation, first.snapshot.generation);
  const abort = new AbortController();
  const job = compute(project, [], { signal: abort.signal });
  abort.abort();
  await assert.rejects(job, /abort|interrupt/i);
  assert.equal((await compute(project, [])).kind, 'computed');
  await assert.rejects(compute(join(project, 'missing'), []), /ENOENT/);
});

test('interrupting an exchange with a pending reply retires its worker before the next read', async (t) => {
  const { sample, project, set } = setting(t);
  const original = sample().generation;
  await Effect.runPromise(Effect.gen(function* () {
    const reader = yield* ProjectReader;
    const started = yield* Deferred.make<void>();
    const pause = Deferred.succeed(started, undefined).pipe(Effect.andThen(Effect.never));
    const first = yield* Effect.forkChild(reader.read(project, [], pause));
    yield* Deferred.await(started);
    set('Only the second read sees this title.');
    const next = yield* Effect.forkChild(reader.read(project, []));
    yield* Fiber.interrupt(first);
    const reply = yield* Fiber.join(next);
    assert.equal(reply.kind, 'computed');
    assert.notEqual(reply.snapshot.generation, original);
    assert.equal(reply.snapshot.generation, sample().generation);
  }).pipe(Effect.provide(workerLayer), Effect.timeout('10 seconds')));
});

test('the live worker checks the bytes on every read and recovers from damaged records and missing inputs', async (t) => {
  const { project } = setting(t);
  cpSync(new URL('../../../../examples/todos/', import.meta.url), project, { recursive: true });
  const read = startReader(t);
  const first = await read(project, []);
  assert.equal(first.kind, 'computed');
  const { generation } = first.snapshot;
  const key = 'device/forma/offline-deletion';
  const path = join(project, key, 'runs/delayed-list.json');
  const original = readFileSync(path, 'utf8');
  const before = statSync(path);
  const invalid = original.replace('offline-deletion', 'offline-revision');
  assert.notEqual(invalid, original);
  assert.equal(invalid.length, original.length);
  writeFileSync(path, invalid);
  utimesSync(path, before.atime, before.mtime);
  const broken = await read(project, [generation]);
  assert.equal(broken.kind, 'computed');
  assert.equal(broken.snapshot.sheet.issues[0]?.theory, key);
  assert.equal(broken.snapshot.theories[key], undefined);
  writeFileSync(path, original);
  assert.deepEqual(await read(project, [generation]), { kind: 'kept', generation });
  await assert.rejects(read(join(project, 'missing'), []), /ENOENT/);
  const changed = join(project, key, 'designs/device.spock');
  writeFileSync(changed, readFileSync(changed, 'utf8') + '\n');
  const after = await read(project, [generation]);
  assert.equal(after.kind, 'computed');
  assert.equal(after.snapshot.theories[key]?.experiments[0]?.state, 'stale');
});

test('one unusual record leaves the project readable, and a damaged one is named by its place', async () => {
  const graph = readProject(fileURLToPath(new URL('../../../../examples/reminders/', import.meta.url))) as Draft;
  const read = () => Effect.runPromise(snapshotOf(graph));
  const theory = graph.theories.find((t) => t.key === 'forma/attempts')!;
  const finding = theory.findings.find((f) => f.id === 'same-requests')!;
  const names = async () => (await read()).theories[theory.key]!.findings.find((f) => f.id === finding.id)!
    .pins.map((p) => [p.id, p.review?.statement !== undefined, p.review?.assumptions?.map((a) => a.name)]);
  assert.deepEqual(await names(), [['after-stop', true, ['observer']], ['after-snooze', true, ['observer']], ['possibilities', true, ['observer']]]);
  // An earlier release kept each assumption as a bare sentence. The review
  // around it still reads.
  Object.assign(finding.pins[0]!.review!, { assumptions: ['The notifier can count calls.'] });
  assert.deepEqual(await names(), [['after-stop', true, []], ['after-snooze', true, ['observer']], ['possibilities', true, ['observer']]]);
  // Everything recorded today is in today's form.
  const answers = Object.values((await read()).theories).flatMap((t) => t.runs).flatMap((r) => r.answers);
  assert.deepEqual(answers.filter((a) => a.rules?.otherForm).map((a) => a.id), []);
  // A model can take a step between two lines. It belongs to neither.
  const saved = theory.runs.flatMap((r) => r.answers).find((a) => a.input.trace)!;
  const lines = observed(saved.input.trace!.source, saved.native.behavior);
  saved.native.behavior!.splice(1, 0, { action: 'Queue::tick', args: [], state: { late: 'never' }, line: null });
  const { behavior } = (await read()).theories[theory.key]!.runs.flatMap((r) => r.answers).find((a) => a.input.trace)!.native;
  assert.equal(behavior![1]!.line, null);
  assert.deepEqual(observed(saved.input.trace!.source, behavior), lines);
  Object.assign(finding, { reopen: 7 });
  await assert.rejects(read(), { message: 'The Library returned an invalid project reading. ' +
    'Expected string at theories · forma/attempts · findings · same-requests · reopen.' });
});

test('Explorer holds exactly two complete generations and rejects mixed sheet identities', async (t) => {
  const { sample, set, key } = setting(t);
  const one = sample();
  const first = Effect.runSync(advance(empty, { kind: 'computed', snapshot: one }));
  set('Edited');
  const two = sample();
  const second = Effect.runSync(advance(first, { kind: 'computed', snapshot: two }));
  const same = Effect.runSync(advance(second, { kind: 'kept', generation: two.generation }));
  assert.equal(JSON.parse(same.previous!.theories.get(key)!).title, one.theories[key]?.title);
  assert.deepEqual(JSON.parse(same.active.sheet), two.sheet);
  set('Again');
  const three = sample();
  for (const invalid of [{ ...three, sheet: one.sheet }, { ...three, theories: {} }])
    assert.throws(() => Effect.runSync(advance(same, { kind: 'computed', snapshot: invalid })), /generation/);
  assert.deepEqual(generations(same), [two.generation, one.generation]);
  const next = Effect.runSync(advance(same, { kind: 'computed', snapshot: three }));
  assert.deepEqual(generations(next), [three.generation, two.generation]);
  const revert = Effect.runSync(advance(same, { kind: 'kept', generation: one.generation }));
  const afterRevert = Effect.runSync(advance(revert, { kind: 'computed', snapshot: three }));
  assert.deepEqual(generations(afterRevert), [three.generation, one.generation]);
});

test('a worker and the CLI share an index, including live changes and recovery without evidence writes', async (t) => {
  const { project, set } = setting(t);
  const cli = new URL('../../../cli/src/cli.mjs', import.meta.url);
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(cli), '--json', ...args],
    { cwd: project, encoding: 'utf8' }));
  run('root', 'Sender');
  assert.equal(run('index').state, 'refreshed');
  const read = startReader(t);
  const one = await read(project, []);
  assert.equal(one.kind, 'computed');
  assert.equal(one.snapshot.sheet.view.title, 'Sender');
  assert.equal(run('index').state, 'reused');
  set('An edited title');
  const two = await read(project, [one.snapshot.generation]);
  assert.equal(two.kind, 'computed');
  assert.equal(run('index').state, 'reused');
  assert.equal(run('view').groups[0].items[0].detail, 'An edited title');
  set('A later title');
  assert.equal(run('index').state, 'refreshed');
  const three = await read(project, [two.snapshot.generation]);
  assert.equal(three.kind, 'computed');
  assert.equal(three.snapshot.sheet.view.pages.theories[0]!.items[0]!.detail, 'A later title');
});

test('export is a single, offline, escaped HTML document and refuses collisions or links into the project', async (t) => {
  const { root, project, page, set, key } = setting(t);
  // A title is one line. Any other text can hold a separator that ended a
  // line of JavaScript once.
  const title = '</script><script>alert("unsafe")</script>', context = 'One line\u2028and the rest ' + title;
  writeFileSync(join(project, key, 'theory.json'), JSON.stringify({ format: 4, title, context }));
  const destination = join(root, 'export');
  const options = { project, destination, page };
  const path = await exportReading(options);
  assert.deepEqual(readdirSync(destination), ['index.html']);
  assert.equal(statSync(path).mode & 0o077, 0);
  const text = readFileSync(path, 'utf8');
  assert.doesNotMatch(text, /<script src|<link href|<script>alert/);
  assert.match(text, /default-src 'none'/);
  assert.match(text, /script-src 'sha256-/);
  const embedded = text.match(/<script id="forma-snapshot" type="application\/json">(.*)<\/script>/)?.[1];
  assert.ok(embedded);
  assert.doesNotMatch(embedded, /\u2028/);
  const { title: shown, context: around } = Schema.decodeUnknownSync(Snapshot)(JSON.parse(embedded)).theories[key]!;
  assert.deepEqual([shown, around], [title, context]);
  await assert.rejects(exportReading(options), /empty/);
  assert.equal(readFileSync(path, 'utf8'), text);
  symlinkSync(project, join(root, 'other'));
  for (const destination of [join(project, 'out'), join(root, 'other/result')]) {
    await assert.rejects(exportReading({ ...options, destination }), /outside/);
  }
  symlinkSync(join(project, 'not-created'), join(root, 'broken'));
  await assert.rejects(exportReading({ ...options, destination: join(root, 'broken/result') }), /symbolic link/);
  assert.equal(readdirSync(project).includes('not-created'), false);
  set('Leaked ' + project);
  await assert.rejects(exportReading({ ...options, destination: join(root, 'second') }), /machine path/);
  // The page writes some characters of a path in its own way.
  const team = join(root, 'team "a" <b> \\c');
  renameSync(project, team);
  writeFileSync(join(team, key, 'theory.json'), JSON.stringify({ format: 4, title: 'Leaked ' + team }));
  await assert.rejects(exportReading({ project: team, page, destination: join(root, 'third') }), /machine path/);
});

test('Explorer refuses invalid CLI requests without starting a server', async (t) => {
  const { project } = setting(t);
  for (const args of [['bad'], ['serve', '--project', 'missing'], ['export', '--project', '.', 'under-project']]) {
    let message = '';
    const command = main(args, { from: project, write: (s) => { message += s; } });
    assert.equal(await Effect.runPromise(command.pipe(Effect.provide(runtime))), 1);
    assert.match(message, /project.md/);
  }
});
