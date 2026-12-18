import { system } from '../system.mjs';
import { accountReferences } from '../accounts/context.mjs';
import { termsUsed } from '../accounts/meaning.mjs';

export function accountRows(rows, map) {
  for (const a of map.system.accounts ?? []) {
    const { component } = a;
    rows.accounts.push([component, a.folder]);
    for (const b of a.behaviours) {
      rows.behaviours.push([component, b.id, b.title, b.source]);
      for (const part of [...(b.participants ?? []), ...(b.interactions ?? [])]) {
        rows.behaviour_parts.push([component, b.id, part]);
      }
      for (const step of b.transitions ?? []) rows.behaviour_steps.push([component, b.id, step.from, step.action, step.to]);
    }
    for (const p of a.claims) {
      rows.claims.push([component, p.id, p.title, p.origin, p.source]);
      for (const id of p.behaviours) rows.claim_behaviours.push([component, p.id, id]);
    }
    for (const kind of ['behaviour', 'claim']) {
      for (const item of a[kind + 's']) {
        const key = [component, kind, item.id];
        for (const id of new Set(termsUsed(item))) rows.account_terms.push([...key, id]);
        for (const t of item.treatments) {
          // An investigation can declare a subject before any experiment.
          const experiments = t.experiments.length ? t.experiments : [''];
          for (const id of experiments) rows.treatments.push([...key, t.theory, id]);
        }
      }
    }
    for (const r of accountReferences(a)) {
      rows.account_records.push([component, r.owner, r.relationship, r.root, r.record, r.check ?? '', r.state]);
    }
  }
  for (const t of map.theories) {
    const owners = new Set();
    for (const { account } of [t, ...t.experiments]) {
      for (const list of Object.values(account ?? {})) for (const ref of list) owners.add(ref.split('/')[0]);
    }
    for (const id of owners) rows.about.push([id, t.key, 'account', '']);
    for (const f of t.findings) {
      for (const kind of ['supports', 'challenges']) {
        for (const ref of f[kind] ?? []) rows.judgements.push([...ref.split('/'), t.key, f.id, kind]);
      }
    }
  }
}

// The project supplies the current, validated files. An index can
// associate entries, never choose a path to read or supply a statement.
export function componentAccounts(project, read) {
  const links = new Map();
  for (const row of read('SELECT * FROM treatments ORDER BY position')) {
    const key = row.component + '/' + row.kind + '/' + row.entry;
    if (!links.has(key)) links.set(key, []);
    const list = links.get(key);
    if (list.at(-1)?.theory !== row.theory) list.push({ theory: row.theory, experiments: [] });
    if (row.experiment) list.at(-1).experiments.push(row.experiment);
  }
  const { accounts } = system(project);
  return read('SELECT component FROM accounts ORDER BY position').map(({ component }) => {
    const a = accounts.get(component);
    const attach = (kind) => a[kind + 's'].map((entry) =>
      ({ ...entry, treatments: links.get(component + '/' + kind + '/' + entry.id) ?? [] }));
    return { ...a, behaviours: attach('behaviour'), claims: attach('claim') };
  });
}
