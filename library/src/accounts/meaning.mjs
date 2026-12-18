// Only a declared relationship carries meaning into an experiment. Keep
// code locations and Intent provenance available for navigation separately.
import { requireThat as check } from '../project.mjs';
import { sortedBy } from '../record/json.mjs';

export function termsUsed(item) {
  return [...(item.uses ?? []), ...(item.transitions ?? []).flatMap((t) => [t.from, t.action, t.to])];
}

export function meaning(system, scope, subjects = [], theory) {
  const records = new Map(), paths = new Set(), parts = new Set();
  function add(kind, ref) {
    const key = kind + ' ' + ref;
    if (records.has(key)) return;
    const [component, name] = ref.split('/');
    const account = system.accounts.get(component);
    const entries = account?.[kind + 's'];
    const item = entries?.find((v) => v.id === name);
    check(item, 'Missing or invalid ' + key + '. See forma component ' + component + ' and forma review.');
    parts.add(component);
    const { source, intent, files, id, ...data } = item;
    records.set(key, { kind, ref, ...data });
    paths.add(source ?? account.vocabulary);
    for (const id of [...(item.participants ?? []), ...(item.interactions ?? [])]) parts.add(id);
    for (const id of item.behaviours ?? []) add('behaviour', component + '/' + id);
    const dependencies = kind === 'subject' ? item.dependsOn ?? [] : termsUsed(item);
    for (const term of dependencies) add('subject', component + '/' + term);
  }
  for (const ref of scope.behaviours ?? []) add('behaviour', ref);
  for (const ref of scope.claims ?? []) add('claim', ref);
  for (const term of subjects) {
    if (!term.refersTo) continue;
    const claim = /^(claim|property):/.test(term.id);
    // A model import can depend on terms. It cannot attribute an
    // experiment about a different property to the imported claim.
    if (!claim || !theory || term.theory === theory) add(claim ? 'claim' : 'subject', term.refersTo);
  }
  return { records: sortedBy(records.keys()).map((k) => records.get(k)), paths, parts };
}

export function addresses(records) {
  const result = {};
  for (const { kind, ref } of records) (result[kind + 's'] ??= []).push(ref);
  return result;
}

// Theories can describe their scope before they have experiments. An
// experiment contributes only to entries it explicitly addresses and
// to the behaviours of its selected claims.
export function accountMap(accounts, theories, visible) {
  const grouped = new Map();
  function connect(theory, item, experiment) {
    for (const kind of ['behaviours', 'claims']) {
      for (const ref of item[kind] ?? []) {
        const key = kind + '/' + ref;
        if (!grouped.has(key)) grouped.set(key, new Map());
        const byTheory = grouped.get(key);
        if (!byTheory.has(theory)) byTheory.set(theory, []);
        if (experiment) byTheory.get(theory).push(experiment);
      }
    }
  }
  for (const t of theories) {
    connect(t.key, t.account ?? t);
    for (const q of t.experiments) connect(t.key, q.account ?? q, q.id);
    for (const f of t.findings) connect(t.key, { claims: [...(f.supports ?? []), ...(f.challenges ?? [])] });
  }
  const result = [];
  for (const a of accounts.values()) {
    if (!visible.has(a.component)) continue;
    const account = { ...a };
    for (const kind of ['behaviours', 'claims']) {
      account[kind] = a[kind].map((item) => {
        const treatments = grouped.get(kind + '/' + a.component + '/' + item.id);
        return { ...item, treatments: Array.from(treatments ?? [], ([theory, experiments]) => ({ theory, experiments })) };
      });
    }
    result.push(account);
  }
  return sortedBy(result, (a) => a.component);
}

// Navigation runs both ways. Only the participant that owns a response
// can declare its claims. Containment alone never implies participation.
export function connectBehaviours(participants, interactions, accounts) {
  const byId = new Map([...participants, ...interactions].map((part) => [part.id, part]));
  for (const { component, behaviours } of accounts) {
    for (const entry of behaviours) {
      const parts = new Set(entry.participants);
      for (const id of entry.interactions ?? []) {
        const edge = byId.get(id);
        if (!edge) continue;
        parts.add(id);
        parts.add(edge.from);
        parts.add(edge.to);
      }
      parts.delete(component);
      for (const id of parts) {
        const part = byId.get(id);
        if (part) (part.participatesIn ??= []).push({ component, id: entry.id, title: entry.title });
      }
    }
  }
  return { participants, interactions, ...(accounts.length && { accounts }) };
}
