// One folder per component, beside its structural declaration. A broken
// property cannot hide a neighbouring behaviour or its independent work.
import { closure, componentEntry, indexed, keys, list, prose, terms } from '../definition.mjs';
import { uniqueJSON } from '../checks/json.mjs';
import { entries, id, inside, read, requireThat as check, stat } from '../project.mjs';
import { heading } from '../view-rules.mjs';
import { intentReferences } from './context.mjs';
import { addressOf, findEntry, folders } from './meaning.mjs';

const exists = (project, path) => stat(inside(project.root, path));
const document = (project, path) => uniqueJSON(read(project.root, path, 1024 * 1024));

function directory(project, path) {
  const found = exists(project, path);
  if (!found) return [];
  check(found.isDirectory(), path + ' must be a folder.');
  return entries(inside(project.root, path), path).filter((f) => !f.name.startsWith('.'));
}

function selected(value, field, accept, required = false) {
  const names = terms(value === undefined ? [] : value, field, required);
  for (const name of names) check(accept(name), 'Unknown ' + field + ' entry “' + name + '”.');
  return names;
}

function vocabulary(data) {
  keys(data, ['subjects'], 'vocabulary');
  const subjects = indexed(data.subjects, 'subjects', 'state:due');
  for (const term of subjects.values()) {
    keys(term, ['id', 'title', 'meaning', 'dependsOn'], term.id);
    check(/^(state|action|entity):/.test(term.id), 'Use a state, action or entity in a component vocabulary. ' +
      'Properties and assumptions have folders of their own.');
    if ('title' in term) heading(term.title, term.id + '.title');
    prose(term.meaning, term.id + '.meaning');
    selected(term.dependsOn, term.id + '.dependsOn', (key) => subjects.has(key));
  }
  closure(subjects, subjects.keys());
  return subjects;
}

function participation(doc, parts) {
  selected(doc.participants, 'participants', (key) => parts.get(key)?.kind);
  selected(doc.interactions, 'interactions', (key) => parts.has(key) && !parts.get(key).kind);
}

function behaviour(doc, { parts, subjects }) {
  prose(doc.description, 'description');
  participation(doc, parts);
  if (!('transitions' in doc)) return;
  for (const t of list(doc.transitions, 'transitions', true)) {
    keys(t, ['from', 'action', 'to', 'when', 'effect'], 'transition');
    for (const field of ['from', 'action', 'to']) {
      const type = field === 'action' ? 'action:' : 'state:';
      check(subjects.has(t[field]) && t[field].startsWith(type),
        'Use a local ' + type + ' term for transition.' + field + '.');
    }
    if ('when' in t) prose(t.when, 'transition.when');
    if ('effect' in t) prose(t.effect, 'transition.effect');
  }
}

function property(doc, { account, component }) {
  prose(doc.statement, 'statement');
  selected(doc.behaviours, 'behaviours', (key) => account.behaviours.some((b) => b.id === key), true);
  if ('rationale' in doc) prose(doc.rationale, 'rationale');
  if ('assumes' in doc) for (const name of terms(doc.assumes, 'assumes', true)) {
    componentEntry(addressOf(component, name), 'assumes');
    // Two spellings of one address would count as two reasons.
    check(!name.startsWith(component + '/'), 'Write ' + name.split('/')[1] + ' for an entry of ' + component + ' itself.');
  }
  if (!('origin' in doc)) doc.origin = 'hypothesis';
  check(['hypothesis', 'observation', 'constraint', 'requirement'].includes(doc.origin),
    'Use hypothesis, observation, constraint or requirement for origin.');
}

function assumption(doc, { parts, component }) {
  prose(doc.statement, 'statement');
  // Without this line nobody can recognise the day it stops being true.
  prose(doc.failsWhen, 'failsWhen');
  participation(doc, parts);
  if ('rationale' in doc) prose(doc.rationale, 'rationale');
  if ('properties' in doc) for (const ref of terms(doc.properties, 'properties', true)) {
    componentEntry(ref, 'properties');
    check(ref.split('/')[0] !== component, 'A component cannot vouch for its own assumption. Name a property of another component.');
  }
}

const readers = {
  behaviour: { read: behaviour, fields: ['description', 'participants', 'interactions', 'transitions'] },
  property: { read: property, fields: ['statement', 'origin', 'behaviours', 'rationale', 'assumes'] },
  assumption: { read: assumption, fields: ['statement', 'failsWhen', 'participants', 'interactions', 'properties', 'rationale'] },
};

function load(project, parts, area, account, files, problem) {
  const { folder, component } = account;
  function inspect(path, work) {
    const warn = (message) => problem(path, component, message);
    try { return work(warn); }
    catch (error) { warn(error.message); }
  }
  const links = inspect(folder + '/intent.json', () => intentReferences(project, account, problem));
  // A damaged snapshot must not erase locally maintained knowledge.
  const intent = (doc, kind, item) => inspect(item.source, (warn) => links?.(doc, kind, item, warn)) ?? [];
  const main = folder + '/component.json';
  inspect(main, () => {
    if (!exists(project, main)) return;
    const doc = document(project, main);
    keys(doc, ['responsibility', 'intent'], main);
    if ('responsibility' in doc) account.responsibility = prose(doc.responsibility, main + '.responsibility');
    account.source = main;
    account.intent = intent(doc, 'component', account);
  });
  const words = folder + '/vocabulary.json';
  const subjects = inspect(words, () => {
    if (!exists(project, words)) return;
    const terms = vocabulary(document(project, words));
    account.vocabulary = words;
    account.subjects = [...terms.values()];
    return terms;
  }) ?? new Map();

  // List every folder first. An address with two entries behind it has no
  // winner, so an experiment can never follow the wrong one.
  const sources = Object.entries(folders).flatMap(([kind, list]) => {
    const path = folder + '/' + list;
    const found = inspect(path, () => directory(project, path)) ?? [];
    overlooked(found.filter((f) => !f.name.endsWith('.json')), path, component, problem);
    return found.filter((f) => f.name.endsWith('.json')).map((f) => ({ kind, name: f.name.slice(0, -5), source: path + '/' + f.name }));
  });
  const named = Map.groupBy(sources, (v) => v.name);
  for (const { kind, name, source } of sources) {
    const { read: readEntry, fields } = readers[kind];
    inspect(source, (warn) => {
      id(name, kind + ' ID');
      const same = named.get(name);
      check(same.length === 1, 'The ID ' + name + ' names ' + same.map((v) => v.source).join(' and ') + '. Use an ID once in a component.');
      const doc = document(project, source);
      keys(doc, ['title', 'intent', 'uses', 'files', ...fields], name);
      heading(doc.title, name + '.title');
      selected(doc.uses, name + '.uses', (key) => subjects.has(key));
      readEntry(doc, { parts, subjects, account, component });
      const item = { id: name, source, ...doc };
      item.files = files(project, area, item, warn);
      item.intent = intent(doc, kind, item);
      account[folders[kind]].push(item);
    });
  }
  const known = ['component.json', 'vocabulary.json', 'intent.json', ...Object.values(folders)];
  const others = inspect(folder, () => directory(project, folder).filter((f) => !known.includes(f.name))) ?? [];
  overlooked(others, folder, component, problem, 'A component holds ' + known.join(', ') + '.');
}

// A misplaced or misspelled entry would be lost without a word. Any other
// file can stay where its author likes it.
function overlooked(items, path, component, problem, advice = 'An entry is one .json file directly inside its folder.') {
  for (const item of items) if (item.isDirectory() || /\.json$/i.test(item.name)) {
    problem(path, component, 'Forma does not read ' + path + '/' + item.name + '. ' + advice);
  }
}

// A property can assume an entry of a component read after its own. Drop
// a property whose reasons cannot be read, then look for its dependants.
function connect(accounts, problem) {
  for (let again = true; again;) {
    again = false;
    for (const account of accounts.values()) {
      const { component } = account;
      account.properties = account.properties.filter((p) => {
        for (const name of p.assumes ?? []) {
          const ref = addressOf(component, name), self = ref === component + '/' + p.id;
          const found = findEntry(accounts, ref);
          if (!self && found && found.kind !== 'behaviour') continue;
          problem(p.source, component, self ? p.id + ' cannot assume itself.' :
            found ? ref + ' is a behaviour. Assume a property or an assumption.' :
              'No property or assumption at ' + ref + ' for ' + p.id + ' to assume.');
          again = true;
          return false;
        }
        return true;
      });
    }
  }
  for (const { component, assumptions } of accounts.values()) for (const a of assumptions) {
    for (const ref of a.properties ?? []) {
      if (findEntry(accounts, ref)?.kind !== 'property') problem(a.source, component, 'No property at ' + ref + ' to support ' + a.id + '.');
    }
  }
}

export function loadAccounts(project, parts, files, problem, unread) {
  const accounts = new Map();
  for (const area of project.accountAreas) {
    // Every entry here needs a participant. The damaged file that declares
    // them is the one thing to repair.
    if (unread.has(area)) continue;
    const dir = area + '/components';
    let owners;
    try { owners = directory(project, dir); }
    catch (error) { problem(dir, 'components', error.message); continue; }
    overlooked(owners.filter((f) => f.isFile()), dir, 'components', problem, 'Each component has a folder of its own here.');
    for (const owner of owners) {
      if (!owner.isDirectory() && !owner.isSymbolicLink()) continue;
      const component = owner.name, folder = dir + '/' + component;
      try {
        inside(project.root, folder);
        const part = parts.get(id(component, 'component folder'));
        check(part?.kind === 'component' && part.source === area + '/system.json',
          'Declare ' + component + ' as a component in ' + area + '/system.json. Keep its account in that area.');
        const account = { component, folder, intent: [], subjects: [], behaviours: [], properties: [], assumptions: [] };
        load(project, parts, area, account, files, problem);
        accounts.set(component, account);
      } catch (error) { problem(folder, component, error.message); }
    }
  }
  connect(accounts, problem);
  return accounts;
}
