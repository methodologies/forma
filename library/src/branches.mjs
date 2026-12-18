// A project's views classify theory addresses. A branch contains the union
// of its descendants, so a theory can be reached by more than one route.
// Only references are copied here. Meaning stays with the original theory.
import { theoryLabel } from './browse.mjs';
import { compare } from './record/json.mjs';
import { viewLabel } from './view-rules.mjs';

const other = 'Other theories';
const segment = (name) => name.replaceAll('~', '~0').replaceAll('/', '~1');

function child(node, name) {
  if (!node.children.has(name)) {
    node.children.set(name, { name, children: new Map(), keys: new Set() });
  }
  return node.children.get(name);
}

function assign(root, path, key) {
  root.keys.add(key);
  let node = root;
  for (const name of path) {
    node = child(node, name);
    node.keys.add(key);
  }
}

function* placements(groups, prefix = []) {
  for (const [name, value] of Object.entries(groups)) {
    const path = [...prefix, name];
    if (Array.isArray(value)) {
      for (const label of value) yield { path, label };
    } else yield* placements(value, path);
  }
}

// Check the whole root once, before an area or single-theory selection
// can hide an otherwise valid label. Missing entries remain in the file.
export function unmatched(views, keys) {
  const labels = new Set(Array.from(keys, theoryLabel));
  const warnings = new Set();
  for (const [name, rule] of Object.entries(views)) {
    if (!rule.groups) continue;
    for (const { path, label } of placements(rule.groups, [name])) {
      if (!labels.has(viewLabel(label))) {
        const where = path.map(segment).join('/');
        warnings.add('forma/view.json · ' + where + ' · No theory “' + label + '” in this project. Check forma areas.');
      }
    }
  }
  return [...warnings];
}

// Keep each interaction with its own endpoints. Taking a product of
// independent participant and interaction lists invents relationships.
function placementsBySystem({ participants, interactions }) {
  const parts = new Map(participants.map((p) => [p.id, p]));
  const paths = new Map();
  const attached = new Map();
  function path(key) {
    if (paths.has(key)) return paths.get(key);
    const names = [];
    let p = parts.get(key);
    while (p) {
      names.unshift(p.name);
      p = parts.get(p.within);
    }
    paths.set(key, names);
    return names;
  }
  const byTheory = new Map();
  const pair = (key, id, edge) => {
    if (!byTheory.has(key)) byTheory.set(key, []);
    byTheory.get(key).push({ participant: path(id), interaction: edge?.title });
    if (!attached.has(key)) attached.set(key, new Set());
    const included = attached.get(key);
    for (let p = parts.get(id); p && !included.has(p.id); p = parts.get(p.within)) included.add(p.id);
  };
  for (const e of interactions) for (const key of e.theories) {
    pair(key, e.from, e);
    pair(key, e.to, e);
  }
  const deepest = [...participants].sort((a, b) => path(b.id).length - path(a.id).length);
  for (const p of deepest) for (const key of p.theories) {
    if (!attached.get(key)?.has(p.id)) pair(key, p.id);
  }
  return byTheory;
}

export function branches(views, theories, system) {
  const places = placementsBySystem(system);
  const rows = [];
  const lookup = new Map(theories.map((t) => [theoryLabel(t.key), t.key]));
  function add(node, parent, sort) {
    const path = (parent ? parent + '/' : '') + segment(node.name);
    rows.push({ path, parent, name: node.name, theories: [...node.keys] });
    const children = [...node.children.values()];
    if (sort) children.sort((a, b) => compare(a.name, b.name));
    for (const next of children) add(next, path, sort);
  }
  for (const [name, rule] of Object.entries(views)) {
    const root = { name, children: new Map(), keys: new Set() };
    if (rule.groups) for (const { path, label } of placements(rule.groups)) {
      const key = lookup.get(viewLabel(label));
      if (key) assign(root, path, key);
    }
    for (const t of theories) {
      if (root.keys.has(t.key)) continue;
      // Omitted and newly added theories are visible in every view.
      if (rule.groups) assign(root, [other], t.key);
      else {
        const grouped = rule.by.includes('participant') || rule.by.includes('interaction');
        const options = grouped ? (places.get(t.key) ?? [{}]) : [{}];
        const hasEdge = options.some((p) => p.interaction);
        for (const location of options) {
          if (!location.interaction && hasEdge && rule.by.includes('interaction') && !rule.by.includes('participant')) continue;
          for (const stage of rule.by.includes('stage') ? t.stage : [undefined]) {
            const values = { topic: t.topic, area: t.area.split('/'), stage,
              participant: location.participant ?? 'No participant yet', interaction: location.interaction ?? 'No interaction yet' };
            assign(root, rule.by.flatMap((key) => values[key]), t.key);
          }
        }
      }
    }
    add(root, '', !!rule.by);
  }
  return rows;
}
