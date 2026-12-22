// The folders give an experiment an address and a role. They are the index.
// The same native source may contain several competing targets.
import { join } from 'node:path';
import { attempt, id, inside, entries, read, requireThat as check, stat } from './project.mjs';
import { uniqueJSON } from './checks/json.mjs';

export const FORMAT = 4;
export const roles = { specifications: 'specification', designs: 'design', implementations: 'implementation' };
export const groups = { analysis: ['check', 'prove'], refinements: ['refine'], conformance: ['trace', 'test'] };

export function section(operation) {
  return Object.keys(groups).find((name) => groups[name].includes(operation));
}

export function experimentFile(q) {
  return section(q.operation) + '/' + q.id + '.json';
}

export function roleOf(file) {
  return roles[file.split('/')[0]];
}

// Keep the source of a diagnostic through assembly and validation.
export function inDefinition(file, readEntry) {
  try { return readEntry(); }
  catch (error) { throw Object.assign(new Error(error.message, { cause: error }), { definitionFile: file }); }
}

// An experiment in the wrong folder would be lost without a word, among the
// models as well. What else a team keeps beside a theory is its own affair.
const known = new Set([...Object.keys(groups), 'runs', 'contrasts', 'reviews', 'findings', 'links', 'theory.json', 'vocabulary.json']);
export function strays(folder) {
  const others = entries(folder).filter((entry) => !known.has(entry.name) && !entry.name.startsWith('.'));
  // A folder nobody may open keeps its files to itself.
  const files = others.flatMap((entry) => !entry.isDirectory() ? [entry.name] :
    attempt([], () => entries(join(folder, entry.name)), []).map((file) => entry.name + '/' + file.name));
  return files.filter((file) => {
    if (!file.endsWith('.json')) return false;
    try {
      const doc = uniqueJSON(read(folder, file, 4 * 1024 * 1024));
      return ['statement', 'operation', 'target'].every((field) => typeof doc?.[field] === 'string');
    } catch { return false; }
  });
}

export function assemble(folder) {
  const load = (file) => inDefinition(file, () => uniqueJSON(read(folder, file, 4 * 1024 * 1024)));
  const doc = load('theory.json');
  check(doc?.format === FORMAT, `Use format ${FORMAT} in theory.json.`);
  const found = (path) => stat(inside(folder, path));
  const experiments = [];
  for (const [dir, operations] of Object.entries(groups)) {
    const info = found(dir);
    if (!info) continue;
    check(info.isDirectory(), dir + ' must be a folder.');
    for (const file of entries(inside(folder, dir))) {
      if (file.name.startsWith('.')) continue;
      const path = dir + '/' + file.name;
      check(file.isFile(), path + ' must be a regular file.');
      if (!file.name.endsWith('.json')) {
        check(!/\.json$/i.test(file.name), path + ' needs a lower-case .json extension.');
        continue;
      }
      const name = id(file.name.slice(0, -5), 'experiment filename');
      const experiment = load(path);
      check(experiment && operations.includes(experiment.operation), path + ' requires ' + operations.join(' or ') + '.');
      check(!('id' in experiment) || experiment.id === name, path + ' must agree with its experiment ID.');
      const twin = experiments.find((q) => q.id === name);
      inDefinition(path, () => check(!twin, twin && experimentFile(twin) + ' has the same ID. Give one of the two another name.'));
      experiments.push({ id: name, ...experiment });
    }
  }
  const words = 'vocabulary.json';
  for (const key of ['subjects', 'transitions', 'experiments']) {
    check(!(key in doc), 'Move ' + key + ' out of theory.json. Use ' +
      (key === 'experiments' ? 'analysis/, refinements/ or conformance/.' : words + '.'));
  }
  const terms = found(words) ? load(words) : {};
  inDefinition(words, () => {
    check(terms && typeof terms === 'object' && !Array.isArray(terms) &&
      Object.keys(terms).every((k) => ['subjects', 'transitions'].includes(k)),
    'The vocabulary may contain subjects and transitions.');
  });
  // Keep the main experiment next to its witness and its deliberate fault.
  const order = (q) => q.control?.kind === 'witness' ? 0 : 1;
  const controls = new Map();
  for (const q of experiments) {
    if (!q.control) continue;
    if (!controls.has(q.control.for)) controls.set(q.control.for, []);
    controls.get(q.control.for).push(q);
  }
  const grouped = experiments.filter((q) => !q.control).flatMap((q) => [
    q, ...(controls.get(q.id) ?? []).sort((a, b) => order(a) - order(b)),
  ]);
  // Keep malformed and orphaned controls for validation.
  return { ...doc, ...terms, experiments: grouped.length === experiments.length ? grouped : experiments };
}
