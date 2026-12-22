// Only a declared relationship carries meaning into an experiment. Keep
// code locations and Intent provenance available for navigation separately.
import { attempt, requireThat as check } from '../project.mjs';
import { sortedBy } from '../record/json.mjs';

// The folders of a component. An ID is used once across them, so an
// address such as scheduler/one-request names a single entry.
export const folders = { behaviour: 'behaviours', property: 'properties', assumption: 'assumptions' };

export function termsUsed(item) {
  return [...(item.uses ?? []), ...(item.transitions ?? []).flatMap((t) => [t.from, t.action, t.to])];
}

export function findEntry(accounts, ref) {
  const [component, name] = ref.split('/');
  const account = accounts.get(component);
  for (const [kind, list] of Object.entries({ ...folders, subject: 'subjects' })) {
    const item = account?.[list].find((v) => v.id === name);
    if (item) return { component, kind, item, account };
  }
}

// A bare name in a component belongs to that component.
export const addressOf = (component, name) => name.includes('/') ? name : component + '/' + name;

// A property or an assumption has a part to play. Other words have none.
export const isReason = (term) => /^(property|assumption):/.test(term);
export const entriesBehind = (terms) => terms.flatMap((t) => t.refersTo && isReason(t.id) ? [t.refersTo] : []);

// An author says what is tested. A property or an assumption that arrives
// in any other way is taken for granted. With a list in `lost`, an entry that
// leads nowhere keeps its address and its part, without any words.
export function meaning(system, { examines = [], assumes = [] }, subjects = [], fault = false, lost) {
  const records = new Map(), paths = new Set(), parts = new Set(), tested = new Set(examines);
  function include(ref, part) {
    // It stays under test, even where a property tested beside it takes the
    // same entry for granted.
    const role = tested.has(ref) ? 'examines' : part, found = findEntry(system.accounts, ref);
    attempt(lost, () => check(found, 'Missing or invalid ' + ref + '. See forma component ' + ref.split('/')[0] + ' and forma review.'));
    if (!found) {
      if (role) records.set(ref, { ref, role });
      return;
    }
    const { component, kind, item, account } = found;
    // Ask before looking at the list. A property beside it can have brought
    // the behaviour in already.
    attempt(lost, () => check(role !== 'assumes' || kind !== 'behaviour', ref + ' is a behaviour. Assume a property or an assumption.'));
    if (records.has(ref)) return;
    parts.add(component);
    // Another component's property can support an assumption. That route
    // changes nothing about what the assumption says.
    const { source, intent, files, id, properties, ...data } = item;
    records.set(ref, { kind, ref, ...(role && kind !== 'behaviour' && { role }), ...data });
    paths.add(source ?? account.vocabulary);
    for (const id of [...(item.participants ?? []), ...(item.interactions ?? [])]) parts.add(id);
    // An assumed property counts for its statement alone. Its own
    // reasons belong to the experiments that examine it. A deliberate
    // fault takes a reason away, so it inherits none.
    if (role === 'examines') {
      for (const id of item.behaviours ?? []) include(component + '/' + id);
      if (!fault) for (const name of item.assumes ?? []) include(addressOf(component, name), 'assumes');
    }
    const dependencies = kind === 'subject' ? item.dependsOn ?? [] : termsUsed(item);
    for (const term of dependencies) include(component + '/' + term);
  }
  for (const ref of examines) include(ref, 'examines');
  for (const ref of assumes) include(ref, 'assumes');
  for (const { id, refersTo } of subjects) if (refersTo) include(refersTo, isReason(id) ? 'assumes' : undefined);
  return { records: sortedBy(records.values(), ({ kind = '', ref }) => kind + ' ' + ref), paths, parts };
}

export function addresses(records) {
  const result = {};
  for (const { kind, ref, role } of records) (result[role ?? (kind === 'subject' ? 'subjects' : folders[kind])] ??= []).push(ref);
  return result;
}

// Theories can describe their scope before they have experiments. An
// experiment contributes only to entries it explicitly addresses and
// to the behaviours of the properties it examines.
export function accountMap(accounts, theories, visible) {
  const examined = new Map(), relied = new Map(), positions = new Map(), assumedBy = new Map();
  function connect(index, refs = [], theory, experiment) {
    for (const ref of refs) {
      if (!index.has(ref)) index.set(ref, new Map());
      const byTheory = index.get(ref);
      if (!byTheory.has(theory)) byTheory.set(theory, []);
      if (experiment) byTheory.get(theory).push(experiment);
    }
  }
  for (const t of theories) {
    // A theory names what it is about. It takes for granted only what it
    // states as an assumption, and not what rests behind a property.
    const own = { ...t.account, assumes: entriesBehind(t.subjects.filter((s) => s.id.startsWith('assumption:'))) };
    const items = [[own], ...t.experiments.map((q) => [q.account ?? {}, q.id])];
    for (const [{ examines, behaviours, assumes }, id] of items) {
      connect(examined, [...new Set([...(examines ?? []), ...(behaviours ?? [])])], t.key, id);
      connect(relied, assumes, t.key, id);
    }
    for (const f of t.findings) for (const relationship of ['supports', 'challenges']) {
      for (const ref of f[relationship] ?? []) {
        connect(examined, [ref], t.key);
        if (!positions.has(ref)) positions.set(ref, []);
        positions.get(ref).push({ theory: t.key, finding: f.id, relationship, state: f.state });
      }
    }
  }
  for (const a of accounts.values()) for (const p of a.properties) for (const name of p.assumes ?? []) {
    const ref = addressOf(a.component, name);
    if (!assumedBy.has(ref)) assumedBy.set(ref, []);
    assumedBy.get(ref).push(a.component + '/' + p.id);
  }
  const uses = (index, ref) => Array.from(index.get(ref) ?? [], ([theory, experiments]) => ({ theory, experiments }));
  const result = [];
  for (const a of accounts.values()) {
    if (!visible.has(a.component)) continue;
    const account = { ...a };
    for (const [kind, list] of Object.entries(folders)) {
      account[list] = a[list].map((item) => {
        const ref = a.component + '/' + item.id;
        return { ...item, treatments: uses(examined, ref),
          ...(kind !== 'behaviour' && { assumedIn: uses(relied, ref), assumedBy: (assumedBy.get(ref) ?? []).toSorted(), positions: positions.get(ref) ?? [] }) };
      });
    }
    result.push(account);
  }
  return sortedBy(result, (a) => a.component);
}

// Navigation runs both ways. Only the participant that owns an entry
// can declare it. Containment alone never implies participation.
export function connectParticipants(participants, interactions, accounts) {
  const byId = new Map([...participants, ...interactions].map((part) => [part.id, part]));
  function named(component, entry) {
    const parts = new Set(entry.participants);
    for (const id of entry.interactions ?? []) {
      const edge = byId.get(id);
      if (!edge) continue;
      parts.add(id);
      parts.add(edge.from);
      parts.add(edge.to);
    }
    parts.delete(component);
    return [...parts].map((id) => byId.get(id)).filter(Boolean);
  }
  for (const { component, behaviours, assumptions } of accounts) {
    for (const b of behaviours) for (const part of named(component, b)) {
      (part.participatesIn ??= []).push({ component, id: b.id, title: b.title });
    }
    // The other side of an assumption can see what is expected of it.
    for (const a of assumptions) for (const part of named(component, a)) {
      (part.expectedBy ??= []).push({ component, id: a.id, title: a.title });
    }
  }
  return { participants, interactions, ...(accounts.length && { accounts }) };
}
