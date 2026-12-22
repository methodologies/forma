// Forma owns links. Intent remains the only authority for Check meanings and
// test ties. This module never writes to Intent. See spec/checks.md.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, join, posix, resolve } from 'node:path';
import * as Intent from '@methodologies/intent';
import { inside, reach, relativeTo, requireThat as check, shellArgument, stat } from './project.mjs';
import { fingerprint, sha256, sortedBy } from './record/json.mjs';
import { keepsLines, paragraphs } from './wording.mjs';

export const isCheck = (value) => typeof value === 'string' && Intent.isCheckId(value);
export const linkId = (root, key) => sha256(root + '\0' + key);

export const rootFlag = (root) => '--intent-root' + (root.startsWith('-') ? '=' : ' ') + shellArgument(root);
// A bare dot at the end of a sentence reads as the folder above.
export const placeOf = (root) => root === '.' ? 'the project root' : root;

export function nearest(project, start) {
  for (let here = start; ; here = dirname(here)) {
    const path = join(here, 'intent'), dir = stat(path);
    if (dir?.isSymbolicLink() || (dir?.isDirectory() && reach(relativeTo(project.root, path), () => stat(join(path, 'intent.json'))))) {
      return relativeTo(project.root, here);
    }
    if (here === project.root) return '.';
    check(here !== dirname(here), 'The Intent owner is outside this project.');
  }
}

export function ownerPath(project, root) {
  return root === '.' ? project.root : inside(project.root, root);
}

// In Intent, covered code never names a record or a Check. Forma's own files
// name both, so they have to stay outside it.
const covers = (root, area) => {
  const file = (root === '.' ? '' : root + '/') + 'intent/intent.json';
  return `${file} covers ${area}/ as code, and in Intent no code may name a record or a Check. ` +
    `List the folders of the software in “code” and leave ${area}/ out.`;
};

function areaOf(root, file) {
  const parts = file.split('/'), at = parts.indexOf('forma');
  return at >= 0 && at < parts.length - 1 ? posix.join(root, ...parts.slice(0, at + 1)) : undefined;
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
  // One cause stands behind every such line. Name it and the way out.
  const own = errors.filter((d) => d.code === 'CODE_NAMES_ID').map((d) => areaOf(root, d.file)).find(Boolean);
  check(!own, covers(root, own));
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
    catch (error) {
      // Intent opens its files itself and passes on what the system says.
      const { path, code } = error;
      project.intents.set(root, path ? new Error(`Cannot open ${relativeTo(project.root, path)}. ${code}.`) : error);
    }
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
  check(item, 'Missing Intent record ' + record + ' in ' + placeOf(root) + '.');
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
  check(r, 'No Intent record ' + record + ' in ' + placeOf(root) + '.');
  const path = relativeTo(project.root, inside(ownerPath(project, root), r.file));
  const item = name && intent.checks.get(record + ':' + name);
  check(!name || item?.record === record, 'No Check ' + record + ':' + name + ' in ' + placeOf(root) + '.');
  return { path, title: r.title, ...(r.summary && { summary: r.summary }),
    ...(item && { claim: item.claim, holdsWhen: item.holdsWhen, failsWhen: item.failsWhen,
      limits: item.limits, hash: item.hash }), meaning: r.meaningHash };
}

export function capture(project, root, key, relies = []) {
  check(isCheck(key), 'Give a full Check ID from forma checks.');
  const intent = open(project, root);
  const record = Intent.checkContext(intent, key);
  check(record, `No Check ${key} in ${placeOf(root)}. Run forma checks ${rootFlag(root)} to inspect the collection.`);
  const records = sortedBy(new Set(relies)).map((id) => {
    const r = Intent.isRecordId(id) && intent.records.get(id);
    check(r?.meaningHash, `No relied-on record ${id} in ${placeOf(root)}.`);
    // Intent leaves the Checks out of the meaning of their record. Whoever
    // relies on the record relies on them too.
    const checks = sortedBy([...intent.checks.values()].filter((c) => c.record === id), (c) => c.id).map((c) => [c.id, c.hash]);
    return { id, file: r.file, meaningHash: r.meaningHash, ...(checks.length && { checks: fingerprint(checks) }) };
  });
  return { ...record, records };
}

/** A link names its Check, so it has to stay outside the code of the
 * collection. Refuse before it is written, while everything can be read. */
export function apartFromCode(project, root, { area, folder }) {
  const theory = relativeTo(ownerPath(project, root), join(folder, 'theory.json'));
  check(!open(project, root).code.includes(theory), covers(root, area));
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

// Blank lines around the words are layout. They move with every edit.
const layout = (text) => text.trim().replace(/\n\s*\n/g, '\n\n');

export function intentChanges(before, after) {
  // Intent derives the method from the word in the Check alone.
  const parts = ({ check: { line, appliedBy, ...item }, section: { line: heading, prose, ...section }, owner, method, tests, records }) =>
    ({ 'Check text': item, 'owning record': owner, section: { ...section, prose: layout(prose) }, method,
      'test ties': tests, 'relied-on records': records });
  const a = parts(before);
  const b = parts(after);
  return Object.keys(a).filter((key) => fingerprint([a[key]]) !== fingerprint([b[key]]));
}

// A section reads on sentence by sentence. A list, a table or code is one
// part of it.
const partsOf = (text) => paragraphs(text).flatMap((part) => keepsLines(part) ? part : part.split(/(?<=[.!?])\s+/));
const joined = (parts) => parts.map((part, i) => (!i ? '' : keepsLines(part) || keepsLines(parts[i - 1]) ? '\n' : ' ') + part).join('');

// A section can run for a page. Keep it from the first part that differs
// to the last one, and leave out what both versions share.
function differing(before, after) {
  const [a, b] = [before, after].map(partsOf);
  const most = Math.min(a.length, b.length);
  let start = 0, end = 0;
  while (start < most && a[start] === b[start]) start++;
  while (end < most - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return [a, b].map((list) => joined(list.slice(start, list.length - end)));
}

/** Every sentence of a Check and its record that differs, under the reason
 * a review gives for it. A claim can keep each of its words while five
 * seconds below it become two. */
export function intentWords(before, after) {
  const [was, is] = differing(before.section.prose, after.section.prose);
  const said = ({ check: c, owner, method, tests }, section) => [
    ['Check text', { claim: c.claim, holdsWhen: c.holdsWhen, failsWhen: c.failsWhen, evidence: c.evidence, limits: c.limits }],
    ['owning record', { title: owner.title, summary: owner.summary, file: owner.file }],
    ['section', { section }],
    ['method', { method }],
    ['test ties', { tests: tests.map((t) => t.path + ' · ' + t.test).join('\n') }],
  ];
  const now = said(after, is);
  return said(before, was).flatMap(([part, fields], i) => Object.entries(fields).flatMap(([field, text]) => {
    const next = now[i][1][field];
    return (text ?? '') === (next ?? '') ? [] : [{ reason: 'Changed ' + part, field, ...(text && { before: text }), ...(next && { after: next }) }];
  }));
}

export function checks(project, root, filter) {
  const intent = open(project, root);
  if (filter && isCheck(filter)) return [capture(project, root, filter)];
  const layer = filter && /^[a-z]+:$/.test(filter);
  const words = (filter ?? '').toLowerCase().split(/\s+/);
  const items = sortedBy(intent.checks.values(), (c) => c.id)
    .filter((c) => layer ? c.id.startsWith(filter) : words.every((word) => (c.id + ' ' + c.claim).toLowerCase().includes(word)));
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
