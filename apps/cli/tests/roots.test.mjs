import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, repository } from './fixture.mjs';
import { command } from '../src/commands.mjs';
import { print } from '../src/print.mjs';
import { projectBoundary, projectReader } from '../../../library/src/index.mjs';

test('one checkout keeps related areas together and gives a program an independent view', async (t) => {
  const { root, doIt, write, read } = fixture(t);
  const git = repository(root);
  const child = join(root, 'programs/inbox');
  mkdirSync(child, { recursive: true });
  await doIt('root', 'Services');
  await doIt('init', 'send', '--example', '--topic', 'Delivery');
  await doIt('init', 'receipt', '--area', 'shared/forma');
  const before = read('forma/view.json');
  assert.equal(JSON.parse(before).title, 'Services');
  assert.equal(JSON.parse(read('forma/send/theory.json')).topic, 'Delivery');
  await assert.rejects(doIt('root', 'Overwritten'), /already has/);
  assert.equal(read('forma/view.json'), before);
  await command(['root', 'Inbox'], child);
  await command(['init', 'send', '--example'], child);
  const nested = join(child, 'forma/send');
  assert.equal(projectBoundary(nested), child);
  assert.equal(projectBoundary(join(root, 'shared/forma/receipt')), root);
  const { result: inner } = await command(['map'], nested);
  assert.deepEqual(inner.theories.map((t) => t.key), ['forma/send']);
  assert.equal((await doIt('read', 'send')).topic, 'Delivery');
  await assert.rejects(doIt('map', '--area', 'programs/inbox/forma'), /separate Forma project/);
  await assert.rejects(doIt('init', 'other', '--area', 'programs/inbox/forma'), /separate Forma project/);
  await assert.rejects(doIt('impact', 'programs/inbox/file'), /separate Forma project/);
  await assert.rejects(doIt('checks', '--intent-root', 'programs/inbox'), /separate Forma project/);
  git('add', '.');
  git('commit', '-m', 'Two projects');
  write('programs/inbox/new file', 'local');
  write('shared/own', 'common');
  assert.deepEqual((await doIt('impact')).files, ['shared/own']);
  assert.deepEqual((await command(['impact'], nested)).result.files, ['new file']);
  const readAgain = projectReader();
  const graph = readAgain(root);
  assert.deepEqual(graph.theories.map((t) => t.key), ['forma/send', 'shared/forma/receipt']);
  assert(!JSON.stringify(graph).includes('programs/inbox'));
  write('programs/inbox/forma/view.json', '{');
  write('programs/inbox/forma/send/theory.json', '{');
  assert.deepEqual(readAgain(root), graph);
  assert.equal(projectBoundary(nested), child);
  const { result } = await command(['areas'], nested);
  assert.match(result.warnings[0], /forma\/view.json/);
  assert.deepEqual(result.areas, [{ area: 'forma', theories: ['forma/send'] }]);
  rmSync(join(child, 'forma/view.json'));
  assert.notEqual(readAgain(root).generation, graph.generation);
  assert.equal(readAgain(root).issues[0].theory, 'programs/inbox/forma/send');
});

test('existing multi-area projects split without leaking unrelated Checks, subjects, files or matched terms', async (t) => {
  const { root, doIt, write, read } = fixture(t);
  const component = join(root, 'child');
  const copy = new URL('../../../examples/reminders/', import.meta.url);
  cpSync(copy, component, { recursive: true });
  rmSync(join(component, 'forma/view.json'), { force: true });
  await doIt('init', 'host', '--example');
  const all = await doIt('map');
  assert.ok(all.checks.length);
  assert.equal(all.theories.length, 3);
  await doIt('link', 'host', all.checks[0].check, '--intent-root', 'child', '--on', 'once',
    '--because', 'The server receives the same requests.', '--limits', 'Delivery to a person remains open.');
  await command(['--project', 'child', 'root', 'Child'], root);
  const isolated = await doIt('map');
  assert.equal(isolated.theories.length, 1);
  assert(!isolated.subjects.some((s) => s.id === 'assumption:observer'));
  assert(isolated.files.every((f) => !f.path.startsWith('child/')));
  // The former host link is a historical claim. The owner needs to act.
  assert.equal(isolated.theories[0].links[0].state, 'review');
  assert.equal(isolated.theories[0].links[0].root, 'child');
  assert.equal((await doIt('subject', 'assumption:observer')).meanings.length, 0);
  const q = 'forma/theories/host/analysis/once.json';
  write(q, { ...JSON.parse(read(q)), watch: ['project:child/src/scheduler/scheduler.js'] });
  const now = await doIt('map');
  assert.match(now.unresolved[0].reason, /separate Forma project/);
  assert(!now.files.some((f) => f.path.startsWith('child/')));
  assert.equal((await command(['--project', 'child', 'map'], root)).result.checks.length, all.checks.length);
});

test('init identifies the shared root, and an independent program resolves its own paths', async (t) => {
  const { root, write, doIt } = fixture(t);
  await doIt('init', 'refunds');
  write('portal/policy.md', 'Portal policy');
  const dir = join(root, 'portal');
  const joined = await command(['init', 'refunds'], dir);
  const text = print(joined.cmd, joined.result, joined.selection);
  assert(text.includes('Project · ' + root));
  assert.match(text, /Shared area · portal\/forma.*forma root/);
  assert.match(text, /also used by forma\/refunds/);
  assert.deepEqual(joined.result.sameName, ['forma/refunds']);
  await assert.rejects(doIt('read', 'refunds'), /Ambiguous/);
  await command(['root', 'Portal'], dir);
  assert.equal((await doIt('read', 'refunds')).key, 'forma/refunds');
  await assert.rejects(command(['checks'], dir), /No Intent collection at the project root \(intent\/intent.json\)/);
  await assert.rejects(command(['impact', '../policy.md'], dir), /outside this Forma project.*forma areas/);
  const result = await command(['--project', 'portal', 'impact', 'portal/policy.md', 'policy.md'], root);
  assert.deepEqual(result.result.missing, ['portal/policy.md']);
  assert.deepEqual(result.result.unused, ['portal/policy.md', 'policy.md']);
  assert.match(print(result.cmd, result.result, result.selection), /relative to DIR/);
});

test('an explicit project init starts a root, with strict, link-safe view rules', async (t) => {
  const { root, write, read, doIt } = fixture(t);
  mkdirSync(join(root, 'app'));
  await command(['--project', 'app', 'init', 'queue'], root);
  const file = 'app/forma/view.json';
  const defaults = JSON.parse(read(file));
  assert.equal(defaults.format, 1);
  assert.equal(defaults.groupBy.checks, 'layer');
  assert.equal((await doIt('map')).theories.length, 0);
  const app = () => command(['--project', 'app', 'map'], root);
  for (const bad of [{ format: 2 }, { ...defaults, typo: false }, { ...defaults, groupBy: { checks: 'missing' } },
    { ...defaults, groupBy: { theories: 'topic' } },
    { ...defaults, title: 'a\nb' }, '{"format":1,"format":1}']) {
    write(file, bad);
    const { result } = await app();
    assert.match(result.view.warnings[0], /forma\/view.json.*default views/s);
    assert.equal(result.theories[0].key, 'forma/queue');
    await assert.rejects(command(['--project', 'app', 'view'], root), /forma\/view.json/);
    assert.equal((await doIt('read')).theories.length, 0);
  }
  rmSync(join(root, file));
  symlinkSync('queue/theory.json', join(root, file));
  await assert.rejects(app(), /symbolic link/);
  assert.equal((await doIt('map')).theories.length, 0);
});
