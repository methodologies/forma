import type { Answer, Outline, Sheet } from './reading.ts';

export type System = Sheet['system'];
export type Participant = System['participants'][number];
export type Interaction = System['interactions'][number];
export type Part = Participant | Interaction;

export const kindName = {
  component: 'Components', actor: 'Actors', external: 'External systems', interaction: 'Interactions',
};
export const representation = {
  existing: 'Existing behaviour', proposal: 'Proposal', prototype: 'Prototype',
  alternative: 'Alternative', fault: 'Deliberate fault',
};

export function partAt(system: System, id: string) {
  return system.participants.find((p) => p.id === id) ?? system.interactions.find((i) => i.id === id);
}

// A generation is immutable. Resolve repeated display names once, so
// typing in Search does not rescan every participant for every endpoint.
const labels = new WeakMap<System, Map<string, string>>();
export function partName(system: System, id: string) {
  let names = labels.get(system);
  if (!names) {
    names = new Map();
    const seen = new Set<string>(), repeated = new Set<string>();
    for (const part of [...system.participants, ...system.interactions]) {
      const name = 'title' in part ? part.title : part.name;
      if (seen.has(name)) repeated.add(name);
      seen.add(name);
      names.set(part.id, name);
    }
    for (const [key, name] of names) if (repeated.has(name)) names.set(key, name + ' · ' + key);
    labels.set(system, names);
  }
  return names.get(id) ?? id;
}

export function containers(system: System, p: Participant) {
  const parents: Participant[] = [];
  const seen = new Set([p.id]);
  let parent = p.within;
  while (parent && !seen.has(parent)) {
    const next = system.participants.find((v) => v.id === parent);
    if (!next) break;
    seen.add(parent);
    parents.unshift(next);
    parent = next.within;
  }
  return parents;
}

// Use the Library's membership for the theories at this part. A shared
// theory alone cannot put a particular finding here. Give one route
// through a cited experiment's current declaration, never a verdict.
export function partScope(system: System, part: Part) {
  const children = new Map<string, string[]>();
  for (const p of system.participants) if (p.within) {
    if (!children.has(p.within)) children.set(p.within, []);
    children.get(p.within)!.push(p.id);
  }
  const participants = new Set([part.id]);
  // Set iteration also visits children added during the traversal.
  for (const id of participants) for (const inner of children.get(id) ?? []) participants.add(inner);
  const ids = new Set(participants);
  for (const i of system.interactions) if (participants.has(i.from) || participants.has(i.to)) ids.add(i.id);
  return { part, participants, ids };
}

export function connections({ part, participants, ids }: ReturnType<typeof partScope>, t: Outline) {
  const experiments = new Map(t.experiments.map((q) => [q.id, q]));
  return t.findings.flatMap((finding) => {
    const cited = finding.evidence.flatMap((pin) => {
      const q = experiments.get(pin.id);
      return q ? [q] : [];
    });
    const program = cited.find((q) => q.observation?.program === part.id) ??
      cited.find((q) => q.observation?.program && participants.has(q.observation.program));
    if (program) return [{ finding, experiment: program, via: program.observation!.program!, program: true }];
    for (const q of cited) {
      const via = q.about?.find((id) => id === part.id) ?? q.about?.find((id) => ids.has(id));
      if (via) return [{ finding, experiment: q, via, program: false }];
    }
    // An experiment can name one entry of a component and nothing else of
    // it. What it examines tells more than what it takes for granted.
    for (const role of ['examines', 'behaviours', 'assumes'] as const) for (const q of cited) {
      const via = q.account?.[role]?.find((ref) => participants.has(ref.split('/')[0]!));
      if (via) return [{ finding, experiment: q, via, program: false }];
    }
    return [];
  });
}

// The interpreter may have changed since the cited run. Only the saved
// model and test declaration describe the prediction at that time.
export function asRun(answer: Answer) {
  const { experiment: q, models, structure } = answer.input;
  const represents = q.control?.kind === 'fault' ? 'fault' : models[0]?.represents;
  const part = structure?.find((p) => p.id === q.program);
  const name = part && 'name' in part ? part.name : q.program;
  return { name, represents };
}
