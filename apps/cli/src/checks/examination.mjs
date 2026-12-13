// Examination identity, revisions and runs (checks.md). Intent is consulted for
// linking and for the reading, never for admitting models or computing their answers.
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';
import { sortedBy, timeText } from '../record/json.mjs';
import { FORMA_VERSION } from '../version.mjs';
import { describeLink, intentContext, newLink } from './intent.mjs';
import { examinations, identifier, manifestText, readPacket, record, save, validatePacket } from './records.mjs';
import { check, describeSubjects, designHashes, distinct, system, text } from './subjects.mjs';
import { adapter, operation, runBasis } from './tools.mjs';

function byName(root, name) {
  const value = record(root, name);
  check(value, 'No examination named ' + name + '. Run forma read.');
  return value;
}

function number(value) {
  check(/^[1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value)), 'Give a positive decimal revision number.');
  return Number(value);
}

function selected(value, revision) {
  if (revision === undefined) return value.revisions.at(-1);
  const past = value.revisions[number(revision) - 1];
  check(past, 'No revision ' + revision + ' of ' + value.name + '.');
  return past;
}

export async function initialise(root, name, question) {
  check(!record(root, name), 'That examination already exists. Use forma read ' + name + '.');
  return store(root, { manifest: { name, question, questions: [] }, files: {} });
}

export async function store(root, packet, replace) {
  validatePacket(packet);
  const { manifest, files } = packet;
  const { name, questions } = manifest;
  const prior = record(root, name);
  const latest = prior?.revisions.at(-1);
  if (replace !== undefined) {
    check(number(replace) === latest?.revision, latest
      ? 'The current revision of ' + name + ' is ' + latest.revision + '. Read it before replacing it.'
      : 'No examination named ' + name + ' to replace.');
  }
  for (const q of questions) adapter(q).validate(q, files);
  const hashes = designHashes(root, manifest);
  const unchanged = latest && equal(latest.manifest, manifest) && equal(latest.files, files) && equal(latest.hashes, hashes);
  const info = { name, questions: questions.map((q) => q.id) };
  if (unchanged) return { ...info, revision: latest.revision, changed: false };
  check(!prior || replace !== undefined,
    'Read ' + name + ' before revising it. Supply --replace with the current revision number.');
  const revision = (latest?.revision ?? 0) + 1;
  const edition = { revision, at: timeText(), manifest, files, hashes, runs: [] };
  const revisions = [...(prior?.revisions ?? []), edition];
  await save(root, prior, { format: 2, name, revisions, links: prior?.links ?? [] }, () => {
    check(equal(hashes, designHashes(root, manifest)), 'A cited design page changed. Review it before saving.');
  });
  return { ...info, revision, changed: true };
}

export const saveFolder = (root, dir, replace) => store(root, readPacket(dir), replace);

export function unpack(root, name, folder, revision) {
  const edition = selected(byName(root, name), revision);
  const { manifest, files } = edition;
  mkdirSync(folder);
  for (const [file, source] of Object.entries({ ...files, 'examination.json': manifestText(manifest) })) {
    writeFileSync(join(folder, file), source, { flag: 'wx' });
  }
  return { name, revision: edition.revision, files: ['examination.json', ...Object.keys(files)] };
}

export async function link(root, name, id, because, relies = []) {
  check(text(because), 'Explain how this examination bears on the Check with --because TEXT.');
  check(distinct(relies), 'Give --relies distinct record IDs separated by commas.');
  const value = byName(root, name);
  const revision = value.revisions.length;
  const read = () => newLink(root, id, because, relies, revision);
  const item = read();
  const links = sortedBy([...value.links.filter((l) => l.check !== id), item], (l) => l.check);
  await save(root, value, { ...value, links }, () => {
    check(equal(read(), item), 'Intent changed during linking. Read the Check again.');
  });
  return { name, check: id, revision, because, relies: item.relies };
}

export async function unlink(root, name, id) {
  const value = byName(root, name);
  const links = value.links.filter((l) => l.check !== id);
  check(links.length < value.links.length, name + ' has no link to ' + id + '.');
  await save(root, value, { ...value, links });
  return { name, check: id };
}

export async function examine(root, name, id) {
  const value = byName(root, name);
  const edition = selected(value);
  const { manifest, files, revision } = edition;
  const chosen = manifest.questions.filter((q) => id === undefined || q.id === id);
  check(chosen.length, id ? 'No question ' + id + ' in ' + name + '.' : 'No native questions yet. Unpack ' + name + ' and add one.');
  const runs = [];
  for (const q of chosen) {
    const tool = adapter(q);
    tool.validate(q, files);
    const result = await tool.run(q, files, realpathSync(root));
    const basis = runBasis(operation(q, files), FORMA_VERSION);
    runs.push({ id: q.id, basis, forma: FORMA_VERSION, at: timeText(), result });
  }
  const revisions = [...value.revisions.slice(0, -1), { ...edition, runs: [...edition.runs, ...runs] }];
  await save(root, value, { ...value, revisions });
  return { name, revision, questions: chosen.map((q, i) => ({ ...q, ...runs[i], fromRevision: revision, current: true })) };
}

function describeEdition(root, edition, latest) {
  const { revision, at, manifest, files, runs } = edition;
  const subjects = describeSubjects(root, edition);
  const questions = manifest.questions.map((q) => {
    const input = operation(q, files);
    const key = q.id + ':' + input;
    const previous = runs.filter((r) => r.id === q.id).map(({ id, ...run }) => ({ ...run, fromRevision: revision }));
    if (previous.length) latest.set(key, previous.pop());
    const answer = latest.get(key);
    return { ...q, result: null, ...answer, current: answer?.basis === runBasis(input, FORMA_VERSION), previous };
  });
  return { revision, at, question: manifest.question, files, subjects, transitions: manifest.transitions ?? [], questions };
}

function describe(root, value, intent, revision) {
  const until = selected(value, revision).revision;
  const latest = new Map();
  const history = value.revisions.slice(0, until).map((r) => describeEdition(root, r, latest));
  const live = until === value.revisions.length;
  const links = live ? value.links.map((l) => describeLink(intent, l, until)) : [];
  return { name: value.name, ...history.pop(), history, links };
}

export function formalReading(root, { name, revision, subject, check: id } = {}) {
  check(revision === undefined || name !== undefined, 'Select an examination by name before choosing a revision.');
  const intent = intentContext(root);
  const records = name === undefined ? examinations(root) : [byName(root, identifier(name))];
  let exams = records.map((value) => describe(root, value, intent, revision));
  if (id !== undefined) {
    exams = exams.map((e) => ({ ...e, links: e.links.filter((l) => l.check === id) })).filter((e) => e.links.length);
    intent.checks = intent.checks.filter((c) => c.id === id);
    check(intent.checks.length || exams.length, intent.status === 'unavailable'
      ? 'No saved link to Check ' + id + '. Intent unavailable. ' + intent.problem
      : 'No live or linked Check ' + id + '. Run forma checks.');
  }
  const subjects = system(exams);
  if (subject !== undefined) {
    check(subjects.some((s) => s.id === subject), 'Unknown subject ' + subject + '. Run forma read.');
    exams = exams.filter((e) => e.subjects.some((s) => s.id === subject));
  }
  if (name !== undefined || subject !== undefined) {
    const linked = new Set(exams.flatMap((e) => e.links.map((l) => l.check)));
    intent.checks = intent.checks.filter((c) => linked.has(c.id));
  }
  return { examinations: exams, subjects: subject === undefined ? subjects : subjects.filter((s) => s.id === subject), intent };
}
