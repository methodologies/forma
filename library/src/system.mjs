// Shared identities in an individual project. An author owns each declaration
// once. Readers and saved answers have different needs for the same facts.
import { basename } from 'node:path';
import { keys, list, terms } from './definition.mjs';
import { applicationPath, attempt, entryID, id, inside, read, requireThat as check, stat } from './project.mjs';
import { accountMap, connectParticipants } from './accounts/meaning.mjs';
import { loadAccounts } from './accounts/records.mjs';
import { landmark } from './intent.mjs';
import { uniqueJSON } from './checks/json.mjs';
import { heading } from './view-rules.mjs';
import { sortedBy } from './record/json.mjs';

function identity(item, edge) {
  const common = ['id', 'files', 'intent'];
  const fields = edge ? ['from', 'to', 'title'] : ['kind', 'name', 'within'];
  keys(item, common.concat(fields), item.id);
  if (edge) return { id: item.id, from: id(item.from, 'sender'), to: id(item.to, 'recipient'),
    title: heading(item.title, item.id + '.title') };
  check(['component', 'actor', 'external'].includes(item.kind), item.id + ' needs kind component, actor or external.');
  const part = { id: item.id, kind: item.kind, name: heading(item.name, item.id + '.name') };
  if ('within' in item) {
    check(item.kind === 'component', 'Only a component can be within another component.');
    part.within = id(item.within, 'parent component');
  }
  return part;
}

function relatedFiles(project, area, item, warn) {
  const files = [];
  for (const name of terms(item.files === undefined ? [] : item.files, item.id + '.files')) {
    const path = applicationPath(area, name);
    try {
      const found = stat(inside(project.root, path));
      if (!found?.isFile()) warn('No regular file at ' + path + '.');
      if (files.some((f) => f.path === path)) continue;
      files.push({ path, available: !!found?.isFile() });
    } catch (error) { warn(error.message); }
  }
  return files;
}

function context(project, area, item, warn) {
  const files = relatedFiles(project, area, item, warn);
  const intent = [], seen = new Set();
  for (const ref of list(item.intent === undefined ? [] : item.intent, item.id + '.intent')) {
    keys(ref, ['root', 'record'], item.id + '.intent');
    const { root = '.', record } = ref;
    const key = JSON.stringify([root, record]);
    check(!seen.has(key), 'Duplicate Intent reference for ' + item.id + '.');
    seen.add(key);
    try { intent.push(landmark(project, root, record)); }
    catch (error) { warn(error.message); }
  }
  return { files, intent };
}

function assemble(project) {
  const pending = new Map(), meanings = new Map(), entries = new Map(), issues = [], unread = new Set();
  function problem(source, id, message, action, state = 'blocked') {
    issues.push({ theory: source, id, kind: 'system', state, reasons: [message],
      action: action ?? 'Review ' + source + ' and its references. See forma guide ' + (source.includes('/components') ? 'accounts' : 'system') + '.' });
  }
  // Elsewhere a closed folder is only a place nobody searched. In an area
  // it holds records of this project for certain.
  for (const path of project.closed) {
    if (/(^|\/)forma(\/[^/]+)?$/.test(path)) problem(path, basename(path), 'Cannot open ' + path + '.', 'Check its permissions. The other records remain available.');
  }
  for (const area of project.systemAreas) {
    const source = area + '/system.json';
    try {
      const doc = uniqueJSON(read(project.root, source, 1024 * 1024));
      keys(doc, ['format', 'participants', 'interactions'], source);
      check(doc.format === 1, 'Use format 1 in system.json.');
      for (const field of ['participants', 'interactions']) {
        if (!(field in doc)) continue;
        for (const item of list(doc[field], field)) {
          try {
            const key = id(entryID(item, field), field + ' ID');
            if (!pending.has(key)) pending.set(key, []);
            pending.get(key).push({ item, source, area, edge: field === 'interactions' });
          } catch (error) { problem(source, field, error.message); }
        }
      }
    } catch (error) {
      unread.add(area);
      problem(source, 'system', error.message, 'Repair ' + source + ' first. The components in ' + area + '/components need the participants it declares.');
    }
  }
  for (const [key, rows] of pending) {
    const { source, area, item, edge } = rows[0];
    const warn = (message) => problem(source, key, message);
    if (rows.length > 1) {
      warn('Duplicate system ID ' + key + ' in ' + rows.map((r) => r.source).join(', ') + '.');
      continue;
    }
    try {
      const facts = identity(item, edge);
      entries.set(key, { ...facts, source, ...context(project, area, item, warn) });
      meanings.set(key, facts);
    } catch (error) { warn(error.message); }
  }

  // Resolve containment iteratively. An interaction needs both ends, even
  // when a theory only names the interaction. Never infer event ordering.
  function resolve(ids = [], program, lost) {
    const result = new Map();
    function include(key, kind) {
      const part = meanings.get(key);
      check(part, 'Missing or invalid system declaration “' + key + '”. See forma system.');
      if (kind) check(part.kind && (kind === 'participant' || part.kind === kind), key + ' must be a ' + kind + '.');
      result.set(key, part);
      return part;
    }
    function participant(key, kind = 'participant') {
      const path = new Set();
      while (key) {
        check(!path.has(key), 'Containment cycle through ' + key + '.');
        path.add(key);
        key = include(key, kind).within;
        kind = 'component';
      }
    }
    for (const key of ids) attempt(lost, () => {
      const item = include(key);
      if (item.kind) participant(key);
      else { participant(item.from); participant(item.to); }
    });
    if (program) attempt(lost, () => participant(program, 'component'));
    return sortedBy(result.values(), (s) => s.id);
  }
  for (const [key, item] of entries) {
    try { resolve([key]); }
    catch (error) {
      problem(item.source, key, error.message);
      entries.delete(key);
    }
  }
  const accounts = loadAccounts(project, entries, relatedFiles, problem, unread);
  return { entries, resolve, accounts, issues };
}

export function system(project) {
  return project.system ??= assemble(project);
}

export function representation(model, q) {
  if (q.control?.kind === 'fault') return 'fault';
  if (model.variants && Object.hasOwn(model.variants, q.target)) return model.variants[q.target];
  return model.represents;
}

// Retain the selected interpretation. An unused target, a regrouping,
// a moved declaration or a new path to a Blueprint is immaterial.
export function interpret(project, models, q, lost) {
  const inputs = models.map(({ variants, represents, ...model }, i) => {
    const choice = i ? represents : representation({ variants, represents }, q);
    return { ...model, ...(choice && { represents: choice }) };
  });
  const ids = inputs.flatMap((m) => m.about ?? []);
  const structure = system(project).resolve(ids, q.program, lost);
  return { models: inputs, structure };
}

// Expand only the declared subjects of a theory. Sharing an endpoint
// does not put a theory on every other interaction of that participant.
export function systemMap(project, theories, single = false) {
  const { entries, resolve, accounts } = system(project);
  const membership = new Map();
  for (const t of theories) {
    const direct = new Set([...(t.about ?? []), ...t.models.flatMap((m) => m.about ?? []),
      ...t.experiments.map((q) => q.program).filter(Boolean)]);
    for (const item of [t, ...t.experiments]) {
      for (const ref of Object.values(item.account ?? {}).flat()) direct.add(ref.split('/')[0]);
    }
    const touched = new Set();
    for (const key of direct) {
      if (!entries.has(key)) continue;
      for (const item of resolve([key])) touched.add(item.id);
    }
    for (const key of touched) {
      if (!membership.has(key)) membership.set(key, []);
      membership.get(key).push(t.key);
    }
  }
  const visible = new Set(membership.keys());
  if (project.area && !single) {
    for (const item of entries.values()) {
      if (item.source !== project.area + '/system.json') continue;
      for (const node of resolve([item.id])) visible.add(node.id);
    }
  }
  const included = accountMap(accounts, theories, single || project.area ? visible : new Set(entries.keys()));
  for (const a of included) {
    for (const entry of [...a.behaviours, ...a.assumptions]) {
      for (const part of resolve([...(entry.participants ?? []), ...(entry.interactions ?? [])])) visible.add(part.id);
    }
  }
  const participants = [], interactions = [];
  for (const item of sortedBy(entries.values(), (v) => v.id)) {
    if ((single || project.area) && !visible.has(item.id)) continue;
    (item.kind ? participants : interactions).push({ ...item, theories: membership.get(item.id) ?? [] });
  }
  return connectParticipants(participants, interactions, included);
}
