import { system } from '../system.mjs';
import { accountReferences } from '../accounts/context.mjs';
import { addressOf, folders, termsUsed } from '../accounts/meaning.mjs';

export function accountRows(rows, map) {
  for (const a of map.system.accounts ?? []) {
    const { component } = a;
    rows.accounts.push([component, a.folder]);
    for (const b of a.behaviours) {
      rows.behaviours.push([component, b.id, b.title, b.source]);
      for (const step of b.transitions ?? []) rows.behaviour_steps.push([component, b.id, step.from, step.action, step.to]);
    }
    for (const p of a.properties) {
      rows.properties.push([component, p.id, p.title, p.origin, p.source]);
      for (const id of p.behaviours) rows.property_behaviours.push([component, p.id, id]);
      for (const name of p.assumes ?? []) rows.property_assumes.push([component, p.id, addressOf(component, name)]);
    }
    for (const s of a.assumptions) {
      rows.assumptions.push([component, s.id, s.title, s.failsWhen, s.source]);
      for (const ref of s.properties ?? []) rows.assumption_support.push([component, s.id, ref]);
    }
    for (const [kind, list] of Object.entries(folders)) {
      for (const item of a[list]) {
        const key = [component, kind, item.id];
        for (const part of [...(item.participants ?? []), ...(item.interactions ?? [])]) rows.entry_parts.push([...key, part]);
        for (const id of new Set(termsUsed(item))) rows.account_terms.push([...key, id]);
        for (const [role, uses] of [['examines', item.treatments], ['assumes', item.assumedIn ?? []]]) for (const t of uses) {
          // An investigation can declare a subject before any experiment.
          const experiments = t.experiments.length ? t.experiments : [''];
          for (const id of experiments) rows.treatments.push([...key, role, t.theory, id]);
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
        for (const ref of f[kind] ?? []) rows.judgements.push([...ref.split('/'), t.key, f.id, kind, f.state]);
      }
    }
  }
}

// The project supplies the current, validated files. An index can
// associate entries, never choose a path to read or supply a statement.
export function componentAccounts(project, read) {
  const links = { examines: new Map(), assumes: new Map() }, positions = new Map(), assumedBy = new Map();
  const push = (index, key, value) => {
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(value);
  };
  for (const row of read('SELECT * FROM treatments ORDER BY position')) {
    const index = links[row.role], key = row.component + '/' + row.entry;
    if (index.get(key)?.at(-1)?.theory !== row.theory) push(index, key, { theory: row.theory, experiments: [] });
    if (row.experiment) index.get(key).at(-1).experiments.push(row.experiment);
  }
  for (const row of read('SELECT * FROM judgements ORDER BY position')) {
    const { theory, finding, relationship, state } = row;
    push(positions, row.component + '/' + row.entry, { theory, finding, relationship, state });
  }
  for (const row of read('SELECT * FROM property_assumes ORDER BY position')) push(assumedBy, row.assumed, row.component + '/' + row.property);
  const { accounts } = system(project);
  return read('SELECT component FROM accounts ORDER BY position').map(({ component }) => {
    const a = accounts.get(component);
    const attach = ([kind, list]) => [list, a[list].map((entry) => {
      const ref = component + '/' + entry.id;
      return { ...entry, treatments: links.examines.get(ref) ?? [], ...(kind !== 'behaviour' && {
        assumedIn: links.assumes.get(ref) ?? [], assumedBy: (assumedBy.get(ref) ?? []).toSorted(), positions: positions.get(ref) ?? [] }) };
    })];
    return { ...a, ...Object.fromEntries(Object.entries(folders).map(attach)) };
  });
}
