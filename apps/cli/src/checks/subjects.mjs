// Shared vocabulary is declared locally. The project groups explicit identities and
// keeps the wording and evidence from each contributor (checks.md, Subjects and transitions).
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isSha256, sha256, sortedBy } from '../record/json.mjs';
import { inputs } from './tools.mjs';

const idPattern = /^(entity|state|action|claim|premise|model):[a-z][a-z0-9-]{0,63}$/;
const validDesign = (s) => typeof s === 'string' && s.startsWith('design/') && s.endsWith('.md') &&
  s.split('/').every((part) => part && !['.', '..'].includes(part) && !/[\\\x00-\x1f]/.test(part));

export const text = (s) => typeof s === 'string' && !!s.trim() && s.isWellFormed() && !s.includes('\0');
export const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
export const texts = (xs) => Array.isArray(xs) && xs.every(text);
export const distinct = (xs) => texts(xs) && new Set(xs).size === xs.length;

export function check(ok, why) {
  if (!ok) throw new Error(why);
}

export function fields(x, required, label, optional = []) {
  check(object(x) && required.every((key) => Object.hasOwn(x, key)) &&
    Object.keys(x).every((key) => required.includes(key) || optional.includes(key)),
  label + ' requires ' + required.join(', ') + (optional.length ? '. Optional fields: ' + optional.join(', ') : '') + '.');
}

function designHash(root, file) {
  let path = root;
  for (const part of file.split('/')) {
    path = join(path, part);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    check(path === join(root, file) ? stat?.isFile() : stat?.isDirectory(),
      'The cited design page is missing or linked: ' + file);
  }
  return sha256(readFileSync(path));
}

export function designHashes(root, manifest) {
  return Object.fromEntries((manifest.subjects ?? []).filter((s) => s.design).map((s) => [s.id, designHash(root, s.design)]));
}

export function validateSubjects({ subjects = [], transitions = [], questions }, files, hashes) {
  check(Array.isArray(subjects) && Array.isArray(transitions), 'Use lists for subjects and transitions.');
  const ids = new Set();
  const sources = new Map(questions.map((q) => [q.id, new Set(inputs(q, files))]));
  let citations = 0;
  for (const s of subjects) {
    fields(s, ['id', 'meaning'], 'Each subject', ['dependsOn', 'bindings', 'design']);
    check(text(s.id) && idPattern.test(s.id) && text(s.meaning), 'Give a typed ID such as claim:once and a nonblank meaning.');
    check(!ids.has(s.id), 'Duplicate subject: ' + s.id);
    ids.add(s.id);
    if ('design' in s) {
      check(validDesign(s.design), 'Cite a project-relative Markdown file under design/ for ' + s.id + '.');
      if (hashes !== undefined) check(isSha256(hashes[s.id]), 'Missing design hash for ' + s.id + '.');
      citations++;
    }
    if ('bindings' in s) check(Array.isArray(s.bindings), 'Give bindings as a list for ' + s.id + '.');
    for (const b of s.bindings ?? []) {
      fields(b, ['file', 'term', 'questions'], 'Each binding');
      check(text(b.file) && Object.hasOwn(files, b.file), 'Unknown source for ' + s.id + ': ' + b.file);
      check(text(b.term) && !/[\r\n]/.test(b.term) && files[b.file].includes(b.term),
        'Locate ' + s.id + ' with a literal term on one line in ' + b.file + '.');
      check(distinct(b.questions), 'Give distinct question IDs in the binding for ' + s.id + '.');
      for (const id of b.questions) check(sources.get(id)?.has(b.file),
        'Question ' + id + ' does not take ' + b.file + ' as input to ' + s.id + '.');
    }
  }
  if (hashes !== undefined) check(citations === Object.keys(hashes).length, 'Unexpected design hash.');
  for (const s of subjects) {
    if ('dependsOn' in s) check(distinct(s.dependsOn) && s.dependsOn.every((id) => id !== s.id && ids.has(id)),
      'Each dependency of ' + s.id + ' must name another declared subject once.');
  }
  for (const t of transitions) {
    fields(t, ['from', 'action', 'to'], 'Each transition', ['when']);
    for (const field of ['from', 'action', 'to']) {
      const type = field === 'action' ? 'action:' : 'state:';
      check(ids.has(t[field]) && t[field].startsWith(type), 'A transition needs a declared ' + type + ' name for ' + field + '.');
    }
    if ('when' in t) check(text(t.when), 'Give a nonblank transition condition or omit when.');
  }
}

export function describeSubjects(root, { manifest, files, hashes }) {
  const lines = new Map();
  return (manifest.subjects ?? []).map((s) => {
    const review = [];
    const bindings = (s.bindings ?? []).map((b) => {
      if (!lines.has(b.file)) lines.set(b.file, files[b.file].split(/\r\n?|\n/));
      const hits = [];
      lines.get(b.file).forEach((line, i) => { if (line.includes(b.term)) hits.push(i + 1); });
      return { ...b, lines: hits };
    });
    if (s.design) {
      try {
        if (hashes[s.id] !== designHash(root, s.design)) review.push('Design page changed: ' + s.design);
      } catch {
        review.push('Cannot read design page: ' + s.design);
      }
    }
    return { ...s, ...(s.design && { designHash: hashes[s.id] }), dependsOn: s.dependsOn ?? [], bindings, review };
  });
}

export function system(examinations) {
  const byId = new Map();
  for (const { name, subjects } of examinations) {
    for (const { id, meaning, dependsOn, bindings } of subjects) {
      if (!byId.has(id)) byId.set(id, { id, meanings: [], dependsOn: new Set(), usedBy: [], questions: [] });
      const subject = byId.get(id);
      subject.meanings.push({ name, meaning });
      for (const other of dependsOn) subject.dependsOn.add(other);
      for (const question of new Set(bindings.flatMap((b) => b.questions))) subject.questions.push({ name, id: question });
    }
  }
  const all = sortedBy(byId.values(), (s) => s.id);
  for (const subject of all) {
    subject.varies = new Set(subject.meanings.map((m) => m.meaning)).size > 1;
    subject.dependsOn = sortedBy(subject.dependsOn);
    for (const other of subject.dependsOn) byId.get(other).usedBy.push(subject.id);
  }
  return all;
}
