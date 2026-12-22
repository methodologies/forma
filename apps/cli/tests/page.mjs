// Follow a published page the way its reader does. Save each file as it is
// printed, run each command block, compare what it prints with the block
// beneath it and make the edits the page asks for.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

// A page holds files, commands, expected output and edits in reading order.
function parts(text) {
  const found = [];
  for (const m of text.matchAll(/^```(sh|text)\n([\s\S]*?)^```$|^\| File \| Replace \| With \|\n\|[-| ]+\|\n((?:\|.*\|\n?)+)|^Save this as `([^`]+)`\.\n\n```\w+\n([\s\S]*?)^```$/gm)) {
    const line = text.slice(0, m.index).split('\n').length;
    if (m[1]) found.push({ line, kind: m[1], body: m[2] });
    else if (m[4]) found.push({ line, kind: 'file', path: m[4], body: m[5] });
    else for (const row of m[3].trim().split('\n')) {
      const [file, replace, by] = row.split('|').slice(1, -1).map((s) => s.trim());
      found.push({ line, kind: 'edit', file: file.replaceAll('`', ''), replace, by });
    }
  }
  return found;
}

// Lines of a printed excerpt appear in the output in this order. An
// ellipsis stands for lines the page leaves out.
export function shows(output, excerpt, line) {
  let from = 0;
  for (const wanted of excerpt.split('\n').filter((s) => s && s !== '…')) {
    const at = output.indexOf('\n' + wanted + '\n', from);
    assert.ok(at >= 0, 'Line ' + line + ' of the page shows “' + wanted + '”. The command printed\n' + output);
    from = at + wanted.length + 1;
  }
}

export function edit(dir, { file, replace, by }) {
  const path = join(dir, file), before = readFileSync(path, 'utf8');
  assert.equal(before.split(replace).length, 2, 'Expected “' + replace + '” once in ' + file + '.');
  writeFileSync(path, before.replace(replace, by));
}

// `forma` is the command under test, a checkout or an installed one.
export function follow(text, dir, forma, env = process.env) {
  const bin = mkdtempSync(join(tmpdir(), 'forma-page-'));
  const name = join(bin, 'forma');
  writeFileSync(name, '#!/bin/sh\nexec ' + forma.map((s) => "'" + s.replaceAll("'", "'\\''") + "'").join(' ') + ' "$@"\n');
  chmodSync(name, 0o755);
  mkdirSync(dir, { recursive: true });
  const done = { file: 0, sh: 0, text: 0, edit: 0 };
  let output;
  try {
    for (const part of parts(text)) {
      done[part.kind]++;
      if (part.kind === 'edit') edit(dir, part);
      else if (part.kind === 'file') {
        mkdirSync(dirname(join(dir, part.path)), { recursive: true });
        writeFileSync(join(dir, part.path), part.body);
      }
      else if (part.kind === 'text') {
        assert.notEqual(output, undefined, 'Line ' + part.line + ' shows output before any command.');
        shows(output, part.body, part.line);
      } else {
        const run = spawnSync('/bin/sh', ['-ec', part.body], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26,
          env: { ...env, PATH: bin + delimiter + env.PATH } });
        assert.equal(run.status, 0, 'Line ' + part.line + ' of the page failed.\n' + run.stdout + run.stderr);
        output = '\n' + run.stdout;
      }
    }
  } finally { rmSync(bin, { recursive: true, force: true }); }
  return done;
}
