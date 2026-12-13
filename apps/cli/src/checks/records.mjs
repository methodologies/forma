// One sealed file per examination. Reads neither run engines nor create folders (checks.md, Record and concurrency).
import { lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { withLock } from '../door/lock.mjs';
import { uniqueJSON } from './json.mjs';
import { digestHolds, isTime, jsonText, sealed, sortedBy } from '../record/json.mjs';
import { check, distinct, fields, object, text, texts, validateSubjects } from './subjects.mjs';
import { answerMatches, inputs, operation, runBasis } from './tools.mjs';

const namePattern = /^[a-z][a-z0-9-]{0,63}$/;
const validFile = /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,119}$/;
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });
const maxFile = 1024 * 1024;
const maxRecord = 64 * maxFile;

function directory(path) {
  const s = stat(path);
  check(!s || s.isDirectory(), path + ' must be a real folder, not a link.');
  return !!s;
}

function source(path, max) {
  const s = stat(path);
  check(s?.isFile() && s.size <= max, 'Expected a regular file of at most ' + max + ' bytes at ' + path);
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
}

export function identifier(name) {
  check(typeof name === 'string' && namePattern.test(name), 'Use a lower-case name starting with a letter, then letters, digits or hyphens, up to 64 characters.');
  return name;
}

export function readPacket(dir) {
  check(directory(dir), 'Give a folder holding examination.json and its native files.');
  const entries = readdirSync(dir).sort();
  check(entries.length <= 64 && entries.includes('examination.json'), 'Supply examination.json and at most 63 native files.');
  const native = [];
  let manifest;
  for (const file of entries) {
    check(validFile.test(file), 'Use a plain ASCII file name in the packet: ' + file);
    const content = source(join(dir, file), maxFile);
    if (file === 'examination.json') {
      try { manifest = uniqueJSON(content); }
      catch (error) { throw new Error('Cannot read examination.json: ' + error.message); }
    } else native.push([file, content]);
  }
  return { manifest, files: Object.fromEntries(native) };
}

export function manifestText(manifest) {
  const pretty = jsonText(manifest);
  return Buffer.byteLength(pretty) <= maxFile ? pretty : JSON.stringify(manifest);
}

export function validatePacket({ manifest, files, hashes }) {
  fields(manifest, ['name', 'question', 'questions'], 'examination.json', ['subjects', 'transitions']);
  check(Buffer.byteLength(JSON.stringify(manifest)) <= maxFile, 'Keep examination.json within 1 MiB.');
  identifier(manifest.name);
  check(text(manifest.question), 'Give the design concern in question.');
  const { questions } = manifest;
  check(Array.isArray(questions) && questions.length <= 32, 'Give questions as a list of at most 32 operations.');
  check(object(files) && Object.keys(files).length <= 63, 'Supply at most 63 native files.');
  const names = new Set(['examination.json']);
  for (const [key, value] of Object.entries(files)) {
    check(validFile.test(key) && !names.has(key.toLowerCase()) && text(value) && Buffer.byteLength(value) <= maxFile, 'Invalid or duplicate packet file: ' + key);
    names.add(key.toLowerCase());
  }
  const seen = new Set();
  for (const q of questions) {
    const strings = ['id', 'ask', 'engine', 'operation', 'file', 'target', 'scope'];
    if (q?.engine === 'tlc') strings.push('config');
    fields(q, [...strings, 'assumptions', 'limits'], 'Each question');
    check(strings.every((k) => text(q[k])) && texts(q.assumptions) && texts(q.limits) && q.limits.length,
      'Supply nonblank question fields, assumptions as a list and at least one explicit limit.');
    check(!seen.has(identifier(q.id)), 'Duplicate question: ' + q.id);
    seen.add(q.id);
    check(Object.hasOwn(files, q.file) && inputs(q, files).every((f) => Object.hasOwn(files, f)),
      'Missing native input for ' + q.id + '.');
  }
  validateSubjects(manifest, files, hashes);
}

function validateEdition(edition, name, revision) {
  fields(edition, ['revision', 'at', 'manifest', 'files', 'hashes', 'runs'], 'Each examination revision');
  check(edition.revision === revision && isTime(edition.at) && edition.manifest?.name === name &&
    object(edition.hashes) && Array.isArray(edition.runs), 'Invalid revision of ' + name + '.');
  validatePacket(edition);
  const bases = new Map();
  for (const run of edition.runs) {
    fields(run, ['id', 'basis', 'at', 'forma', 'result'], 'Each saved run');
    const q = edition.manifest.questions.find((q) => q.id === run.id);
    check(q, 'Unknown question in a saved run of ' + name + '.');
    if (!bases.has(run.id)) bases.set(run.id, operation(q, edition.files));
    const r = run.result;
    check(text(run.forma) && isTime(run.at) && run.basis === runBasis(bases.get(run.id), run.forma) &&
      object(r) && text(r.version) && text(r.detail) && object(r.native) &&
      Array.isArray(r.steps) && r.steps.every((s) => text(s?.label) && object(s.values)) && answerMatches(q, r),
    'Invalid saved answer in ' + name + '.');
  }
}

function validateRecord(value, name) {
  fields(value, ['format', 'name', 'revisions', 'links', 'digest'], 'An examination');
  check(value.format === 2 && value.name === name && Array.isArray(value.revisions) && value.revisions.length > 0 &&
    Array.isArray(value.links), 'Mismatched examination: ' + name);
  value.revisions.forEach((edition, i) => validateEdition(edition, name, i + 1));
  const ids = new Set();
  for (const link of value.links) {
    fields(link, ['check', 'claim', 'because', 'relies', 'revision', 'basis'], 'Each link');
    check(text(link.check) && !ids.has(link.check) && text(link.claim) && text(link.because) && distinct(link.relies) &&
      Number.isSafeInteger(link.revision) && link.revision > 0 && link.revision <= value.revisions.length,
      'Invalid or duplicate Intent link in ' + name + '.');
    ids.add(link.check);
    const b = link.basis;
    fields(b, ['check', 'section', 'method', 'effective', 'tests', 'records'], 'The Check basis', ['sectionNumber']);
    check(b.sectionNumber === undefined || (text(b.section) && Number.isSafeInteger(b.sectionNumber) && b.sectionNumber > 0),
      'Invalid Intent section number in ' + name + '.');
    check(text(b.check) && typeof b.section === 'string' && (b.method === null || text(b.method)) && text(b.effective) &&
      texts(b.tests) && object(b.records) && Object.values(b.records).every(text), 'Invalid Check basis in ' + name + '.');
  }
}

const pathOf = (root, name) => join(root, '.forma/examinations', identifier(name) + '.json');

export function record(root, name) {
  const path = pathOf(root, name);
  if (!directory(join(root, '.forma')) || !directory(dirname(path)) || !stat(path)) return null;
  const { ok, value, says } = digestHolds(source(path, maxRecord));
  check(ok, 'Restore ' + path + ' from version control. ' + says);
  validateRecord(value, name);
  return value;
}

export function examinations(root) {
  const folder = join(root, '.forma/examinations');
  if (!directory(join(root, '.forma')) || !directory(folder)) return [];
  const entries = readdirSync(folder).filter((x) => !x.startsWith('.'));
  return sortedBy(entries, (entry) => entry.slice(0, -5)).map((entry) => {
    check(entry.endsWith('.json'), 'Unexpected examination file: ' + entry);
    const name = identifier(entry.slice(0, -5));
    const value = record(root, name);
    check(value, 'Examination disappeared during reading: ' + name);
    return value;
  });
}

// Repeat all volatile checks under the writer lock. A slow model run never holds it.
export async function save(root, prior, next, confirm = () => {}) {
  const path = pathOf(root, next.name);
  const { value, text: bytes } = sealed({ ...next, digest: '' });
  check(Buffer.byteLength(bytes) <= maxRecord, 'The examination exceeds 64 MiB. Start a separate examination.');
  validateRecord(value, next.name);
  for (const folder of ['work', 'work/tmp', '.forma']) directory(join(root, folder));
  return withLock(root, () => {
    const current = record(root, next.name);
    check(current?.digest === prior?.digest, 'The record changed during this operation. Read it again.');
    confirm();
    if (value.digest === current?.digest) return current;
    mkdirSync(dirname(path), { recursive: true });
    const tmp = join(dirname(path), '.' + randomUUID());
    writeFileSync(tmp, bytes, { flag: 'wx' });
    try { renameSync(tmp, path); }
    catch (error) { unlinkSync(tmp); throw error; }
    return value;
  });
}
