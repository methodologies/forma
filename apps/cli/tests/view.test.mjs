import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { projectReader } from '../../../library/src/index.mjs';
import { fixture } from './fixture.mjs';
import { print } from '../src/print.mjs';

const names = (groups) => groups.map((g) => g.name);
const rows = (groups) => groups.flatMap((g) => g.items);
const labels = (groups) => rows(groups).map((i) => i.label);

test('the CLI and Explorer group the same records, including cross-area project uses', async (t) => {
  const { doIt, root, write } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  write('forma/view.json', { format: 1, title: 'Reminders' });
  const { view, files, checks, subjects, theories } = await doIt('map');
  assert.equal(view.title, 'Reminders');
  assert.deepEqual((await doIt('explore')).map.view, view);
  for (const page of Object.keys(view.pages)) {
    const r = await doIt('view', page);
    assert.deepEqual(r.groups, view.pages[page].map((g) =>
      ({ name: g.name, items: g.items.map(({ search, ...item }) => item) })));
  }
  for (const [page, data, field] of [
    ['theories', theories, 'key'], ['checks', checks, 'id'], ['subjects', subjects, 'id'], ['files', files, 'path'],
  ]) {
    assert.deepEqual(rows(view.pages[page]).map((i) => i.id).sort(), data.map((v) => v[field]).sort());
  }
  assert.deepEqual(names(view.pages.checks), ['Behaviors']);
  assert.deepEqual(names(view.pages.subjects), ['Properties', 'Assumptions', 'Entities']);
  assert.deepEqual(names(view.pages.files), [
    'Watched files', 'Drivers, recorders and recordings', 'Models', 'Definitions',
    'Intent records', 'Tied tests', 'Cited findings', 'System context', 'Component accounts',
  ]);
  assert.deepEqual(names(view.pages.review), ['Gaps in the argument']);
  const r = await doIt('view', 'files', '--theory', 'occurrences', '--filter', 'worker spock', '--group', 'models');
  assert.deepEqual(labels(r.groups), ['occurrences/implementations/worker.spock']);
  assert.equal(rows(r.groups)[0].id, 'forma/occurrences/implementations/worker.spock');
  assert.deepEqual((await doIt('view', 'review', '--theory', 'attempts')).groups, []);
  assert.deepEqual(labels((await doIt('view', 'subjects', '--filter', 'observer notifier')).groups), ['assumption:observer']);
  assert(!print('view', await doIt('view')).includes('forma/'));
  await assert.rejects(doIt('view', 'all'), /Choose/);
  await assert.rejects(doIt('view', 'files', '--group', 'Unknown'), /No group/);
  await assert.rejects(doIt('view', '--theory', 'missing'), /No theory/);
});

test('editing a title or grouping changes the reading without reopening evidence', async (t) => {
  const { doIt, root, write, read } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const refresh = projectReader();
  const before = refresh(root);
  const file = 'forma/view.json';
  write(file, { format: 1, title: 'A different project title', views: { Topics: { by: ['topic'] } } });
  const titled = refresh(root);
  assert.notEqual(before.generation, titled.generation);
  assert.deepEqual(before.theories, titled.theories);
  const theory = 'forma/attempts/theory.json';
  write(theory, { ...JSON.parse(read(theory)), topic: 'Retries' });
  const target = 'forma/occurrences/theory.json';
  const { topic, ...unnamed } = JSON.parse(read(target));
  assert.equal(topic, 'Receipt protocol');
  write(target, unnamed);
  const named = refresh(root);
  assert.deepEqual(names(named.map.view.pages.theories), ['Retries']); // The second theory cites this one.
  assert.equal(named.map.view.pages.theories[0].items.length, 2);
  write(file, { format: 1, views: { Areas: { by: ['area'] } },
    groupBy: { checks: 'record', subjects: 'use', files: 'folder', review: 'theory' } });
  const changed = refresh(root);
  assert.notEqual(named.generation, changed.generation);
  assert.deepEqual(changed.theories, named.theories);
  assert.deepEqual(names(changed.map.view.pages.theories), ['Project root']);
  assert.ok(names(changed.map.view.pages.checks).some((s) => s.startsWith('behavior:')));
  assert.ok(names(changed.map.view.pages.files).includes('src/scheduler'));
  assert.deepEqual(await doIt('review', '--strict'), { theories: 2, work: [] });
});

test('new and removed members reshape topics, terms and input groups without rewriting the view', async (t) => {
  const { doIt, write, root, read } = fixture(t);
  await doIt('init', 'sender', '--example', '--topic', 'Delivery');
  const refresh = projectReader();
  const before = refresh(root), rules = read('forma/view.json');
  await doIt('init', 'sender', '--example', '--area', 'client/forma');
  const shared = refresh(root);
  assert.deepEqual(labels(shared.map.view.pages.theories), ['sender', 'client/sender']);
  assert.deepEqual(names(shared.map.view.pages.theories), ['Delivery', 'Design models']); // A common term is insufficient.
  assert.equal((await doIt('read', 'client/sender')).key, 'client/forma/sender');
  assert.equal((await doIt('read', './sender')).key, 'forma/sender');
  await assert.rejects(doIt('read', 'sender'), /Ambiguous/);
  const file = 'client/forma/sender/theory.json';
  const doc = JSON.parse(read(file));
  doc.models[0].file = 'designs/client.spock';
  write('client/forma/sender/designs/client.spock', read('forma/sender/designs/delivery.spock'));
  doc.models[0].imports = ['forma/sender#service'];
  write(file, doc);
  assert.deepEqual(names(refresh(root).map.view.pages.theories), ['Delivery']);
  write(file, { ...doc, topic: 'Client' });
  assert.deepEqual(names(refresh(root).map.view.pages.theories), ['Client', 'Delivery']);
  rmSync(join(root, 'client/forma/sender/theory.json'));
  assert.deepEqual(refresh(root), before);
  assert.equal(read('forma/view.json'), rules);
});

test('a project offers independent nested routes to the same theory and all its neighbours', async (t) => {
  const { doIt, root, write, read } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const file = 'forma/view.json';
  const rules = { format: 1, views: {
    Components: { groups: { Scheduler: { Current: ['attempts'], Proposed: ['occurrences'] } } },
    Domains: { groups: { 'Restarts': ['attempts', 'occurrences'], 'Keys': ['occurrences'] } },
    Areas: { by: ['area', 'topic'] },
  } };
  write(file, rules);
  const fileBefore = read(file);
  const refresh = projectReader(), first = refresh(root);
  const branch = 'Components/Scheduler/Proposed';
  const tree = await doIt('view', '--tree');
  assert.deepEqual(tree.branches.filter((b) => !b.parent).map((b) => [b.name, b.count]),
    [['Components', 2], ['Domains', 2], ['Areas', 2]]);
  assert.ok(print('view', tree).includes(branch));
  const domains = await doIt('view', '--under', 'Domains');
  assert.deepEqual(names(domains.groups), ['Domains']);
  assert.deepEqual(labels(domains.groups), ['attempts', 'occurrences']);
  assert.match(print('view', domains), /Branches · forma --project \. view --under Domains/);
  assert.deepEqual(labels((await doIt('view', '--under', 'Domains', '--group', 'Keys')).groups), ['occurrences']);
  assert.deepEqual(labels((await doIt('view', '--under', 'Domains/Keys')).groups), ['occurrences']);
  assert.deepEqual(labels((await doIt('view', '--under', 'Components/Scheduler', '--group', 'Current')).groups), ['attempts']);
  assert.deepEqual(names(first.map.view.pages.theories), ['Scheduler']);
  for (const page of Object.keys(first.map.view.pages)) {
    const expected = rows((await doIt('view', page)).groups).filter((r) => r.theories.includes('forma/occurrences'));
    for (const under of [branch, 'Domains/Keys', 'Areas/Project root/Receipt protocol']) {
      assert.deepEqual(rows((await doIt('view', page, '--under', under)).groups), expected);
    }
  }
  assert.ok(rows((await doIt('view', 'checks', '--under', branch)).groups).some((r) => r.theories.length === 2));
  assert.equal((await doIt('index')).state, 'reused');
  await assert.rejects(doIt('view', '--under', 'Missing'), /No branch/);
  await assert.rejects(doIt('view', '--under', branch, '--theory', 'attempts'), /outside/);
  await assert.rejects(doIt('view', 'files', '--tree'), /--tree/);
  const reversed = Object.fromEntries(Object.entries(rules.views).reverse());
  write(file, { ...rules, views: reversed });
  const next = refresh(root);
  assert.notEqual(first.generation, next.generation);
  assert.deepEqual(first.theories, next.theories);
  assert.equal(next.map.view.branches[0].name, 'Areas');
  assert.equal((await doIt('view')).under, 'Areas');
  write(file, rules);
  await doIt('init', 'attempts', '--area', 'tools/test/forma');
  assert.deepEqual(labels((await doIt('view', '--under', 'Domains/Other theories')).groups), ['tools/test/attempts']);
  assert.deepEqual(labels((await doIt('view', '--under', 'Areas/tools/test')).groups), ['tools/test/attempts']);
  rmSync(join(root, 'forma/attempts/theory.json'));
  await assert.rejects(doIt('view', '--under', 'Components/Scheduler/Current'), /No branch/);
  assert.deepEqual(labels((await doIt('view', '--under', 'Domains/Restarts')).groups), ['occurrences']);
  assert.equal(read(file), fileBefore);
});

test('every model stage is a route, even when combined with a topic or area', async (t) => {
  const { doIt, root, write } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  write('forma/view.json', { format: 1, views: {
    Models: { by: ['stage'] }, Work: { by: ['topic', 'stage', 'area'] },
  } });
  const parent = await doIt('view');
  assert.deepEqual(names(parent.groups), ['Models']);
  assert.deepEqual(labels(parent.groups), ['attempts', 'occurrences']);
  for (const stage of ['Specifications', 'Design models', 'Implementation models']) {
    const path = 'Work/Receipt protocol/' + stage + '/Project root';
    assert.deepEqual(labels((await doIt('view', '--under', path)).groups), ['occurrences']);
  }
  assert.deepEqual(labels((await doIt('view', '--under', 'Models/Implementation models')).groups), ['attempts', 'occurrences']);
  assert.deepEqual(labels((await doIt('view', '--filter', 'remembers accepted')).groups), ['occurrences']);
  const found = await doIt('view', '--filter', 'notifier');
  assert.match(print('view', found), /implementation · requests · implementations\/requests.spock/);
  assert.deepEqual(rows(found.groups).flatMap((item) => item.matchedModels ?? []),
    [{ id: 'requests', role: 'implementation', path: 'forma/attempts/implementations/requests.spock' }]);
  const files = await doIt('view', 'files', '--filter', 'notifier');
  // A file that no theory uses is listed without a separator that leads nowhere.
  assert.doesNotMatch(print('view', await doIt('view', 'files', '--filter', 'component.json')), / · $/m);
  assert.deepEqual(labels(files.groups), [
    'src/notify/notifier.js', 'attempts/implementations/requests.spock',
    'forma/system.json', 'intent/description/src/notify/notifier.js.md',
  ]);
  assert.match(print('view', files), /Model requests/);
  assert.deepEqual((await doIt('map')).view, (await doIt('explore')).map.view);
});

test('a reader chooses one route at a time without dropping the records at a parent', async (t) => {
  const { write, run, doIt } = fixture(t);
  const show = async (...args) => {
    const { result, selection } = await run(['view', ...args]);
    return print('view', result, selection);
  };
  write('forma/view.json', { format: 1, views: {
    Systems: { by: ['participant'] }, 'Another/way': { groups: {
      'One way': ['first', 'other'], "Team's choice": ['other'],
    } },
  } });
  write('forma/system.json', { format: 1, participants: [
    { id: 'shop', name: 'Shop', kind: 'component' },
    { id: 'orders', name: 'Order service', kind: 'component', within: 'shop' },
  ] });
  await doIt('init', 'first', 'Ordering is stable', '--about', 'shop');
  await doIt('init', 'other', 'Fees are collected', '--about', 'orders');
  const start = await show();
  assert.match(start, /Systems\n  Shop/);
  assert.ok(start.includes("view --under 'Another~1way'"));
  assert.doesNotMatch(start, /Ordering is stable|Fees are collected|Order service/);
  const service = await show('--under', 'Systems/Shop');
  assert.ok(service.includes("--under 'Systems/Shop/Order service' · 1 theory"));
  assert.match(service, /Directly here\n  first  Ordering is stable/);
  assert.doesNotMatch(service, /Fees are collected/);
  assert.match(service, /view theories --under Systems\/Shop/);
  const entries = await show('theories', '--under', 'Systems/Shop');
  assert.match(entries, /Ordering is stable/);
  assert.match(entries, /Fees are collected/);
  const leaf = await show('--under', 'Systems/Shop/Order service');
  assert.match(leaf, /Fees are collected/);
  assert.match(leaf, /read other/);
  assert.match(leaf, /Up · .*view --under Systems\/Shop/);
  const overlap = await show('--under', 'Another~1way');
  assert.ok(overlap.includes("--under 'Another~1way/One way' · 2 theories"));
  assert.ok(overlap.includes("--under 'Another~1way/Team'\\''s choice' · 1 theory"));
  assert.doesNotMatch(overlap, /Directly here/);
  assert.match(await show('--area', 'forma', '--under', 'Systems'), /--area=forma view --under Systems\/Shop/);
  assert.deepEqual(await doIt('view', '--json'), await doIt('view', 'theories', '--json'));
});

test('exact addresses, unknown labels and an invalid view leave the record readable', async (t) => {
  const { doIt, root, write, read } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true });
  const file = 'forma/view.json', initial = await doIt('read', 'attempts');
  await doIt('init', 'attempts', '--area', 'billing/forma');
  const groups = { Both: ['billing/forma/attempts', 'forma/attempts', './attempts'], Root: ['attempts'] };
  write(file, { format: 1, views: { Work: { groups } } });
  assert.deepEqual(labels((await doIt('view', '--under', 'Work/Both')).groups), ['billing/attempts', 'attempts']);
  assert.deepEqual(labels((await doIt('view', '--under', 'Work/Root')).groups), ['attempts']);
  assert.equal((await doIt('map', 'forma/attempts')).view.warnings, undefined);
  assert.equal((await doIt('view', '--area', 'billing/forma')).warnings, undefined);
  groups.Billing = { Activity: ['billing/attempt'] };
  write(file, { format: 1, views: { Work: { groups } } });
  const tree = await doIt('view', '--tree');
  assert.match(print('view', tree), /Work\/Billing\/Activity.*billing\/attempt”/);
  assert.deepEqual(tree.warnings, (await doIt('index')).warnings);
  assert.deepEqual(tree.warnings, (await doIt('explore')).map.view.warnings);
  await doIt('init', 'attempt', '--area', 'billing/forma');
  assert.equal((await doIt('view')).warnings, undefined);
  write(file, '{');
  const broken = read(file);
  await assert.rejects(doIt('view'), /forma\/view.json.*Use forma --project \. map/s);
  assert.deepEqual(await doIt('read', 'forma/attempts'), initial);
  assert.deepEqual(await doIt('review', 'forma/attempts', '--strict'), { theories: 1, work: [] });
  const map = await doIt('map');
  assert.match(print('map', map), /forma\/view.json.*default views/s);
  assert.equal(map.view.branches[0].name, 'Participants');
  assert.deepEqual(map.view, (await doIt('explore')).map.view);
  assert.equal(read(file), broken);
});

test('view names round trip and invalid classifications identify the declaration', async (t) => {
  const { doIt, write } = fixture(t);
  await doIt('init', 'delivery');
  const file = 'forma/view.json';
  const views = { 'Domains/uses': { groups: { 'A~B': { 'Here/All': ['delivery'] } } } };
  write(file, { format: 1, views });
  assert.deepEqual(labels((await doIt('view', '--under', 'Domains~1uses/A~0B/Here~1All')).groups), ['delivery']);
  for (const bad of [{}, { by: ['bad'] }, { by: [] }, { by: ['stage', 'stage'] }, { by: ['topic'], groups: {} },
    { groups: { Here: ['forma/forma/delivery'] } }, { groups: { Here: [] } }, { groups: { Here: ['../delivery'] } }]) {
    write(file, { format: 1, views: { Sample: bad } });
    await assert.rejects(doIt('view'), /view.json/);
  }
});
