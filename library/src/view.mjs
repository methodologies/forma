// A view groups references, leaving meaning and evidence with the map.
import { posix } from 'node:path';
import { branches } from './branches.mjs';
import { branchGroups, theoryLabel, theoryOf } from './browse.mjs';
import { folders } from './accounts/meaning.mjs';
import { allGaps } from './gaps.mjs';
import { sortedBy } from './record/json.mjs';
import { gapHeading } from './wording.mjs';

const layers = { behavior: 'Behaviors', assurance: 'Assurances', blueprint: 'Blueprints',
  discipline: 'Disciplines', description: 'Descriptions' };
const kinds = { property: 'Properties', assumption: 'Assumptions', entity: 'Entities',
  state: 'States', action: 'Actions', model: 'Models' };
const work = { system: 'System', theory: 'Theories', model: 'Models', experiment: 'Experiments', finding: 'Findings', link: 'Check links', review: 'Reviews' };
const roles = ['Watched files', 'Drivers, recorders and recordings', 'Models', 'Definitions',
  'Intent records', 'Tied tests', 'Cited findings', 'System context', 'Component accounts'];

// An unnamed topic needs one fallback. A view by stage should reach
// the theory from every role its authors have actually modelled.
function stages(t) {
  if (!t.models.length) return ['No model yet'];
  const names = { implementation: 'Implementation models', design: 'Design models',
    specification: 'Specifications' };
  const roles = new Set(t.models.map((m) => m.role));
  return Object.keys(names).filter((role) => roles.has(role)).map((role) => names[role]);
}

// A unique topic can carry across an explicit chain. Shared subject IDs
// and similar titles never establish that chain. Multiple topics leave
// the unlabelled members to their structural default.
function topics(theories) {
  const graph = new Map(theories.map((t) => [t.key, new Set()]));
  const named = new Map(theories.filter((t) => t.topic).map((t) => [t.key, t.topic]));
  function connect(from, to) {
    if (from === to || !graph.has(to)) return;
    graph.get(from).add(to);
    graph.get(to).add(from);
  }
  for (const t of theories) {
    for (const m of t.models) for (const ref of m.imports) connect(t.key, ref.split('#')[0]);
    for (const f of t.findings) for (const from of f.from ?? []) {
      if (from.visible) connect(t.key, from.theory);
    }
  }
  const seen = new Set();
  for (const key of graph.keys()) {
    if (seen.has(key)) continue;
    const connected = new Set([key]), names = new Set();
    for (const address of connected) {
      seen.add(address);
      if (named.has(address)) names.add(named.get(address));
      for (const other of graph.get(address)) connected.add(other);
    }
    if (names.size === 1) for (const address of connected) named.set(address, [...names][0]);
  }
  return named;
}

function role(f, owner) {
  const fields = new Set(f.declarations.map((d) => d.field));
  const has = (names) => f.experiments.some((q) => q.roles.some((r) => names.includes(r)));
  if (has(['driver', 'recorder', 'observation']) || fields.has('driver') ||
      fields.has('recorder.entry') || fields.has('trace')) return roles[1];
  if (has(['source']) || fields.has('file')) return roles[2];
  if (has(['definition']) || (owner && [owner + '/theory.json', owner + '/vocabulary.json'].includes(f.path))) return roles[3];
  if (f.accounts?.length && /(^|\/)forma\/components\//.test(f.path)) return roles[8];
  if (fields.has('watch')) return roles[0];
  if (fields.has('files') || fields.has('intent') || f.path.endsWith('/system.json')) return roles[7];
  if (f.experiments.length) return roles[0];
  if (f.links.some((l) => l.roles.some((r) => r !== 'tied test'))) return roles[4];
  return f.links.length ? roles[5] : roles[6];
}

function groups(rows, order = []) {
  const buckets = Map.groupBy(rows, ({ name }) => name);
  const names = new Set([...order, ...sortedBy(buckets.keys())]);
  return [...names].filter((name) => buckets.has(name)).map((name) => ({
    name, items: buckets.get(name).map(({ item }) => item),
  }));
}

export function navigation(rules, { theories, checks, subjects, files, issues, system }) {
  const by = rules.groupBy;
  const named = topics(theories);
  const index = new Map(theories.map((t) => [t.key, t]));
  function row(name, id, label, keys, detail, ...terms) {
    const owners = sortedBy(new Set(keys));
    const search = [...new Set([...terms, ...owners.flatMap((key) =>
      [key, theoryLabel(key), index.get(key)?.title, named.get(key)])].filter(Boolean))].join(' ');
    return { name, item: { id, label, detail, theories: owners, search } };
  }
  const landmarks = new Map();
  const names = new Map();
  for (const item of [...system.participants, ...system.interactions]) {
    for (const key of item.theories) {
      if (!names.has(key)) names.set(key, []);
      names.get(key).push(item.id, item.name ?? item.title);
    }
    for (const path of [item.source, ...item.files.map((f) => f.path), ...item.intent.map((r) => r.path)]) {
      if (!landmarks.has(path)) landmarks.set(path, []);
      landmarks.get(path).push(item);
    }
  }
  const byEntry = new Map();
  for (const a of system.accounts ?? []) {
    for (const [kind, list] of Object.entries(folders)) {
      for (const entry of a[list]) {
        const theories = [...new Set([...entry.treatments, ...(entry.assumedIn ?? [])].map((v) => v.theory))];
        byEntry.set([a.component, kind, entry.id].join('/'), theories);
        for (const key of theories) names.get(key)?.push(entry.title, entry.statement ?? entry.description);
      }
    }
  }
  const directories = branches(rules.views, theories.map((t) => {
    const stage = stages(t);
    return { key: t.key, topic: named.get(t.key) ?? stage[0], stage,
      area: t.area === 'forma' ? 'Project root' : posix.dirname(t.area) };
  }), system);
  const routes = new Map(theories.map((t) => [t.key, new Set()]));
  for (const b of directories) for (const key of b.theories) routes.get(key).add(b.name);
  const theoryRows = theories.map((t) => {
    return row('', t.key, theoryLabel(t.key), [t.key], t.title, ...(names.get(t.key) ?? []), ...routes.get(t.key), ...stages(t), t.context,
      ...t.findings.map((f) => f.conclusion), ...t.models.flatMap((m) => [m.id, m.file, m.meaning]),
      ...t.experiments.flatMap((q) => [q.id, q.operation, q.group, q.target, q.statement]),
      ...t.links.map((l) => l.check), ...t.subjects.map((s) => s.id));
  });
  const checkRows = checks.map((c) => {
    const links = c.theories.flatMap((key) => index.get(key).links.filter((l) => l.id === c.id));
    const layer = c.check.split(':')[0], prefix = c.root === '.' ? '' : c.root + ' · ';
    const name = by.checks === 'layer' ? layers[layer] ?? layer : prefix + c.check.slice(0, c.check.lastIndexOf(':'));
    return row(name, c.id, prefix + c.check, c.theories, (links[0].unavailable ? 'Saved · ' : '') + links[0].claim,
      ...links.flatMap((l) => [l.claim, l.savedClaim, l.state, l.because, l.limits, ...l.experiments]));
  });
  const subjectRows = subjects.map((s) => {
    const keys = s.meanings.flatMap((m) => [m.theory, ...m.consumers.map((c) => c.theory)]);
    const kind = s.id.split(':')[0];
    const name = by.subjects === 'kind' ? kinds[kind] ?? kind :
      new Set(keys).size > 1 ? 'Several theories' : s.meanings.some((m) => m.experiments.length) ? 'Local use' : 'Unused';
    return row(name, s.id, s.id, keys, s.meanings.length > 1 ? s.meanings.length + ' meanings' : s.meanings[0].meaning, ...s.meanings.flatMap((m) => [m.meaning, ...m.experiments,
      ...m.consumers.flatMap((c) => c.experiments)]));
  });
  const fileRows = files.map((f) => {
    const uses = [...f.experiments, ...f.findings, ...f.links];
    const key = index.get(theoryOf(f.path))?.key;
    const kind = role(f, key);
    const name = by.files === 'role' ? kind : posix.dirname(f.path);
    const label = key ? theoryLabel(key) + f.path.slice(key.length) : f.path;
    const context = landmarks.get(f.path) ?? [];
    const owners = [...uses.map((v) => v.theory), ...context.flatMap((s) => s.theories)];
    for (const v of f.accounts ?? []) owners.push(...(byEntry.get([v.component, v.kind, v.id].join('/')) ?? []));
    if (key) owners.push(key);
    for (const d of f.declarations) {
      const owner = theoryOf(d.file);
      if (index.has(owner)) owners.push(owner);
    }
    const models = index.get(key)?.models.filter((m) => key + '/' + m.file === f.path) ?? [];
    const count = (xs, label) => xs.length ? xs.length + ' ' + label + (xs.length === 1 ? '' : 's') : '';
    const detail = [...models.map((m) => 'Model ' + m.id), count(f.experiments, 'experiment'), count(f.links, 'link'),
      count(f.findings, 'finding'), !uses.length && 'No experiments linked'].filter(Boolean).join(' · ');
    // Search the model declared at this path, never the meanings of
    // neighbouring models or conclusions that depend on the file.
    const search = [kind, ...(f.accounts ?? []).map((v) => v.title), ...context.flatMap((s) => [s.id, s.name ?? s.title]), ...models.map((m) => m.meaning)].join(' ');
    return { name, item: { id: f.path, label, theories: sortedBy(new Set(owners)), detail, search } };
  });
  const tasks = [...issues, ...theories.flatMap((t) => t.review)];
  const reviewRows = tasks.map((item, i) => row(by.review === 'kind' ? work[item.kind] ?? item.kind : theoryLabel(item.theory),
    String(i), theoryLabel(item.theory) + ' · ' + (item.root && item.root !== '.' ? item.root + ' · ' : '') + item.id, [item.theory], item.state + ' · ' + item.reasons.join(' · '), item.kind, item.root));
  const gapRows = allGaps(theories).map((g, i) => row('Gaps in the argument', 'gap-' + i, theoryLabel(g.theory) + ' · ' + (g.root && g.root !== '.' ? g.root + ' · ' : '') + g.id,
    g.theories ?? [g.theory], g.message, g.kind, g.root, gapHeading(g.kind)));
  return { ...rules, branches: directories, pages: {
    theories: branchGroups(groups(theoryRows), directories, directories[0].path),
    checks: groups(checkRows, by.checks === 'layer' ? Object.values(layers) : []),
    subjects: groups(subjectRows, by.subjects === 'kind' ? Object.values(kinds) : []),
    files: groups(fileRows, by.files === 'role' ? roles : []),
    review: [...groups(reviewRows, by.review === 'kind' ? Object.values(work) : []), ...groups(gapRows)],
  } };
}
