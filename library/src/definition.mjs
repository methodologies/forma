// The editable surface. See spec/checks.md. Refuse unknown keys so an
// accidental misspelling cannot silently switch off an assumption or observation.
import { hasText, heading } from './view-rules.mjs';
import { experimentFile, FORMAT, inDefinition, roles } from './layout.mjs';
import { applicationFile, entryID, id, requireThat as check, safeName } from './project.mjs';

export const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
export function prose(value, where) {
  check(hasText(value) && !value.includes('\0'), `${where} needs text.`);
  return value;
}

export function keys(value, fields, where) {
  check(object(value), `${where} must be an object.`);
  for (const k of Object.keys(value)) check(fields.includes(k), `Unknown field ${where}.${k}.`);
}

export function list(values, where, nonempty = false) {
  check(Array.isArray(values) && (!nonempty || values.length), `${where} needs ${nonempty ? 'a nonempty' : 'an'} array.`);
  return values;
}

export function terms(values, where, nonempty = false) {
  list(values, where, nonempty).forEach((s) => prose(s, where));
  check(new Set(values).size === values.length, `Duplicate value in ${where}.`);
  return values;
}

function references(values, allowed, where, required = false) {
  for (const key of terms(values, where, required)) check(allowed.has(key), `Unknown ${where} “${key}”.`);
}

const typed = /^(entity|state|action|model|assumption|property):[a-z][a-z0-9-]{0,63}$/;
export function indexed(items, where, example) {
  const map = new Map();
  for (const item of list(items, where)) {
    const name = entryID(item, where);
    if (example) check(typeof name === 'string' && typed.test(name), `Invalid subject ID “${name}”. Use a typed name such as ${example}.`);
    else id(name, where + ' ID');
    check(!map.has(name), `Duplicate ID “${name}” in ${where}.`);
    map.set(name, item);
  }
  return map;
}

function filename(name, suffix, where) {
  const folders = suffix === '.spock' ? Object.keys(roles) : ['conformance'];
  const [folder, base, ...extra] = safeName(prose(name, where)).split('/');
  check(folders.includes(folder) && base && !extra.length && /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(base) && base.endsWith(suffix),
    `Use a ${suffix} file in ${folders.join(' or ')}. Found “${name}”.`);
}

function symbol(value, where, qualified = false) {
  const pattern = qualified ? /^[a-zA-Z_]\w*(?:::[a-zA-Z_]\w*)*$/ : /^[a-zA-Z_]\w*$/;
  check(pattern.test(prose(value, where)), `Invalid Spock name “${value}” in ${where}.`);
}

function paths(item, required = false) {
  terms(item.watch === undefined ? [] : item.watch, item.id + '.watch', required).forEach(applicationFile);
}

export const defaults = { check: 'no-counterexample', prove: 'proved', refine: 'no-counterexample', trace: 'matches', test: 'matches' };
const common = ['id', 'statement', 'operation', 'model', 'target', 'scope', 'limits', 'examines', 'assumes', 'uses', 'watch', 'expect'];
const specific = {
  check: ['control'], prove: [], refine: ['refinement'], trace: ['trace', 'observes', 'recorder', 'program'], test: ['test', 'driver', 'observes', 'program'],
};

/** Whether a saved answer was declared in today's form. An earlier release
 * could take something for granted in a field or a term that has gone. */
export const inForm = ({ experiment: q, subjects = [] }) =>
  Object.keys(q).every((key) => common.includes(key) || specific[q.operation].includes(key)) && subjects.every((s) => typed.test(s.id));

function experiment(q, experiments, models, subjects) {
  const { id: name, operation, control, refinement } = q;
  keys(q, [...common, ...specific[operation]], name);
  named(q, 'examines', 'property', subjects, name);
  named(q, 'assumes', 'assumption', subjects, name);
  for (const key of ['statement', 'scope']) prose(q[key], name + '.' + key);
  check(models.has(prose(q.model, name + '.model')), `Unknown model “${q.model}” for ${name}.`);
  symbol(q.target, name + '.target');
  terms(q.limits, name + '.limits', true);
  used(q, subjects, name);
  paths(q, operation === 'test');
  if ('expect' in q) {
    const allowed = { check: ['no-counterexample', 'witness', 'counterexample'], prove: ['proved'],
      refine: ['no-counterexample', 'counterexample'], trace: ['matches', 'diverges', 'counterexample'], test: ['matches', 'diverges'] };
    check(allowed[operation].includes(q.expect), `${name}.expect must be ${allowed[operation].join(' or ')}.`);
  }
  if ('control' in q) {
    keys(control, ['for', 'kind', 'name'], name + '.control');
    const main = experiments.get(control.for);
    check(main && main !== q && !('control' in main), `${name}.control.for must name an ordinary experiment.`);
    check(['witness', 'fault'].includes(control.kind) && !('expect' in q), `A control needs a witness or fault and has its own expectation.`);
    prose(control.name, name + '.control.name');
  }
  if (operation === 'refine') {
    keys(refinement, ['against', 'spec', 'via', 'preserves', 'hides'], name + '.refinement');
    check(models.get(q.model).imports?.includes(refinement.against), `${name}.refinement.against must name a direct import.`);
    symbol(refinement.spec, name + '.refinement.spec');
    symbol(refinement.via, name + '.refinement.via', true);
    for (const key of ['preserves', 'hides']) prose(refinement[key], name + '.refinement.' + key);
  }
  if (operation === 'trace' || operation === 'test') {
    if ('program' in q) id(q.program, name + '.program');
    terms(q.observes, name + '.observes', true).forEach((s) => symbol(s, name + '.observes'));
    if (operation === 'trace') {
      filename(q.trace, '.ndjson', name + '.trace');
      if ('recorder' in q) {
        keys(q.recorder, ['runtime', 'entry', 'args'], name + '.recorder');
        const { runtime, entry, args = [] } = q.recorder;
        check(['node', 'exec'].includes(runtime), 'Use node or exec for the recorder.');
        applicationFile(prose(entry, name + '.recorder.entry'));
        // Passed on exactly as written, so an empty argument is one too.
        list(args, name + '.recorder.args').forEach((arg) => check(typeof arg === 'string' && arg.isWellFormed() && !arg.includes('\0'),
          name + '.recorder.args needs a list of strings.'));
      }
    } else {
      symbol(q.test, name + '.test');
      applicationFile(prose(q.driver, name + '.driver'));
    }
  }
}

export function closure(subjects, roots, follow = () => true) {
  const ordered = new Map();
  const busy = new Set();
  function visit(key) {
    if (ordered.has(key)) return;
    check(!busy.has(key), `Subject dependency cycle through ${key}.`);
    busy.add(key);
    const item = subjects.get(key);
    for (const other of item.dependsOn ?? []) if (follow(key, other)) visit(other);
    busy.delete(key);
    ordered.set(key, item);
  }
  for (const root of roots) visit(root);
  return [...ordered.values()];
}

export function componentEntry(ref, where) {
  const [component, entry, extra] = prose(ref, where).split('/');
  check(entry && extra === undefined, 'Use COMPONENT/ID in ' + where + '.');
  id(component, 'component');
  id(entry, 'component entry');
}

// A bare name is this theory's own. COMPONENT/ID names an entry of a
// component. The list gives its part in the experiment, never its folder.
function named(item, field, type, subjects, name) {
  if (!(field in item)) return;
  const where = name + '.' + field;
  for (const ref of terms(item[field], where, true)) {
    if (ref.includes('/')) { componentEntry(ref, where); continue; }
    const [kind, bare] = ref.split(':');
    check(bare === undefined, `Unknown name “${ref}” in ${where}. ` + (kind === type ? `Write ${bare}, without the type.` : `Use the bare name of a local ${type}, or COMPONENT/ID.`));
    check(subjects.has(type + ':' + ref),
      `Unknown name “${ref}” in ${where}. Declare ${type}:${ref} in vocabulary.json or use COMPONENT/ID.`);
  }
}

// The two lists above give properties and assumptions a part to play.
// A second route through uses would leave that part unstated.
function used(item, subjects, name) {
  if (!('uses' in item)) return;
  references(item.uses, subjects, name + ' subject');
  for (const ref of item.uses) {
    const [type, term] = ref.split(':');
    check(type !== 'assumption', `Name “${term}” in ${name}.assumes.`);
    check(type !== 'property', `Name “${term}” in the examines list of an experiment.`);
  }
}

function scope(item, name) {
  if ('about' in item) for (const ref of terms(item.about, name + '.about', true)) id(ref, name + '.about');
}

function represents(value, name) {
  check(['existing', 'proposal', 'prototype', 'alternative', 'fault'].includes(value),
    name + ' must be existing, proposal, prototype, alternative or fault.');
}

export function definition(doc, own) {
  keys(doc, ['format', 'title', 'context', 'topic', 'about', 'examines', 'models', 'subjects', 'transitions', 'experiments'], 'theory');
  check(doc.format === FORMAT, `Use format ${FORMAT} in theory.json.`);
  if ('context' in doc) prose(doc.context, 'context');
  heading(doc.title, 'title');
  scope(doc, 'theory');
  if ('examines' in doc) for (const ref of terms(doc.examines, 'theory.examines', true)) componentEntry(ref, 'theory.examines');
  if ('topic' in doc) heading(doc.topic, 'topic');
  const data = { models: [], subjects: [], transitions: [], experiments: [], ...doc };
  const models = indexed(data.models, 'models');
  const experiments = indexed(data.experiments, 'experiments');
  const subjects = inDefinition('vocabulary.json', () => vocabulary(data, experiments));
  for (const m of models.values()) {
    keys(m, ['id', 'file', 'meaning', 'imports', 'assumes', 'uses', 'about', 'represents', 'variants'], m.id);
    scope(m, m.id);
    if ('represents' in m) represents(m.represents, m.id + '.represents');
    if ('variants' in m) {
      check(object(m.variants), m.id + '.variants must map Spock target names to interpretations.');
      for (const [target, value] of Object.entries(m.variants)) {
        symbol(target, m.id + '.variants');
        represents(value, m.id + '.variants.' + target);
      }
    }
    filename(m.file, '.spock', m.id + '.file');
    prose(m.meaning, m.id + '.meaning');
    named(m, 'assumes', 'assumption', subjects, m.id);
    used(m, subjects, m.id);
    if ('imports' in m) {
      for (const ref of terms(m.imports, m.id + '.imports')) {
        if (!ref.includes('#')) check(models.has(ref), `Unknown model “${ref}” imported by ${m.id}.`);
        else {
          const [key, model, extra] = ref.split('#');
          check(extra === undefined && /(^|\/)forma\/(theories\/)?[^/]+$/.test(safeName(key)), `Use a full theory path in “${ref}”.`);
          id(model, 'imported model ID');
          // One model under two names would count as two imports.
          check(key !== own, `Write ${model} in ${m.id}.imports for a model of this theory.`);
        }
      }
    }
  }
  for (const q of experiments.values()) {
    inDefinition(experimentFile(q), () => experiment(q, experiments, models, subjects));
  }
  return { data, models, subjects, experiments };
}

function vocabulary(data, experiments) {
  const subjects = indexed(data.subjects, 'subjects', 'assumption:retention');
  for (const s of subjects.values()) {
    check(!Object.hasOwn(s, 'title'), `Remove ${s.id}.title and keep its meaning. Only a component term can have a title.`);
    keys(s, ['id', 'meaning', 'failsWhen', 'dependsOn', 'bindings', 'watch', 'refersTo'], s.id);
    if ('refersTo' in s) {
      const kind = s.id.split(':')[0];
      if (['property', 'assumption'].includes(kind)) componentEntry(s.refersTo, s.id + '.refersTo');
      else {
        const [part, ref, extra] = prose(s.refersTo, s.id + '.refersTo').split('/');
        id(part, 'component');
        check(ref && extra === undefined, 'Use COMPONENT/TYPE:ID in ' + s.id + '.refersTo.');
        check(['state', 'action', 'entity'].includes(kind) && ref.startsWith(kind + ':'),
          s.id + ' must refer to a component term of the same kind.');
        id(ref.slice(kind.length + 1), 'component term');
      }
    }
    prose(s.meaning, s.id + '.meaning');
    if ('failsWhen' in s) prose(s.failsWhen, s.id + '.failsWhen');
    if ('dependsOn' in s) references(s.dependsOn, subjects, s.id + ' dependency');
    if ('bindings' in s) {
      for (const b of list(s.bindings, s.id + '.bindings')) {
        keys(b, ['file', 'term', 'experiments'], s.id + ' binding');
        filename(b.file, '.spock', s.id + ' binding file');
        check(!/[\r\n]/.test(prose(b.term, s.id + ' term')), `${s.id} needs a single-line binding term.`);
        references(b.experiments, experiments, s.id + ' binding experiment', true);
      }
    }
    paths(s);
  }
  closure(subjects, subjects.keys());
  for (const t of list(data.transitions, 'transitions')) {
    keys(t, ['from', 'to', 'action', 'when'], 'transition');
    for (const key of ['from', 'to', 'action']) {
      check(subjects.has(t[key]) && t[key].startsWith(key === 'action' ? 'action:' : 'state:'),
        `Expected a local ${key === 'action' ? 'action' : 'state'} subject at transition.${key}.`);
    }
    if ('when' in t) prose(t.when, 'transition.when');
  }
  return subjects;
}
