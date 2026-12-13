// project.md §explore: the computation in its worker, on a real project: the fingerprint first, the
// graph and both readings only for a generation that is not kept, every failure said.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fingerprint } from '@forma/cli/graph';
import { Sheet, Snapshot, Status } from '../../src/domain/reading.ts';
import { compute } from '../../src/server/compute.ts';
import { exportReading } from '../../src/server/export.ts';
import { serve } from '../../src/server/serve.ts';
import { MARKER, app as explorer, builtPage, contents, get, project, scratch, until, withIntent, writeFiles } from './fixtures.ts';

/** A project, with an empty toolchain so that no engine is found and the fingerprint stays small. */
async function setting(t: TestContext, create = project) {
  const folder = await scratch(t);
  const tools = join(folder, 'toolchain');
  await mkdir(tools);
  const previous = process.env.FORMA_TOOLCHAIN;
  process.env.FORMA_TOOLCHAIN = tools;
  t.after(() => {
    if (previous === undefined) delete process.env.FORMA_TOOLCHAIN;
    else process.env.FORMA_TOOLCHAIN = previous;
  });
  return { folder, root: await create(join(folder, 'project')) };
}

test('checks.md §reading: an empty project gives an empty reading without creating any files', async (t) => {
  const { root } = await setting(t, async (path) => { await mkdir(path); return path; });
  const before = await contents(root);
  const found = await compute(root, [], {});
  assert.equal(found.kind, 'computed');
  if (found.kind !== 'computed') return;
  const { sheet } = found.snapshot.readings.recorded;
  assert.deepEqual(sheet.documents, []);
  assert.deepEqual(sheet.formal, { examinations: [], subjects: [], intent: { status: 'absent', problem: null, checks: [] } });
  assert.deepEqual(await contents(root), before);
});

test('both standings preserve the CLI reading across a save, a revision and an unavailable Intent project', async (t) => {
  const { folder, root } = await setting(t, withIntent);
  const cli = join(explorer, '../cli/src/cli.mjs');
  const forma = (...args: string[]) => promisify(execFile)(process.execPath, [cli, '--project', root, ...args, '--json']);
  const name = 'redemption';
  const original = 'Receipt delivery after redemption';
  const id = 'behavior:tickets:one-receipt';
  await forma('init', name, original);
  await forma('link', name, id, '--because', 'A second claim could deliver another receipt.');
  const authoring = await writeFiles(join(folder, 'authoring'), {
    'examination.json': JSON.stringify({
      name, question: 'Delivery when a claim is repeated', questions: [],
      subjects: [{
        id: 'entity:receipt', meaning: 'The receipt delivered to the holder.',
        bindings: [{ file: 'Receipt.qnt', term: 'delivered', questions: [] }],
      }],
    }),
    'Receipt.qnt': 'module Receipt {\n  var delivered: int\n  val empty = delivered == 0\n}\n',
  });
  await forma('save', authoring, '--replace', '1');
  const check = async (known: string[]) => {
    const before = await contents(root);
    const expected = JSON.parse((await forma('read')).stdout);
    const found = await compute(root, known, {});
    assert.equal(found.kind, 'computed');
    for (const { sheet } of Object.values(found.snapshot.readings)) assert.deepEqual(sheet.formal, expected);
    assert.deepEqual(await contents(root), before);
    return found.snapshot;
  };
  const saved = await check([]);
  const exam = saved.readings.recorded.sheet.formal.examinations[0]!;
  assert.equal(exam.history[0]?.question, original);
  assert.equal(exam.revision, 2);
  assert.equal(exam.links[0]?.status, 'review');
  assert.deepEqual(exam.subjects[0]?.bindings[0]?.lines, [2, 3]);
  await writeFile(join(root, 'intent/intent.json'), '{');
  const later = await check([saved.generation]);
  const formal = later.readings.recorded.sheet.formal;
  assert.equal(formal.intent.status, 'unavailable');
  assert.equal(formal.examinations[0]?.links[0]?.status, 'unavailable');
  assert.equal(formal.examinations[0]?.links[0]?.claim, exam.links[0]?.claim);
});

test('checks.md §project: a changed optional Check gives a fresh reading without a brief', async (t) => {
  const { root } = await setting(t, withIntent);
  const before = await fingerprint(root);
  const record = join(root, 'intent/behavior/tickets.md');
  await writeFile(record, (await readFile(record, 'utf8')).replace('**Applied by.** judgment', '**Applied by.** none yet'));
  const found = await compute(root, [before.hash], {});
  assert.equal(found.kind, 'computed');
  if (found.kind !== 'computed') return;
  assert.notEqual(found.snapshot.generation, before.hash);
  for (const { sheet } of Object.values(found.snapshot.readings)) {
    assert.equal(sheet.formal.intent.status, 'available');
    assert.equal(sheet.formal.intent.checks[0]?.method, 'none yet');
    assert.equal(sheet.formal.intent.checks[0]?.id, 'behavior:tickets:one-receipt');
    assert.equal(sheet.documents.length, 0);
  }
});

test('project.md §explore: a computation gives both readings of the generation its fingerprint names, and only the fingerprint for a kept one', async (t) => {
  const { root } = await setting(t);
  const before = await contents(root);
  let computing = 0;
  const found = await compute(root, [], { onComputing: () => (computing += 1) });
  assert.equal(found.kind, 'computed');
  assert.equal(computing, 1);
  if (found.kind !== 'computed') return;
  const snapshot = Snapshot.parse(found.snapshot);
  assert.equal(snapshot.generation, (await fingerprint(root)).hash);
  for (const standing of ['recorded', 'here'] as const) {
    assert.equal(snapshot.readings[standing].sheet.standing, standing);
    assert.equal(snapshot.readings[standing].sheet.generation, snapshot.generation);
    assert.equal(snapshot.readings[standing].sheet.formal.intent.status, 'absent');
    assert.ok(JSON.stringify(snapshot.readings[standing].sheet).includes(MARKER), 'the sheet holds the brief as written');
  }
  const kept = await compute(root, ['another', snapshot.generation], { onComputing: () => (computing += 1) });
  assert.deepEqual(kept, { kind: 'kept', generation: snapshot.generation });
  assert.equal(computing, 1, 'a kept generation is not computed');
  assert.deepEqual(await contents(root), before, 'computing writes nothing in the project');
});

test('project.md §explore: a computation that fails says why, and an aborted one stops its worker', async (t) => {
  const { root } = await setting(t);
  const file = '.forma/examinations/broken.json';
  await writeFiles(root, { [file]: '{' });
  await assert.rejects(compute(root, [], {}), /broken\.json/);
  assert.equal(await readFile(join(root, file), 'utf8'), '{');
  await rm(join(root, file));
  const stopping = new AbortController();
  const running = compute(root, [], { signal: stopping.signal });
  stopping.abort(new Error('stopped'));
  await assert.rejects(running, /stopped/);
  await assert.rejects(compute(root, [], { signal: stopping.signal }), /stopped/);
});

test('project.md §explore: serving a real project reads its sheets, and a changed input gives a later generation', async (t) => {
  const { folder, root } = await setting(t);
  const app = await serve({ project: root, page: await builtPage(join(folder, 'page')), cacheRoot: join(folder, 'cache'), everyMs: 100 });
  t.after(() => app.close());
  await app.ready;
  const status = Status.parse((await get(app, '/api/status')).json);
  assert.equal(status.error, null);
  assert.equal(status.generation, (await fingerprint(root)).hash);
  const sheet = Sheet.parse((await get(app, '/api/sheet?standing=here')).json);
  assert.equal(sheet.generation, status.generation);
  await writeFile(join(root, 'design/brief/later.md'), '# Later\n\nA clause added while the explorer runs.\n');
  await until(async () => Status.parse((await get(app, '/api/status')).json).generation !== status.generation, 'a changed input gives a later generation', 30000);
  assert.ok((await get(app, '/api/sheet?standing=recorded')).text.includes('A clause added while the explorer runs'));
});

test('project.md §explore: exporting a real project', async (t) => {
  const { folder, root } = await setting(t);
  const path = await exportReading({ project: root, destination: join(folder, 'export'), page: await builtPage(join(folder, 'page')) });
  const html = await readFile(path, 'utf8');
  const json = /<script id="forma-snapshot" type="application\/json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';
  const snapshot = Snapshot.parse(JSON.parse(json));
  assert.equal(snapshot.generation, (await fingerprint(root)).hash);
  assert.ok(!html.includes(root) && !html.includes(folder), 'no machine path is in it');
});
