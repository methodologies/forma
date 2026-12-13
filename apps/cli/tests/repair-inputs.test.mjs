import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerFolder, forma, project, read, readFixture, sha256, snapshot, tempFolder } from './helpers/forma.mjs';

const session = id => ['--provider', 'fixture', '--model', id, '--session', id];
const owner = [...session('developer'), '--by', 'Owner'];
const snapshotOf = dir => snapshot(dir, { skip: ['work', 'runs'] });
function ok(r) {
  assert.equal(r.status, 0, r.stderr || r.stdout);
  return r.json;
}
const cmd = (dir, ...args) => ok(forma(dir, [...args, '--json']));
const answer = async (dir, item, files, id = 'writer') =>
  forma(dir, ['answer', item, await answerFolder(files), ...session(id), '--json']);
function decide(dir, kind, name, ...args) {
  const { token } = cmd(dir, 'show', kind, name);
  return cmd(dir, 'decide', kind, name, '--shown', token, ...args, ...owner);
}
const brief = 'design/brief/ticket.md';
const state = 'design/parts/p/lifecycles/state/README.md';
const copy = 'design/parts/p/lifecycles/copy/README.md';
const journey = 'design/parts/p/journeys/complete/README.md';
const digest = value => sha256(JSON.stringify(value.basis, null, 2) + '\n');
const inputs = value => value.basis.files.map(f => f.path).filter(Boolean);

test('models.md §model-repair uses the ruled basis after a rerun or merge', async t => {
  const ticket = await readFixture('account/lifecycle');
  const dir = await project(null, { [brief]: ticket[brief] });
  cmd(dir, 'decide', 'intake', '--situation', 'design new', '--words', 'Check completion.',
    '--answers', '20', '--runs', '10', '--lifecycle-seconds', '5', ...owner);
  const pages = Object.fromEntries(Object.entries(ticket).filter(([p]) => p.startsWith('design/') && p !== brief));
  pages['design/parts/p/boundary.md'] += `| copy | Ticket copy | entity | machine | - | - | worker | worker | stated | ${brief}#ticket |\n`;
  pages[copy] = pages[state].replace('Ticket state', 'Copy state').replace('| Entity | ticket |', '| Entity | copy |');
  pages[journey] = pages[journey].replace('| Step |', '| Lifecycle | Entity | Phase |\n| --- | --- | --- |\n| state | ticket | idle |\n\n| Step |');
  ok(await answer(dir, `passage:${brief}#ticket`, pages));
  for (const unit of ['parts', 'p/journeys/complete']) decide(dir, 'confirm', unit);
  const other = await project(null, await snapshotOf(dir));
  decide(dir, 'confirm', 'p/lifecycles/copy');
  const [name] = cmd(dir, 'run').opened;
  assert.ok(name);
  const surprise = JSON.parse(await read(dir, `models/${name}.json`));
  const evidence = `models/${surprise.question}.json`;
  assert.deepEqual(inputs(surprise), ['design/parts/p/actions.md', copy]);
  assert.equal(digest(JSON.parse(await read(dir, evidence))), digest(surprise));
  ok(await answer(dir, `explain:${name}`, {
    'explain.md': `| Field | Value |
| --- | --- |
| Question | ${surprise.question} |
| Basis | ${digest(surprise).slice(0, 12)} |
| Verdict | model wrong |
| Level | specification |
| Weaker | none |

## Trace

The worker cannot start the ticket.

## Failure shape

Completion never starts.

## Mechanism

Only the copy is confirmed, so the ticket has no initial state.
`,
  }, 'explainer'));
  const [path] = decide(dir, 'rule', name, '--verdict', 'model wrong', '--level', 'specification', '--words', 'Review completion.').recorded;
  const ruling = await read(dir, path);
  assert.ok(ruling.includes(digest(surprise)));
  const files = surprise.basis.files.filter(f => f.path).map(f => ({ surprise: name, ...f }));
  const rows = files.map(f => `| ${name} | ${f.path} | ${f.sha256} |`);
  const table = ['| Surprise | Path | SHA-256 |', '| --- | --- | --- |', ...rows].join('\n');
  assert.ok(ruling.includes(table));
  assert.equal(await read(dir, `models/${name}.json`), null);
  const item = `repair:${path.split('/').at(-1).slice(0, -3)}/lifecycles-p`;
  const original = await snapshotOf(dir);
  for (const [what, change] of [
    ['a repeated file', files => files.unshift(files[0])],
    ['a parent component', files => { files[0].path = 'design/../unrelated'; }],
  ]) await t.test(`evidence.md §basis refuses ${what} in otherwise sealed evidence`, async () => {
    const result = JSON.parse(original[evidence]);
    change(result.basis.files);
    result.digest = sha256(JSON.stringify({ ...result, digest: '' }, null, 2) + '\n');
    const files = { ...original, [evidence]: JSON.stringify(result, null, 2) + '\n' };
    const check = await project(null, files);
    assert.ok(cmd(check, 'missing').items.some(x => x.item === `change:${evidence}`));
    assert.deepEqual(await snapshotOf(check), files);
  });
  function withTable(records, replacement, basis = digest(surprise)) {
    const text = ruling.replace(table + '\n\n', replacement && replacement + '\n\n')
      .replace(`| ${digest(surprise)} |`, `| ${basis} |`);
    const updated = path.replace(/[0-9a-f]{12}\.md$/, sha256(text).slice(0, 12) + '.md');
    const result = { ...records, [updated]: text };
    delete result[path];
    return { records: result, updated };
  }
  for (const [what, rejected] of [
    ['a foreign surprise', table.replace(name, 'other')],
    ['a path outside the project', table.replace(copy, 'design/../other')],
    ['a null character', table.replace(copy, 'design/a\0b.md')],
    ['a bad hash', table.replace(files[0].sha256, '123')],
    ['a repeated input', table + '\n' + rows.at(-1)],
    ['a different path order', table.replace(rows.join('\n'), [...rows].reverse().join('\n'))],
  ]) await t.test(`decisions.md §rulings refuses ${what} even with a matching decision filename`, async () => {
    const { records, updated } = withTable(original, rejected);
    const check = await project(null, records);
    assert.ok(cmd(check, 'missing').items.some(x => x.item === `change:${updated}`));
    assert.deepEqual(await snapshotOf(check), records);
  });
  await t.test('decisions.md §rulings reads literal backslashes and escaped pipes in engine file names', async () => {
    const helper = 'models/core/aux\\helper|v1.als';
    const { records, updated } = withTable(original, table.replace(copy, helper.replace('|', '\\|')));
    const check = await project(null, records);
    const packet = await tempFolder();
    cmd(check, 'give', `repair:${updated.split('/').at(-1).slice(0, -3)}/lifecycles-p`, packet);
    assert.equal(JSON.parse(await read(packet, 'item.json')).decision.surprises.files[1].path, helper);
  });

  // One copy confirms state after ruling. Another confirms it independently.
  for (const branch of [dir, other]) {
    decide(branch, 'confirm', 'p/lifecycles/state');
    const rerun = cmd(branch, 'run');
    assert.deepEqual(rerun.opened, []);
    const current = JSON.parse(await read(branch, evidence));
    assert.equal(current.matches, true);
    assert.notEqual(digest(current), digest(surprise));
    assert.deepEqual(current.basis.entries, surprise.basis.entries); // Pins do not identify the input pages.
    assert.ok(inputs(current).includes(state));
    assert.equal(inputs(current).includes(copy), branch === dir);
  }
  const sequential = await snapshotOf(dir);
  const incoming = await snapshotOf(other);
  // Take the other whole JSON, keep every decision. No receipt conflicts.
  const conflicts = Object.keys(incoming).filter(p => p in original && original[p] !== incoming[p]);
  assert.deepEqual(conflicts, [evidence]);
  const merged = { ...original, ...incoming };
  const recovered = await project(null, merged);
  assert.deepEqual(cmd(recovered, 'run').ran.map(r => r.name), [surprise.question]);
  assert.ok(inputs(JSON.parse(await read(recovered, evidence))).includes(copy));
  const retired = await project(null, { ...original, 'design/brief/new.md': '# New\n\nRetire the completion journey.\n' });
  ok(await answer(retired, 'passage:design/brief/new.md#new', {
    'removed.md': 'design/parts/p/journeys/complete\n', 'design/parts/p/README.md': '# Tickets\n',
  }));
  assert.equal(await read(retired, evidence), null);
  assert.equal(await read(retired, journey), null);
  assert.deepEqual(cmd(retired, 'run').ran, []);
  await t.test('door.md §gives supplies only the original project inputs in the ruling after a rerun', async () => {
    const folder = await tempFolder();
    cmd(dir, 'give', item, folder);
    const { decision } = JSON.parse(await read(folder, 'item.json'));
    assert.deepEqual(decision.surprises.files, files);
    assert.deepEqual(await snapshotOf(dir), sequential);
  });
  async function tryPage(files, page, repair = item) {
    const checkout = await project(null, files);
    const items = () => cmd(checkout, 'missing').items.map(r => r.item);
    assert.ok(items().includes(repair));
    assert.ok(!items().some(i => i.startsWith('change:')));
    const result = await answer(checkout, repair, {
      'repair.md': '| Field | Value |\n| --- | --- |\n| Mechanism | Refuse repeated completion. |\n',
      [page]: pages[page].replace('| done | done |', '| done | None. |'),
    });
    assert.equal(result.json?.kind, 'repair', result.stderr || result.stdout);
    assert.equal(items().includes(repair), !result.json.accepted);
    if (!result.json.accepted) {
      assert.equal(result.json.reasons[0].check, 'models.md §model-repair');
      assert.deepEqual(await snapshotOf(checkout), files);
    }
    return result.json;
  }
  for (const [title, files, page, expect] of [
    ['original evidence accepts the original input', original, copy, true],
    ['merge keeping original evidence refuses the other input', { ...merged, [evidence]: original[evidence] }, state, false],
    ['rerun after merge recovers the original page in this fixture', await snapshotOf(recovered), copy, true],
    ['later run must not add a qualifying input', sequential, state, false],
    ['merge must not add a qualifying input', merged, state, false],
    ['merge must not lose the original input', merged, copy, true],
    ['retiring the journey must not erase the basis of a still-due Repair', await snapshotOf(retired), copy, true],
  ]) await t.test(title, async () => {
    const result = await tryPage(files, page);
    assert.equal(result.accepted, expect, JSON.stringify(result.accepted ? result.written : result.reasons));
  });
  await t.test('a ruling without a file table can use only evidence with the full recorded basis', async () => {
    const { records, updated } = withTable(original, '');
    const repair = `repair:${updated.split('/').at(-1).slice(0, -3)}/lifecycles-p`;
    assert.equal((await tryPage(records, copy, repair)).accepted, true);
    assert.equal((await tryPage(withTable(merged, '').records, state, repair)).accepted, false);
    const basis = digest(surprise);
    const other = basis.slice(0, -1) + (basis.endsWith('a') ? 'b' : 'a');
    const partial = withTable(original, '', other);
    assert.notEqual(partial.updated, updated);
    const item = `repair:${partial.updated.split('/').at(-1).slice(0, -3)}/lifecycles-p`;
    assert.equal((await tryPage(partial.records, copy, item)).accepted, false);
  });
});
