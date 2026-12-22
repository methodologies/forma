// Follow declarations in both directions, including a behaviour with
// no executable model. The caller alone classifies a rerun or a review.
import { folders, termsUsed } from './meaning.mjs';

export function accountFiles(system, file, declare) {
  const targets = new Map();
  const parts = new Map(system.participants.map((p) => [p.id, p]));
  function attach(path, target) {
    const row = file(path);
    const entries = row.accounts ??= [];
    if (!entries.includes(target)) entries.push(target);
  }
  for (const a of system.accounts ?? []) {
    const { component } = a;
    const owner = { component, kind: 'component', id: component, title: parts.get(component).name };
    for (const path of [a.vocabulary, a.context].filter(Boolean)) attach(path, owner);
    for (const f of parts.get(component).files) attach(f.path, owner);
    function direct(entry, target) {
      const paths = new Set([entry.source]);
      for (const { path } of entry.files ?? []) paths.add(declare(path, entry.source, entry.id, 'files'));
      for (const ref of entry.intent) {
        if (a.context) paths.add(a.context);
        for (const context of [ref.current, ref.saved]) {
          if (context) paths.add(declare(context.path, entry.source, entry.id ?? component, 'intent'));
        }
      }
      if (termsUsed(entry).length) paths.add(a.vocabulary);
      for (const path of paths) if (path) attach(path, target);
      return paths;
    }
    direct(a, owner);
    const inputs = new Map();
    for (const [kind, list] of Object.entries(folders)) {
      for (const item of a[list]) {
        const target = { component, kind, id: item.id, title: item.title };
        const paths = direct(item, target);
        if (kind === 'behaviour') inputs.set(item.id, paths);
        for (const id of item.behaviours ?? []) for (const path of inputs.get(id)) attach(path, target);
        targets.set(component + '/' + item.id, target);
      }
    }
  }
  // An edit to an experiment's input can change what it says about the
  // entries it tests. What it takes for granted stands on its own.
  return (path, addresses) => {
    for (const role of ['examines', 'behaviours']) for (const ref of addresses?.[role] ?? []) {
      const entry = targets.get(ref);
      if (entry) attach(path, entry);
    }
  };
}

export function affectedAccounts(rows) {
  const entries = new Map();
  for (const { path, accounts } of rows) for (const target of accounts ?? []) {
    const key = [target.component, target.kind, target.id].join('/');
    if (!entries.has(key)) entries.set(key, { ...target, paths: [] });
    entries.get(key).paths.push(path);
  }
  return entries.size ? { accounts: [...entries.values()] } : {};
}
