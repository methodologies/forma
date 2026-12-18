// Project navigation is disposable. Only the current files can supply
// evidence, execute a test, confirm a finding or decide a strict review.
import { accountCommands, readAccount } from '../accounts/read.mjs';
import { dependencies, consequences } from '../dependencies.mjs';
import { projectMap, scopeOf } from '../map.mjs';
import { boundary, discover, requireThat as check } from '../project.mjs';
import { allReadings } from '../reading.mjs';
import { branchGroups, matches, selectGroups } from '../browse.mjs';
import { pages } from '../view-rules.mjs';
import { inputs } from './inputs.mjs';
import { queries } from './queries.mjs';
import { rowsOf } from './rows.mjs';
import { location, transact } from './store.mjs';

function lookup(project, load, use, rebuild = false) {
  let path, reason, rows, querying = false;
  try { path = location(project); }
  catch { reason = 'The local index directory is unavailable.'; }
  const stamp = path && inputs(project);
  function build() {
    if (!rows) {
      const data = load();
      const deps = dependencies(project, data.theories);
      rows = rowsOf(projectMap(project, data, undefined, deps), deps.subjects);
    }
    return rows;
  }
  function query(db, status) {
    const lookup = queries(db, project);
    querying = true;
    const value = use(lookup, { ...status, ...(reason && { reason }) }, status.file ? stamp : null);
    querying = false;
    return value;
  }
  if (path) {
    try {
      return transact(path, stamp, () => {
        const fresh = build();
        if (stamp && inputs(discover(project.root)) !== stamp) throw new Error('Concurrent change.');
        return fresh;
      }, query, rebuild);
    } catch (error) {
      if (querying && error.code !== 'ERR_SQLITE_ERROR') throw error;
      // Never remove or repair an unfamiliar file. A read-only checkout,
      // lock, changed input or incompatible cache still permits a reading.
      reason = 'The local index could not be reused or updated.';
    }
  }
  return transact(null, null, build, query);
}

// A complete reading always takes evidence from disk. Only its directory
// comes from the same lookups a terminal or another reader can use.
export function directory(project, decode, previous) {
  let data;
  const load = () => data ??= allReadings(project, decode?.());
  return lookup(project, load, (q, status, stamp) => {
    // Only this live process knows which full reading it has already
    // verified. A generation or file address from SQLite cannot pick it.
    if (stamp && status.state === 'reused' && stamp === previous?.stamp) return { generation: previous.generation };
    const map = projectMap(project, load(), undefined, {
      system: q.system(), files: q.files(), subjects: q.subjects(), unresolved: q.unresolved,
      view: { ...project.view, branches: q.branches(), pages: Object.fromEntries(pages.map((name) => [name, q.page(name)])) },
    });
    return { ...data, map, stamp };
  });
}

function select(project, index, { page = 'theories', theory: key, group: name, filter, tree, under }) {
  check(!project.viewError, project.viewError + ' Use forma map to read the default views.');
  check(pages.includes(page), 'Choose ' + pages.join(', ') + '.');
  check(!tree || (page === 'theories' && !key && !name && !filter), 'Use forma view --tree with an optional --under PATH.');
  const theory = key && project.select(key).key;
  const branches = index.branches();
  const branch = under ? branches.find((b) => b.path === under) : branches[0];
  check(branch, 'No branch “' + under + '” here. Run forma view --tree to see the paths.');
  check(!theory || !under || branch.theories.includes(theory), 'That theory is outside ' + under + '.');
  const items = tree ? [] : index.page(page, theory, branch.parent ? under : undefined);
  const children = branches.filter((b) => b.parent === branch.path);
  const sections = name && (page === 'theories' ? [branch.name, ...children.map((b) => b.name)] : index.sections(page));
  const matching = name && sections.filter((g) => g.toLowerCase() === name.toLowerCase());
  const group = matching && (matching.length === 1 ? matching[0] : matching.find((g) => g === name));
  check(!name || group, 'No group “' + name + '” here. Run forma view ' + page + ' to see the groups.');
  let displayed = items;
  if (page === 'theories') {
    // --group can select even a child whose entire membership is shared.
    const selected = group && (children.find((b) => b.name === group) ?? branch);
    displayed = selected ? branchGroups(items, [selected], selected.path) : branchGroups(items, branches, branch.path);
  }
  const groups = selectGroups(displayed, { group, filter })
    .map((g) => ({ name: g.name, items: g.items.map(({ search, ...item }) => item) }));
  if (page === 'theories' && filter?.trim()) {
    const byId = new Map(groups.flatMap((g) => g.items.map((item) => [item.id, item])));
    for (const { theory, model, role, path, meaning } of index.models()) {
      const item = byId.get(theory);
      if (item && matches(filter, model, role, path, meaning)) {
        (item.matchedModels ??= []).push({ id: model, role, path });
      }
    }
  }
  const directory = branches.filter((b) => !tree || !under || b.path === under || b.path.startsWith(under + '/'))
    .map(({ theories, ...branch }) => ({ ...branch, count: theories.length }));
  // A component or area may have theories of its own as well as children.
  // Siblings overlap, so subtract the union instead of adding counts.
  let here;
  if (page === 'theories' && !tree && children.length) {
    const covered = new Set(children.flatMap((b) => b.theories));
    here = groups.flatMap((g) => g.items.filter((v) => !covered.has(v.id)).map((v) => v.id));
  }
  const { title, warnings } = project.view;
  return { ...scopeOf(project), page, under: branch.path, branches: directory, ...(tree && { tree: true }), ...(here?.length && { here }), title,
    groupBy: page === 'theories' ? branch.name : project.view.groupBy[page], groups, issues: index.issues,
    ...(warnings && { warnings }) };
}

// Return values only. A client cannot retain an open handle past a
// filesystem change or use an index as the input to a project write.
export function navigate(project, options) {
  return lookup(project, () => allReadings(project), (q, status) => {
    const { issues, unresolved } = q;
    if (options.kind === 'index') return { ...status, counts: q.counts(), issues, unresolved,
      ...(project.view.warnings && { warnings: project.view.warnings }) };
    if (accountCommands.includes(options.kind)) {
      const result = readAccount(project, q.system(), options.kind, options.id);
      return { ...scopeOf(project), ...result, issues };
    }
    if (options.kind === 'system') {
      const { participants, interactions, accounts = [] } = q.system();
      const base = { ...scopeOf(project), title: project.view.title, issues };
      const id = options.id;
      if (!id) return { ...base, participants, interactions };
      const focus = [...participants, ...interactions].find((p) => p.id === id);
      check(focus, 'No participant or interaction “' + id + '” here. See forma system and forma review.');
      const edges = interactions.filter((e) => e.from === id || e.to === id || e.id === id);
      const nearby = new Set([id, focus.within, ...edges.flatMap((e) => [e.from, e.to])]);
      const account = accounts.find((a) => a.component === id);
      return { ...base, focus, ...(account && { account: { behaviours: account.behaviours.length,
        claims: account.claims.length } }), theories: q.connections(id), interactions: edges,
        participants: participants.filter((p) => nearby.has(p.id) || p.within === id) };
    }
    if (options.kind === 'subject') {
      const subject = options.subject;
      return { subject, issues, unresolved, meanings: q.subjects(subject)[0]?.meanings ?? [] };
    }
    if (options.kind === 'impact') {
      const files = q.files(options.paths);
      return { issues, ...consequences(q.affected(files), options.paths, { files, unresolved }) };
    }
    return select(project, q, options);
  }, options.rebuild);
}

export function readNavigation(root, options = {}) {
  return navigate(discover(boundary(process.cwd(), root), options.area), options);
}
