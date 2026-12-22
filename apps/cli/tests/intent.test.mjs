import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, renameSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { sealed } from '../../../library/src/record/json.mjs';
import { command } from '../src/commands.mjs';
import { fixture, native, repository } from './fixture.mjs';
import { print } from '../src/print.mjs';

const check = 'behavior:reminder-fires-time-once-even:fires-once-after-restart';
const file = 'intent/behavior/reminder-fires-time-once-even.md';
const record = 'behavior:reminder-fires-time-once-even';
const link = ['link', 'delivery', check, '--on', 'once,retry', '--because', 'Restart can cause a retry.',
  '--limits', 'The model ends at the server.', '--relies', record];
test('moving a component preserves local results, findings and Check ties and still detects changed meanings', native, async (t) => {
  const { root, doIt, write, read } = fixture(t);
  collection(root);
  const before = 'device/forma/delivery', after = 'phone/forma/delivery';
  await doIt('init', 'delivery', '--example', '--area', 'device/forma');
  const v = JSON.parse(read(before + '/vocabulary.json'));
  v.subjects[0].watch = ['src/window.js', 'project:src/common.js'];
  write(before + '/vocabulary.json', v);
  write('device/src/window.js', '5');
  write('src/common.js', '4');
  const { id } = await doIt('run', '--name', 'before-move', 'delivery');
  await doIt(...link);
  await doIt('find', 'delivery', 'retention', '--on', 'once,retry',
    '--conclusion', 'A remembered key suffices.', '--because', 'The retry gets the same key.', '--reopen', 'The retry arrives after expiry.');
  const saved = read(before + '/runs/' + id + '.json');
  renameSync(join(root, 'device'), join(root, 'phone'));
  const moved = await doIt('read', 'delivery');
  assert.equal(moved.key, after);
  assert.equal(moved.review.length, 0, JSON.stringify(moved.review));
  assert.equal(moved.findings[0].state, 'current');
  assert.equal(moved.links[0].state, 'current');
  assert.equal(moved.experiments[0].recordedAt, before);
  assert.equal(read(after + '/runs/' + id + '.json'), saved);
  assert.equal((await doIt('handoff', 'delivery')).experiments[0].recordedAt, before);
  assert.equal((await doIt('map')).theories[0].experiments[0].recordedAt, before);
  // Each reading of a moved result says where it was recorded.
  assert.equal(print('read', moved).match(/ · recorded at device\/forma\/delivery/g).length, moved.experiments.length);
  assert.match(print('read', await doIt('read', 'delivery', 'once')), /\nRun before-move · .*\n.*\nRecorded at · device\/forma\/delivery\n/);
  assert.ok((await doIt('impact', 'phone/src/window.js')).affected.length > 0);
  assert.equal((await doIt('impact', 'device/src/window.js')).affected.length, 0);
  write('phone/src/window.js', '7');
  const change = await doIt('read', 'delivery');
  assert.equal(change.findings[0].state, 'reopen');
  assert.equal(change.links[0].state, 'review');
  assert.equal(change.experiments[0].state, 'review');
  assert.deepEqual(change.experiments[0].reasons, ['watched file phone/src/window.js']);
  write('phone/src/window.js', '5');
  v.subjects[0].meaning += ' A retry after five minutes is outside this scope.';
  write(after + '/vocabulary.json', v);
  assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'review');
  const path = after + '/designs/delivery.spock';
  write(path, '// A changed model\n' + read(path));
  const q = (await doIt('read', 'delivery')).experiments[0];
  assert.equal(q.state, 'stale');
  assert.equal(q.sourceChanges[0].previousPath, before + '/designs/delivery.spock');
  assert.equal(q.sourceChanges[0].path, path);
  const focused = await doIt('read', 'delivery', q.id, '--run', id);
  assert.equal(focused.result.status, 'previous');
  assert.deepEqual(focused.result.sourceChanges, q.sourceChanges);
  assert.match(focused.result.changes.join(' '), /source designs\/delivery.spock/);
});

function collection(root) {
  for (const name of ['src', 'tests', 'intent']) cpSync(new URL('../../../examples/reminders/' + name, import.meta.url), join(root, name), {
    recursive: true, filter: (path) => basename(path) !== '.index',
  });
}

test('a Check handoff carries only the kept comparisons for its own experiment IDs', native, async (t) => {
  const { doIt, root, run } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  await doIt(...link);
  const reason = 'Compare the retry with a server that loses the receipt.';
  await doIt('run', 'delivery', 'forget', '--name', 'fault-alone', '--keep', 'The fault admits a second application.');
  // The Check waits for one of the two experiments that its link names.
  const waiting = async () => (await doIt('gaps', 'delivery')).gaps.filter((g) => g.kind === 'check').map((g) => g.id);
  assert.deepEqual(await waiting(), [check]);
  const prior = await doIt('run', 'delivery', 'retry', 'forget', '--name', 'two-paths', '--keep', reason);
  assert.deepEqual(await waiting(), []);
  await doIt('run', 'delivery', '--name', 'current-design');
  const { result, selection } = await run(['handoff', check]);
  const { links } = result;
  assert.deepEqual(links[0].contrasts, [{ run: 'two-paths', digest: prior.digest, because: reason, experiments: ['retry'] }]);
  const message = print('handoff', result, selection);
  assert.match(message, /Contrast · two-paths · Compare the retry/);
  assert.match(message, /read delivery retry --run two-paths/);
  assert.doesNotMatch(message, /fault-alone|read delivery forget/);
  assert(links[0].experiments.every((q) => q.run === 'current-design'));
  assert.equal((await doIt('handoff', 'delivery')).contrasts.length, 2);
  assert.equal((await doIt('checks', check)).checks[0].links[0].contrasts, undefined);
});

test('a Check can motivate an experiment before evidence exists and neither the link nor the handoff edits Intent', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  const original = read(file);
  await doIt('init', 'delivery', '--example');
  await assert.rejects(doIt('link', 'delivery', check, '--on', 'once', '--because', 'The scope.'), /limits/);
  await assert.rejects(doIt(...link.slice(0, -1), 'behavior:missing'), /relied-on/);
  const connection = await doIt(...link);
  assert.equal(connection.context.check.id, check);
  assert.equal(connection.context.owner.id, record);
  assert.equal(connection.context.section.name, 'Outcome');
  assert.match(connection.context.section.prose, /notification/);
  assert.equal(connection.context.method, 'test');
  const seen = await doIt('checks', check, '--linked');
  assert.equal(seen.checks[0].links.length, 1);
  const handoff = await doIt('handoff', check);
  const records = [{ id: record, linkedFile: file, file }];
  assert.deepEqual(handoff.links[0].records, records);
  assert.deepEqual(seen.checks[0].links[0].records, records);
  assert.deepEqual((await doIt('handoff', 'delivery')).checks[0].records, records);
  const text = print('handoff', handoff);
  assert.ok(text.includes('Intent · ' + file + ' · test'));
  assert.match(text, /Tests named by Intent · results outside this handoff/);
  assert.ok(text.includes(connection.context.tests[0].test));
  assert.ok(text.includes('Relies on · ' + record + ' · ' + file));
  assert.equal(handoff.links[0].experiments[0].state, 'unanswered');
  const pending = (await doIt('gaps')).gaps.filter((g) => g.kind === 'check');
  assert.deepEqual(pending.map(({ theory, id }) => ({ theory, id })), [{ theory: 'forma/delivery', id: check }]);
  assert.equal(handoff.links[0].gaps[0].id, check);
  assert.equal(handoff.links[0].state, 'current');
  const impact = await doIt('impact', file);
  assert.deepEqual(impact.affected, []);
  assert.deepEqual(impact.links, [{ theory: 'forma/delivery', check, root: '.',
    roles: ['Check owner', 'relied-on record'], files: [{ path: file, roles: ['Check owner', 'relied-on record'] }],
    state: 'current', experiments: ['once', 'retry'] }]);
  // Blank lines around the words are layout. The words decide.
  const linked = async () => (await doIt('read', 'delivery')).links[0];
  write(file, original.replaceAll('\n\n', '\n\n\n'));
  assert.equal((await linked()).state, 'current');
  assert.ok(original.includes('marked\nas late.'));
  write(file, original.replace('marked\nas late.', 'without a mark.'));
  assert.deepEqual((await linked()).reasons, ['Changed owning record', 'Changed section', 'Changed relied-on records']);
  write(file, original);
  const testPath = connection.context.tests[0].path;
  const tiedTest = await doIt('impact', testPath);
  assert.deepEqual(tiedTest.links[0].roles, ['tied test']);
  assert.match(print('impact', tiedTest), /tied test · inspect the test and its results/);
  const combined = await doIt('impact', file, testPath, file);
  assert.deepEqual(combined.files, [file, testPath]);
  assert.equal(combined.links.length, 1);
  assert.deepEqual(combined.links[0].roles, ['Check owner', 'relied-on record', 'tied test']);
  assert.deepEqual(combined.links[0].files.map((row) => row.path), [file, testPath]);
  rmSync(join(root, file));
  assert.equal((await doIt('impact', file)).links[0].state, 'review');
  const missing = await doIt('handoff', check);
  assert.deepEqual(missing.links[0].records, [{ id: record, linkedFile: file }]);
  assert.ok(print('handoff', missing).includes('At linking · ' + file));
  write(file, original);
  await doIt('unlink', 'delivery', check);
  assert.deepEqual((await doIt('checks', '--linked')).checks, []);
  assert.equal(read(file), original);
  assert.equal((await doIt('handoff', check)).links.length, 0);
});

test('a collection that covers forma/ as code refuses a link before it is written, and says what to change', async (t) => {
  const { root, doIt, write, read } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  const covers = (place, ...code) => write(place + 'intent/intent.json', { ...JSON.parse(read(place + 'intent/intent.json')), code });
  const says = (file, area) => ({ message: `${file} covers ${area}/ as code, and in Intent no code may name a record or a Check. ` +
    `List the folders of the software in “code” and leave ${area}/ out.` });
  const all = (await doIt('checks')).checks.length;
  covers('', '.');
  // Nothing names a Check yet, so the collection can still be read.
  assert.equal((await doIt('checks')).checks.length, all);
  await assert.rejects(doIt(...link), says('intent/intent.json', 'forma'));
  assert.equal(existsSync(join(root, 'forma/delivery/links')), false);
  covers('', 'src', 'tests');
  await doIt(...link);
  assert.equal((await doIt('checks', '--linked')).checks.length, 1);
  // Somebody widens it later. One sentence stands for every line of the link.
  covers('', '.');
  await assert.rejects(doIt('checks'), says('intent/intent.json', 'forma'));
  const [{ reasons, action }] = (await doIt('read', 'delivery')).review.filter((r) => r.kind === 'link');
  assert.deepEqual(reasons, [says('intent/intent.json', 'forma').message]);
  assert.match(action, /^Make the Check readable again\. /);
  // A collection beside another forma/ folder names both from the project root.
  covers('', 'src');
  collection(join(root, 'device'));
  await doIt('init', 'delivery', '--example', '--area', 'device/forma');
  covers('device/', 'src', 'forma');
  await assert.rejects(doIt('link', 'device/forma/delivery', ...link.slice(2)), says('device/intent/intent.json', 'device/forma'));
});

test('a link names the field that changed before any run exists, and its reader learns what nothing has broken', native, async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  await doIt(...link);
  const once = 'forma/delivery/analysis/once.json';
  write(once, { ...JSON.parse(read(once)), scope: 'One request.', watch: ['src/scheduler/scheduler.js'] });
  assert.deepEqual((await doIt('read', 'delivery')).links[0].reasons, ['once changed — experiment · scope, watch, watched file src/scheduler/scheduler.js']);
  await doIt('confirm', 'delivery', 'link', check, '--because', 'The link never depended on it.');
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  // Whoever owns the Check may read nothing but this page.
  const handoff = async () => print('handoff', await doIt('handoff', check));
  assert.match(await handoff(), /\nfault · once\n    Nothing here breaks Server::at_most_once today/);
  await doIt('run', 'delivery', 'forget', '--name', 'fault');
  assert.doesNotMatch(await handoff(), /Nothing here breaks/);
  const forget = 'forma/delivery/analysis/forget.json', fault = JSON.parse(read(forget));
  write(forget, { ...fault, control: { ...fault.control, name: 'Server::after_loss' } });
  await doIt('link', 'delivery', check, '--renew', '--on', 'once,forget', '--limits', 'One server.');
  assert.match(await handoff(), /\ncontrol · forget\n    This fault is meant to break Server::after_loss, which once does not check\./);
});

test('the link acknowledgement shows any reduction in scope without altering the sealed JSON', async (t) => {
  const { doIt, root, read, run } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  const initial = await doIt(...link);
  const path = 'forma/delivery/links/' + initial.id + '.json';
  const renewal = ['link', 'delivery', check, '--renew'];
  await assert.rejects(doIt(...renewal, '--limits', 'One server.'), /--on needs a nonempty array/);
  await assert.rejects(doIt(...renewal, '--on', 'once'), /limits/);
  assert.deepEqual(JSON.parse(read(path)), initial);
  const scope = ['--on', 'once', '--limits', 'One server.'];
  const update = await run([...renewal, ...scope]);
  const text = print(update.cmd, update.result, update.selection);
  assert.match(text, /Experiments no longer linked · retry/);
  assert.match(text, /Limit · One server\.\nPrevious limit · The model ends at the server\./);
  assert.doesNotMatch(text, /Dependencies removed/);
  assert.deepEqual(JSON.parse(read(path)), update.result);
  const revised = await run(['link', 'delivery', check, '--because', 'A single key survives.', ...scope, '--clear-relies']);
  const second = print(revised.cmd, revised.result, revised.selection);
  assert.ok(second.includes('Dependencies removed · ' + record));
  assert.doesNotMatch(second, /Experiments no longer linked|Previous limit/);
  assert.deepEqual(JSON.parse(read(path)), revised.result);
});

test('a meaning change reopens only the link, new executions leave it open, renewal keeps the authored reason', native, async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  await doIt('run', '--name', 'before-change', 'delivery');
  const saved = await doIt(...link);
  const original = read(file);
  write(file, original.replace('notifies exactly', 'notifies promptly and exactly'));
  await doIt('run', '--name', 'changed', 'delivery', 'once');
  const { experiments, links, review } = await doIt('read', 'delivery');
  assert.equal(experiments[0].state, 'current');
  assert.equal(review.length, 1);
  assert.equal(links[0].state, 'review');
  assert.ok(links[0].reasons.includes('Changed Check text'));
  assert.equal(links[0].context.check.claim, saved.claim);
  assert.notEqual(links[0].current.check.claim, saved.claim);
  await assert.rejects(doIt('confirm', 'delivery', 'link', check, '--because', 'No new model.'), /--renew/);
  const renewed = await doIt('link', 'delivery', check, '--on', 'once', '--renew', '--limits', 'One server only.');
  assert.deepEqual(saved.pins.map((p) => p.id), ['once', 'retry']);
  assert.deepEqual(renewed.pins.map((p) => p.id), ['once']);
  assert.equal(renewed.limits, 'One server only.');
  assert.deepEqual(renewed.relies, saved.relies);
  assert.equal(renewed.because, saved.because);
  assert.equal((await doIt('read', 'delivery')).review.length, 0);
  const once = 'forma/delivery/analysis/once.json';
  write(once, { ...JSON.parse(read(once)), scope: 'Only two attempts.' });
  assert.match((await doIt('read', 'delivery')).links[0].reasons.join(), /once changed/);
  renameSync(join(root, 'intent'), join(root, 'retired'));
  const absent = (await doIt('read', 'delivery')).links[0];
  assert.equal(absent.current, null);
  assert.equal(absent.claim, renewed.claim);
  const lost = await doIt('handoff', check);
  assert.match(lost.problem, /No Intent/);
  assert.match(print('handoff', lost), /\nClaim at linking · A reminder [^\n]*promptly and exactly/);
});

test('a changed Check is shown sentence by sentence, as it was linked and as it stands', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  await doIt(...link);
  assert.equal((await doIt('read', 'delivery')).links[0].wordChanges, undefined);
  const holds = (await doIt('handoff', check)).context.check.holdsWhen;
  // The claim keeps every word. Only the condition below it changes.
  const original = read(file), edited = original.replace('**Holds when.** ', '**Holds when.** Within two seconds. ');
  assert.notEqual(edited, original);
  write(file, edited);
  const [item] = (await doIt('review')).work.filter((w) => w.kind === 'link');
  const now = (await doIt('handoff', check)).context.check.holdsWhen;
  assert.match(now, /two seconds/);
  assert.deepEqual(item.wordChanges, [{ reason: 'Changed Check text', field: 'holdsWhen', before: holds, after: now }]);
  const shown = [print('review', await doIt('review')), print('handoff', await doIt('handoff', check))];
  for (const text of shown) {
    assert.match(text, /Changed Check text\n +Holds when at linking · .*\n +Holds when now · .*two seconds/);
    assert.doesNotMatch(text, /Claim at linking/);
    assert.ok(text.includes('Holds when at linking · ' + holds));
  }
  // A colleague needs the conditions whether or not they changed.
  assert.match(shown[1], /\n  Holds when · .*two seconds.*\n  Fails when · .*\n  Limits · /);
  // One sentence of the section around the Check changes. The rest of it
  // would only hide the difference.
  const last = 'the notification arrives when the app next starts, marked\nas late.';
  assert.ok(original.includes(last));
  write(file, original.replace(last, 'nothing arrives.'));
  const [moved] = (await doIt('review')).work.filter((w) => w.kind === 'link');
  assert.deepEqual(moved.wordChanges, [{ reason: 'Changed section', field: 'section',
    before: 'If the app is closed at that time, ' + last.replaceAll('\n', ' '), after: 'If the app is closed at that time, nothing arrives.' }]);
  // Lines that mean something of their own stay lines.
  const table = '| App | Result |\n| --- | --- |\n| closed | late |';
  write(file, original.replace(last, 'nothing arrives.\n\n' + table));
  const section = async () => (await doIt('review')).work.find((w) => w.kind === 'link').wordChanges[0].after;
  assert.ok((await section()).endsWith('nothing arrives.\n' + table));
  // A stop ends no item, and a blank line ends no code.
  const list = '1. It is late.\n2. It is marked\n   as late.', code = '```js\none()\n\ntwo()\nthree()\n\nfour()\n```';
  write(file, original.replace(last, `nothing\narrives. 2.5 seconds\npass.\n\n${list}\n\n${code}\n\nThen it\nends.`));
  assert.ok((await section()).endsWith(`nothing arrives. 2.5 seconds pass.\n${list}\n${code}\nThen it ends.`));
  // The method is a single word, and it shows both ways too.
  write(file, original.replace('**Applied by.** test', '**Applied by.** judgment'));
  assert.match(print('review', await doIt('review')), /Changed method\n +Applied by at linking · test\n +Applied by now · judgment\n/);
});

test('a link names each changed part of its Check once, and a changed Check that it relies on, but no neighbour', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  const owner = 'intent/behavior/snoozed-reminder-comes-back-once.md', ties = 'intent/description/tests/reminders/snooze.test.js.md';
  await doIt('link', 'delivery', 'behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes', ...link.slice(3));
  for (const [path, from, to, reasons] of [
    [owner, '**Applied by.** test', '**Applied by.** judgment', ['Changed method', 'Changed test ties']],
    [ties, '"comes back once"', '"leaves other reminders alone"', ['Changed test ties']],
    [file, 'notifies exactly', 'notifies promptly and exactly', ['Changed relied-on records']],
    [owner, 'changes no other reminder', 'delays no other reminder', []],
  ]) {
    const original = read(path);
    assert.ok(original.includes(from));
    write(path, original.replace(from, to));
    assert.deepEqual((await doIt('read', 'delivery')).links[0].reasons, reasons, to);
    write(path, original);
  }
});

test('a nearer Check with the same ID shows the separate connection without writing or borrowing evidence', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example', '--area', 'editor/forma');
  repository(root);
  const saved = await doIt(...link);
  const editor = join(root, 'editor');
  collection(editor);
  write('editor/' + file, read(file).replace('notifies exactly', 'notifies promptly and exactly'));
  const path = 'editor/forma/delivery/links/' + saved.id + '.json';
  const before = read(path);
  const here = async (...args) => (await command(args, editor)).result;
  const others = [{ root: '.', check, theory: 'editor/forma/delivery' }];
  const local = await here('handoff', check);
  assert.equal(local.root, 'editor');
  assert.notEqual(local.context.check.claim, saved.claim);
  assert.deepEqual(local.links, []);
  assert.deepEqual(local.otherLinks, others);
  assert.match(print('handoff', local), /--intent-root \. · editor\/delivery/);
  const parent = await here('handoff', check, '--intent-root', '.');
  assert.equal(parent.root, '.');
  assert.equal(parent.links.length, 1);
  assert.deepEqual(parent.otherLinks, []);
  assert.equal((await here('--project', '..', 'handoff', check)).root, '.');
  const list = await doIt('checks', '--linked', '--area', 'editor/forma');
  assert.deepEqual(list.checks, []);
  assert.deepEqual(list.otherLinks, others);
  assert.match(print('checks', list), /--intent-root \. · editor\/delivery · behavior:/);
  assert.deepEqual((await here('checks', 'snoozed')).otherLinks, []);
  assert.deepEqual((await here('handoff', 'delivery')).checks.map((l) => l.root), ['.']);
  assert.ok((await here('review')).work.every((item) => item.kind !== 'link'));
  await here('areas');
  await assert.rejects(here('handoff', check, '--intent-root', 'missing'), /No Intent.*--intent-root \./);
  await assert.rejects(doIt(...link, '--intent-root', '.', '--renew'), /Choose --renew/);
  assert.equal(read(path), before);
  for (const dir of [root, editor]) assert.equal(existsSync(join(dir, 'intent/.index/files.json')), false);
});

test('the same Check ID in two collections retains two independent interpretations', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example', '--area', 'editor/forma');
  const parent = await doIt(...link);
  assert.equal(parent.root, '.');
  const editor = join(root, 'editor');
  collection(editor);
  write('editor/' + file, read(file).replace('notifies exactly', 'notifies promptly and exactly'));
  await assert.rejects(doIt(...link), /Choose --intent-root \. or --intent-root editor/);
  const renew = ['link', 'delivery', check, '--renew', '--on', 'once', '--limits', 'One request.'];
  await assert.rejects(doIt(...renew), /--intent-root/);
  assert.deepEqual((await doIt('read', 'delivery')).links.map((l) => l.root), ['.']);
  assert.equal((await doIt(...renew, '--intent-root', '.')).root, '.');
  const nested = await doIt(...link, '--intent-root', 'editor');
  assert.equal(nested.root, 'editor');
  assert.notEqual(parent.claim, nested.claim);
  await assert.rejects(doIt(...renew), /--intent-root/);
  await assert.rejects(doIt('confirm', 'delivery', 'link', check, '--because', 'Reviewed.'), /--intent-root/);
  assert.equal((await doIt('read', 'delivery')).links.length, 2);
  const page = await doIt('handoff', check, '--intent-root', 'editor');
  assert.equal(page.links.length, 1);
  assert.equal(page.context.check.claim, nested.claim);
  assert.deepEqual(page.otherLinks, [{ root: '.', check, theory: 'editor/forma/delivery' }]);
  assert.ok(print('handoff', page).includes('editor · ' + check));
  const handoff = print('handoff', await doIt('handoff', 'delivery'));
  for (const owner of ['  ', '  editor · ']) assert.ok(handoff.includes(owner + check));
  await assert.rejects(doIt('unlink', 'delivery', check), /--intent-root/);
  await doIt('unlink', 'delivery', check, '--intent-root', '.');
  rmSync(join(editor, 'intent'), { recursive: true });
  const [remaining] = (await doIt('read', 'delivery')).links;
  assert.equal(remaining.state, 'review');
  assert.equal(remaining.root, 'editor');
  assert.equal(remaining.current, null);
  const task = (await doIt('review')).work.find((w) => w.kind === 'link');
  assert.equal(task.root, 'editor');
  assert.ok(task.command.endsWith(` handoff --intent-root editor '${check}'`));
  assert.match(task.action, /^Make the Check readable again\. .*--intent-root editor/);
  assert.ok(print('review', await doIt('review')).includes('link editor · ' + check));
});

test('a moved collection needs a separate decision about its dependencies at the new address', async (t) => {
  const { doIt, root } = fixture(t);
  collection(join(root, 'old'));
  await doIt('init', 'delivery', '--example');
  const old = await doIt(...link, '--intent-root', 'old');
  renameSync(join(root, 'old'), join(root, 'new'));
  const key = ['--intent-root', 'new'];
  const next = await doIt('handoff', check, ...key);
  assert.deepEqual(next.links, []);
  assert.equal(next.otherLinks[0].root, 'old');
  const previous = await doIt('handoff', check, '--intent-root', 'old');
  assert.deepEqual(previous.links[0].relies, [record]);
  assert.equal(previous.links[0].records[0].linkedFile, 'old/' + file);
  assert.ok(print('handoff', previous).includes('Relies on · ' + record));
  assert.deepEqual((await doIt('handoff', 'delivery')).checks[0].relies, [record]);
  assert.ok(print('read', await doIt('read', 'delivery')).includes('Relies on · ' + record));
  await assert.rejects(doIt('link', 'delivery', check, '--renew', '--on', 'once', '--limits', 'One.', ...key),
    /no previous link.*--because.*--relies/);
  const independent = await doIt(...link.slice(0, -2), ...key);
  assert.notEqual(independent.id, old.id);
  assert.deepEqual(independent.relies, []);
  const moved = await doIt(...link, ...key);
  assert.deepEqual(moved.relies, [record]);
  assert.equal(moved.context.records[0].id, record);
  await doIt('unlink', 'delivery', check, '--intent-root', 'old');
  assert.deepEqual((await doIt('handoff', check, ...key)).otherLinks, []);
});

test('a link keeps existing dependencies across edits unless explicitly cleared', async (t) => {
  const { doIt, root } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  await doIt(...link);
  const replacement = await doIt(...link.slice(0, -2));
  assert.deepEqual(replacement.relies, [record]);
  await assert.rejects(doIt(...link, '--clear-relies'), /Choose --relies/);
  assert.deepEqual((await doIt(...link.slice(0, -2), '--clear-relies')).relies, []);
});

test('a confirmation names one decision and changes no native answer or Intent record', native, async (t) => {
  const { doIt, read, write, root } = fixture(t);
  collection(root);
  const original = read(file);
  await doIt('init', 'delivery', '--example');
  const first = await doIt('run', '--name', 'claims', 'delivery');
  const before = read('forma/delivery/runs/' + first.id + '.json');
  const f = await doIt('find', 'delivery', 'retain', '--on', 'once,retry', '--because', 'The retry is reachable.',
    '--conclusion', 'Keep the key through retry.', '--reopen', 'The server can lose the key.');
  const l = await doIt(...link);
  const confirm = (kind, id) => doIt('confirm', 'delivery', kind, id, '--by', 'Kim', '--because', 'The service still handles a single request.');
  const work = async () => (await doIt('review')).work.map((w) => w.kind).sort();
  await assert.rejects(confirm('experiment', 'once'), /matching execution/);
  const path = 'forma/delivery/analysis/once.json';
  const change = JSON.parse(read(path));
  change.limits.push('One client only.');
  write(path, change);
  assert.deepEqual(await work(), ['experiment', 'finding', 'link']);
  await assert.rejects(confirm('finding', 'retain'), /once needs a judgement first/);
  await assert.rejects(doIt('confirm', 'delivery', 'experiment', 'once'), /--because/);
  const review = await confirm('experiment', 'once');
  assert.equal(review.run, first.id);
  assert.deepEqual(await work(), ['finding', 'link']);
  const saved = await confirm('finding', 'retain');
  assert.deepEqual(saved.confirmation.pins, f.pins);
  assert.equal(saved.confirmation.by, 'Kim');
  assert.equal(saved.pins[0].review.digest, review.digest);
  assert.equal(saved.conclusion, f.conclusion);
  assert.deepEqual(await work(), ['link']);
  const current = await confirm('link', check);
  assert.equal(current.confirmation.previous, l.digest);
  for (const key of ['check', 'relies', 'limits', 'because']) assert.deepEqual(current[key], l[key]);
  assert.deepEqual(await work(), []);
  const draft = await doIt('propose', 'delivery', 'retain', '--layer', 'behavior');
  assert.match(draft.markdown, /Reviewed interpretation/);
  assert.match(draft.markdown, /One client only/);
  assert.equal(read('forma/delivery/runs/' + first.id + '.json'), before);
  assert.equal(read(file), original);
  change.limits.pop();
  write(path, change);
  assert.deepEqual(await work(), ['finding', 'link']);
  const source = 'forma/delivery/designs/delivery.spock';
  write(source, read(source) + '\n');
  await assert.rejects(confirm('experiment', 'once'), /matching execution/);
});

test('a live Check cannot stand in for missing saved context', async (t) => {
  const { doIt, root, write } = fixture(t);
  collection(root);
  await doIt('init', 'delivery', '--example');
  const { context, ...saved } = await doIt(...link);
  assert.ok(context);
  write('forma/delivery/links/' + saved.id + '.json', sealed(saved));
  const [item] = (await doIt('read', 'delivery')).links;
  assert.equal(item.current.check.claim, saved.claim);
  assert.equal(item.state, 'review');
  assert.match(item.reasons.join(), /no Check context/);
  await assert.rejects(doIt('confirm', 'delivery', 'link', check, '--because', 'The claim still holds.'), /--renew/);
});
