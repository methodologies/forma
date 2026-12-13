import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { decisionText } from '../src/record/decisions.mjs';
import { answerFolder, forma, project, read, readFixture, sha256, snapshot, writeFiles } from './helpers/forma.mjs';

const MODEL = 'lifecycles-p';
const LIFE = 'design/parts/p/lifecycles/state/README.md';
const OTHER = 'design/parts/p/lifecycles/other/README.md';
const SLOT = `models/${MODEL}/parts/p/claims/sticks`;
const OTHER_SLOT = `models/${MODEL}/parts/q/claims/sticks`;
const MECHANISM = 'Completion preserves the done phase.';
const REPAIR = `| Field | Value |\n| --- | --- |\n| Mechanism | ${MECHANISM} |\n`;
const owner = ['--provider', 'fixture', '--model', 'developer', '--session', 'owner', '--by', 'Owner'];
const writer = ['--provider', 'fixture', '--model', 'agent', '--session', 'writer'];
const tracked = dir => snapshot(dir, { skip: ['work', 'runs'] });

function success(result) {
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.json;
}
const command = (dir, ...args) => success(forma(dir, [...args, '--json']));
const submit = async (dir, item, files) => forma(dir, ['answer', item, await answerFolder(files), ...writer, '--json']);
const missing = dir => command(dir, 'missing').items;
const ticket = await readFixture('account/lifecycle');
let initial;

before(async () => {
  const brief = 'design/brief/ticket.md';
  const dir = await project(null, { [brief]: ticket[brief] });
  command(dir, 'decide', 'intake', '--situation', 'design new', '--words', 'Examine ticket completion.',
    '--answers', '50', '--runs', '0', '--lifecycle-seconds', '0', '--tlc-seconds', '0', '--tlc-megabytes', '0',
    '--alloy-seconds', '0', '--alloy-megabytes', '0', ...owner);
  const pages = Object.fromEntries(Object.entries(ticket).filter(([p]) => p.startsWith('design/') && p !== brief));
  pages['design/parts/p/boundary.md'] += `| copy | Ticket copy | entity | machine | - | - | worker | worker | stated | ${brief}#ticket |\n`;
  pages[OTHER] = pages[LIFE].replace('Ticket state', 'Copy state').replace('| Entity | ticket |', '| Entity | copy |');
  // Both claims concern p. Their filing parts distinguish them (design.md §filing).
  pages['design/README.md'] = pages['design/README.md'].replace('\n\n1.', `\n| q | Audits completion. | ${brief}#ticket |\n\n1.`);
  pages['design/parts/q/README.md'] = '# Audit\n';
  pages['design/parts/q/claims/sticks/README.md'] = pages['design/parts/p/claims/sticks/README.md']
    .replace('A done ticket never becomes idle.', 'A completed ticket remains done after a retry.');
  success(await submit(dir, `passage:${brief}#ticket`, pages));
  for (const unit of ['parts', 'p/lifecycles/state']) {
    const { token } = command(dir, 'show', 'confirm', unit);
    command(dir, 'decide', 'confirm', unit, '--shown', token, ...owner);
  }
  for (const folder of [SLOT, OTHER_SLOT]) {
    success(await submit(dir, `slot:${folder.slice('models/'.length)}/encoding`, { [`${folder}/encoding.md`]: ticket[`${SLOT}/encoding.md`] }));
  }
  initial = await tracked(dir);
});

// decisions.md §rulings, §expects. A recorded finding on a different model
// can target the lifecycle model without requiring a fresh engine run.
function ruling(subjects, target, at) {
  const surprises = [];
  const entries = [];
  for (const entry of subjects) {
    const claim = entry.includes('/claims/');
    const question = `core/${claim ? `parts/${entry}/base` : 'phases'}.4c1d2e3f4a5b`;
    const basis = sha256(question);
    const surprise = `${question}.surprise-${basis.slice(0, 12)}`;
    const { pins } = JSON.parse(initial[`${entry.startsWith('q/') ? OTHER_SLOT : SLOT}/receipt`]);
    const { pin } = pins.find(p => p.entry === entry);
    surprises.push({ surprise, question, basis, parts: 'p', expected: 'no violation', found: 'violation' });
    entries.push({ surprise, entry, pin });
  }
  const on = surprises.map(s => s.surprise).join(', ');
  const shown = `rule ${on}\nExpected no violation. Found a violation.`;
  const text = decisionText({
    kind: 'rule', on, pin: sha256(`${shown}\n`), by: 'Owner', at, shown,
    rows: [['Verdict', 'real finding'], ['Level', 'specification'], ['Target', target], ['Target pin', '-'], ['Basis', '-']],
    words: 'Preserve completed tickets.', surprises: { surprises, entries },
  });
  const name = `${at.slice(0, 19).replace(/[-:]/g, '')}Z-rule-${sha256(text).slice(0, 12)}`;
  const folder = subjects[0].includes('/claims/') ? `design/parts/${subjects[0]}` : 'design';
  return { name, files: { [`${folder}/decisions/${name}.md`]: text } };
}

async function finding(subjects = ['p/lifecycles/state'], superseded = []) {
  const now = Date.now();
  const { name, files } = ruling(subjects, MODEL, new Date(now).toISOString());
  if (superseded.length) Object.assign(files, ruling(superseded, 'brief', new Date(now + 1).toISOString()).files);
  const dir = await project(null, { ...initial, ...files });
  return { dir, item: `repair:${name}/${MODEL}` };
}

// door.md §forma-answer. A refused Repair spends an answer and leaves the tracked files intact.
async function refused({ dir, item }, files) {
  const before = await tracked(dir);
  const spent = JSON.parse(await read(dir, 'work/spent.json'))?.answers ?? 0;
  const result = await submit(dir, item, { 'repair.md': REPAIR, ...files });
  assert.equal(result.status, 1, result.stderr || result.stdout);
  assert.equal(result.json.accepted, false);
  assert.equal(result.json.kind, 'repair');
  assert.equal(result.json.answers.spent, spent + 1);
  assert.deepEqual(result.json.written, []);
  assert.deepEqual(result.json.removed, []);
  assert.deepEqual(await tracked(dir), before);
  assert.ok(missing(dir).some(row => row.item === item));
  return result.json.reasons;
}

async function accepted({ dir, item }, files) {
  const result = success(await submit(dir, item, { 'repair.md': REPAIR, ...files }));
  assert.equal(result.accepted, true);
  const items = missing(dir);
  assert.ok(!items.some(row => row.item === item));
  assert.ok(items.some(row => row.item === item.replace('repair:', 'brief:')));
  return result;
}

test('door.md §repair-answer checks confirmation of every lifecycle page before applying the Repair', async () => {
  const state = await finding();
  const revised = ticket[LIFE].replace('| done | done |', '| done | None. |');
  const reasons = await refused(state, { [LIFE]: revised, [OTHER]: initial[OTHER].replace('Copy state', 'Copy status') });
  assert.ok(reasons.some(r => r.check === 'models.md §model-repair' && r.file === OTHER && r.entry === 'p/lifecycles/other' && /confirm/i.test(r.says)));

  // A change to the confirmed page can itself cause its confirmation to lapse.
  await accepted(state, { [LIFE]: revised });
  assert.equal(await read(state.dir, LIFE), revised);
  assert.ok(missing(state.dir).some(row => row.item === 'confirm:p/lifecycles/state' && row.why === 'lapsed'));
});

test('decisions.md §expects requires a fault on the ruled claim even when another holder uses its key', async () => {
  const state = await finding(['q/claims/sticks']);
  const fault = ticket[`${SLOT}/fault-reset.md`];
  const ruledFault = `${OTHER_SLOT}/fault-reset.md`;
  const reasons = await refused(state, {
    [`${SLOT}/fault-reset.md`]: fault,
    [ruledFault]: fault.replace(MECHANISM, 'The worker records a receipt.'),
  });
  assert.ok(reasons.some(r => r.check === 'models.md §model-repair' && r.field === 'Mechanism' && r.says.includes('q/claims/sticks')));

  await accepted(state, { [ruledFault]: fault });
  assert.equal(await read(state.dir, ruledFault), fault);
});

test('models.md §model-repair compares the parsed Mechanism field when the columns are reversed', async () => {
  const state = await finding(['q/claims/sticks']);
  const fault = ticket[`${SLOT}/fault-reset.md`].replace('| Field | Value |', '| Value | Field |')
    .replace('| Action | - |', '| - | Action |').replace(`| Mechanism | ${MECHANISM} |`, `| ${MECHANISM} | Mechanism |`);
  await accepted(state, { [`${OTHER_SLOT}/fault-reset.md`]: fault });
});

test('decisions.md §expects excludes superseded surprises when matching a fault', async () => {
  const state = await finding(['p/claims/sticks', 'q/claims/sticks'], ['p/claims/sticks']);
  const fault = ticket[`${SLOT}/fault-reset.md`];
  const reasons = await refused(state, { [`${SLOT}/fault-reset.md`]: fault });
  assert.ok(reasons.some(r => r.field === 'Mechanism' && r.says.includes('q/claims/sticks')));
  await accepted(state, { [`${OTHER_SLOT}/fault-reset.md`]: fault });
});

test('decisions.md §expects requires no fault when only a phases surprise remains', async () => {
  const state = await finding(['q/claims/sticks', 'p/lifecycles/state'], ['q/claims/sticks']);
  await accepted(state, { [LIFE]: ticket[LIFE].replace('| done | done |', '| done | None. |') });
});

const controls = { fault: `${SLOT}/fault-reset.md`, witness: `${SLOT}/witness-done.md` };
const cannotExpress = '| Field | Value |\n| --- | --- |\n| Cannot express | Phase alone cannot distinguish ticket identities. |\n';
async function fill(dir, kind) {
  const path = controls[kind];
  success(await submit(dir, `slot:${MODEL}/parts/p/claims/sticks/${kind}`, { [path]: ticket[path] }));
}

for (const [kind, other] of [['fault', 'witness'], ['witness', 'fault']]) {
  test(`models.md §model-repair requires a missing ${other} when replacing a ${kind} by removal`, async () => {
    const state = await finding();
    await fill(state.dir, kind);
    const replacement = {
      'removed.md': `${controls[kind]}\n`,
      [`${SLOT}/${kind}-new.md`]: ticket[controls[kind]],
    };
    const reasons = await refused(state, replacement);
    assert.ok(reasons.some(r => r.file === 'removed.md' && r.entry === 'p/claims/sticks' && r.says.includes(other)));

    const result = await accepted(state, { ...replacement, [controls[other]]: ticket[controls[other]] });
    assert.deepEqual(result.removed, [controls[kind]]);
    assert.equal(await read(state.dir, controls[kind]), null);
  });
}

test('models.md §model-repair preserves the last encoding and reports every missing control', async () => {
  const state = await finding();
  const encoding = `${SLOT}/encoding.md`;
  const absent = await refused(state, { 'removed.md': `${encoding}\n`, [controls.fault]: ticket[controls.fault] });
  assert.ok(absent.some(r => r.file === 'removed.md' && r.says.includes('encoding')));

  await fill(state.dir, 'witness');
  await fill(state.dir, 'fault');
  const removed = await refused(state, {
    'removed.md': `${controls.witness}\n${controls.fault}\n`, [encoding]: ticket[encoding],
  });
  for (const kind of ['witness', 'fault']) {
    assert.ok(removed.some(r => r.entry === 'p/claims/sticks' && r.says.includes(kind)));
  }

  // A retained witness suffices even if a different claim on this model lacks both controls.
  await accepted(state, {
    'removed.md': `${controls.fault}\n`, [`${SLOT}/fault-new.md`]: ticket[controls.fault],
  });
});

test('models.md §model-repair allows removal without controls when the revised encoding gives a reason', async () => {
  const state = await finding();
  await fill(state.dir, 'fault');
  const result = await accepted(state, {
    'removed.md': `${controls.fault}\n`,
    [`${SLOT}/encoding.md`]: cannotExpress,
  });
  assert.deepEqual(result.removed, [controls.fault]);
});

test('door.md §repair-answer checks supplied controls against the encoding in the same Repair', async () => {
  const state = await finding(['p/claims/sticks']);
  const encoding = `${SLOT}/encoding.md`;
  const supplied = { [controls.fault]: ticket[controls.fault], [controls.witness]: ticket[controls.witness] };
  const reasons = await refused(state, { [encoding]: cannotExpress, ...supplied });
  for (const path of Object.values(controls)) {
    assert.ok(reasons.some(r => r.file === path && r.check === 'models.md §slot-answer'));
  }

  // Once the accepted encoding gives a reason, a Repair can restore the property and its controls together.
  await writeFiles(state.dir, { [encoding]: 'Unaccepted edit.\n' });
  success(await submit(state.dir, `change:${encoding}`, { [encoding]: cannotExpress }));
  await accepted(state, { [encoding]: ticket[encoding], ...supplied });
  for (const path of [encoding, ...Object.values(controls)]) assert.equal(await read(state.dir, path), ticket[path]);
});

test('models.md §slot-currency requires a slot to count as well as match its receipt', async () => {
  const state = await finding();
  await fill(state.dir, 'witness');
  await fill(state.dir, 'fault');
  // A merge can leave a matching receipt from a session that also decided (door.md §sessions).
  const path = `${SLOT}/receipt`;
  const lines = (await read(state.dir, path)).trimEnd().split('\n').map(JSON.parse);
  const witness = lines.find(line => line.file === 'witness-done.md');
  witness.session = { provider: 'fixture', model: 'developer', session: 'owner' };
  witness.authors = [witness.session];
  await writeFiles(state.dir, { [path]: lines.map(line => JSON.stringify(line) + '\n').join('') });
  assert.ok(missing(state.dir).some(row => row.item === `change:${controls.witness}`));

  const kept = await refused(state, {
    'removed.md': `${controls.fault}\n`, [`${SLOT}/fault-new.md`]: ticket[controls.fault],
  });
  assert.ok(kept.some(r => r.entry === 'p/claims/sticks' && r.says.includes('witness')));
  const removed = await refused(state, {
    'removed.md': `${controls.witness}\n`, [`${SLOT}/witness-new.md`]: ticket[controls.witness],
  });
  assert.ok(removed.some(r => r.file === 'removed.md' && r.says.includes('filled')));
});
