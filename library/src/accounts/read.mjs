import { closure } from '../definition.mjs';
import { loadTheory } from '../inputs.mjs';
import { statedBy } from '../checks/definitions.mjs';
import { outline } from '../map.mjs';
import { requireThat as check, theoryArgument } from '../project.mjs';
import { reader } from '../reading.mjs';
import { system as declarations } from '../system.mjs';
import { addressOf, folders, termsUsed } from './meaning.mjs';

const lists = Object.values(folders);
const single = Object.fromEntries(Object.entries(folders).map(([kind, list]) => [list, kind]));
export const accountCommands = ['component', ...lists, ...Object.keys(folders)];

function row(component, { id, title, origin, positions, failsWhen }) {
  return { ref: component + '/' + id, id, title, ...(origin && { origin }), ...(failsWhen && { failsWhen }), ...(positions?.length && { positions }) };
}

// Do not choose a run or infer an argument from neighbours. The current
// reading and each finding supply their own (possibly different) choices.
function evidence(project, treatments, ref) {
  const { read } = reader(project);
  return treatments.map(({ theory, experiments }) => {
    const source = project.theories.get(theory);
    check(source, 'The investigation moved. Refresh the index with forma index --rebuild.');
    const t = outline(read(source));
    const ids = new Set(experiments);
    const chosen = t.experiments.filter((q) => ids.has(q.id));
    const findings = t.findings.filter((f) => (ref && (f.supports?.includes(ref) || f.challenges?.includes(ref))) ||
      f.evidence.some((p) => ids.has(p.id)));
    const models = t.models.filter((m) => chosen.some((q) => q.model === m.id));
    return { theory, title: t.title, experiments: chosen.map((q) => ref && q.checked ? { ...q, checked: statedBy(q, ref) } : q), models, findings };
  });
}

// A theory states properties and assumptions of its own. One that stands
// for a component's entry appears there. The others would be missing from a
// list that promises everything somebody takes for granted.
function ownEntries(subjects, kind, visible) {
  const found = new Map();
  for (const { id, meanings } of subjects) for (const { theory, meaning, failsWhen, refersTo, experiments } of meanings) {
    if (!id.startsWith(kind + ':') || refersTo || (visible && !visible.includes(theory))) continue;
    if (!found.has(theory)) found.set(theory, []);
    found.get(theory).push({ id: id.slice(kind.length + 1), statement: meaning, ...(failsWhen && { failsWhen }), experiments });
  }
  return Array.from(found, ([theory, entries]) => ({ theory, [folders[kind]]: entries }));
}

function known(accounts, component, names = []) {
  const byRef = new Map(accounts.flatMap((a) => ['properties', 'assumptions'].flatMap((list) =>
    a[list].map((item) => [a.component + '/' + item.id, { kind: single[list], ...row(a.component, item), statement: item.statement, ...(a.outside && { outside: true }) }]))));
  return names.map((name) => byRef.get(addressOf(component, name))).filter(Boolean);
}

export function readAccount(project, system, command, address, terms = () => []) {
  const specific = Object.hasOwn(folders, command);
  const accounts = system.accounts ?? [];
  if (!address) {
    check(lists.includes(command), 'Use forma ' + command + ' ' + (specific ? 'COMPONENT/ID' : 'COMPONENT') + '.');
    const names = new Map(system.participants.map((p) => [p.id, p.name]));
    const theories = command === 'behaviours' ? [] : ownEntries(terms(), single[command]);
    return { ...(theories.length && { theories }), components: accounts.filter((a) => a[command].length).map((a) =>
      ({ component: { id: a.component, name: names.get(a.component) }, [command]: a[command].map((item) => row(a.component, item)) })) };
  }
  const [key, id, extra] = address.split('/');
  check(key && (specific ? id && extra === undefined : id === undefined),
    'Use forma ' + command + ' ' + (specific ? 'COMPONENT/ID' : 'COMPONENT') + '.');
  const component = system.participants.find((p) => p.kind === 'component' && p.id === key);
  // A theory keeps words of its own, and its name is as easy to try.
  const named = component ? [] : [...project.theories.values()].filter((t) => t.name === key);
  const routes = id && command !== 'behaviour' ? ['subject ' + command + ':' + id] : named.map((t) => 'read ' + theoryArgument(t.key, project.namesInAreas));
  check(!named.length, key + ' is a theory. Use ' + routes.map((route) => 'forma ' + route).join(' or ') + '.');
  check(component, 'No component “' + key + '” here. See forma system and forma review.');
  const account = accounts.find((a) => a.component === key);
  const { behaviours, properties, assumptions } = account ?? { behaviours: [], properties: [], assumptions: [] };
  const base = { component: { id: component.id, name: component.name, ...(component.within && { within: component.within }) } };
  const rows = (items) => items.map((item) => row(key, item));
  if (command === 'component') return { ...base, source: account?.source ?? component.source,
    ...(account?.responsibility && { responsibility: account.responsibility }),
    components: system.participants.filter((p) => p.within === key).map(({ id, name }) => ({ id, name })),
    behaviours: rows(behaviours), properties: rows(properties), assumptions: rows(assumptions),
    intent: account?.intent ?? [], structure: component };
  // A theory about this component belongs in front of whoever changes it.
  const theories = specific || command === 'behaviours' ? [] : ownEntries(terms(), single[command], component.theories ?? []);
  if (!specific) return { ...base, [command]: rows({ behaviours, properties, assumptions }[command]), ...(theories.length && { theories }),
    ...(command === 'behaviours' && component.participatesIn && { participatesIn: component.participatesIn }),
    ...(command === 'assumptions' && component.expectedBy && { expectedBy: component.expectedBy }) };
  const entry = account?.[folders[command]].find((v) => v.id === id);
  check(entry, 'No ' + command + ' “' + address + '” here. See forma ' + folders[command] + ' ' + key + ' and forma review.');
  const vocabulary = new Map(account.subjects.map((s) => [s.id, s]));
  const subjects = closure(vocabulary, termsUsed(entry));
  const interactions = system.interactions.filter((e) => entry.interactions?.includes(e.id));
  const ids = new Set([...(entry.participants ?? []), ...interactions.flatMap((e) => [e.from, e.to])]);
  const participants = system.participants.filter((p) => ids.has(p.id)).map(({ id, name, kind }) => ({ id, name, kind }));
  if (command === 'behaviour') return { ...base, behaviour: entry, subjects, interactions, participants,
    evidence: evidence(project, entry.treatments), properties: rows(properties.filter((p) => p.behaviours.includes(id))) };
  const titles = (uses) => uses.map(({ theory, experiments }) =>
    ({ theory, title: loadTheory(project.theories.get(theory)).data.title, experiments }));
  // A selection narrows who uses an entry. What the entry rests on stays the
  // same, wherever its owner is declared. Nobody asked there for findings.
  const everyone = [...declarations(project).accounts.values()].map((a) => accounts.find((v) => v.component === a.component) ?? { ...a, outside: true });
  const shared = { subjects, assumedBy: known(accounts, key, entry.assumedBy), assumedIn: titles(entry.assumedIn),
    evidence: evidence(project, entry.treatments, address) };
  if (command === 'assumption') return { ...base, assumption: entry, interactions, participants,
    supportedBy: known(everyone, key, entry.properties).filter((v) => v.kind === 'property'), ...shared };
  return { ...base, property: entry, behaviours: rows(behaviours.filter((b) => entry.behaviours.includes(b.id))),
    assumes: known(everyone, key, entry.assumes), ...shared };
}
