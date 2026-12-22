// Start with declarations so that a missing source or watched file is
// still findable. Only an explicit import can carry another theory's terms.
import { posix } from 'node:path';
import { accountFiles, affectedAccounts } from './accounts/files.mjs';
import { systemMap, system } from './system.mjs';
import { inAnotherRoot } from './project.mjs';
import { address } from './references.mjs';
import { declared, loadTheory, localInputs } from './inputs.mjs';
import { sortedBy } from './record/json.mjs';

function rolesByPath() {
  const paths = new Map();
  const add = (path, role) => {
    if (!path) return;
    if (!paths.has(path)) paths.set(path, new Set());
    paths.get(path).add(role);
  };
  return { paths, add };
}

function direct(link) {
  const { paths, add } = rolesByPath();
  for (const context of [link.context, link.current]) {
    if (!context) continue;
    add(posix.join(link.root, context.owner.file), 'Check owner');
    for (const r of context.records) add(posix.join(link.root, r.file), 'relied-on record');
    for (const t of context.tests) add(posix.join(link.root, t.path), 'tied test');
  }
  return paths;
}

function effect(roles, operation) {
  return roles.has('driver') || roles.has('source') || roles.has('observation') ||
    (roles.has('watched file') && operation === 'test') ? 'rerun' : 'review';
}

// Follow declared reasons across findings without adding a model
// consumer or a rerun to a theory that only cites the conclusion.
function downstream(theories, byFile, file) {
  const direct = new Map(), readers = new Map(), records = new Map();
  const add = (index, key, value) => {
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(value);
  };
  for (const t of theories) {
    for (const f of t.findings) {
      for (const pin of f.pins) add(direct, t.key + '#' + pin.id, { theory: t.key, id: f.id });
      for (const ref of f.from ?? []) {
        const path = ref.theory + '/findings/' + ref.id + '.json';
        file(path);
        records.set(path, address(ref));
        add(readers, address(ref), { theory: t.key, id: f.id });
      }
    }
  }
  for (const row of byFile.values()) {
    const reached = new Map();
    function include(source) {
      const key = address(source);
      if (!reached.has(key)) reached.set(key, { ...source, experiments: [], via: [] });
      return reached.get(key);
    }
    for (const q of row.experiments) {
      for (const source of direct.get(address(q)) ?? []) include(source).experiments.push(q.id);
    }
    const visited = new Set(reached.keys());
    if (records.has(row.path)) visited.add(records.get(row.path));
    for (const origin of visited) {
      for (const source of readers.get(origin) ?? []) {
        include(source).via.push(origin);
        visited.add(address(source));
      }
    }
    row.findings = [...reached.values()];
  }
}

export function dependencies(project, theories, single = false) {
  const byFile = new Map(), subjects = new Map(), meanings = new Map();
  const unresolved = [];
  const declarations = new Map();
  const file = (path) => {
    if (!byFile.has(path)) byFile.set(path, { path, experiments: [], links: [], findings: [] });
    return byFile.get(path);
  };
  function declare(path, source, id, field) {
    file(path);
    if (!declarations.has(path)) declarations.set(path, new Map());
    declarations.get(path).set([source, id, field].join('\0'), { file: source, id, field });
    return path;
  }
  const structure = systemMap(project, theories, single);
  const attach = accountFiles(structure, file, declare);
  for (const item of [...structure.participants, ...structure.interactions]) {
    file(item.source);
    for (const { path } of item.files) declare(path, item.source, item.id, 'files');
    for (const { path } of item.intent) declare(path, item.source, item.id, 'intent');
  }
  for (const t of theories) {
    const theory = project.theories.get(t.key);
    file(t.key + '/theory.json');
    attach(t.key + '/theory.json', t.account);
    if (t.subjects.length || t.transitions.length) file(t.key + '/vocabulary.json');
    localInputs(theory, declare);
    for (const s of t.subjects) {
      if (!subjects.has(s.id)) subjects.set(s.id, { id: s.id, meanings: [] });
      const entry = { ...s, theory: t.key, experiments: [], consumers: [] };
      subjects.get(s.id).meanings.push(entry);
      meanings.set(t.key + '#' + s.id, entry);
    }
  }
  for (const t of theories) {
    for (const l of t.links) {
      for (const [path, roles] of direct(l)) file(path).links.push({ theory: t.key, id: l.id, roles: [...roles] });
    }
    for (const q of t.experiments) {
      const { paths, add } = rolesByPath();
      add(t.key + '/theory.json', 'definition');
      add(q.definition, 'definition');
      // One part that leads nowhere leaves the connections of the others.
      const lost = [], plan = declared(project, project.theories.get(t.key), q, lost);
      for (const [path, places] of plan.declarations) {
        for (const place of places) declare(path, place.file, place.id, place.field);
      }
      for (const m of plan.models) {
        add(m.path, 'source');
        add(m.theory + '/theory.json', 'definition');
      }
      for (const part of plan.structure) add(system(project).entries.get(part.id)?.source, 'system');
      for (const path of plan.account.paths) add(path, 'account');
      add(plan.trace, 'observation');
      add(plan.recorder, 'recorder');
      add(plan.driver, 'driver');
      for (const path of plan.watched) add(path, 'watched file');
      for (const s of plan.subjects) {
        add(s.theory + '/vocabulary.json', 'definition');
        const meaning = meanings.get(s.theory + '#' + s.id);
        if (!meaning) continue; // The owner can lie outside an area selection.
        if (s.theory === t.key) meaning.experiments.push(q.id);
        else {
          const other = meaning.consumers;
          if (other.at(-1)?.theory !== t.key) other.push({ theory: t.key, experiments: [] });
          other.at(-1).experiments.push(q.id);
        }
      }
      if (lost.length) unresolved.push({ theory: t.key, experiment: q.id, reason: [...new Set(lost)].join(' ') });
      for (const [path, roles] of paths) {
        attach(path, q.account);
        file(path).experiments.push({ theory: t.key, id: q.id, roles: [...roles], effect: effect(roles, q.operation) });
      }
    }
  }
  downstream(theories, byFile, file);
  // A saved link or citation can predate a newly independent project.
  // Keep the reason for review, but never index the other root's files.
  for (const path of byFile.keys()) if (inAnotherRoot(project, path)) byFile.delete(path);
  for (const row of byFile.values()) {
    const places = declarations.get(row.path) ?? new Map();
    row.declarations = sortedBy(places.keys()).map((key) => places.get(key));
  }
  return {
    system: structure, files: sortedBy(byFile.values(), (f) => f.path), unresolved,
    subjects: sortedBy(subjects.values(), (s) => s.id),
  };
}

// A single edit can touch both a watched file and executable input.
// Accumulate each item once, retaining how each file led to it.
function group(rows, field) {
  const paths = new Map();
  for (const row of rows) {
    for (const { theory, id, ...use } of row[field]) {
      const key = theory + '#' + id;
      if (!paths.has(key)) paths.set(key, { theory, id, files: [] });
      paths.get(key).files.push({ path: row.path, ...use });
    }
  }
  return [...paths.values()];
}

const union = (files, field) => [...new Set(files.flatMap((f) => f[field]))];

// An assumption with a watched file is there to be read when that file
// changes. Its sentence settles more than the name of what depends on it.
function reliances(project, declarations) {
  const { accounts } = system(project), found = new Map();
  const entries = [...accounts.values()].flatMap((a) => a.assumptions.map((s) => [s.source, { ...s, ref: a.component + '/' + s.id }]));
  const bySource = new Map(entries), byRef = new Map(entries.map(([, s]) => [s.ref, s]));
  for (const { file, id, field } of declarations) {
    if (!['watch', 'files'].includes(field)) continue;
    const entry = bySource.get(file);
    const theory = id.startsWith('assumption:') && project.theories.get(posix.dirname(file));
    const term = theory && loadTheory(theory).subjects.get(id), behind = term && byRef.get(term.refersTo);
    const failsWhen = (entry ?? term)?.failsWhen ?? behind?.failsWhen;
    if (entry) found.set(entry.ref, { name: entry.ref, title: entry.title, statement: entry.statement, failsWhen });
    else if (term) found.set(file + id, { theory: theory.key, name: id.slice('assumption:'.length), statement: term.meaning,
      ...(failsWhen && { failsWhen }), ...(behind && { refersTo: behind.ref, title: behind.title }) });
  }
  return found.size ? { assumptions: [...found.values()] } : {};
}

export function consequences(project, theories, paths, { files, unresolved }) {
  const index = new Map(files.map((row) => [row.path, row]));
  const rows = paths.flatMap((path) => index.get(path) ?? []);
  const byKey = new Map(theories.map((t) => [t.key, t]));
  const affected = group(rows, 'experiments').map(({ theory, id, files }) => {
    const roles = union(files, 'roles');
    const effect = files.some((f) => f.effect === 'rerun') ? 'rerun' : 'review';
    const t = byKey.get(theory);
    const { state, operation } = t.experiments.find((q) => q.id === id);
    const uses = (v) => v.pins.some((p) => p.id === id);
    return { theory, experiment: id, operation, roles, state, effect, files, findings: t.findings.filter(uses).map((f) => f.id),
      checks: t.links.filter(uses).map((l) => ({ root: l.root, id: l.check })) };
  });
  const links = group(rows, 'links').map(({ theory, id, files }) => {
    const l = byKey.get(theory).links.find((item) => item.id === id);
    return { theory, check: l.check, root: l.root, roles: union(files, 'roles'), files, state: l.state, experiments: l.pins.map((p) => p.id) };
  });
  const findings = group(rows, 'findings').map(({ theory, id, files }) => {
    const f = byKey.get(theory).findings.find((item) => item.id === id);
    return { theory, id, files, via: union(files, 'via'), experiments: union(files, 'experiments'),
      state: f.state, conclusion: f.conclusion, reopen: f.reopen };
  });
  const unused = paths.filter((path) => !index.has(path));
  const declarations = rows.flatMap((row) => row.declarations.map((d) => ({ path: row.path, ...d })));
  return { affected, links, findings, ...reliances(project, declarations), declarations, ...affectedAccounts(rows), unused, unresolved };
}
