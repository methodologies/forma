// The exact text of what the engine checked, from the sources saved with
// the answer. Spock qualifies every name, so a definition is found by its
// module, type and function. Anything uncertain keeps its name alone.
// Pure, so the terminal and the Explorer quote the same lines.
import { cuts, fair, restriction } from '../wording.mjs';

// Blank out comments and strings at their own length. Offsets still fit
// the original text, and a brace in a comment cannot close a block. A block
// comment can hold another one.
export function blank(source) {
  const start = /\/\/[^\n]*|\/\*|"(?:[^"\\\n]|\\.)*"/g, edge = /\/\*|\*\//g;
  let text = '', from = 0;
  for (let found; (found = start.exec(source));) {
    let to = start.lastIndex;
    for (let depth = Number(found[0] === '/*'); depth;) {
      edge.lastIndex = to;
      const next = edge.exec(source);
      depth = next ? depth + (next[0] === '/*' ? 1 : -1) : 0;
      to = next ? edge.lastIndex : source.length;
    }
    text += source.slice(from, found.index) + source.slice(found.index, to).replace(/[^\n]+/g, (line) => ' '.repeat(line.length));
    from = start.lastIndex = to;
  }
  return text + source.slice(from);
}

function blockEnd(code, from) {
  let depth = 0;
  for (let at = code.indexOf('{', from); at >= 0 && at < code.length; at++) {
    if (code[at] === '{') depth++;
    else if (code[at] === '}' && --depth === 0) return at + 1;
  }
  return -1;
}

function types(code) {
  return [...code.matchAll(/\bimpl\s+([A-Za-z_]\w*)[^{;]*(?=\{)/g)]
    .map((m) => ({ name: m[1], from: m.index, to: blockEnd(code, m.index) }));
}

// Each property asks for the same sources again, and an open page asks on
// every step of a history. Scan a source once.
const scans = new WeakMap();
function scan(model) {
  if (!scans.has(model)) {
    const code = blank(model.source);
    scans.set(model, { code, blocks: types(code) });
  }
  return scans.get(model);
}

// An excerpt starts at the function's own indentation.
function dedent(text) {
  const [first, ...rest] = text.split('\n');
  const margin = Math.min(...rest.filter((s) => s.trim()).map((s) => /^\s*/.exec(s)[0].length));
  return [first, ...rest.map((s) => s.slice(Number.isFinite(margin) ? margin : 0))].join('\n');
}

function locate(models, name) {
  const parts = name.split('::');
  const fn = parts.pop();
  if (!/^[A-Za-z_]\w*$/.test(fn) || parts.length > 2) return;
  const stem = (m) => m.file.slice(m.file.lastIndexOf('/') + 1, -'.spock'.length);
  const found = models.flatMap((m, i) => {
    const { code, blocks } = scan(m);
    return [...code.matchAll(new RegExp('\\b(?:fn|action)\\s+' + fn + '\\s*\\(', 'g'))].flatMap(({ index }) => {
      const type = blocks.find((b) => b.from < index && index < b.to)?.name;
      const local = [type, fn].filter(Boolean).join('::'), end = blockEnd(code, index);
      // The entry file needs no module name. An import always has one.
      const named = name === stem(m) + '::' + local || (!i && name === local);
      return named && end > 0 ? [{ m, index, end, local }] : [];
    });
  });
  if (found.length === 1) return found[0];
}

function definition(models, name) {
  const found = locate(models, name);
  if (!found) return;
  const { m, index, end } = found;
  const line = m.source.slice(0, index).split('\n').length;
  return { path: m.path, file: m.file, theory: m.theory, line, end: line + m.source.slice(index, end).split('\n').length - 1,
    text: dedent(m.source.slice(index, end)) };
}

// Spock judges one refinement in several parts. It adds a colon and the
// part, such as the initial states or a fairness of the specification.
const comparison = /^(refines (.+) via (\w+(?:::\w+)*))(?:: .*)?$/;
export const plain = (name) => comparison.exec(name)?.[1] ?? name;

// The type of a field is a promise too. Spock tests it in every state and
// lists it nowhere, so no list can show that a target checks it.
export const implied = (name) => /^(?:\w+::)*\w+\.\w+: /.test(name);

// Two experiments speak about the same property when one function states
// it. A fault can import the file it weakens, and Spock then writes the
// module in front of the name. A name nobody can locate counts for the
// file that was run.
export function identify(models, name) {
  const [, , spec, via] = comparison.exec(name) ?? [];
  if (via) return 'refines ' + spec + ' via ' + identify(models, via);
  const { m = models[0], local = name } = locate(models, name) ?? {};
  return (m.theory === models[0].theory ? '' : m.theory + '/') + m.file + ' ' + local;
}

// These steps of a proof judge one property each, under an induction that
// holds. Every other step belongs to the induction itself.
const apart = new Set(['init_property', 'safety_invariant', 'step_property']);
// A property about progress is judged last, once every state is known.
const progress = /^(?:liveness|temporal|reachability)/;

// What the answer leaves open. The report names some of it, and how the
// answer came about says the rest.
function undecided(properties, { outcome: { kind, name = kind }, unchecked = [], distinct, trace_kind: branching, failures = [], unknowns = [] }) {
  const skipped = (p) => unchecked.includes(p.name), everything = () => true;
  // Constants that miss an assumption and an empty search looked at nothing.
  if (kind === 'assumption' || distinct === 0) return everything;
  if (kind === 'failed' || kind === 'unknown') {
    const steps = [...failures, ...unknowns];
    if (!steps.length || !steps.every((s) => s.target && apart.has(s.kind))) return everything;
    return (p) => skipped(p) || steps.some((s) => s.target === p.name);
  }
  // Properties about every possible future are judged one at a time. Spock
  // names each one that it did not get to.
  if (branching) return skipped;
  // A search stops at the first violation without naming all the others.
  const broken = ['invariant', 'step_property', 'property', 'deadlock'].includes(kind) && plain(name);
  const last = properties.some((p) => p.name === name && progress.test(p.kind));
  // One mapping has several parts. The first broken part settles it.
  return (p) => plain(p.name) !== broken && (skipped(p) || (!!broken && (!last || progress.test(p.kind))));
}

function definitions({ properties = [], restrictions = [], native, input }) {
  // A drive test searches nothing. Its report has no outcome to read.
  const rows = new Map(), open = native?.outcome ? undecided(properties, native) : () => false;
  function add({ kind, name }, restricts) {
    const [, , , via] = comparison.exec(name) ?? [], left = !restricts && open({ kind, name });
    const key = [restricts ? 'outside' : kind === 'deadlock' ? kind : '', plain(name)].join(' ');
    if (rows.has(key)) {
      // One function can be an invariant and its own induction step.
      const row = rows.get(key);
      if (!row.kinds.includes(kind) && !via) row.kinds.push(kind);
      if (left) row.undecided = true;
      return;
    }
    // A refinement is checked through its mapping. Show that function, since
    // it decides which details the comparison can see.
    const found = kind === 'deadlock' ? undefined : definition(input.models, via ?? name);
    rows.set(key, { name: plain(name), kinds: [via ? 'refinement' : kind],
      ...(restricts && { restricts }), ...(left && { undecided: true }), ...(via && { via }), ...found });
  }
  for (const p of properties) add(p);
  // A type has no function to show. Its name says enough.
  for (const r of restrictions) if (r.kind !== 'symmetry') add(r, true);
  return [...rows.values()];
}

// The local terms bound to a line of this definition say which property
// or assumption, in the author's words, it stands for.
function termsAt(subjects = [], { file, theory, line, end }) {
  return subjects.filter((s) => /^(property|assumption):/.test(s.id) && s.theory === theory &&
    s.bindings?.some((b) => b.file === file && b.lines?.some((n) => n >= line && n <= end)))
    .map(({ id, theory, meaning, refersTo }) => ({ id, theory, meaning, ...(refersTo && { refersTo }) }));
}

// Put the exact property beside the words. Name each one by the term a
// binding gives it, so the author's sentence and the engine's meet.
export function checked(answer) {
  return definitions(answer).map((d) => {
    const terms = d.text ? termsAt(answer.input.subjects, d) : [];
    return { ...d, ...(terms.length && { terms }) };
  });
}

// A binding says which of several native properties states an entry.
// Without one it can be any property that no other entry claims. When each
// of them states another entry, say so. The result then says nothing about
// these words, however favourable it is.
export function statedBy({ checked = [] }, ref) {
  const bound = checked.filter((d) => d.refs?.includes(ref));
  if (bound.length) return bound;
  const open = checked.filter((d) => !d.refs);
  return open.length ? open : checked.map((d) => ({ ...d, elsewhere: d.refs }));
}

/** Each exact version of an entry once, with the experiments it comes from.
 * Two searches of one function are two versions when one of them saw less,
 * took more for granted or left the property open. */
export function versions(experiments) {
  const found = new Map();
  for (const { id, checked = [], fairness = [], restrictions = [] } of experiments) for (const d of checked) {
    const key = JSON.stringify([d.name, d.path, d.line, d.undecided, d.elsewhere, fairness, restrictions]);
    if (!found.has(key)) found.set(key, { ...d, by: new Set(), conditions: [...fairness.map(fair), ...cuts(restrictions).map(restriction)] });
    found.get(key).by.add(id);
  }
  return Array.from(found.values(), (d) => ({ ...d, by: [...d.by] }));
}
