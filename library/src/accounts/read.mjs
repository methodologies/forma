import { closure } from '../definition.mjs';
import { outline } from '../map.mjs';
import { requireThat as check } from '../project.mjs';
import { reader } from '../reading.mjs';
import { termsUsed } from './meaning.mjs';

export const accountCommands = ['component', 'behaviours', 'behaviour', 'claims', 'claim'];

function item({ id, title, origin }) {
  return { id, title, ...(origin && { origin }) };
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
    return { theory, title: t.title, experiments: chosen, models, findings };
  });
}

export function readAccount(project, system, command, address) {
  const specific = command === 'behaviour' || command === 'claim';
  const [key, id, extra] = address?.split('/') ?? [];
  check(key && (specific ? id && extra === undefined : id === undefined),
    'Use forma ' + command + ' ' + (specific ? 'COMPONENT/ID' : 'COMPONENT') + '.');
  const component = system.participants.find((p) => p.kind === 'component' && p.id === key);
  check(component, 'No component “' + key + '” here. See forma system and forma review.');
  const account = system.accounts?.find((a) => a.component === key);
  const behaviours = account?.behaviours ?? [], claims = account?.claims ?? [];
  const base = { component: { id: component.id, name: component.name, ...(component.within && { within: component.within }) } };
  if (command === 'component') return { ...base, source: account?.source ?? component.source,
    ...(account?.responsibility && { responsibility: account.responsibility }),
    components: system.participants.filter((p) => p.within === key).map(({ id, name }) => ({ id, name })),
    behaviours: behaviours.map(item), claims: claims.map(item),
    intent: account?.intent ?? [], structure: component };
  if (!specific) return { ...base, [command]: (command === 'behaviours' ? behaviours : claims).map(item),
    ...(command === 'behaviours' && component.participatesIn && { participatesIn: component.participatesIn }) };
  const entry = account?.[command + 's'].find((v) => v.id === id);
  check(entry, 'No ' + command + ' “' + address + '” here. See forma ' + command + 's ' + key + ' and forma review.');
  const vocabulary = new Map(account.subjects.map((s) => [s.id, s]));
  const subjects = closure(vocabulary, termsUsed(entry));
  if (command === 'behaviour') {
    const interactions = system.interactions.filter((e) => entry.interactions?.includes(e.id));
    const ids = new Set([...(entry.participants ?? []), ...interactions.flatMap((e) => [e.from, e.to])]);
    const participants = system.participants.filter((p) => ids.has(p.id)).map(({ id, name, kind }) => ({ id, name, kind }));
    return { ...base, behaviour: entry, subjects, interactions, participants, evidence: evidence(project, entry.treatments),
      claims: claims.filter((p) => p.behaviours.includes(id)).map(item) };
  }
  return { ...base, claim: entry, subjects, behaviours: behaviours.filter((b) => entry.behaviours.includes(b.id)).map(item),
    evidence: evidence(project, entry.treatments, address) };
}
