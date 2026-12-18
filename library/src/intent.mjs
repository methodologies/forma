// Forma owns links. Intent remains the only authority for Check meanings and
// test ties. This module never writes to Intent. See spec/checks.md.
import { spawn } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, join, posix, resolve } from 'node:path';
import * as Intent from '@methodologies/intent';
import { inside, relativeTo, requireThat as check, shellArgument } from './project.mjs';
import { fingerprint, sha256, sortedBy } from './record/json.mjs';

const stat = (file) => lstatSync(file, { throwIfNoEntry: false });
export const isCheck = (value) => typeof value === 'string' && Intent.isCheckId(value);
export const linkId = (root, key) => sha256(root + '\0' + key);

export const rootFlag = (root) => '--intent-root' + (root.startsWith('-') ? '=' : ' ') + shellArgument(root);

export function nearest(project, start) {
  for (let here = start; ; here = dirname(here)) {
    const dir = stat(join(here, 'intent'));
    if (dir?.isSymbolicLink() || (dir?.isDirectory() && stat(join(here, 'intent', 'intent.json')))) {
      return relativeTo(project.root, here);
    }
    if (here === project.root) return '.';
    check(here !== dirname(here), 'The Intent owner is outside this project.');
  }
}

export function ownerPath(project, root) {
  return root === '.' ? project.root : inside(project.root, root);
}

function collection(project, root) {
  const path = ownerPath(project, root);
  const location = root === '.' ? 'the project root (intent/intent.json)' : root + '/intent/intent.json';
  check(stat(inside(path, 'intent/intent.json'))?.isFile(), 'No Intent collection at ' + location + '.');
  function codePath(name) {
    const pathInProject = relativeTo(project.root, resolve(path, name));
    if (pathInProject !== '.') inside(project.root, pathInProject);
  }
  for (const code of Intent.readProjectFile(path).project.code) codePath(code);
  const intent = Intent.readProject(path, { index: false });
  const errors = intent.diagnostics.filter((d) => d.severity === 'error');
  check(!errors.length, errors.slice(0, 5).map(Intent.printDiagnostic).join('\n'));
  for (const record of intent.records.values()) {
    if (record.place && record.relations.some((r) => r.verb === 'applies')) codePath(record.place);
  }
  return intent;
}

function open(project, root) {
  project.intents ??= new Map();
  if (!project.intents.has(root)) {
    try { project.intents.set(root, collection(project, root)); }
    catch (error) { project.intents.set(root, error); }
  }
  const intent = project.intents.get(root);
  if (intent instanceof Error) throw intent;
  return intent;
}

// Structural context points back to the owner's words. A declaration
// of dependence on the contents belongs on a Check link.
export function landmark(project, root, record) {
  check(typeof record === 'string' && /^(blueprint|description):/.test(record) && Intent.isRecordId(record),
    'Use a Blueprint or Description ID for system context.');
  const item = open(project, root).records.get(record);
  check(item, 'Missing Intent record ' + record + ' in ' + root + '.');
  const { title, file } = item;
  const path = relativeTo(project.root, inside(ownerPath(project, root), file));
  return { root, record, title, path };
}

// A component points to a record or to one named Check. Keep enough of
// the owner's words to read the relationship without the collection.
// Test ties and evidence belong to the separate Check interpretation.
export function accountContext(project, { root, record, check: name }) {
  check(Intent.isRecordId(record), 'Invalid Intent record ' + record + '.');
  const intent = open(project, root);
  const r = intent.records.get(record);
  check(r, 'No Intent record ' + record + ' in ' + root + '.');
  const path = relativeTo(project.root, inside(ownerPath(project, root), r.file));
  const item = name && intent.checks.get(record + ':' + name);
  check(!name || item?.record === record, 'No Check ' + record + ':' + name + ' in ' + root + '.');
  return { path, title: r.title, ...(r.summary && { summary: r.summary }),
    ...(item && { claim: item.claim, holdsWhen: item.holdsWhen, failsWhen: item.failsWhen,
      limits: item.limits, hash: item.hash }), meaning: r.meaningHash };
}

export function capture(project, root, key, relies = []) {
  check(isCheck(key), 'Give a full Check ID from forma checks.');
  const intent = open(project, root);
  const record = Intent.checkContext(intent, key);
  check(record, `No Check ${key} in ${root}. Run forma checks to inspect the collection.`);
  const records = sortedBy(new Set(relies)).map((id) => {
    const r = Intent.isRecordId(id) && intent.records.get(id);
    check(r?.meaningHash, `No relied-on record ${id} in ${root}.`);
    return { id, file: r.file, meaningHash: r.meaningHash };
  });
  return { ...record, records };
}

// Record IDs can outlive a file name. Expose paths from the captured
// contexts. A missing live context must never make an old path look current.
export function reliedOnRecords({ root, relies = [], current, context }) {
  const files = (source) => new Map(source?.records?.map((r) => [r.id, posix.join(root, r.file)]));
  const saved = files(context);
  const live = files(current);
  return relies.map((id) => ({ id,
    ...(saved.has(id) && { linkedFile: saved.get(id) }),
    ...(live.has(id) && { file: live.get(id) }),
  }));
}

export function intentChanges(before, after) {
  const parts = ({ check: { line, appliedBy, ...item }, section: { line: heading, ...section }, owner, method, tests, records }) =>
    ({ 'Check text': item, 'owning record': owner, section, 'declared method': appliedBy,
      'effective method': method, 'test ties': tests, 'relied-on records': records });
  const a = parts(before);
  const b = parts(after);
  return Object.keys(a).filter((key) => fingerprint([a[key]]) !== fingerprint([b[key]]));
}

export function checks(project, root, filter) {
  const intent = open(project, root);
  if (filter && isCheck(filter)) return [capture(project, root, filter)];
  const layer = filter && /^[a-z]+:$/.test(filter);
  const items = sortedBy(intent.checks.values(), (c) => c.id)
    .filter((c) => layer ? c.id.startsWith(filter) :
      !filter || c.id.includes(filter) || c.claim.toLowerCase().includes(filter.toLowerCase()));
  return items.map((c) => Intent.checkContext(intent, c.id));
}

export function intentCommand(root, args) {
  const path = findPackageJSON('@methodologies/intent', import.meta.url);
  const { bin } = JSON.parse(readFileSync(path, 'utf8'));
  return new Promise((done, reject) => {
    const child = spawn(process.execPath, [resolve(dirname(path), bin.intent), ...args], { cwd: root, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (status) => done(status ?? 1));
  });
}
