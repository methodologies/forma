// A Repair answer's checks (door.md §repair-answer; models.md §model-repair; decisions.md §expects), and the marks every answer
// leaves on the receipt lines of the files that make or meet a repair: `answers`, `before` and, for
// a Repair answer, its decision with its mechanism in `mechanisms`, on each file written; and
// `answers` with `removed`, and a Repair answer's `mechanisms`, on the line of a part's, span's or
// design/README.md, or a model's model.md, for what a repair took away by removing.

import { posix } from 'node:path';
import { checkRestate } from '../design/restate.mjs';
import { removedSlotEvidence } from '../evidence/run.mjs';
import { isOfferedJourney } from '../record/decisions.mjs';
import { basisDigest, sha256, sortedBy } from '../record/json.mjs';
import { isProperty, parseSlot } from '../record/models.mjs';
import { assemble, checkRestatement, coverage, parsePage, readBlocks, readFields, Reasons, spansOf, thingParts } from '../record/pages.mjs';
import { pins } from '../record/pins.mjs';
import { mechanismsSorted } from '../record/receipts.mjs';
import { designPath, isLifecycleModel, modelsPath } from '../record/tree.mjs';
import { reason } from './common.mjs';
import { changes, checkModelAnswer, checkSlotAnswer, freezeReasons } from './model-answers.mjs';
import { encodingOf, propertyRepairs, questionPlace, ruledClaims, ruledRows } from './repair.mjs';

const textOf = (bytes) => Buffer.from(bytes).toString('utf8');

/** The kinds of file under models/ that an answer holds, each with a receipt line (door.md §receipts), as tree.mjs names them. */
const ANSWERED = new Set(['model-md', 'engine', 'slot', 'explanation', 'weaker']);

/** `repair.md` read (door.md §repair-answer): `{ mechanism, reasons }`, one field table with the one row `Mechanism`, and nothing else. */
function parseRepairMd(bytes) {
  const check = 'door.md §repair-answer';
  const reasons = new Reasons('repair.md', check);
  if (bytes === undefined) return { mechanism: null, reasons: [reason(check, 'repair.md', null, null, 'a Repair answer holds repair.md')] };
  const text = textOf(bytes);
  const blocks = readBlocks(text);
  if (blocks.length !== 1 || blocks[0].type !== 'table') {
    reasons.fail(null, null, 'repair.md is one field table, | Field | Value |, with exactly one row, Mechanism, and holds nothing else');
    return { mechanism: null, reasons: reasons.list };
  }
  const fields = readFields(blocks[0], ['Mechanism'], reasons, { check });
  const mechanism = fields?.Mechanism?.trim() || null;
  if (fields && !mechanism && !reasons.list.length) reasons.fail(null, 'Mechanism', 'the Mechanism says what the repair adds or changes, in the developer\'s terms');
  return { mechanism, reasons: reasons.list };
}

/**
 * The restatement after writing `writes` and removing `removes` (design.md §restate-applied), read as readProject reads one, for
 * what a repair expects of pins and for slots checked against lifecycle pages an answer rewrites.
 */
function restatementAfter(project, writes, removes = []) {
  const gone = new Set(removes);
  const written = new Map(writes.filter((w) => w.path.startsWith('design/')).map((w) => [w.path, w.bytes]));
  const records = [];
  const read = (path, where, text) => {
    const parsed = parsePage(path, where, text);
    return { path, where, exists: true, counts: parsed.reasons.length === 0, page: parsed.reasons.length ? null : parsed.page };
  };
  for (const [path, record] of project.files) {
    if (record.where.kind !== 'page' || gone.has(path) || written.has(path)) continue;
    records.push(record.counts ? read(path, record.where, record.bytes.toString('utf8')) : { path, where: record.where, exists: true, counts: false, page: null });
  }
  for (const [path, bytes] of written) records.push(read(path, designPath(path), textOf(bytes)));
  records.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const restatement = assemble(records);
  const { failures, refs } = checkRestatement(restatement, project.brief);
  restatement.failures = failures;
  restatement.refs = refs;
  restatement.thingParts = new Map([...restatement.things.values()].map((thing) => [thing.entry, thingParts(restatement, thing)]));
  restatement.spanPairs = spansOf(restatement);
  restatement.coverage = coverage(restatement, project.brief);
  restatement.pins = pins(restatement, project.brief);
  return restatement;
}

/** A later ruling may supersede only some of this ruling's surprises (decisions.md §in-force, §expects). */
function governedRows(project, decision) {
  return ruledRows(decision).filter(({ surprise }) => project.force.rulings.get(surprise)?.name === decision.name);
}

/** A later run under the same question name cannot change the inputs of a ruling (models.md §model-repair). */
function filesRead(project, decision, rows) {
  const paths = new Set();
  for (const row of rows) {
    if (decision.surprises.files) {
      for (const f of decision.surprises.files) if (f.surprise === row.surprise) paths.add(f.path);
      continue;
    }
    // For a ruling without a file table, only the exact recorded basis can supply the paths.
    for (const result of [project.files.get(`models/${row.question}.json`), project.surprises.get(row.surprise)]) {
      const basis = result?.value?.basis;
      if (!basis || basisDigest(basis) !== row.basis) continue;
      for (const f of basis.files) if (f.path) paths.add(f.path);
    }
  }
  return paths;
}

/** The parts and spans a ruling's `## Surprises` records (decisions.md §rulings). */
const recordedParts = (project, decision) => [...new Set(governedRows(project, decision).flatMap((r) => String(r.parts ?? '').split(',').map((p) => p.trim()).filter(Boolean)))];

/** A file's bytes changed by an answer: written with other bytes than it has, new, or removed. */
const changed = (project, writes, removes) => {
  const out = new Set(removes.filter((p) => !p.endsWith('/')));
  for (const w of writes) if (project.files.get(w.path)?.sha256 !== sha256(w.bytes)) out.add(w.path);
  return out;
};

const folderOf = (path) => path.slice(0, path.lastIndexOf('/'));
const filled = (slot) => Boolean(slot?.counts && slot.entry);

/**
 * A Repair on a model's `removed.md` read (models.md §model-repair, Removals): `{ removes, reasons }`, `removes` the slot files it
 * names. One slot file a line, by its path from the project folder, each once, each a filled slot of the model
 * (models.md §slot-currency) of a claim, journey or world row that a slot the answer holds serves,
 * and none a file the answer holds. An empty removed.md removes nothing (door.md §answer-holds).
 */
function removedSlots(project, route, bytes, held) {
  const check = 'models.md §model-repair';
  const reasons = [];
  const removes = [];
  const lines = textOf(bytes).split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const served = new Set([...held.keys()].filter((path) => modelsPath(path).kind === 'slot').map(folderOf));
  const seen = new Set();
  lines.forEach((line, at) => {
    const fail = (says) => reasons.push(reason(check, 'removed.md', null, null, `line ${at + 1}, "${line}": ${says}`));
    if (line === '') return fail('a line of removed.md names one slot file, and this one is empty');
    const where = modelsPath(line);
    if (where.kind !== 'slot') return fail(`it is not the path of a slot file: a Repair of a model names in removed.md each slot file of the model it removes, by its path from the project folder (models/${route.model}/…), one a line, with nothing around it`);
    if (where.model !== route.model) return fail(`it is a slot of the model ${where.model}, and a Repair of ${route.model} removes slots of that model only`);
    if (seen.has(line)) return fail('it is named twice, and removed.md names each slot once');
    seen.add(line);
    if (held.has(line)) return fail('the answer holds this file, and removed.md names none it holds');
    if (!filled(project.slots.get(line))) return fail('Only a filled slot can be removed. Its file must count and match a receipt line.');
    if (!served.has(folderOf(line))) return fail('no slot the answer holds serves the claim, journey or world row this slot serves, and a Repair removes slots only of what a slot it holds serves');
    removes.push(line);
  });
  return { removes, reasons };
}

/** Check encodings before the controls that depend on them, without changing the project (door.md §repair-answer). */
async function checkRepairSlots(account, slots, state, restatement) {
  const after = new Map(account.project.slots);
  const projected = { ...account, project: { ...account.project, slots: after } };
  const writes = [];
  const removes = [];
  const refused = [];
  const encodings = new Set();
  const order = ([path]) => modelsPath(path).slot === 'encoding' ? 0 : 1;
  for (const [path, bytes] of sortedBy(slots, order)) {
    const where = modelsPath(path);
    if (where.slot === 'encoding') {
      const folder = folderOf(path);
      if (encodings.has(folder)) refused.push(reason('models.md §slots', path, `${where.holder.key}/claims/${where.thing.key}`, null, 'Supply one encoding per claim on this model.'));
      encodings.add(folder);
    }
    const result = await checkSlotAnswer(projected, path, bytes, { repair: true, state, restatement });
    if (result.refused) {
      refused.push(...result.refused);
      continue;
    }
    writes.push(...result.writes);
    removes.push(...result.removes);
    for (const old of result.removes) after.delete(old);
    // A checked slot will be filled on acceptance. Use its pending receipt fields only in this projection.
    const { form } = parseSlot(where.slot, where.extension, textOf(bytes), state.engine, path);
    after.set(path, { ...where, path, kind: where.slot, form, counts: true, entry: result.writes[0].fields });
  }
  return { after, writes, removes, refused };
}

/** Check all the slots each claim affected by removed.md must retain (models.md §model-repair). */
function remainingSlotReasons(slots, model, named) {
  const check = 'models.md §model-repair';
  const out = [];
  const claims = new Map();
  for (const path of named) {
    const where = modelsPath(path);
    if (where.thing?.kind !== 'claims') continue;
    claims.set(folderOf(path), { entry: `${where.holder.key}/claims/${where.thing.key}`, left: [] });
  }
  if (!claims.size) return out;
  for (const [path, slot] of slots) if (filled(slot)) claims.get(folderOf(path))?.left.push(slot);
  for (const { entry, left } of claims.values()) {
    const encodings = left.filter((s) => s.kind === 'encoding');
    if (!encodings.length) out.push(reason(check, 'removed.md', entry, null, `The Repair must leave an encoding for ${entry} on ${model}.`));
    if (!encodings.some((s) => isProperty(s.form))) continue;
    for (const kind of ['witness', 'fault']) {
      if (!left.some((s) => s.kind === kind)) out.push(reason(check, 'removed.md', entry, null, `The encoding of ${entry} on ${model} is a property. Keep or supply at least one ${kind} for it.`));
    }
  }
  return out;
}

/**
 * A Repair answer checked (door.md §repair-answer): its `repair.md`; its files as its target's kind, the freeze included; that it
 * changes a file; and what its decision expects (decisions.md §expects) and its verdict's rules (models.md §model-repair). Gives
 * `{ refused }` or the plan the door takes in, with `mechanism` and `decision`.
 */
export async function checkRepair(account, { route, repair, files, item }) {
  const { project, design, evidence } = account;
  const refused = [];
  const { mechanism, reasons: mechanismReasons } = parseRepairMd(files.get('repair.md'));
  refused.push(...mechanismReasons);
  const held = new Map([...files].filter(([path]) => path !== 'repair.md'));
  const writes = [];
  const removes = [];
  let moves = [];
  let designAfter = null;
  let after = null;
  let slotsAfter = null;
  if (route.kind === 'restate') {
    // The restatement: checked and applied as a Restate answer (design.md §repairs-redirects), repair.md let through.
    const result = checkRestate(project, design, files, { repair: true });
    if (result.refused) refused.push(...result.refused);
    else {
      writes.push(...result.writes.map((w) => ({ ...w, fields: {} })));
      removes.push(...result.removes);
      moves = result.moves;
      designAfter = result.design;
      after = restatementAfter(project, writes, removes);
    }
  } else {
    const modelFiles = new Map([...held].filter(([path]) => ['model-md', 'engine'].includes(modelsPath(path).kind)));
    const pages = new Map([...held].filter(([path]) => path.startsWith('design/')));
    const slots = [...held].filter(([path]) => modelsPath(path).kind === 'slot');
    let state = evidence.models.get(route.model) ?? null;
    if (modelFiles.size) {
      // A TLC or Alloy model's files: checked as a Model answer's, check 7 aside (models.md §model-repair).
      const result = await checkModelAnswer(account, modelFiles, { repair: true });
      if (result.refused) refused.push(...result.refused);
      else {
        writes.push(...result.writes);
        removes.push(...result.removes, ...result.dropSlots, ...result.dropEvidence);
        const byName = Object.fromEntries(result.writes.filter((w) => modelsPath(w.path).kind === 'engine').map((w) => [w.path.slice(w.path.lastIndexOf('/') + 1), Buffer.from(w.bytes)]));
        state = { ...(state ?? {}), key: route.model, engine: result.model.engine, exists: true, usable: true, model: result.model, files: byName };
      }
    }
    if (pages.size) {
      // Check confirmation before the edit, which may change the lifecycle's pin (models.md §model-repair).
      for (const path of pages.keys()) {
        const { holder, thing } = designPath(path);
        const entry = `${holder.key}/lifecycles/${thing.key}`;
        if (!design.lifecycles.get(entry)?.confirmed) {
          refused.push(reason('models.md §model-repair', path, entry, null, `The lifecycle ${entry} has no confirmation in force. Omit its page from the Repair of ${route.model}.`));
        }
      }
      const result = checkRestate(project, design, pages);
      if (result.refused) refused.push(...result.refused);
      else {
        writes.push(...result.writes.map((w) => ({ ...w, fields: {} })));
        removes.push(...result.removes);
        moves = result.moves;
        designAfter = result.design;
        after = restatementAfter(project, writes, removes);
      }
    }
    if (route.lifecycle && !state) state = { key: route.model, engine: 'lifecycle', exists: true, usable: true, model: { key: route.model, engine: 'lifecycle', parts: route.parts }, files: {} };
    const checked = await checkRepairSlots(account, slots, state, after);
    slotsAfter = checked.after;
    refused.push(...checked.refused);
    writes.push(...checked.writes);
    removes.push(...checked.removes);
    // At least one file of the model besides removed.md (door.md §repair-answer's table: "and at least one").
    if (!modelFiles.size && !pages.size && !slots.length) refused.push(reason('door.md §repair-answer', null, null, null, route.lifecycle ? `a Repair of the lifecycle model ${route.model} holds at least one of its slots or its part's confirmed lifecycle pages, and removed.md alone removes only beside a slot it holds` : `a Repair of the model ${route.model} holds at least one of its model files or slots, and removed.md alone removes only beside a slot it holds`));
    // Removals (models.md §model-repair): removed.md names slots of the model the answer removes, with their questions' evidence.
    // What a removal leaves of a claim is read from the answer as taken in, so it is asked once the rest has passed.
    if (held.has('removed.md')) {
      const named = removedSlots(project, route, held.get('removed.md'), held);
      refused.push(...named.reasons);
      if (!named.reasons.length && named.removes.length) {
        refused.push(...freezeReasons(project, named.removes, 'removes'));
        if (!refused.length) {
          for (const path of [...removes, ...named.removes]) slotsAfter.delete(path);
          refused.push(...remainingSlotReasons(slotsAfter, route.model, named.removes));
        }
        // Each slot named goes with its receipt line, and the evidence of each question it served (evidence.md §removed
        // item 3); an encoding the answer replaces is among its removals already.
        for (const path of [...named.removes, ...removedSlotEvidence(project, named.removes)]) if (!removes.includes(path)) removes.push(path);
      }
    }
  }
  if (refused.length) return { refused };
  if (!changes(project, writes, removes)) return { refused: [reason('door.md §repair-answer', null, null, null, 'the answer changes no file: each file it holds has the bytes it has now, and it removes nothing, so it repairs nothing')] };
  refused.push(...expected(account, repair, route, { writes, removes, mechanism, designAfter, after, slotsAfter }));
  if (refused.length) return { refused };
  return { writes, removes, moves, mechanism, decision: repair.decision.name, designAfter, after };
}

/** What the decision expects of a Repair answer (decisions.md §expects), with the verdict's rules on a model (models.md §model-repair): reasons when it fails. */
function expected(account, repair, route, { writes, removes, mechanism, designAfter, after, slotsAfter }) {
  const { project } = account;
  const decision = repair.decision;
  const check15 = 'decisions.md §expects';
  const out = [];
  const touched = changed(project, writes, removes);
  if (decision.kind === 'decline') {
    if (isOfferedJourney(decision.on)) {
      const m = /^([^/]+)\/journeys\/reach-(.+?)--/.exec(decision.on);
      const lifecycle = m ? `${m[1]}/lifecycles/${m[2]}` : null;
      const before = lifecycle ? project.restatement.pins.entries.get(lifecycle)?.pin ?? null : null;
      const now = lifecycle && after ? after.pins.entries.get(lifecycle)?.pin ?? null : before;
      const unitAfter = designAfter?.units.get(decision.on);
      if (now === before && unitAfter && unitAfter.pin === decision.pin) out.push(reason(check15, null, lifecycle, null, `the decline of the offered journey ${decision.on} expects its lifecycle ${lifecycle} rewritten, given the reason as its direction, and the answer leaves that lifecycle's pin as it is`));
      return out;
    }
    const unit = designAfter?.units.get(decision.on);
    if (unit && unit.pin === decision.pin) out.push(reason(check15, null, decision.on, null, `the decline of ${decision.on} expects it rewritten or removed, given the reason as its direction, and the answer leaves it at the pin it was declined at`));
    return out;
  }
  const verdict = repair.verdict;
  if (route.kind === 'restate') {
    if (verdict === 'property wrong') {
      const pending = propertyRepairs(project, decision, governedRows(project, decision), after);
      const unchanged = new Set([...pending.values()].flat().map((c) => c.entry));
      for (const entry of unchanged) out.push(reason(check15, null, entry, 'Sentence', `the ruling ${decision.name} found the property wrong, so it expects the claim ${entry} restated, and the answer leaves it at the pin the ruled surprise read`));
    }
    if (verdict === 'abstraction too coarse') {
      const parts = recordedParts(project, decision);
      const over = [...touched].some((path) => {
        const where = designPath(path);
        return where.holder && parts.includes(where.holder.key);
      });
      const standing = parts.filter((p) => project.restatement.parts.has(p) || project.restatement.spans.has(p));
      if (!over && standing.length) out.push(reason(check15, null, null, null, `the ruling ${decision.name} found the abstraction too coarse over ${parts.join(', ')}, so it expects a Repair of the restatement over those parts, and the answer changes no page of them`));
    }
    return out;
  }
  // A Repair on a model: the verdict's rules (models.md §model-repair). On a model a ruled surprise ran on, it changes a file that
  // surprise's question read; a real finding aimed at another model is held to the rules after that one alone.
  const check9 = 'models.md §model-repair';
  const rows = governedRows(project, decision);
  const affected = verdict === 'property wrong'
    ? propertyRepairs(project, decision, rows).get(route.model) ?? []
    : ruledClaims(decision, rows);
  const claims = affected.filter((c) => c.model === route.model);
  const inputs = verdict === 'property wrong'
    ? claims.map((c) => c.row)
    : rows.filter((row) => questionPlace(row.question).model === route.model);
  if (inputs.length) {
    const read = filesRead(project, decision, inputs);
    if (![...touched].some((path) => read.has(path))) {
      const paths = read.size ? sortedBy([...read]).join(', ') : 'no inputs recorded or recoverable from a matching basis';
      out.push(reason(check9, null, null, null, `the answer changes no file the questions of the ruled surprises on ${route.model} read (${paths})`));
    }
  }
  const encodingChanged = [...touched].some((path) => claims.some((c) => encodingOf(c, path)));
  const own = [...touched].filter((path) => {
    const where = modelsPath(path);
    if (where.model === route.model && (where.kind === 'model-md' || where.kind === 'engine')) return true;
    const d = designPath(path);
    return route.lifecycle && d.kind === 'page' && d.thing?.kind === 'lifecycles';
  });
  if (verdict === 'model wrong' && encodingChanged) out.push(reason(check9, null, null, null, 'the ruling found the model wrong, so the answer repairs the model and leaves the property untouched: it changes no encoding of a claim the ruled surprises are on'));
  if (verdict === 'property wrong') {
    if (!encodingChanged) out.push(reason(check9, null, null, null, `Change the encoding of a ruled claim still at its recorded pin on ${route.model} (${[...new Set(claims.map((c) => c.entry))].join(', ') || 'none'}).`));
    if (own.length) out.push(reason(check9, own[0], null, null, `the ruling found the property wrong, so the answer changes none of the model's own files, and it changes ${own.join(', ')}`));
  }
  if (verdict === 'real finding' && affected.length) {
    // The finding can target another model. The claim keeps its full entry name there.
    const entries = new Set(affected.map((c) => c.entry));
    const planted = writes.some(({ path }) => {
      const slot = slotsAfter.get(path);
      return slot?.kind === 'fault' && slot.model === route.model && slot.form.mechanism === mechanism
        && entries.has(`${slot.holder.key}/claims/${slot.thing.key}`);
    });
    if (!planted) out.push(reason(check9, 'repair.md', null, 'Mechanism', `Supply a fault on ${route.model} for an affected claim (${[...entries].join(', ')}). Its Mechanism must match "${mechanism}" in repair.md.`));
  }
  if (verdict === 'model wrong' || verdict === 'real finding') if (!mechanism) out.push(reason(check15, 'repair.md', null, 'Mechanism', 'the ruling expects a Repair answer naming the mechanism it adds'));
  return out;
}

/**
 * The marks an answer leaves (door.md §repair-answer, §receipts; decisions.md §expects): `{ lines: Map<path, { answers, mechanisms?, before }>,
 * readmes: Map<README path, { answers, mechanisms, removed }> }`. A Repair answer names its decision on every file it
 * writes, with the decision and its mechanism in `mechanisms` and each file's hash before; any answer that meets another
 * open repair names it on each file it writes that meets it, with the hash before and no mechanism; a repair made or met
 * by removing is recorded on a README.md's line, or for what it removed under models/<model>/ on that model's model.md
 * line, with a Repair answer's mechanism there too (`readmes` is keyed by the path whose line it is).
 */
export function repairMarks(account, plan, { kind, repair }) {
  const { project } = account;
  const lines = new Map();
  const readmes = new Map();
  const writes = plan.writes ?? [];
  const removes = (plan.removes ?? []).filter((p) => !p.endsWith('/'));
  const beforeOf = (path) => project.files.get(path)?.sha256 ?? null;
  const touched = changed(project, writes, removes);
  const mark = (path, decision, mechanism = undefined) => {
    if (!lines.has(path)) lines.set(path, { answers: [], before: beforeOf(path) });
    const line = lines.get(path);
    if (!line.answers.includes(decision)) line.answers.push(decision);
    if (mechanism !== undefined) line.mechanisms = mechanismsSorted([...(line.mechanisms ?? []), { decision, mechanism }]);
  };
  // Where a removal is recorded (door.md §repair-answer): under design/, its part's or span's README.md, or design/README.md for one
  // removed whole; under models/<model>/, that model's model.md, and for a lifecycle model its part's README.md.
  const removedWhole = new Set(removes.filter((p) => /^design\/(parts|spans)\/[^/]+\/README\.md$/.test(p)).map((p) => p.split('/').slice(0, 3).join('/')));
  const recordedAt = (path) => {
    if (path.startsWith('design/')) {
      const where = designPath(path);
      const holderFolder = where.holder ? `design/${where.holder.span ? 'spans' : 'parts'}/${where.holder.key}` : null;
      return holderFolder && !removedWhole.has(holderFolder) ? `${holderFolder}/README.md` : 'design/README.md';
    }
    const where = modelsPath(path);
    if (!where.model || !ANSWERED.has(where.kind)) return null;
    if (!isLifecycleModel(where.model)) return `models/${where.model}/model.md`;
    const partFolder = `design/parts/${where.model.slice('lifecycles-'.length)}`;
    return removedWhole.has(partFolder) ? 'design/README.md' : `${partFolder}/README.md`;
  };
  const recordRemoval = (decision, paths = removes, mechanism = undefined) => {
    for (const path of paths) {
      const at = recordedAt(path);
      if (!at) continue;
      const file = posix.relative(at.slice(0, at.lastIndexOf('/')), path);
      if (!readmes.has(at)) readmes.set(at, { answers: [], mechanisms: [], removed: [] });
      const r = readmes.get(at);
      if (!r.answers.includes(decision)) r.answers.push(decision);
      // A Repair answer's removals' line gives its decision with its mechanism (door.md §repair-answer, §receipts `mechanisms`).
      if (mechanism !== undefined) r.mechanisms = mechanismsSorted([...r.mechanisms, { decision, mechanism }]);
      if (!r.removed.some((x) => x.file === file)) r.removed.push({ file, before: beforeOf(path) });
    }
  };
  // The line of each file a Repair answer changed names its decision, with its mechanism, and the hash before (door.md
  // door.md §repair-answer); a line names a decision only when its before differs from its sha256 (decisions.md §expects), so an unchanged file
  // it holds keeps a plain line.
  if (kind === 'repair' && plan.decision) {
    for (const w of writes) if (touched.has(w.path)) mark(w.path, plan.decision, plan.mechanism ?? undefined);
    if (removes.length) recordRemoval(plan.decision, removes, plan.mechanism ?? undefined);
  }
  // Open repairs this answer meets (decisions.md §expects), named by the account's `repair:` items.
  const open = new Set(account.items.filter((i) => i.item.startsWith('repair:')).map((i) => i.item.slice('repair:'.length).split('/')[0]));
  if (plan.decision) open.delete(plan.decision);
  const after = plan.after ?? (writes.some((w) => w.path.startsWith('design/')) || removes.some((p) => p.startsWith('design/')) ? restatementAfter(project, writes, removes) : null);
  for (const name of open) {
    const decision = project.decisions.find((d) => d.name === name);
    if (!decision) continue;
    const metBy = [];
    if (decision.kind === 'decline' && after) {
      if (isOfferedJourney(decision.on)) {
        const m = /^([^/]+)\/journeys\/reach-(.+?)--/.exec(decision.on);
        const lifecycle = m ? `${m[1]}/lifecycles/${m[2]}` : null;
        const page = lifecycle ? project.restatement.entries.get(lifecycle)?.page : null;
        if (page && touched.has(page) && after.pins.entries.get(lifecycle)?.pin !== project.restatement.pins.entries.get(lifecycle)?.pin) metBy.push(page);
      } else {
        const unit = account.design.units.get(decision.on);
        const entries = new Set([...(unit?.entries ?? []), decision.on]);
        const pages = new Set([...entries].map((e) => project.restatement.entries.get(e)?.page).filter(Boolean));
        if (decision.on === 'parts') pages.add('design/README.md');
        const unitAfter = plan.designAfter?.units.get(decision.on) ?? null;
        const rewritten = !unitAfter || unitAfter.pin !== decision.pin;
        if (rewritten) for (const page of pages) if (touched.has(page)) metBy.push(page);
      }
    }
    if (decision.kind === 'rule' && decision.rows?.Verdict === 'property wrong') {
      const pending = propertyRepairs(project, decision, governedRows(project, decision));
      for (const claim of [...pending.values()].flat()) {
        const page = project.restatement.entries.get(claim.entry)?.page;
        if (after && page && touched.has(page) && after.pins.entries.get(claim.entry)?.pin !== claim.pin) metBy.push(page);
        for (const path of touched) if (encodingOf(claim, path)) metBy.push(path);
      }
    }
    if (decision.kind === 'rule' && decision.rows?.Verdict === 'abstraction too coarse') {
      const parts = recordedParts(project, decision);
      const gone = parts.filter((p) => removedWhole.has(`design/parts/${p}`) || removedWhole.has(`design/spans/${p}`));
      if (gone.length && gone.length === parts.filter((p) => project.restatement.parts.has(p) || project.restatement.spans.has(p)).length) recordRemoval(name);
    }
    for (const path of metBy) {
      if (!removes.includes(path)) mark(path, name);
      else {
        // The removed thing's folder goes with its page: every file removed from it records the repair.
        const folder = path.slice(0, path.lastIndexOf('/') + 1);
        recordRemoval(name, removes.filter((p) => p === path || (path.endsWith('/README.md') && p.startsWith(folder))));
      }
    }
  }
  // A README.md the answer writes takes its marks on its new line.
  for (const [readme, r] of readmes) {
    if (!writes.some((w) => w.path === readme)) continue;
    const line = lines.get(readme) ?? { answers: [], before: beforeOf(readme) };
    line.answers = sortedBy([...new Set([...line.answers, ...r.answers])]);
    if (r.mechanisms.length) line.mechanisms = mechanismsSorted([...(line.mechanisms ?? []), ...r.mechanisms]);
    line.removed = r.removed;
    lines.set(readme, line);
    readmes.delete(readme);
  }
  for (const line of lines.values()) line.answers = sortedBy(line.answers);
  for (const r of readmes.values()) r.answers = sortedBy(r.answers);
  return { lines, readmes };
}
