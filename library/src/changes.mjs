// Only the CLI's pathless impact command asks Git for names. Model
// reading, execution, project discovery and Explorer do not depend on Git.
import { spawnSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { inAnotherRoot, inside, relativeTo, requireThat as check } from './project.mjs';
import { sortedBy } from './record/json.mjs';

function git(root, args, accept = [0]) {
  const result = spawnSync('git', ['--no-pager', '-C', root, '-c', 'core.fsmonitor=false',
    '-c', 'diff.autoRefreshIndex=false', ...args], {
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' },
    maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
  check(!result.error, 'Cannot read Git changes. Supply paths to forma impact. ' + (result.error?.message ?? ''));
  check(accept.includes(result.status), 'Cannot read Git changes. ' + result.stderr.toString().trim() +
    ' Supply one or more paths to forma impact.');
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

function changed(root, base) {
  check(git(root, ['rev-parse', '--is-inside-work-tree']).trim() === 'true',
    'Use forma impact FILE outside a Git worktree.');
  check(!git(root, ['check-ignore', '--', '.'], [0, 1]),
    'Git ignores this project. Supply paths to forma impact.');
  const rev = base ?? 'HEAD';
  const commit = git(root, ['rev-parse', '--verify', '--quiet', '--end-of-options', rev + '^{commit}'], [0, 1]).trim();
  if (!commit) {
    check(!base && git(root, ['symbolic-ref', '-q', 'HEAD'], [0, 1]).trim(), 'No commit for ' + rev + '.');
  }
  const untracked = git(root, ['ls-files', '-z', '--others', '--exclude-standard', '--', '.']);
  const tracked = commit
    ? git(root, [...noFilters(root), 'diff', '--relative', '--name-only', '--no-renames', '--no-ext-diff', '--no-textconv',
      '--ignore-submodules=all', '-z', commit, '--', '.'])
    : git(root, ['ls-files', '--cached', '-z', '--', '.']);
  // These names only index declared dependencies. No file named by Git is opened.
  const files = sortedBy(new Set((tracked + untracked).split('\0').filter(Boolean)));
  return { files, change: { base: rev, commit: commit || null } };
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
    const path = relativeTo(root, resolve(from, name));
    check(path !== '..' && !path.startsWith('../'),
      'Unsafe path “' + name + '” outside this Forma project. Use forma areas to see the boundary.');
    if (files.has(path)) continue;
    const file = inside(root, path);
    files.add(path);
    // An old name after a move can still have consumers.
    if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) missing.push(path);
  }
  return { files: [...files], missing };
}
