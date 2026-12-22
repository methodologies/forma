// Component references describe why a commitment matters. Only an
// explicit save updates the words a reader can recover without Intent.
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { keys, list, prose } from '../definition.mjs';
import { accountContext, isCheck } from '../intent.mjs';
import { commandAt, inside, locked, read, requireThat as check, safeName, stat } from '../project.mjs';
import { fingerprint, jsonText, sealed, unseal } from '../record/json.mjs';
import { accountChanged } from '../wording.mjs';
import { folders } from './meaning.mjs';

const address = ({ owner, root, record, check, relationship }) =>
  JSON.stringify([owner, root, record, check, relationship]);
const limit = 4 * 1024 * 1024;
const choices = {
  component: ['described-by'], behaviour: ['described-by', 'realises'], property: ['described-by', 'formalises'],
  assumption: ['described-by'],
};

function reference(input, kind) {
  keys(input, ['root', 'record', 'check', 'relationship'], 'intent');
  const { root = '.', record, check: name, relationship } = input;
  if (root !== '.') safeName(root);
  prose(record, 'intent.record');
  check(choices[kind].includes(relationship), 'Use ' + choices[kind].join(' or ') + (kind === 'assumption' ? ' for an ' : ' for a ') + kind + '.');
  if (name !== undefined) {
    check(typeof name === 'string' && !name.includes(':') && isCheck(record + ':' + name),
      'Give the local Check ID within ' + record + '.');
    check(relationship !== 'described-by', 'A description points to a record. Omit check.');
  }
  return { root, record, ...(name && { check: name }), relationship };
}

export function intentReferences(project, account, problem) {
  const source = account.folder + '/intent.json';
  const path = inside(project.root, source);
  const compare = (project.invocation ?? commandAt()) + ' context ' + account.component;
  const previous = new Map();
  // The entries still say what they refer to when the saved words are lost.
  let damaged = false;
  if (stat(path)) {
    account.context = source;
    try {
      const snapshot = unseal(read(project.root, source, limit), source);
      check(snapshot.format === 1 && snapshot.component === account.component, 'Wrong Intent context at ' + source + '.');
      for (const entry of snapshot.references) previous.set(address(entry), entry.words);
    } catch (error) {
      damaged = true;
      problem(source, account.component, error.message,
        'Restore the file from Git. Or delete it, compare the words with ' + compare + ' and save them again with --save.');
    }
  }
  return function resolve(record, kind, item, warn) {
    const owner = kind === 'component' ? kind : kind + '/' + item.id;
    const references = [], seen = new Set();
    const { files, intent, ...description } = record;
    const local = fingerprint(description);
    for (const value of list(record.intent === undefined ? [] : record.intent, 'intent')) {
      const ref = reference(value, kind);
      const key = address({ owner, ...ref });
      check(!seen.has(key), 'Duplicate Intent reference for ' + owner + '.');
      seen.add(key);
      const saved = previous.get(key);
      let current, error;
      try { current = { ...accountContext(project, ref), local }; }
      catch (e) { error = e.message; }
      const state = error ? 'unavailable' : !saved ? 'unsaved' :
        fingerprint(saved) === fingerprint(current) ? 'current' : 'changed';
      if (error) warn(error);
      else if (state !== 'current' && !damaged) {
        const label = ref.record + (ref.check ? ':' + ref.check : '');
        const change = saved && saved.local !== local ? accountChanged + ' Review ' + label + '.' :
          label + (saved ? ' changed.' : ' has no saved context.');
        problem(item.source, owner, change,
          'Review the words with ' + compare + '. Save with --save after checking the relationship.', 'review');
      }
      references.push({ ...ref, state, ...(current && { current }), ...(saved && { saved }), ...(error && { error }) });
    }
    return references;
  };
}

export function accountReferences(account) {
  const result = [];
  function include(owner, item) {
    for (const ref of item.intent) result.push({ owner, ...ref });
  }
  include('component', account);
  for (const [kind, list] of Object.entries(folders)) for (const item of account[list]) include(kind + '/' + item.id, item);
  return result;
}

export function reviewContext(project, { entries, accounts, issues }, component, save) {
  const account = accounts.get(component);
  check(account && (!project.area || account.folder.startsWith(project.area + '/components/')),
    'No component account for ' + component + ' here. See forma system.');
  const references = accountReferences(account);
  const source = account.folder + '/intent.json';
  const result = { component, name: entries.get(component).name, source, references };
  if (!save) return result;
  check(!issues.some((i) => i.state === 'blocked' && (i.theory === account.folder || i.theory.startsWith(account.folder + '/'))),
    'Restore the component and its Intent references before saving context. See forma review.');
  check(references.length || account.context, 'This component has no Intent references.');
  const data = jsonText(sealed({ format: 1, component,
    references: references.map(({ state, error, saved, current, ...ref }) => ({ ...ref, words: current })) }));
  check(Buffer.byteLength(data) <= limit, 'Intent context exceeds 4 MiB.');
  const folder = inside(project.root, account.folder);
  return locked({ folder, key: account.folder }, () => {
    const path = inside(project.root, source);
    const temp = inside(folder, '.context-' + randomUUID());
    try {
      writeFileSync(temp, data, { flag: 'wx' });
      renameSync(temp, path);
    } finally { rmSync(temp, { force: true }); }
    return { ...result, saved: true };
  });
}

// Only a named Check at this exact collection has a reverse reference.
// A record-level mention cannot stand for every Check in the record.
export function accountChecks(accounts, root, area) {
  const checks = new Map();
  for (const account of accounts.values()) {
    if (area && !account.folder.startsWith(area + '/components/')) continue;
    for (const [kind, list] of Object.entries(folders)) for (const entry of account[list]) {
      for (const ref of entry.intent) {
        if (!ref.check || ref.root !== root) continue;
        const key = ref.record + ':' + ref.check;
        if (!checks.has(key)) checks.set(key, []);
        checks.get(key).push({ kind, ref: account.component + '/' + entry.id, title: entry.title,
          relationship: ref.relationship, state: ref.state, savedClaim: ref.saved?.claim });
      }
    }
  }
  return checks;
}
