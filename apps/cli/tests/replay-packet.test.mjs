import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { forma, project, readFixture, sha256, snapshot, tempFolder } from './helpers/forma.mjs';
import { localRunBasis } from '../src/evidence/run.mjs';

// evidence.md §basis, §surprise-file, §reductions. The tracked files survive a
// missing model. No engine can rebuild these questions on this machine.
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const sealed = value => json({ ...value, digest: sha256(json({ ...value, digest: '' })) });
const established = '2025-01-01T00:00:00.000Z';
const runtime = { name: 'java', version: '21' };
const formaBuild = { version: '0.1.0', source: '0123456789ab' };
const question = `core/parts/gate/claims/safe/base.${sha256('constant Count = 2\n').slice(0, 12)}`;
const basis = count => ({
  files: [{ generated: 'FormaExam.cfg', sha256: sha256(`CONSTANT Count = ${count}\n`) }],
  entries: [],
  engine: { name: 'tlc', version: '2.19' },
  runtime, forma: formaBuild,
});
const surprise = `${question}.surprise-${sha256(json(basis(2))).slice(0, 12)}`;
const reduction = `${surprise}.reduction-1`;
const limits = { seconds: 10, megabytes: 512 };
const measures = { duration: 20, states: 2, depth: 2 };
const evidence = {
  [`models/${surprise}.json`]: sealed({
    name: surprise, question, kind: 'base', expected: { outcome: 'no violation' },
    bounds: { 'constant Count': '2' }, limits, basis: basis(2), held: [],
    found: { outcome: 'violation', property: 'Invariant' }, matches: false, measures, flags: [], established,
  }),
  [`models/${reduction}.json`]: sealed({
    name: reduction, kind: 'reduction', reduces: surprise, bounds: { 'constant Count': '1' },
    limits, basis: basis(1), found: { outcome: 'no violation' }, measures, established,
  }),
};

function localRun(name, count) {
  return {
    [`runs/${name}/basis.json`]: json({ name, basis: basis(count), finished: established }),
    [`runs/${name}/inputs/FormaExam.cfg`]: `CONSTANT Count = ${count}\n`,
    [`runs/${name}/output/tlc.out`]: `Searched with Count = ${count}\n`,
  };
}

let initial;
before(async () => {
  const dir = await project('door/brief');
  const intake = forma(dir, ['decide', 'intake', '--situation', 'design new', '--words', 'Check the gate.',
    '--answers', '1', '--runs', '0', '--tlc-seconds', '0', '--tlc-megabytes', '0',
    '--alloy-seconds', '0', '--alloy-megabytes', '0', '--lifecycle-seconds', '0',
    '--provider', 'fixture', '--model', 'developer', '--session', 'owner', '--by', 'Owner']);
  assert.equal(intake.status, 0, intake.stderr || intake.stdout);
  initial = await snapshot(dir);
});

async function give(otherFiles, { recorded = evidence, item = `explain:${surprise}`, differ = [] } = {}) {
  const files = { ...initial, ...recorded, ...otherFiles };
  const dir = await project(null, files);
  const folder = await tempFolder();
  const result = forma(dir, ['give', item, folder, '--json'], { env: { FORMA_TOOLCHAIN: await tempFolder() } });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.deepEqual(await snapshot(dir), files);
  const packet = await snapshot(folder);
  for (const [path, text] of Object.entries(recorded)) assert.equal(packet[path], text);
  assert.deepEqual(result.json.files, Object.entries(packet).map(([path, text]) => ({ path, sha256: sha256(text) })));
  assert.deepEqual(result.json.differ, differ);
  assert.deepEqual(JSON.parse(packet['item.json']).differ, differ);
  return { result: result.json, runs: Object.fromEntries(Object.entries(packet).filter(([path]) => path.startsWith('runs/'))) };
}

test('door.md §gives and evidence.md §rerun omit the old question run when only the reduction matches', async () => {
  const matching = localRun(reduction, 1);
  const { result, runs } = await give({
    ...localRun(question, 3),
    [`runs/${question}/inputs/models/other/Gate.tla`]: 'Earlier model\n',
    [`runs/${question}/replay/tlc.out`]: 'Earlier trace\n',
    ...matching,
  });
  assert.match(result.cannot, /cannot be composed/);
  assert.deepEqual(runs, matching);
});

test('evidence.md §rerun keeps the question run when its reduction has a different basis', async () => {
  const matching = localRun(question, 2);
  const { result, runs } = await give({ ...matching, ...localRun(reduction, 2) });
  assert.match(result.cannot, /cannot be composed/);
  assert.deepEqual(runs, matching);
});

test('evidence.md §runs excludes both incomplete runs when replay cannot start', async () => {
  const { result, runs } = await give({
    [`runs/${question}/output/tlc.out`]: 'Output without a basis\n',
    [`runs/${reduction}/basis.json`]: '{',
    [`runs/${reduction}/output/tlc.out`]: 'Output with an unreadable basis\n',
  });
  assert.match(result.cannot, /cannot be composed/);
  assert.deepEqual(runs, {});
});

test('evidence.md §rerun requires the right run name even when the basis matches', async () => {
  const { result, runs } = await give({
    ...localRun(question, 2),
    ...localRun(reduction, 1),
    [`runs/${question}/basis.json`]: json({ name: 'other/facts.0123456789ab', basis: basis(2), finished: established }),
    [`runs/${reduction}/basis.json`]: json({ basis: basis(1), finished: established }),
  });
  assert.match(result.cannot, /cannot be composed/);
  assert.deepEqual(runs, {});
});

test('an Explain packet pins the exact replay while ordinary reuse requires only name and basis', async () => {
  const files = localRun(question, 2);
  const dir = await project(null, files);
  const latest = { basis: basis(2), finished: established };
  const held = await localRunBasis(dir, question, latest);
  assert.equal(held.toString(), files[`runs/${question}/basis.json`]);
  assert.deepEqual(await localRunBasis(dir, question, { basis: basis(2) }), held);
  assert.equal(await localRunBasis(dir, question, { ...latest, finished: '2025-01-01T00:00:00.001Z' }), null);
});

test('door.md §gives reuses matching folders without requiring output or copying the running marker', async () => {
  const matching = { ...localRun(question, 2), ...localRun(reduction, 1) };
  delete matching[`runs/${reduction}/output/tlc.out`];
  const { result, runs } = await give({ ...matching, [`runs/${question}/running.json`]: '{}' });
  assert.equal(Object.hasOwn(result, 'cannot'), false);
  assert.deepEqual(runs, matching);
});

test('door.md §gives preserves differ when the Alloy toolchain is unavailable for an Explain change', async () => {
  const model = await readFixture('evidence/alloy');
  const held = Object.keys(model).sort().map(path => ({ path, sha256: sha256(model[path]) }));
  const session = { provider: 'fixture', model: 'agent', session: 'writer' };
  const receipt = held.map(({ path, sha256 }) => JSON.stringify({
    file: path.split('/').at(-1), sha256, at: established, session, authors: [session],
    ...(path.endsWith('/model.md') ? { strikes: [] } : {}),
  }) + '\n').sort().join('');
  const facts = `relational/facts.${sha256('int = 3\nscope = 3\nsteps = 1..4\n').slice(0, 12)}`;
  const original = {
    files: [...held, { generated: 'FormaExam.als', sha256: sha256('Earlier composition\n') }],
    entries: [], engine: { name: 'alloy', version: '6.2' }, runtime, forma: formaBuild,
  };
  const name = `${facts}.surprise-${sha256(json(original)).slice(0, 12)}`;
  const recorded = {
    ...model,
    [`models/${name}.json`]: sealed({
      name, question: facts, kind: 'facts', expected: { outcome: 'reached' },
      bounds: { int: '3', scope: '3', steps: '1..4' }, limits, basis: original, held,
      found: { outcome: 'not reached' }, matches: false,
      measures: { duration: 30, scope: 3, steps: [1, 4], bitwidth: 3 }, flags: [], established,
    }),
  };
  const explanation = `models/${name}.explained.md`;
  const { result, runs } = await give({
    'models/relational/receipt': receipt,
    [explanation]: 'An unaccepted explanation\n',
    [`runs/${facts}/output/alloy.out`]: 'Old output\n',
  }, { recorded, item: `change:${explanation}`, differ: [`runs/${facts}/inputs/FormaExam.als`] });
  assert.match(result.cannot, /alloy toolchain/);
  assert.deepEqual(runs, {});
});
