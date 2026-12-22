// Spock 0.18.0 exposes the selected properties after inheritance and
// imports only in the text from "x ir". Read complete lists at their
// declared depth. Skipping even one entry can shift every later ID.
import { basename } from 'node:path';
import { requireThat as check } from '../project.mjs';

function layout(ok, part) {
  check(ok, `Cannot read the lowered Spock ${part}. Check the Spock 0.18.0 installation.`);
}

// Only descend into the records we need. A matching name in a nested
// function body, span or local never supplies a field of its parent.
function members(value, depth, tag = '') {
  if (!tag && value === '[]') return [];
  const indent = '    '.repeat(depth);
  const start = (tag ? tag + ' {' : '[') + '\n' + indent + '    ';
  const end = ',\n' + indent + (tag ? '}' : ']');
  layout(value?.startsWith(start) && value.endsWith(end), tag || 'list');
  const body = value.slice(start.length, -end.length);
  // At this depth closing delimiters still belong to the preceding item.
  const items = body.split(new RegExp(',\\n' + indent + '    (?=[^\\s}\\])])'));
  layout(items.every((v) => v && !/^\s/.test(v)), tag || 'list');
  return items;
}

function fields(value, depth, tag) {
  const parts = Object.create(null);
  for (const member of members(value, depth, tag)) {
    const key = /^([a-z_]+): /.exec(member)?.[1];
    layout(key && !(key in parts), tag + ' fields');
    parts[key] = member.slice(key.length + 2);
  }
  return parts;
}

function name(value) {
  const id = /^"([^"\n]+)"$/.exec(value)?.[1];
  layout(id, 'name');
  return id;
}

function reference(value, kind, table) {
  const index = /^(FnId|ActionId|TypeId)\(\s*(\d+),\s*\)$/.exec(value);
  layout(index?.[1] === kind && table[Number(index[2])], kind);
  return table[Number(index[2])];
}

function formulaKind(formula) {
  layout(formula && /^[A-Za-z]+\([\s\S]*\)$/.test(formula), 'temporal formula');
  const shape = formula.replace(/\s+/g, '');
  if (shape.startsWith('Branch(Paths(Possibly(')) return 'reachability';
  if (shape.startsWith('Always(Eventually(State(')) return 'liveness · always eventually';
  if (shape.startsWith('Eventually(State(')) return 'liveness · eventually';
  // A condition on every step is safety too, and a cut search can judge it.
  if (/^Always\((State|Step)\(/.test(shape)) return 'safety · always';
  if (shape.startsWith('State(')) return 'initial state';
  return 'temporal';
}

const kinds = { invariants: 'invariant', inductive: 'inductive', step_properties: 'step property' };
// A favourable answer means less with each of these. Name them all.
const limits = { assumptions: 'assumption', constraints: 'state constraint', step_constraints: 'step constraint' };
const known = new Set(['name', 'init', 'next', 'hidden', 'assumptions', ...Object.keys(kinds), 'constraints',
  'step_constraints', 'properties', 'fairness', 'symmetry', 'view', 'deadlock', 'terminal', 'span']);

// The program keeps byte offsets into its own copies of the sources. Read
// the author's text there, never a rendering of the parsed expression.
const position = (span) => Object.fromEntries([...span.matchAll(/\b(file|lo|hi): (\d+),/g)].map((m) => [m[1], Number(m[2])]));
function written({ file, lo, hi }, files, models) {
  const name = JSON.parse(files[file] ?? 'null');
  const model = models.find((m) => basename(m.file) === name);
  layout(model && hi > lo, 'source position');
  return Buffer.from(model.source).subarray(lo, hi).toString().replace(/\s+/g, ' ').trim();
}

// A closure has only a number in the program. Its text identifies it.
const anonymous = (id) => /^(action|predicate) \d+$/.test(id);

// A quantifier stands outside the call. Without it nobody could tell a turn
// for each worker from a turn for some of them.
function quantified({ locals, span }, files, models) {
  const [first] = members(locals, 4);
  if (!first) return '';
  const { file, lo } = position(fields(first, 5, 'Local').span), { lo: hi } = position(span);
  return ' for all ' + written({ file, lo, hi }, files, models).replace(/\s*\{$/, '').replace(/\s*\{\s*all\s+/g, ', ');
}

function restrictions(model, fns, types) {
  const result = [];
  for (const [list, kind] of Object.entries(limits)) {
    for (const id of members(model[list], 2)) result.push({ kind, name: reference(id, 'FnId', fns) });
  }
  for (const id of members(model.symmetry, 2)) result.push({ kind: 'symmetry', name: reference(id, 'TypeId', types) });
  if (model.terminal !== 'None') {
    const id = /^Some\(\s*(FnId\([^)]*\)),\s*\)$/.exec(model.terminal)?.[1];
    result.push({ kind: 'terminal state', name: reference(id ?? '', 'FnId', fns) });
  }
  return result;
}

// The values this target fixes. Together they set the size of the search
// and, in a planted fault, name the protection that was taken away.
function constants(program, types, files, models) {
  // A trait can name the network or the store. The type behind it is often
  // the whole difference between a design and its fault.
  const chosen = members(program.traits, 1).map((item) => {
    const { name: trait, impl_type } = fields(item, 2, 'TraitMeta');
    return { name: name(trait), value: reference(impl_type, 'TypeId', types) };
  });
  const atoms = members(program.types, 1).flatMap((item, i) => {
    const values = /^Atoms\(\s*\[([\s\S]*)\],\s*\)$/.exec(fields(item, 2, 'TypeDef').kind)?.[1];
    return values === undefined ? [] : [{ name: types[i], value: '{' + [...values.matchAll(/"([^"\n]+)"/g)].map((m) => m[1]).join(', ') + '}' }];
  });
  return [...atoms, ...chosen, ...members(program.consts, 1).flatMap((item) => {
    const c = fields(item, 2, 'Const'), id = name(c.name);
    // Spock lifts the bounds of a range into constants without a name.
    if (!/^[A-Za-z_]/.test(id)) return [];
    // The last position in a value covers the whole expression.
    const span = [...c.value.matchAll(/span: (Span \{[^}]*\})/g)].at(-1)?.[1];
    return [{ name: id, ...(span && { value: written(position(span), files, models) }) }];
  })];
}

export function inspect(ir, input) {
  const { experiment: { operation, target }, models, mapping } = input;
  const file = basename(models[0].file);
  const selection = `Spock did not select just model ${target} in ${file}.`;
  check(!ir.includes('\nProgram {'), selection);
  const program = fields(ir.trimEnd(), 0, 'Program');
  const model = fields(program.model, 1, 'Model');
  const files = members(program.files, 1);
  check(files[0] === JSON.stringify(file) && name(model.name) === target, selection);
  layout(Object.keys(model).every((key) => known.has(key)), 'model fields');
  const fns = members(program.fns, 1).map((fn) => name(fields(fn, 2, 'Function').name));
  const actions = members(program.actions, 1).map((a) => name(fields(a, 2, 'Action').name));
  const types = members(program.types, 1).map((t) => name(fields(t, 2, 'TypeDef').name));
  const properties = [];
  for (const [list, kind] of Object.entries(kinds)) {
    for (const id of members(model[list], 2)) properties.push({ kind, name: reference(id, 'FnId', fns) });
  }
  for (const item of members(model.properties, 2)) {
    const p = fields(item, 3, 'Property');
    properties.push({ kind: formulaKind(p.formula), name: name(p.name) });
  }
  layout(['true', 'false'].includes(model.deadlock), 'deadlock flag');
  if (model.deadlock === 'true') properties.push({ kind: 'deadlock', name: 'deadlock' });
  check(properties.some((p) => p.kind !== 'deadlock' || operation === 'check'),
    `Spock model ${target} has no property for ${operation}.`);
  if (mapping) {
    const step = properties.some((p) => p.kind === 'step property' && p.name === mapping);
    const initial = properties.some((p) => p.kind === 'initial state' && p.name === mapping + ': initial states');
    check(initial && step, `Spock did not lower “${mapping}” in the selected model.`);
  }
  // Spock keeps one state for each value of a view. A violation can sit in
  // a state it dropped, and nothing in the report would say so.
  check(model.view === 'None', `Model ${target} uses a view, which merges states before Spock checks them. ` +
    'A violation can disappear. Remove the view and bound the model itself.');
  const cut = restrictions(model, fns, types);
  const stops = cut.find((r) => r.kind.endsWith(' constraint'));
  const eventual = properties.find((p) => p.kind.startsWith('liveness') || p.kind === 'temporal');
  check(!stops || !eventual, `Model ${target} checks ${eventual?.name} under the ${stops?.kind} ${stops?.name}. ` +
    'The search ends some paths there, so it cannot judge a property of whole histories. Remove the constraint and bound the model itself.');
  const fairness = members(model.fairness, 2).map((item) => {
    const f = fields(item, 3, 'Fairness');
    layout(['true', 'false'].includes(f.strong), 'fairness kind');
    const action = reference(f.action, 'ActionId', actions);
    return { kind: f.strong === 'true' ? 'strong' : 'weak',
      action: (anonymous(action) ? written(position(f.span), files, models) : action) + quantified(f, files, models) };
  });
  // A proof covers every state. What cuts a search leaves it as it was.
  const narrowed = operation === 'prove' ? cut.filter((r) => r.kind === 'assumption') : cut;
  return { properties, fairness, restrictions: narrowed, constants: constants(program, types, files, models) };
}
