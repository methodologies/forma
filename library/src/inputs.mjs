// Resolve an experiment once for execution, the Explorer and change review.
import { basename, posix } from 'node:path';
import { assemble, experimentFile } from './layout.mjs';
import { definition, closure, object } from './definition.mjs';
import { applicationPath, attempt, bytes, id, inAnotherRoot, read, requireThat as check } from './project.mjs';
import { fingerprint, sha256, sortedBy } from './record/json.mjs';
import { entriesBehind, isReason, meaning } from './accounts/meaning.mjs';
import { interpret, system } from './system.mjs';
import { protocol } from './checks/evidence.mjs';
import { blank } from './checks/definitions.mjs';

export function loadTheory(theory) {
  if (!theory.parsed) {
    try {
      id(theory.name, 'theory name');
      theory.parsed = definition(assemble(theory.folder), theory.key);
    } catch (error) {
      throw new Error(`${theory.key}/${error.definitionFile ?? 'theory.json'} — ${error.message}`);
    }
  }
  return theory.parsed;
}

function resolveModel(project, theory, name) {
  if (!name.includes('#')) return [theory, name];
  const [key, model] = name.split('#');
  const other = project.theories.get(key);
  check(other, `Missing theory ${key} imported by ${theory.key}. Check the project boundary.`);
  return [other, model];
}

// A spec in one comparison and a model in another can share a file
// without sharing initial states, constants or actions. Surface that
// boundary for inspection. This never upgrades two answers into one.
export function refinementBoundary(project, theory, { against, spec }) {
  const [owner, model] = resolveModel(project, theory, against);
  const { models, data } = loadTheory(owner), { file } = models.get(model);
  // Two entries can describe one file. The file is what the two share.
  const next = data.experiments.filter((q) => models.get(q.model).file === file && q.refinement)
    .map(({ id, target }) => ({ id, target }));
  if (!next.length) return;
  const path = owner.key + '/' + file;
  const names = next.map(({ id, target }) => id + ' (' + target + ')').join(', ');
  const targets = next.every((q) => q.target !== spec) ? 'other targets' : 'model targets';
  return { theory: owner.key, path, next,
    message: `This comparison ends at ${spec}. Further comparisons start from ${targets} in the same file — ${names}. ` +
      'Nothing shows that they behave alike. Compare their initial states, actions and constants before you join the results.' };
}

// With a list in `lost`, an import that cannot be followed is left out and
// the reason goes there.
function modelPlan(project, theory, name, lost) {
  const busy = new Set();
  const sources = new Map();
  const names = new Set();
  function visit(place, local) {
    const ref = place.key + '#' + local;
    check(!busy.has(ref), `Model import cycle through ${ref}.`);
    if (sources.has(ref)) return;
    const { models, data } = loadTheory(place);
    const model = models.get(local);
    check(model, `Unknown model ${ref}.`);
    const { file } = model;
    check(!names.has(basename(file).toLowerCase()), `Two models supply ${file}. Give the imported files distinct basenames.`);
    names.add(basename(file).toLowerCase());
    const path = place.key + '/' + file;
    const about = model.about ?? data.about;
    sources.set(ref, { ...model, ...(about && { about: sortedBy(about) }), ref, path, theory: place.key });
    busy.add(ref);
    for (const imported of model.imports ?? []) attempt(lost, () => visit(...resolveModel(project, place, imported)));
    busy.delete(ref);
  }
  visit(theory, name);
  return [...sources.values()];
}

function bindingLines(source, term) {
  return source.split(/\r?\n/).flatMap((line, index) => line.includes(term) ? [index + 1] : []);
}

/** Every model that a theory declares, with what is wrong with it. */
export function modelInventory(project, theory) {
  const { data } = loadTheory(theory);
  return data.models.map((m) => {
    const lost = [], [model, ...imports] = modelPlan(project, theory, m.id, lost);
    system(project).resolve(m.about, undefined, lost);
    const source = attempt(lost, () => read(theory.folder, model.file, 4 * 1024 * 1024));
    // A misspelt role is lost whether or not an experiment starts here.
    if (source !== undefined) attempt(lost, () => namesVariants({ ...model, source }, m));
    return { model: { ...model, ...(source !== undefined && { source }), sources: imports.map(({ ref }) => ref) }, lost };
  });
}

function vocabularyFile(theory) {
  return theory.key + '/vocabulary.json';
}

function experimentInputs(theory, q, declare) {
  const definition = theory.key + '/' + experimentFile(q);
  const at = (name, field) => declare(applicationPath(theory.area, name), definition, q.id, field);
  const files = new Set((q.watch ?? []).map((name) => at(name, 'watch')));
  const recorder = q.recorder && at(q.recorder.entry, 'recorder.entry');
  if (recorder) files.add(recorder);
  const driver = q.driver && at(q.driver, 'driver');
  const trace = q.trace && declare(theory.key + '/' + q.trace, definition, q.id, 'trace');
  return { files, recorder, driver, trace };
}

function subjectInputs(theory, subject, declare) {
  return (subject.watch ?? []).map((name) =>
    declare(applicationPath(theory.area, name), vocabularyFile(theory), subject.id, 'watch'));
}

// A declaration exists before its first consumer. It is still editable
// when a missing import prevents a complete plan for that consumer.
export function localInputs(theory, declare) {
  const { data } = loadTheory(theory);
  for (const m of data.models) declare(theory.key + '/' + m.file, theory.key + '/theory.json', m.id, 'file');
  for (const s of data.subjects) subjectInputs(theory, s, declare);
  for (const q of data.experiments) experimentInputs(theory, q, declare);
}

// Resolve declarations before opening inputs. A missing file is often
// exactly the one whose consumers the author needs to find. A run needs
// every part. A reader passes a list in `lost`, gets the reasons there and
// keeps everything that can still be followed.
export function declared(project, theory, q, lost) {
  const { models, structure } = interpret(project, modelPlan(project, theory, q.model, lost), q, lost);
  const subjects = [];
  const local = loadTheory(theory);
  // Keep editable locations beside resolved paths. They guide repairs
  // but never form part of a saved answer or an execution fingerprint.
  const declarations = new Map();
  function declare(path, file, id, field) {
    attempt(lost, () => check(!inAnotherRoot(project, path), `${path} crosses into a separate Forma project.`));
    if (!declarations.has(path)) declarations.set(path, []);
    declarations.get(path).push({ file, id, field });
    return path;
  }
  const { files, recorder, driver, trace } = experimentInputs(theory, q, declare);
  const own = (names, type) => (names ?? []).filter((name) => !name.includes('/')).map((name) => type + ':' + name);
  const shared = (names) => (names ?? []).filter((name) => name.includes('/'));
  // An author names a term in a list, or binds it to a line of the model.
  const listed = [...own(q.examines, 'property'), ...own(q.assumes, 'assumption')];
  const bound = [...local.subjects.values()].filter((s) => s.bindings?.some((b) => b.experiments.includes(q.id))).map((s) => s.id);
  const named = (type) => new Set([...listed, ...bound].filter((name) => name.startsWith(type)));
  const tested = named('property:'), granted = named('assumption:');
  const fault = q.control?.kind === 'fault' || models[0].represents === 'fault';
  // A tested property brings the reasons it rests on. An assumed one counts
  // for its statement alone, and a fault takes a reason away on purpose.
  function terms(place, roots) {
    const follow = (name, other) => !name.startsWith('property:') || !isReason(other) ||
      (!fault && place === theory && tested.has(name));
    return closure(loadTheory(place).subjects, roots, follow);
  }
  const needs = new Map([[theory.key, new Set([...(q.uses ?? []), ...listed, ...bound])]]);
  // What a model takes for granted travels with it into every experiment.
  const builtIn = [];
  for (const m of models) {
    declare(m.path, m.theory + '/theory.json', m.id, 'file');
    if (!needs.has(m.theory)) needs.set(m.theory, new Set());
    const names = [...(m.uses ?? []), ...own(m.assumes, 'assumption')];
    for (const name of names) needs.get(m.theory).add(name);
    builtIn.push(...shared(m.assumes), ...entriesBehind(terms(project.theories.get(m.theory), names)));
  }
  for (const [key, roots] of needs) {
    const place = project.theories.get(key);
    const vocabulary = vocabularyFile(place);
    for (const s of terms(place, roots)) {
      for (const path of subjectInputs(place, s, declare)) files.add(path);
      const bindings = (s.bindings ?? []).filter((b) => place === theory && b.experiments.includes(q.id));
      for (const b of bindings) {
        const model = models.find((m) => m.file === b.file);
        if (model) declare(model.path, vocabulary, s.id, 'bindings[].file');
      }
      subjects.push({ ...s, theory: key, bindings });
    }
  }
  const inventory = system(project);
  const behind = (names) => entriesBehind(subjects.filter((s) => s.theory === theory.key && names.has(s.id)));
  const examines = [...shared(q.examines), ...behind(tested)];
  const assumes = [...shared(q.assumes), ...behind(granted)];
  const both = examines.find((ref) => assumes.includes(ref));
  attempt(lost, () => check(!both, `${q.id} cannot examine and assume ${both}. Choose one.`));
  // A model cannot be evidence for something built into it. A program can
  // still disagree with that model, so an observation may examine it.
  const circular = examines.find((ref) => builtIn.includes(ref));
  attempt(lost, () => check(!circular || ['trace', 'test'].includes(q.operation),
    `${q.id} examines ${circular}, which its own model takes for granted. Use a model without it or observe the software.`));
  const account = meaning(inventory, { examines, assumes: [...assumes, ...builtIn] }, subjects, fault, lost);
  const parts = account.parts.size ? inventory.resolve([...structure.map((p) => p.id), ...account.parts], undefined, lost) : structure;
  return { models, structure: parts, account, subjects, watched: sortedBy(files), recorder, driver, trace, declarations };
}

function openInput(plan, path, open) {
  try { return open(); }
  catch (error) {
    const locations = plan.declarations.get(path).map(({ file, id, field }) => file + ' · ' + id + ' · ' + field);
    throw new Error(error.message + ' Declared in ' + [...new Set(locations)].join(', ') + '.');
  }
}

// Another source is tried to see what happens without a line. It owes
// nothing to the words that were bound to it.
function locateBindings(theory, models, subject, experiment, alternate) {
  return subject.bindings.flatMap(({ file, term }) => {
    const model = models.find((m) => m.file === file);
    const location = `See ${subject.id} in ${vocabularyFile(theory)}.`;
    check(model, `${experiment.id} does not use ${file} bound by ${subject.id}. ${location}`);
    const lines = bindingLines(model.source, term);
    if (!lines.length && alternate && model === models[0]) return [];
    check(lines.length, `Lost binding for ${subject.id}. Cannot find “${term}” in ${file}. ${location}`);
    return [{ file, term, lines }];
  });
}

// Spock would report a missing target only on a run, and nobody would ever
// report the role that a declaration gives to one. A model inside a comment
// is gone.
const targetsIn = ({ source }) => new Set(Array.from(blank(source).matchAll(/\bmodel\s+(\w+)/g), ([, name]) => name));
function namesVariants(model, { id, variants = {} }, targets = targetsIn(model)) {
  const missing = Object.keys(variants).find((name) => !targets.has(name));
  check(!missing, `No model ${missing} in ${model.path}, named in the variants of ${id}.`);
}

export function prepare(project, theory, name, variation = {}) {
  const original = loadTheory(theory).experiments.get(name);
  check(original, `${theory.key} has no experiment “${name}”.`);
  const experiment = { ...original };
  if (variation.target) {
    check(/^[a-zA-Z_]\w*$/.test(variation.target), 'Give a Spock target name.');
    experiment.target = variation.target;
  }
  const plan = declared(project, theory, experiment);
  const text = (path, limit) => openInput(plan, path, () => read(project.root, path, limit));
  const models = plan.models.map((m, i) => ({ ...m,
    source: !i && variation.source !== undefined ? variation.source : text(m.path, 4 * 1024 * 1024) }));
  const targets = targetsIn(models[0]);
  check(targets.has(experiment.target), `No model ${experiment.target} in ${models[0].path}, the target of ${name}.`);
  // Another source brings targets of its own. It owes nothing to the roles.
  if (variation.source === undefined) namesVariants(models[0], loadTheory(theory).models.get(experiment.model), targets);
  const hashed = (path) => ({ path, hash: sha256(openInput(plan, path, () => bytes(project.root, path))) });
  const input = {
    experiment, models,
    ...(plan.structure.length && { structure: plan.structure }),
    ...(plan.account.records.length && { account: plan.account.records }),
    subjects: plan.subjects.map((s) => ({ ...s, bindings: locateBindings(theory, models, s, experiment, variation.source !== undefined) })),
    watched: plan.watched.map(hashed),
    ...(variation.source !== undefined && { alternate: true }),
  };
  if (experiment.operation === 'refine') {
    const { against, spec, via } = experiment.refinement;
    const [other, model] = resolveModel(project, theory, against);
    const { file } = loadTheory(other).models.get(model);
    input.mapping = `refines ${basename(file, '.spock')}::${spec} via ${via}`;
  } else if (experiment.operation === 'trace') {
    input.trace = { path: plan.trace, source: text(plan.trace, 8 * 1024 * 1024) };
  } else if (experiment.operation === 'test') {
    input.driver = hashed(plan.driver);
  }
  return input;
}

// Short fingerprints also make it possible to explain what changed without
// copying the full sources into each finding and Intent link.
export function basis(input, recorded) {
  const { models, subjects, watched, trace, driver, mapping } = input;
  const q = input.experiment;
  const run = {
    ...(recorded ?? protocol(q.operation)), operation: q.operation, target: q.target, entry: models[0].file,
    sources: sortedBy(models.map(({ file, source }) => ({ file, hash: sha256(source) })), (m) => m.file),
    mapping, test: q.test, observes: q.observes, trace: trace && sha256(trace.source),
    driver, implementation: driver && watched,
  };
  const meaning = {
    experiment: fingerprint(q),
    ...(input.account?.length && { account: input.account.map((v) => ({ ref: v.kind + ' ' + v.ref, hash: fingerprint(v) })) }),
    ...(input.structure?.length && { structure: input.structure.map((p) => ({ ref: p.id, hash: fingerprint(p) })) }),
    models: models.map(({ source, ...m }) => ({ ref: m.ref, hash: fingerprint(m) })),
    subjects: subjects.map((s) => ({ ref: s.theory + '#' + s.id, hash: fingerprint(s) })),
    watched,
  };
  const execution = fingerprint(run);
  return { execution, interpretation: fingerprint({ execution, ...meaning }), run, meaning };
}

// A saved basis includes the full location for inspection. If a
// component has moved, compare the current bytes under the old local
// address as well. Never fetch an input using a historical path.
function areaOf(key) {
  const parent = posix.dirname(key);
  return posix.basename(parent) === 'theories' ? posix.dirname(parent) : parent;
}

function asLocated(input, key, recorded) {
  const here = input.models[0].theory;
  if (!key || posix.basename(key) !== posix.basename(here) ||
      input.models.some((m) => m.theory === key)) return;
  const models = input.models.map((m) => m.theory !== here ? m : {
    ...m, theory: key, path: key + '/' + m.file, ref: key + '#' + m.id,
  });
  const subjects = input.subjects.map((s) => s.theory !== here ? s : { ...s, theory: key });
  const files = new Map(input.watched.map((w) => [w.path, w.hash]));
  const old = new Map(), names = new Map();
  function watch(owner, name) {
    const actual = applicationPath(areaOf(owner), name);
    const hash = files.get(actual);
    const path = applicationPath(areaOf(owner === here ? key : owner), name);
    old.set(path, { path, hash });
    names.set(path, actual);
  }
  const q = input.experiment;
  for (const name of q.watch ?? []) watch(here, name);
  if (q.recorder) watch(here, q.recorder.entry);
  for (const s of input.subjects) for (const name of s.watch ?? []) watch(s.theory, name);
  // Two references which used to coincide now select different files,
  // or the reverse. Do not infer a harmless move in either case.
  if (files.size !== old.size || new Set(names.values()).size !== files.size) return;
  const driver = input.driver && { ...input.driver, path: applicationPath(areaOf(key), q.driver) };
  for (const { theory, id } of [...models, ...subjects]) {
    if (theory === key) names.set(key + '#' + id, here + '#' + id);
  }
  const previous = { ...input, models, subjects, driver, watched: sortedBy(old.values(), (w) => w.path) };
  return { ...basis(previous, recorded), names };
}

// Only drive executions include the owner's paths. For a historical
// pair keep the recorded protocol on both sides of a possible move.
export function sameExecution(earlier, later) {
  if (earlier.basis.execution === later.basis.execution) return true;
  if (!earlier.input.driver || !later.input.driver) return false;
  const owner = earlier.input.models[0].theory;
  return asLocated(later.input, owner, later.basis.run)?.execution === earlier.basis.execution;
}

export function comparison(input) {
  const current = basis(input);
  const known = new Map([[input.models[0].theory, current]]);
  function at(prior) {
    const key = prior.meaning.models[0]?.ref.split('#')[0];
    if (!known.has(key)) known.set(key, asLocated(input, key) ?? current);
    return known.get(key);
  }
  return { current, at };
}

// Every declared field under its own name, with the parts of a mapping, a
// control or a recorder beside each other.
export const fieldsOf = (declaration) => Object.entries(declaration).flatMap(([field, value]) => object(value)
  ? Object.entries(value).map(([part, inner]) => [field + '.' + part, inner]) : [[field, value]]);

// A basis holds one fingerprint for a whole declaration. Where the
// declaration is at hand, or is going to be out of reach, one for each field
// can say which of them has changed.
export const withFields = (basis, { id: _, ...q }) => ({ ...basis,
  fields: Object.fromEntries(sortedBy(fieldsOf(q), ([field]) => field).map(([field, value]) => [field, fingerprint(value)])) });
export const answered = ({ basis, input }) => withFields(basis, input.experiment);

const changed = (a, b) => fingerprint([a]) !== fingerprint([b]);
function diffEntries(before, after, key, label, names) {
  const a = new Map(before.map((v) => [v[key], v.hash]));
  const b = new Map(after.map((v) => [v[key], v.hash]));
  return sortedBy(new Set([...a.keys(), ...b.keys()])).filter((k) => a.get(k) !== b.get(k))
    .map((k) => label + ' ' + (names?.get(k) ?? k));
}

const edited = 'experiment · ', order = 'dependency order';
function changedParts(before, after) {
  if (!before || !after) return ['Missing experiment or basis'];
  const changes = [], { fields: was } = before, { fields: is } = after;
  const labels = { spock: 'Spock version', protocol: 'execution protocol', solver: 'solver', operation: 'operation', target: 'Spock target', entry: 'entry file',
    mapping: 'refinement mapping', test: 'test selection', observes: 'observed fields', trace: 'observation', driver: 'driver' };
  for (const [key, label] of Object.entries(labels)) {
    if (changed(before.run[key], after.run[key])) changes.push(label);
  }
  changes.push(...diffEntries(before.run.sources, after.run.sources, 'file', 'source'));
  if (before.meaning.experiment !== after.meaning.experiment) {
    // The word alone would send a reader to compare two files.
    const names = was && is ? sortedBy(new Set([...Object.keys(was), ...Object.keys(is)])).filter((name) => was[name] !== is[name]) : [];
    changes.push(...(names.length ? names.map((name) => edited + name) : ['experiment']));
  }
  changes.push(...diffEntries(before.meaning.structure ?? [], after.meaning.structure ?? [], 'ref', 'system'));
  changes.push(...diffEntries(before.meaning.account ?? [], after.meaning.account ?? [], 'ref', 'component'));
  for (const [key, ref, label] of [['models', 'ref', 'model'], ['subjects', 'ref', 'subject'], ['watched', 'path', 'watched file']]) {
    changes.push(...diffEntries(before.meaning[key], after.meaning[key], ref, label, after.names));
  }
  if (!changes.length && before.interpretation !== after.interpretation) changes.push(order);
  return changes;
}

// The edited fields of one declaration are one reason to read it again.
function together(parts) {
  const fields = parts.filter((name) => name.startsWith(edited)), [first] = fields;
  return parts.flatMap((name) => !fields.includes(name) ? [name] :
    name === first ? [edited + fields.map((v) => v.slice(edited.length)).join(', ')] : []);
}

/** What differs between two bases of one experiment. */
export const differences = (before, after) => together(changedParts(before, after));

/** What nobody has judged. A part that went back to the version of the run
 * asks for nothing, although it differs from the version that was reviewed. */
export function unjudged([reviewed, now], [run, then]) {
  const open = new Set(changedParts(run, then));
  return together(changedParts(reviewed, now).filter((name) => open.has(name) || name === order));
}
