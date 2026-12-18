// One folder per component, beside its structural declaration. A broken
// claim cannot hide a neighbouring behaviour or its independent work.
import { lstatSync } from 'node:fs';
import { closure, indexed, keys, list, prose, terms } from '../definition.mjs';
import { uniqueJSON } from '../checks/json.mjs';
import { entries, id, inside, read, requireThat as check } from '../project.mjs';
import { heading } from '../view-rules.mjs';
import { intentReferences } from './context.mjs';

const stat = (path) => lstatSync(path, { throwIfNoEntry: false });
const exists = (project, path) => stat(inside(project.root, path));
const document = (project, path) => uniqueJSON(read(project.root, path, 1024 * 1024));

function directory(project, path) {
  if (!exists(project, path)) return [];
  return entries(inside(project.root, path)).filter((f) => !f.name.startsWith('.'));
}

function selected(value, field, accept, required = false) {
  const names = terms(value === undefined ? [] : value, field, required);
  for (const name of names) check(accept(name), 'Unknown ' + field + ' entry “' + name + '”.');
  return names;
}

function vocabulary(data) {
  keys(data, ['subjects'], 'vocabulary');
  const subjects = indexed(data.subjects, 'subjects', true);
  for (const term of subjects.values()) {
    keys(term, ['id', 'title', 'meaning', 'failsWhen', 'dependsOn'], term.id);
    check(/^(state|action|entity|premise):/.test(term.id), 'Use a state, action, entity or premise in a component.');
    if ('title' in term) heading(term.title, term.id + '.title');
    prose(term.meaning, term.id + '.meaning');
    if ('failsWhen' in term) prose(term.failsWhen, term.id + '.failsWhen');
    selected(term.dependsOn, term.id + '.dependsOn', (key) => subjects.has(key));
  }
  closure(subjects, subjects.keys());
  return subjects;
}

function behaviour(doc, parts, subjects) {
  prose(doc.description, 'description');
  selected(doc.participants, 'participants', (key) => parts.get(key)?.kind);
  selected(doc.interactions, 'interactions', (key) => parts.has(key) && !parts.get(key).kind);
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

function claim(doc, account) {
  prose(doc.statement, 'statement');
  selected(doc.behaviours, 'behaviours', (key) => account.behaviours.some((b) => b.id === key), true);
  if ('rationale' in doc) prose(doc.rationale, 'rationale');
  if ('assumptions' in doc) terms(doc.assumptions, 'assumptions');
  if (!('origin' in doc)) doc.origin = 'hypothesis';
  check(['hypothesis', 'observation', 'constraint', 'requirement'].includes(doc.origin),
    'Use hypothesis, observation, constraint or requirement for origin.');
}

const extra = {
  behaviour: ['description', 'participants', 'interactions', 'transitions'],
  claim: ['statement', 'origin', 'behaviours', 'rationale', 'assumptions'],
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

  for (const [kind, fields] of Object.entries(extra)) {
    const path = folder + '/' + kind + 's';
    for (const entry of inspect(path, () => directory(project, path)) ?? []) {
      if (!entry.name.endsWith('.json')) continue;
      const source = path + '/' + entry.name;
      inspect(source, (warn) => {
        const name = id(entry.name.slice(0, -5), kind + ' ID');
        const doc = document(project, source);
        keys(doc, ['title', 'intent', 'uses', 'files', ...fields], name);
        heading(doc.title, name + '.title');
        selected(doc.uses, name + '.uses', (key) => subjects.has(key));
        if (kind === 'behaviour') behaviour(doc, parts, subjects);
        else claim(doc, account);
        const item = { id: name, source, ...doc };
        item.files = files(project, area, item, warn);
        item.intent = intent(doc, kind, item);
        account[kind + 's'].push(item);
      });
    }
  }
}

export function loadAccounts(project, parts, files, problem) {
  const accounts = new Map();
  for (const area of project.accountAreas) {
    const dir = area + '/components';
    let folders;
    try { folders = directory(project, dir); }
    catch (error) { problem(dir, 'components', error.message); continue; }
    for (const entry of folders) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      const component = entry.name, folder = dir + '/' + component;
      try {
        inside(project.root, folder);
        const part = parts.get(id(component, 'component folder'));
        check(part?.kind === 'component' && part.source === area + '/system.json',
          'Declare ' + component + ' as a component in ' + area + '/system.json. Keep its account in that area.');
        const account = { component, folder, intent: [], subjects: [], behaviours: [], claims: [] };
        load(project, parts, area, account, files, problem);
        accounts.set(component, account);
      } catch (error) { problem(folder, component, error.message); }
    }
  }
  return accounts;
}
