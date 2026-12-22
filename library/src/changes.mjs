// Only the CLI's pathless impact command asks Git for names. Model
// reading, execution, project discovery and Explorer do not depend on Git.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdtempSync, realpathSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { inAnotherRoot, inside, relativeTo, requireThat as check, stat } from './project.mjs';
import { sortedBy } from './record/json.mjs';

function git(root, args, accept = [0], env = {}) {
  const result = spawnSync('git', ['--no-pager', '-C', root, '-c', 'core.fsmonitor=false', ...args], {
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', ...env },
    maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
  check(!result.error, 'Cannot read Git changes. Supply paths to forma impact. ' + (result.error?.message ?? ''));
  // Advice from Git can end in a command to copy. Nothing may stick to it.
  check(accept.includes(result.status), 'Cannot read Git changes. ' + result.stderr.toString().trim() + '\nSupply one or more paths to forma impact.');
  return new TextDecoder('utf-8', { fatal: true }).decode(result.stdout);
}

// Even a name-only diff can run a configured clean filter. Compare
// without these programs. A transformed file can appear changed, so
// use the recorded input hashes in review to assess the actual bytes.
function noFilters(root) {
  const keys = git(root, ['config', '-z', '--name-only', '--get-regexp', '^filter\\..*\\.(process|clean)$'], [0, 1]);
  const drivers = new Set(keys.split('\0').filter(Boolean).map((key) => key.slice(0, key.lastIndexOf('.'))));
  return [...drivers].flatMap((key) => {
    check(!/[=\r\n]/.test(key), 'Cannot disable a Git filter. Supply paths to forma impact.');
    return ['-c', key + '.clean=', '-c', key + '.process=', '-c', key + '.required=false'];
  });
}

// Git trusts file times until it has compared the bytes, and keeps what it
// learned in its index. A copied checkout would look changed throughout.
// Let it compare against a copy, so that a reading writes nothing here. The
// copy has to look as old as the index, or older. From a younger one Git
// concludes that a file edited just after the last commit has not changed.
function differing(root, commit) {
  const folder = mkdtempSync(join(tmpdir(), 'forma-impact-')), copy = join(folder, 'index');
  try {
    const index = resolve(root, git(root, ['rev-parse', '--git-path', 'index']).trim());
    if (existsSync(index)) {
      const written = Math.floor(lstatSync(index).mtimeMs / 1000);
      copyFileSync(index, copy);
      utimesSync(copy, written, written);
    }
    // A split index would put half of itself into the folder of Git.
    return git(root, [...noFilters(root), '-c', 'diff.autoRefreshIndex=true', '-c', 'core.splitIndex=false', 'diff', '--relative', '--name-only', '--no-renames',
      '--no-ext-diff', '--no-textconv', '--ignore-submodules=all', '-z', commit, '--', '.'], [0], { GIT_INDEX_FILE: copy });
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

// Git ends with the same status when there is no repository, when it refuses
// to read one and when a worktree has lost its own. Only its words tell them
// apart.
function insideWorktree(root) {
  try { return git(root, ['rev-parse', '--is-inside-work-tree'], [0], { LC_ALL: 'C' }).trim() === 'true'; }
  catch (error) {
    if (/not a git repository \(or any/.test(error.message)) return false;
    throw error;
  }
}

function changed(root, base) {
  check(insideWorktree(root), 'Use forma impact FILE outside a Git worktree.');
  check(!git(root, ['check-ignore', '--', '.'], [0, 1]),
    'Git ignores this project. Supply paths to forma impact.');
  const rev = base ?? 'HEAD';
  const commit = git(root, ['rev-parse', '--verify', '--quiet', '--end-of-options', rev + '^{commit}'], [0, 1]).trim();
  if (!commit) {
    check(!base && git(root, ['symbolic-ref', '-q', 'HEAD'], [0, 1]).trim(), 'No commit for ' + rev + '.');
  }
  const untracked = git(root, ['ls-files', '-z', '--others', '--exclude-standard', '--', '.']);
  const tracked = commit ? differing(root, commit) : git(root, ['ls-files', '--cached', '-z', '--', '.']);
  // These names only index declared dependencies. No file named by Git is opened.
  const files = sortedBy(new Set((tracked + untracked).split('\0').filter(Boolean)));
  return { files, change: { base: rev, commit: commit || null } };
}

// An editor can reach the project through a link above it. Follow links up
// to the last folder that exists, and none that the file itself may be.
function located(path) {
  const rest = [basename(path)];
  for (let dir = dirname(path); ; dir = dirname(dir)) {
    if (existsSync(dir)) return join(realpathSync(dir), ...rest);
    if (dirname(dir) === dir) return path;
    rest.unshift(basename(dir));
  }
}

export function selectionOfFiles(project, from, names, base) {
  const { root } = project;
  if (!names.length) {
    const change = changed(root, base);
    change.files = change.files.filter((path) => !inAnotherRoot(project, path));
    return change;
  }
  check(!base, 'Choose file paths or --base REV for Git changes.');
  const files = new Set(), missing = [];
  for (const name of names) {
    check(name.length > 0, 'Supply a non-empty file path.');
    const given = resolve(from, name), outside = (path) => path === '..' || path.startsWith('../');
    const path = [given, located(given)].map((v) => relativeTo(root, v)).find((v) => !outside(v));
    check(path !== undefined,
      'Unsafe path “' + name + '” outside this Forma project. Use forma areas to see the boundary.');
    if (files.has(path)) continue;
    const file = inside(root, path);
    files.add(path);
    // An old name after a move can still have consumers.
    if (!stat(file)?.isFile()) missing.push(path);
  }
  return { files: [...files], missing };
}
