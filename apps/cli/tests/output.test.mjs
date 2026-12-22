import assert from 'node:assert/strict';
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { command } from '../src/commands.mjs';
import { print, visible } from '../src/print.mjs';
import { counter, fixture, native, repository, request } from './fixture.mjs';

const page = readFileSync(join(import.meta.dirname, '../../../docs/reference/output.md'), 'utf8');
const names = (cell) => [...cell.matchAll(/`([A-Za-z]+)`/g)].map((m) => m[1]);
const rows = new Map([...page.matchAll(/^\| `([^`]+)` \| (.+?) \|(?: (.*?) ?\|)?$/gm)]
  .filter(([line]) => line.split('|').length === 5).map(([, request, always, sometimes]) => [request, { always: names(always), sometimes: names(sometimes ?? '') }]));

// A row promises that some fields are always there and that nothing else
// appears without being named.
function agrees(request, result) {
  assert.ok(rows.has(request), 'The page has no row for ' + request + '.');
  const { always, sometimes } = rows.get(request), keys = Object.keys(result).filter((k) => result[k] !== undefined);
  assert.deepEqual(always.filter((k) => !keys.includes(k)), [], request + ' lacks a promised field.');
  assert.deepEqual(keys.filter((k) => !always.includes(k) && !sometimes.includes(k)), [], request + ' has a field the page does not name.');
}

const link = 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes';
const reads = {
  areas: ['areas'], system: ['system'], 'system ID': ['system', 'notifier'], 'view PAGE': ['view', 'files'], map: ['map'],
  'subject TYPE:ID': ['subject', 'entity:occurrence'], index: ['index'], explore: ['explore', '--json'],
  'component ID': ['component', 'scheduler'], 'behaviours ID': ['behaviours', 'scheduler'], 'properties ID': ['properties', 'scheduler'],
  'assumptions ID': ['assumptions', 'queue'], properties: ['properties'],
  'behaviour COMPONENT/ID': ['behaviour', 'scheduler/retry'], 'property COMPONENT/ID': ['property', 'scheduler/one-request'],
  'assumption COMPONENT/ID': ['assumption', 'scheduler/saved-entries-remain'], 'context ID': ['context', 'scheduler'],
  read: ['read'], 'read THEORY': ['read', 'attempts'], 'read THEORY EXPERIMENT': ['read', 'attempts', 'driver'],
  'read THEORY --model ID': ['read', 'attempts', '--model', 'queue'], 'read THEORY --finding ID': ['read', 'attempts', '--finding', 'retry-window'],
  compare: ['compare', 'attempts', 'driver', 'attempts', 'one-call'], 'runs THEORY': ['runs', 'attempts'], 'prune THEORY': ['prune', 'attempts'],
  'handoff THEORY': ['handoff', 'attempts'], 'handoff CHECK': ['handoff', link], checks: ['checks', '--linked'],
  review: ['review'], gaps: ['gaps'], 'impact FILE': ['impact', 'src/scheduler/scheduler.js'], impact: ['impact'],
  'observe THEORY EXPERIMENT': ['observe', 'attempts', 'after-stop', 'after-snooze', '--allow-exec'],
  'replay THEORY EXPERIMENT': ['replay', 'attempts', 'one-call', '--failure', '--allow-exec'],
};
const runs = {
  'trial THEORY': ['trial', 'delivery'], 'run THEORY': ['run', 'delivery', '--name', 'lost-reply'],
  'generate THEORY EXPERIMENT': ['generate', 'delivery', 'once'],
};

test('the output reference names every field of every read, and no field that is absent', async (t) => {
  const { root } = fixture(t);
  const project = join(root, 'reminders');
  cpSync(join(import.meta.dirname, '../../../examples/reminders'), project, { recursive: true });
  repository(project);
  for (const [request, args] of Object.entries(reads)) {
    const { result } = await command(['--project', project, ...args], root);
    agrees(request, result);
  }
  assert.deepEqual([...rows.keys()].filter((k) => !(k in reads) && !(k in runs)), []);
  assert.throws(() => agrees('areas', { root, areas: [], more: 1 }), /a field the page does not name/);
  assert.throws(() => agrees('areas', { root }), /lacks a promised field/);
});

test('the same holds for commands that run a model', native, async (t) => {
  const { doIt } = fixture(t);
  await doIt('init', 'delivery', '--example');
  for (const [request, args] of Object.entries(runs)) agrees(request, await doIt(...args));
});

test('a later line of an author’s text never looks like a line of the reading', native, async (t) => {
  const { doIt, run, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const claim = '\nLimit · none at all.';
  const edit = (path, change) => { const doc = JSON.parse(read(path)); change(doc); write(path, doc); };
  edit('forma/delivery/analysis/once.json', (q) => { q.statement += claim; q.scope += claim; q.limits[0] += claim; });
  edit('forma/delivery/vocabulary.json', (v) => { for (const s of v.subjects) { s.meaning += claim; if (s.failsWhen) s.failsWhen += claim; } });
  edit('forma/delivery/theory.json', (doc) => { doc.context += claim; doc.models[0].meaning += claim; });
  await doIt('run', 'delivery', 'once', '--name', 'first', '--keep', 'A first answer.' + claim);
  await doIt('find', 'delivery', 'kept', '--on', 'once', '--conclusion', 'It holds.' + claim, '--because', 'It is compared.' + claim, '--reopen', 'It expires.' + claim);
  edit('forma/delivery/vocabulary.json', (v) => { v.subjects[1].meaning += ' Always.' + claim; });
  for (const args of [['read', 'delivery', 'once'], ['read', 'delivery'], ['read', 'delivery', '--finding', 'kept'], ['handoff', 'delivery'], ['trial', 'delivery', 'once'],
    ['map', 'delivery'], ['read', 'delivery', '--model', 'service'], ['review'], ['runs', 'delivery'], ['subject', 'assumption:retention'], ['assumptions'],
    ['compare', 'delivery', 'once', 'delivery', 'once']]) {
    const { cmd, result, selection } = await run(args);
    const text = print(cmd, result, selection);
    assert.ok(text.includes('none at all.'), args.join(' ') + ' shows the text');
    assert.doesNotMatch(text, /^(  )?Limit · none at all\./m, args.join(' '));
  }
});

test('a batch gives the conditions of all its answers first, and ends with the ones that need attention', native, async (t) => {
  const { define, run } = fixture(t);
  const batch = (code, more) => define('forma/count', [request('first', 'check', { scope: 'A count from zero.' }), request('second', 'check', { scope: 'A count to two.', ...more })], code);
  batch(counter);
  const show = async (...args) => { const { cmd, result, selection } = await run(args); return print(cmd, result, selection); };
  const conditions = '\n\nAll answers here\n  Limit · One counter.\n\nfirst\n  Scope · A count from zero.\n\nsecond\n  Scope · A count to two.\n';
  assert((await show('trial', 'count')).endsWith(conditions));
  assert((await show('trial', 'count', 'first')).endsWith('\n\nUnder these conditions\n  Scope · A count from zero.\n  Limit · One counter.\n'));
  await run(['run', 'count', '--name', 'good']);
  batch(counter.replace('self.v <= 2', 'self.v < 2'), { expect: 'counterexample' });
  const text = await show('trial', 'count');
  assert(text.endsWith(conditions + '\nLook first at\n  first · unexpected\n'), text);
  assert((await show('run', 'count', '--name', 'bad')).endsWith('\nLook first at\n  first · unexpected\n'));
});

test('a handoff gives an assumption once with its event, and one that no experiment relies on under a heading of its own', async (t) => {
  const { doIt, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const words = 'forma/delivery/vocabulary.json', vocabulary = JSON.parse(read(words));
  const { meaning } = vocabulary.subjects.find((s) => s.id === 'assumption:retention');
  const count = (text) => text.split(meaning).length - 1;
  const handoff = async () => print('handoff', await doIt('handoff', 'delivery'));
  assert.deepEqual([count(await handoff()), (await handoff()).includes('no experiment relies on')], [1, false]);
  write(words, { ...vocabulary, subjects: [...vocabulary.subjects, { id: 'assumption:clock', meaning: 'The clocks agree.', failsWhen: 'One runs ahead.' }] });
  assert.match(await handoff(), /\n\nAssumptions that no experiment relies on\n  assumption:clock · The clocks agree\.\n    Fails when · One runs ahead\.\n\n/);
  assert.equal(count(await handoff()), 1);
});

test('a new version of a finding names the experiments it no longer cites', native, async (t) => {
  const { doIt, run } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await doIt('run', 'delivery', '--name', 'all');
  const find = async (on, ...more) => {
    const { cmd, result, selection } = await run(['find', 'delivery', 'kept', '--on', on, '--conclusion', 'It holds.', '--because', 'It is compared.', '--reopen', 'It expires.', ...more]);
    return print(cmd, result, selection);
  };
  assert.doesNotMatch(await find('once,retry,forget'), /no longer/);
  assert.match(await find('once', '--replace'), /\nExperiments no longer cited · retry, forget\n$/);
  assert.doesNotMatch(await find('once,retry', '--replace'), /no longer/);
});

test('characters that a terminal would obey are shown, and a recording keeps its bytes', native, async (t) => {
  const { doIt, run, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const file = 'forma/delivery/designs/delivery.spock', erase = '\u001b[2K\u001b[1A', turn = '‮';
  write(file, read(file).replace('self.changes <= 1 }', 'self.changes <= 1 /* ' + erase + turn + ' */ }'));
  await doIt('run', 'delivery', 'once', '--name', 'first');
  const { cmd, result, selection } = await run(['read', 'delivery', 'once']);
  const text = print(cmd, result, selection);
  assert.ok(text.includes('self.changes <= 1 /* \\u001b[2K\\u001b[1A\\u202e */ }'));
  assert.doesNotMatch(text, /[\u001b‮]/);
  assert.ok(JSON.stringify(result.result.checked).includes('\\u001b[2K'), 'the record is as it was');
  assert.equal(print('generate', { ndjson: '{"state":{"name":"' + turn + '"}}\n' }), '{"state":{"name":"' + turn + '"}}\n');
  assert.equal(visible('one\r\ntwo\r\tthree'), 'one\ntwo\\u000d\tthree');
});
