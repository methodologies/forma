// Name absences in the declared argument. They may be intentional.
// No graph can infer that two native targets denote the same behaviour.
import { addressOf } from './accounts/meaning.mjs';
import { theoryLabel } from './browse.mjs';
import { identify, implied, plain } from './checks/definitions.mjs';
import { roleOf } from './layout.mjs';

const inUse = ({ runs }, q) => runs.find((r) => r.id === q.run)?.answers.find((a) => a.id === q.id);

/** The experiments whose answer in use shows a property false. Match the
 * function that states it, so a fault counts wherever its author put it, in
 * a file of its own as well. */
export function breakers(t) {
  const found = Map.groupBy(t.experiments.filter((q) => q.refutes), (q) => identify(inUse(t, q).input.models, q.refutes));
  return (models, name) => found.get(identify(models, name)) ?? [];
}

/** Whether an answer checks the property that a fault is meant to break. */
export function judges({ properties, input }, models, name) {
  const aim = identify(models, name);
  return implied(name) || properties.some((p) => identify(input.models, p.name) === aim);
}

// A property that nothing can break says nothing. Spock stops at the
// first violation, so never call the others unbreakable.
function unbroken(t) {
  const broken = breakers(t);
  return t.experiments.flatMap((q) => {
    if (q.control || !['no-counterexample', 'proved'].includes(q.outcome)) return [];
    const names = [...new Set((q.properties ?? []).filter((p) => p.kind !== 'deadlock').map((p) => plain(p.name)))];
    if (!names.length || names.some((name) => broken(inUse(t, q).input.models, name).length)) return [];
    return [{ kind: 'fault', id: q.id, message: 'Nothing here breaks ' + names.join(', ') +
      ' today, so nothing shows that ' + (names.length > 1 ? 'they' : 'it') + ' can fail. Take one protection away and check again.' }];
  });
}

// The author can still correct the aim before the fault has run, so look at
// today's sources. Without them nobody can say what the name means.
function mismatched(t, sources) {
  return t.experiments.flatMap((q) => {
    if (q.control?.kind !== 'fault') return [];
    const main = t.experiments.find((e) => e.id === q.control.for), models = sources(q);
    if (!main?.properties || !models || judges(inUse(t, main), models, q.control.name)) return [];
    return [{ kind: 'control', id: q.id, message: 'This fault is meant to break ' + q.control.name + ', which ' + main.id + ' does not check.' }];
  });
}

/** What weakens a result comes before what nobody has started. `sources`
 * gives the models of an experiment as they are today, if they can be read. */
export function gaps(t, sources) {
  const { models, experiments, links } = t;
  const result = [...unbroken(t), ...mismatched(t, sources)];
  // An imported model brings its assumptions along. The theory that owns
  // them may have no experiment of its own to ask the question. An entry of
  // a component always says what would end it.
  const open = experiments.flatMap((q) => q.assumptions ?? []).filter((a) => !a.failsWhen && !a.refersTo && !a.name.includes('/'));
  for (const { theory: owner, name } of new Map(open.map((a) => [a.theory + '#' + a.name, a])).values()) {
    result.push({ kind: 'assumption', id: 'assumption:' + name, ...(owner && { owner }), message: 'Nothing says what would make this assumption ' +
      (owner ? 'of ' + theoryLabel(owner) + ' false. Add failsWhen there.' : 'false. Add failsWhen.') });
  }
  result.push(...untested(t));
  for (const q of experiments) {
    if (q.boundary) result.push({ kind: 'boundary', id: q.id, message: q.boundary.message });
  }
  for (const l of links) {
    const answered = l.pins.some((p) => experiments.some((q) => q.id === p.id && q.run));
    if (!answered) result.push({ kind: 'check', id: l.check, root: l.root, link: l.id,
      message: 'This Check has no linked experiment here with a matching run.' });
  }
  return [...result, ...unobserved({ models, experiments }), ...uncompared({ models, experiments })];
}

// A property in the vocabulary can be examined here, whoever else has a wider
// one. An experiment names it, or a binding names the experiment.
function untested({ subjects, experiments }) {
  const named = new Set(experiments.flatMap((q) => q.examines ?? []).map((name) => 'property:' + name));
  return subjects.filter((s) => s.id.startsWith('property:') && !named.has(s.id) && !s.bindings?.some((b) => b.experiments.length))
    .map(({ id }) => ({ kind: 'property', id, message: 'This theory states the property, and no experiment here examines it.' }));
}

/** The gaps of several theories. One assumption is one gap, however many of
 * them bring it along. `theories` then names them all. */
export function allGaps(theories) {
  const found = new Map();
  for (const t of theories) for (const g of t.gaps) {
    const key = g.kind === 'assumption' ? (g.owner ?? t.key) + '#' + g.id : found.size, same = found.get(key);
    // The theory that states it says best what is missing.
    found.set(key, { ...(same && g.owner ? same : { theory: t.key, ...g }), ...(same && { theories: [...same.theories ?? [same.theory], t.key] }) });
  }
  return [...found.values()];
}

// Software that runs can be observed, wherever its model is filed. A
// declaration observes nothing until a run of it answers for today's files.
function unobserved({ models, experiments }) {
  const software = { existing: 'existing software', prototype: 'a prototype' };
  return models.flatMap(({ id, file, represents, variants = {} }) => {
    const observed = new Set(experiments.filter((q) => q.model === id && q.run && q.observes).map((q) => q.represents));
    const open = [];
    if (software[represents]) {
      if (!observed.has(represents)) open.push('This model represents ' + software[represents] + '.');
    } else if (roleOf(file) === 'implementation' && !observed.size) open.push('This is a model of an implementation.');
    // One source can hold the software as it runs beside its alternatives.
    for (const [target, role] of Object.entries(variants)) {
      if (software[role] && role !== represents && !observed.has(role)) open.push('Its target ' + target + ' represents ' + software[role] + '.');
    }
    return open.map((what) => ({ kind: 'conformance', id, message: what + ' No recording or drive test here answers for it today.' }));
  });
}

function uncompared({ models, experiments }) {
  return models.flatMap(({ id, file, about }) => {
    const role = roleOf(file);
    if (experiments.some((q) => q.model === id && q.run && q.refinement)) return [];
    if (role === 'design') return [{ kind: 'refinement', id, message: 'Nothing compares this design with a simpler specification here. A design can stand without one.' }];
    if (role !== 'implementation') return [];
    // An implementation and a simpler account can describe the same
    // exchange while deliberately abstracting different things. Name
    // the missing step only where the author actually joined scopes.
    const scope = new Set(about);
    const related = models.filter((m) => ['design', 'specification'].includes(roleOf(m.file)) &&
      m.about?.some((term) => scope.has(term)));
    return related.length ? [{ kind: 'refinement', id, message:
      'This implementation model shares a participant or interaction with ' + related.map((m) => m.id).join(', ') +
      '. Nothing compares it with a simpler model here.' }] : [];
  });
}

// Read the entries of all components together. A property can be stated
// and never examined. An assumption can rest on evidence, on another
// component's property or on nothing at all. What a theory assumes for
// itself alone stays out, because nothing there could examine it.
export function reliance(accounts = []) {
  const entries = new Map(accounts.flatMap((a) => [...a.properties, ...a.assumptions]
    .map((item) => [a.component + '/' + item.id, { component: a.component, item }])));
  const judged = (ref) => !!entries.get(ref)?.item.positions.length;
  const unexamined = [];
  for (const [ref, { item }] of entries) {
    const { title, failsWhen } = item, kind = failsWhen ? 'assumption' : 'property';
    if (failsWhen && !(item.assumedBy.length || item.assumedIn.length)) continue;
    if (judged(ref) || item.treatments.some((t) => t.experiments.length) || item.properties?.some(judged)) continue;
    unexamined.push({ kind, ref, title, ...(failsWhen && { failsWhen }) });
  }
  // Two entries that rest on each other can both look supported.
  const circular = [], done = new Set();
  function visit(ref, path) {
    const at = path.indexOf(ref);
    if (at >= 0) { circular.push([...path.slice(at), ref]); return; }
    if (done.has(ref) || !entries.has(ref)) return;
    const { component, item } = entries.get(ref);
    const next = 'failsWhen' in item ? item.properties ?? [] : (item.assumes ?? []).map((name) => addressOf(component, name));
    for (const other of next) visit(other, [...path, ref]);
    done.add(ref);
  }
  for (const ref of entries.keys()) visit(ref, []);
  return { ...(unexamined.length && { unexamined }), ...(circular.length && { circular }) };
}
