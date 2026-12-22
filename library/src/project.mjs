// Project discovery and managed files. See spec/project.md.
import {
  closeSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync,
  unlinkSync, writeFileSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { theoryLabel } from './browse.mjs';
import { unmatched } from './branches.mjs';
import { rules } from './view-rules.mjs';
import { uniqueJSON } from './checks/json.mjs';
import { jsonText, sealed, sortedBy, unseal } from './record/json.mjs';

export function requireThat(ok, reason) {
  if (!ok) throw new Error(reason);
}

/** One declaration that leads nowhere takes nothing else away. With a list in
 * `lost`, the reason goes there and the reading goes on. */
export function attempt(lost, work, otherwise) {
  if (!lost) return work();
  try { return work(); }
  catch (error) { lost.push(error.message); return otherwise; }
}

export function id(name, label = 'ID') {
  requireThat(typeof name === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(name),
    `Invalid ${label} “${name}”. Use a lower-case letter, then lower-case letters, digits or hyphens (64 characters at most).`);
  return name;
}

/** The name an entry of a list has to give itself. */
export function entryID(item, where) {
  requireThat(item?.id !== undefined, `Every entry in ${where} needs an id.`);
  return item.id;
}

/** What is at a path, or nothing. Below a file there is nothing either. */
export function stat(path) {
  try { return lstatSync(path, { throwIfNoEntry: false }); }
  catch (error) { if (error.code !== 'ENOTDIR') throw error; }
}
const portable = (path) => path.split(sep).join('/');
export const relativeTo = (root, path) => portable(relative(root, path)) || '.';
export const shellArgument = (value) => /^[a-zA-Z0-9_./-]+$/.test(value) ? value : "'" + value.replaceAll("'", "'\\''") + "'";
// A name can look like an option. Whatever follows -- is a name.
export const shellPath = (...paths) => (paths.some((path) => path.startsWith('-')) ? '-- ' : '') + paths.map(shellArgument).join(' ');
// A root name stands on its own until another area also uses it.
// Portable output without a project inventory fixes the root with ./.
export function theoryArgument(key, namesInAreas) {
  const label = theoryLabel(key);
  const qualify = !label.includes('/') && (!namesInAreas || namesInAreas.has(label));
  return shellArgument(label.startsWith('-') || qualify ? './' + label : label);
}
export const commandAt = (dir = '.') => 'forma --project ' + shellArgument(dir.startsWith('-') ? './' + dir : dir);
// The system names a file by its place on this machine. That place has no
// business in a reading somebody can pass on.
export function reach(label, work) {
  try { return work(); }
  catch ({ code }) { throw Object.assign(new Error(`Cannot open ${label}. ${code}.`), { code }); }
}
export const entries = (path, label = basename(path)) =>
  reach(label, () => sortedBy(readdirSync(path, { withFileTypes: true }), (entry) => entry.name));
export function safeName(path) {
  requireThat(typeof path === 'string' && path.isWellFormed() && !isAbsolute(path) &&
    !/[\0-\x1f\\:#]/.test(path) && path.split('/').every((part) =>
      part && part !== '.' && part !== '..' && !/^\.git$/i.test(part)),
  `Unsafe path “${path}”. Use a relative path with forward slashes inside the project.`);
  return path;
}

// Unqualified application files belong to the area. An explicit
// project: path can name a sibling, without allowing parent traversal.
export function applicationFile(name) {
  const shared = typeof name === 'string' && name.startsWith('project:');
  return { shared, path: safeName(shared ? name.slice('project:'.length) : name) };
}

export function applicationPath(area, name) {
  const { shared, path } = applicationFile(name);
  return shared ? path : posix.join(posix.dirname(area), path);
}

// Walk existing components, including a dangling link at the destination.
export function inside(root, path) {
  let current = root;
  for (const name of safeName(path).split('/')) {
    current = join(current, name);
    const here = relativeTo(root, current), info = reach(here, () => stat(current));
    requireThat(!info?.isSymbolicLink(), `Refusing symbolic link ${here}.`);
    if (info?.isDirectory()) {
      requireThat(!reach(here, () => stat(join(current, '.git'))), `${path} crosses into a nested Git project.`);
      requireThat(!hasView(current), `${path} crosses into a separate Forma project. Run Forma from its own root.`);
    }
  }
  return current;
}

export function bytes(root, path, limit = 64 * 1024 * 1024) {
  const source = inside(root, path);
  const info = stat(source);
  requireThat(info?.isFile(), `No regular file at ${path}.`);
  requireThat(info.size <= limit, `${path} exceeds ${limit} bytes.`);
  try { return readFileSync(source); }
  catch (error) { throw new Error(`Cannot read ${path}. ${error.code}.`); }
}

// Preserve BOM in the decoded string so a saved source represents its bytes exactly.
export const decodeText = (data) => new TextDecoder('utf8', { fatal: true, ignoreBOM: true }).decode(data);

export function read(root, path, limit) {
  return decodeText(bytes(root, path, limit));
}

const reserved = new Set(['components', 'theories']);

// The data of a service can lie beside the code and belong to somebody
// else. A closed folder shows itself when it is opened, and asking every
// folder first would cost each command its time.
function opened(path) {
  return attempt([], () => ({ marked: !!stat(join(path, '.git')), below: entries(path) }));
}
// A folder with a .git of its own is another project.
const ours = (path) => stat(path)?.isDirectory() && opened(path)?.marked === false;

// A checkout or someone's collection of repositories can itself be
// called "forma" or "intent". Only a recognisable record marks an owner.
function ownsRecords(dir) {
  const intent = join(dir, 'intent'), area = join(dir, 'forma');
  if (ours(intent) && stat(join(intent, 'intent.json'))?.isFile()) return true;
  if (ours(area) && stat(join(area, 'system.json'))?.isFile()) return true;
  const containsTheory = (path) => ours(path) && entries(path).some((child) =>
    (path !== area || !reserved.has(child.name)) &&
    child.isDirectory() && !child.name.startsWith('.') && ours(join(path, child.name)) &&
    stat(join(path, child.name, 'theory.json'))?.isFile());
  return containsTheory(area) || (ours(area) && containsTheory(join(area, 'theories')));
}

// A broken marker still closes the boundary. An enclosing project never
// has to read, parse or trust a nested project's view.
const viewPath = 'forma/view.json';
function hasView(dir) {
  const area = join(dir, 'forma');
  return ours(area) && !!stat(join(area, 'view.json'));
}

function projectView(root, theories, hasSystem) {
  if (!hasView(root)) return { view: rules(undefined, hasSystem) };
  // A view is a reading aid. Keep path protections and the boundary
  // even when the declaration itself cannot be parsed.
  inside(root, viewPath);
  try {
    const view = rules(uniqueJSON(read(root, viewPath, 1024 * 1024)), hasSystem);
    const warnings = unmatched(view.views, theories.keys());
    return { view: warnings.length ? { ...view, warnings } : view };
  } catch (error) {
    const viewError = viewPath + ' — ' + error.message;
    return { viewError, view: { ...rules(undefined, hasSystem), warnings: [viewError + ' Showing the default views.'] } };
  }
}

export function createRoot(root, title) {
  const view = rules({ format: 1, title });
  // Omit derived dimensions so the first system declaration can add
  // participant and interaction routes without editing the team's file.
  const data = jsonText({ format: view.format, title: view.title, groupBy: view.groupBy });
  requireThat(Buffer.byteLength(data) <= 64 * 1024, 'Choose a shorter project title.');
  const path = inside(root, viewPath);
  requireThat(!stat(path), 'This project already has forma/view.json. Edit it to change the view.');
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data, { flag: 'wx' });
  return { root, view };
}

export function boundary(cwd = process.cwd(), project) {
  const start = realpathSync(resolve(cwd, project || '.'));
  requireThat(stat(start)?.isDirectory(), `No project directory at ${start}.`);
  if (project) return start;
  let owner;
  for (let dir = start; ; dir = dirname(dir)) {
    if (stat(join(dir, '.git')) || hasView(dir)) return dir;
    // Discovery cannot descend back into an excluded directory. Do not
    // accidentally open a different project one level above it.
    if (!eligible(basename(dir))) return owner ?? start;
    if (!owner && ownsRecords(dir)) owner = dir;
    if (dirname(dir) === dir) return owner ?? start;
  }
}

const skip = new Set(['node_modules', 'vendor', 'dist', 'out', 'build', 'target', 'coverage', '__pycache__']);
const eligible = (part) => !part.startsWith('.') && !skip.has(part);

export function areaPath(root, path) {
  const parts = safeName(path).split('/');
  requireThat(parts.pop() === 'forma' && parts.every((name) => eligible(name) && name !== 'forma'),
    `Use an area ending in forma inside the project, such as editor/forma.`);
  return inside(root, path);
}

export function inAnotherRoot(project, path) {
  return project.nested.some((dir) => path === dir || path.startsWith(dir + '/'));
}

export function discover(root, area) {
  if (area) areaPath(root, area);
  const theories = new Map();
  const areas = [], nested = [], closed = [], systemAreas = [], accountAreas = [];
  let grouped = false;
  // A closed folder can hold an area as well as anything else. Remember
  // each one, so that no reading claims to have looked there.
  function open(path) {
    const found = opened(path);
    if (!found) closed.push(relativeTo(root, path));
    return found;
  }
  function walk(dir, below) {
    for (const entry of below) {
      if (!entry.isDirectory() || !eligible(entry.name)) continue;
      const path = join(dir, entry.name), found = open(path);
      if (!found || found.marked) continue;
      if (entry.name !== 'forma') {
        if (hasView(path)) nested.push(relativeTo(root, path));
        else walk(path, found.below);
        continue;
      }
      const place = relativeTo(root, path);
      if (stat(join(path, 'system.json'))) {
        systemAreas.push(place);
        areas.push(place);
      }
      // A closed folder groups the theories as well as an open one. Beside
      // it a new theory could take a name that is in use there.
      const inner = (name) => {
        if (!stat(join(path, name))?.isDirectory()) return;
        const found = open(join(path, name));
        if (!found?.marked) grouped = true;
        return found;
      };
      const components = stat(join(path, 'components'));
      if (components && (!components.isDirectory() || inner('components')?.marked === false)) {
        accountAreas.push(place);
        if (areas.at(-1) !== place) areas.push(place);
      }
      const names = new Set();
      function scan(parent, below) {
        for (const child of below) {
          if (!child.isDirectory() || child.name.startsWith('.')) continue;
          const folder = join(parent, child.name), key = relativeTo(root, folder);
          const found = opened(folder), shared = parent === path && reserved.has(child.name);
          // Only a theory belongs here. A closed one stays in the review
          // with its reason, and the others stay readable.
          if (found ? found.marked || !stat(join(folder, 'theory.json')) : shared) continue;
          requireThat(!shared, `${place}/${child.name} is reserved. Put the theory in ${place}/theories/NAME.`);
          requireThat(!names.has(child.name), 'Duplicate theory ' + child.name + ' in ' + place + ' and its theories folder.');
          names.add(child.name);
          theories.set(key, { key, area: place, name: child.name, folder, owner: dir });
          if (areas.at(-1) !== place) areas.push(place);
        }
      }
      scan(path, found.below);
      const collection = inner('theories');
      if (collection?.marked === false) scan(join(path, 'theories'), collection.below);
    }
  }
  walk(root, entries(root));
  const selection = sortedBy([...theories.values()].filter((x) => !area || x.area === area), (x) => x.key);
  function select(name, { projectWide = false } = {}) {
    const candidates = projectWide ? [...theories.values()] : selection;
    const found = candidates.filter((x) => name === x.name || name === x.key || name === theoryLabel(x.key) ||
      name === './' + theoryLabel(x.key));
    if (projectWide) requireThat(found.length, 'Missing theory ' + name + '. Check the project boundary.');
    else requireThat(found.length, `No theory “${name}”${area ? ' in ' + area : ''}. See forma areas.`);
    requireThat(found.length === 1, `Ambiguous theory “${name}”. Choose ${found.map((x) => x.key).join(' or ')}.`);
    return found[0];
  }
  const namesInAreas = new Set([...theories.values()].filter((t) => t.area !== 'forma').map((t) => t.name));
  return { root, ...projectView(root, theories, systemAreas.length > 0), nested, closed, area, systemAreas, accountAreas,
    grouped: grouped || !!accountAreas.length, areas: sortedBy(areas), theories, selection, select, namesInAreas };
}

export function createTheory(project, name, files) {
  const place = project.area ?? 'forma';
  areaPath(project.root, place);
  id(name, 'theory ID');
  const parent = project.grouped ? place + '/theories' : place;
  const area = inside(project.root, parent);
  requireThat(!project.theories.has(place + '/' + name), place + '/' + name + ' already exists. Choose a new theory ID.');
  requireThat(parent !== place || !reserved.has(name),
    'The folder ' + place + '/' + name + ' is reserved. Choose another theory ID.');
  const target = join(area, name);
  mkdirSync(area, { recursive: true });
  const stage = join(area, '.creating-' + randomUUID());
  mkdirSync(stage);
  let view;
  try {
    for (const [path, content] of Object.entries(files)) {
      const file = inside(stage, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content, { flag: 'wx' });
    }
    // Look at the last moment. Another command may have been quicker.
    requireThat(!stat(target), `${place}/${name} already exists. Choose a new theory ID.`);
    if (!hasView(project.root)) {
      createRoot(project.root);
      view = viewPath;
    }
    renameSync(stage, target);
  } finally {
    if (stat(stage)) rmSync(stage, { recursive: true, force: true });
  }
  return { theory: parent + '/' + name, files: Object.keys(files), ...(view && { view }) };
}

export function records(theory, kind, decode = (data, label) => unseal(decodeText(data), label)) {
  const dir = inside(theory.folder, kind), found = stat(dir);
  if (!found) return [];
  requireThat(found.isDirectory(), theory.key + '/' + kind + ' must be a folder.');
  return entries(dir).filter((entry) => entry.name.endsWith('.json')).map(({ name }) => {
    const path = kind + '/' + name;
    const value = decode(bytes(theory.folder, path, 128 * 1024 * 1024), theory.key + '/' + path);
    requireThat(value.format === 1 && value.kind === kind && value.id + '.json' === name &&
      value.theory === theory.name, `Wrong record at ${theory.key}/${path}.`);
    return value;
  });
}

export function locked(theory, work) {
  const file = inside(theory.folder, '.write.lock');
  try {
    writeFileSync(file, String(process.pid) + '\n', { flag: 'wx' });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    throw new Error(`Another writer holds ${theory.key}/.write.lock. Check the process there before removing a stale lock.`);
  }
  try { return work(); } finally { unlinkSync(file); }
}

function newRecord(name, kind, id, data) {
  const record = { format: 1, theory: name, kind, id, at: new Date().toISOString(), ...data };
  return sealed(record);
}

// Install only a complete file. A new run cannot clobber an existing one,
// even if another process appeared between a directory read and installation.
export function install(theory, kind, key, data, replace = false) {
  const record = newRecord(theory.name, kind, key, data);
  const path = kind + '/' + record.id + '.json';
  const file = inside(theory.folder, path);
  const stage = join(dirname(file), '.' + randomUUID());
  const content = jsonText(record);
  requireThat(Buffer.byteLength(content) <= 128 * 1024 * 1024, 'Run exceeds 128 MiB. Record fewer experiments at once.');
  mkdirSync(dirname(file), { recursive: true });
  const fd = openSync(stage, 'wx');
  try {
    try {
      writeFileSync(fd, content);
      fsyncSync(fd);
    } finally { closeSync(fd); }
    if (replace && kind !== 'runs') renameSync(stage, file);
    else linkSync(stage, file);
  } finally {
    if (stat(stage)) unlinkSync(stage);
  }
  return JSON.parse(content);
}
