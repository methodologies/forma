import assert from 'node:assert/strict';
import { mkdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { theoryLabel, theoryOf } from '../../../library/src/browse.mjs';
import { boundary } from '../../../library/src/project.mjs';
import { fixture, native, request } from './fixture.mjs';

test('adding an account groups new theories and preserves the addresses of existing work', async (t) => {
  const { root, doIt, write } = fixture(t);
  const old = (await doIt('init', 'before')).theory;
  assert.equal(old, 'forma/before');
  write('src/forma/system.json', { format: 1, participants: [{ kind: 'component', id: 'app', name: 'App' }] });
  write('src/forma/components/app/component.json', { responsibility: 'Deliver requests.' });
  const created = await doIt('init', 'after', '--example');
  assert.equal(created.theory, 'forma/theories/after');
  const other = (await doIt('--area', 'src/forma', 'init', 'after', '--example')).theory;
  assert.equal(other, 'src/forma/theories/after');
  assert.equal(theoryLabel(other), 'src/after');
  assert.equal(theoryOf(other + '/designs/delivery.spock'), other);
  assert.equal(theoryOf('src/forma/components/app/component.json'), undefined);
  assert.equal((await doIt('read', './after')).key, created.theory);
  assert.equal((await doIt('read', 'src/after')).key, other);
  assert.equal((await doIt('read', old)).key, old);
  await assert.rejects(doIt('read', 'after'), /Ambiguous/);
  await assert.rejects(doIt('init', 'before'), /already exists/);
  assert.equal((await doIt('view', 'files', '--theory', 'src/after')).groups
    .flatMap((g) => g.items).find((i) => i.id.endsWith('/theory.json')).label, 'src/after/theory.json');
  write('src/forma/after/theory.json', { format: 4, title: 'Another' });
  await assert.rejects(doIt('areas'), /Duplicate theory/);
  rmSync(join(root, 'src/forma/after'), { recursive: true });
  symlinkSync(join(root, 'src/forma/theories'), join(root, 'src/forma/other'));
  assert.equal((await doIt('read', 'src/after')).key, other);
});

test('area containers cannot be mistaken for theories', async (t) => {
  for (const name of ['components', 'theories']) {
    const { doIt, write } = fixture(t);
    await assert.rejects(doIt('init', name), /reserved/);
    const file = 'forma/' + name + '/theory.json';
    assert.equal(theoryOf(file), undefined);
    write(file, { format: 4, title: 'Misplaced definition' });
    await assert.rejects(doIt('areas'), new RegExp('forma/' + name + ' is reserved'));
  }
});

test('grouped theories use the owning area for watches and imports use the actual path', native, async (t) => {
  const { root, doIt, write, define, save } = fixture(t);
  const owner = 'src/forma/theories/counter';
  const names = ['counter.js', 'project:counter.js'];
  for (const path of ['src/counter.js', 'src/bound.js', 'counter.js']) write(path, 'export const limit = 2;');
  define(owner, [request('limit', 'check', { watch: names }), request('mixed', 'check', { watch: [...names, 'bound.js', 'project:src/bound.js'] })]);
  assert.equal(boundary(join(root, owner)), join(root, 'src'));
  await doIt('root', 'Counter');
  const saved = await doIt('run', 'src/counter', '--name', 'small');
  assert.deepEqual(saved.answers[0].input.watched.map((w) => w.path), ['counter.js', 'src/counter.js']);
  const path = 'forma/theories/other';
  const doc = define(path, [], 'use count {}', 'designs/other.spock');
  doc.models[0].imports = [owner + '#main'];
  save(path, doc);
  assert.deepEqual((await doIt('read', 'other')).models[0].sources, [owner + '#main']);
  mkdirSync(join(root, 'components'));
  renameSync(join(root, 'src'), join(root, 'components/src'));
  assert.equal((await doIt('read', 'counter')).experiments[0].state, 'current');
  assert.equal((await doIt('impact', 'components/src/counter.js')).affected[0].experiment, 'limit');
  assert.equal((await doIt('read', 'other')).review.at(-1).state, 'blocked');
  // From here both names lead to one file. Nobody can say that this move was
  // harmless, although the two files were alike. The second experiment also
  // has two names that lead apart now, so it still counts three files.
  renameSync(join(root, 'components', owner), join(root, 'forma/theories/counter'));
  write('src/bound.js', 'export const limit = 2;');
  write('bound.js', 'export const limit = 3;');
  const { experiments } = await doIt('read', 'counter');
  assert.deepEqual(experiments.map((q) => [q.state, q.reasons.at(-1)]), Array(2).fill(['review', 'watched file src/counter.js']));
});
