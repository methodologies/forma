// Intent supplies the Checks, the ties in force and their hashes (checks.md §project, §intent, §reading).
import { lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  findRoot, isCheckId, isRecordId, kindOf, printDiagnostic, readProject, readProjectFile, testsInForce,
} from '@methodologies/intent';
import { isDeepStrictEqual as equal } from 'node:util';
import { sortedBy } from '../record/json.mjs';

// Keep the exact read for snapshot(), including records that have no Check. The public reading holds no absolute paths or Maps.
const projects = new WeakMap();

function entry(path, name) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (stat?.isSymbolicLink()) throw new Error(`${name} is a symbolic link. Use the real file or folder in the project.`);
  return stat;
}

function codePath(root, codeRoot) {
  const help = 'Keep the configured Intent code paths inside the project.';
  if (typeof codeRoot !== 'string' || !codeRoot || codeRoot.includes('\0')) throw new Error(help);
  const path = relative(root, resolve(root, codeRoot));
  if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) throw new Error(help);
  let dir = root;
  for (const part of path.split(sep)) {
    dir = join(dir, part);
    if (!entry(dir, `An entry on the path to ${path}`)?.isDirectory()) break;
  }
}

function openProject(root) {
  if (typeof root !== 'string' || !root || root.includes('\0') || !entry(resolve(root), 'The project folder')?.isDirectory()) {
    throw new Error('Give --project an existing project folder.');
  }
  root = resolve(root);
  const real = realpathSync(root);
  if (dirname(real) !== real && findRoot(dirname(real))) {
    throw new Error('This folder is inside an Intent project. Use --project to select its root. Forma cannot nest Intent projects.');
  }
  const folder = entry(join(root, 'intent'), 'intent/');
  if (!folder) return null;
  if (!folder.isDirectory() || !entry(join(root, 'intent/intent.json'), 'intent/intent.json')?.isFile()) {
    throw new Error('Restore intent/intent.json as a regular file or use --project to select the Intent project root.');
  }
  const { code } = readProjectFile(root).project;
  for (const path of code) codePath(root, path);
  const project = readProject(root, { index: false });
  const errors = project.diagnostics.filter((d) => d.severity === 'error');
  if (errors.length) throw new Error([...errors.map(printDiagnostic), 'Fix the errors and run forma intent validate.'].join('\n'));
  // Even an inactive test tie can name a file outside the configured code roots.
  for (const record of project.records.values()) {
    if (record.place && record.relations.some((r) => r.verb === 'applies')) codePath(root, record.place);
  }
  return project;
}

function containingSection(owner, line) {
  const headings = owner.sections.filter((s) => s.kind === 'prose' && s.line !== null);
  const index = headings.findLastIndex((s) => s.line < line);
  const name = headings[index]?.name ?? '';
  const repeated = headings.some((s, i) => i !== index && s.name === name);
  return repeated ? { section: name, sectionNumber: index + 1 } : { section: name };
}

function describe(project, check) {
  const { id, claim, holdsWhen, failsWhen, evidence, limits, record, line, hash, appliedBy } = check;
  const owner = project.records.get(record);
  const { section: name, sectionNumber } = containingSection(owner, line);
  const section = sectionNumber ? `${name} (section ${sectionNumber})` : name;
  const ties = testsInForce(project, id).map((tie) => `${tie.path} ${JSON.stringify(tie.test)}`);
  return {
    id, claim, holdsWhen, failsWhen, evidence, limits, record, file: owner.file, title: owner.title,
    summary: owner.summary, line, section, hash, method: appliedBy, effective: kindOf(project, check), tests: sortedBy(new Set(ties)),
  };
}

function readIfPresent(root) {
  let project;
  try {
    project = openProject(root);
  } catch (error) {
    if (!error.syscall) throw error;
    throw new Error(`Cannot open the Intent project (${error.code}). Check the project folder and code roots.`);
  }
  if (!project) return null;
  const reading = { checks: sortedBy(project.checks.values(), (c) => c.id).map((c) => describe(project, c)) };
  projects.set(reading, project);
  return reading;
}

/** Every Check, including those no examination names (checks.md §reading). */
export function readIntent(root) {
  const intent = readIfPresent(root);
  if (!intent) throw new Error('No Intent project here. Use forma intent start to create one.');
  return intent;
}

/** The Check hash leaves the method and section out. Track each separately from the records' meanings (checks.md §intent). */
export function snapshot(intent, checkId, relies = []) {
  return capture(intent, checkId, relies, (reason) => { throw new Error(reason); });
}

function capture(intent, checkId, relies, onMissing) {
  const project = projects.get(intent);
  if (!project) throw new Error('Read the Intent project with readIntent before taking a snapshot.');
  if (!isCheckId(checkId)) throw new Error('Give a full Intent Check ID from forma checks.');
  const check = project.checks.get(checkId);
  if (!check) throw new Error(`Intent has no Check ${checkId}. Run forma checks to see its Checks.`);
  if (!Array.isArray(relies) || relies.some((id) => !isRecordId(id))) throw new Error('Give relies as a list of Intent record IDs.');
  const records = {};
  for (const id of sortedBy(new Set([check.record, ...relies]))) {
    const hash = project.records.get(id)?.meaningHash;
    if (hash) records[id] = hash;
    else onMissing(`Intent has no record ${id}. Check the ID with forma intent read ${id}.`);
  }
  const { hash, method, effective, tests } = describe(project, check);
  const section = containingSection(project.records.get(check.record), check.line);
  return { check: hash, ...section, method, effective, tests, records };
}

// Linking requires a live Check. Reading keeps the saved claim even if the entire project disappears.
export function intentContext(root) {
  try {
    const intent = readIfPresent(root);
    if (!intent) return { status: 'absent', problem: null, checks: [] };
    return Object.assign(intent, { status: 'available', problem: null });
  } catch (error) {
    return { status: 'unavailable', problem: error.message, checks: [] };
  }
}

export function newLink(root, check, because, relies, revision) {
  const intent = readIntent(root);
  const basis = snapshot(intent, check, relies);
  const { claim } = intent.checks.find((c) => c.id === check);
  return { check, claim, because, relies, revision, basis };
}

const labels = {
  check: 'Check text', section: 'Containing section', method: 'Declared method',
  effective: 'Effective method', tests: 'Active test ties',
};

export function describeLink(intent, { basis, ...link }, revision) {
  const review = [];
  if (link.revision !== revision) review.push('Examination changed since revision ' + link.revision + '.');
  if (intent.status !== 'available') {
    review.push(intent.problem ?? 'Intent is absent from this project.');
    return { ...link, review, status: 'unavailable' };
  }
  if (!intent.checks.some((c) => c.id === link.check)) {
    review.push('Intent has no Check ' + link.check + '.');
    return { ...link, review, status: 'missing' };
  }
  try {
    const live = capture(intent, link.check, link.relies, (reason) => review.push(reason));
    for (const [key, label] of Object.entries(labels)) {
      if (!equal(basis[key], live[key]) || (key === 'section' && basis.sectionNumber !== live.sectionNumber)) {
        review.push(label + ' changed.');
      }
    }
    for (const [id, hash] of Object.entries(live.records)) {
      if (basis.records[id] !== hash) review.push('Record meaning changed for ' + id + '.');
    }
  } catch (error) { review.push(error.message); }
  return { ...link, review, status: review.length ? 'review' : 'current' };
}
