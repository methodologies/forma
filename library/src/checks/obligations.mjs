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
  const index = /^(FnId|ActionId)\(\s*(\d+),\s*\)$/.exec(value);
  layout(index?.[1] === kind && table[Number(index[2])], kind);
  return table[Number(index[2])];
}

function formulaKind(formula) {
  layout(formula && /^[A-Za-z]+\([\s\S]*\)$/.test(formula), 'temporal formula');
  const shape = formula.replace(/\s+/g, '');
  if (shape.startsWith('Branch(Paths(Possibly(')) return 'reachability';
  if (shape.startsWith('Always(Eventually(State(')) return 'liveness · always eventually';
  if (shape.startsWith('Eventually(State(')) return 'liveness · eventually';
  if (shape.startsWith('Always(State(')) return 'safety · always';
  if (shape.startsWith('State(')) return 'initial state';
  return 'temporal';
}

const kinds = { invariants: 'invariant', inductive: 'inductive', step_properties: 'step property' };
const known = new Set(['name', 'init', 'next', 'hidden', 'assumptions', ...Object.keys(kinds), 'constraints',
  'step_constraints', 'properties', 'fairness', 'symmetry', 'view', 'deadlock', 'terminal', 'span']);

export function inspect(ir, input) {
  const { experiment: { operation, target }, models: [{ file: source }], mapping } = input;
  const file = basename(source);
  const selection = `Spock did not select just model ${target} in ${file}.`;
  check(!ir.includes('\nProgram {'), selection);
  const program = fields(ir.trimEnd(), 0, 'Program');
  const model = fields(program.model, 1, 'Model');
  check(members(program.files, 1)[0] === JSON.stringify(file) && name(model.name) === target, selection);
  layout(Object.keys(model).every((key) => known.has(key)), 'model fields');
  const fns = members(program.fns, 1).map((fn) => name(fields(fn, 2, 'Function').name));
  const actions = members(program.actions, 1).map((a) => name(fields(a, 2, 'Action').name));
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
  const fairness = members(model.fairness, 2).map((item) => {
    const f = fields(item, 3, 'Fairness');
    layout(['true', 'false'].includes(f.strong), 'fairness kind');
    return { kind: f.strong === 'true' ? 'strong' : 'weak', action: reference(f.action, 'ActionId', actions) };
  });
  return { properties, fairness };
}
