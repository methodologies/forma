import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fixture, native } from './fixture.mjs';
import { edit, follow, shows } from './page.mjs';
import { print } from '../src/print.mjs';

const cli = [process.execPath, join(import.meta.dirname, '../src/cli.mjs')];
const tutorial = (name) => readFileSync(join(import.meta.dirname, '../../../docs/tutorials/' + name + '.md'), 'utf8');
const page = tutorial('first-theory');
const solver = { skip: native.skip || (!process.env.FORMA_Z3 && 'Set FORMA_Z3 to run proofs.') };
const examples = (name, form) => [...readFileSync(join(import.meta.dirname, '../../../docs/how-to/' + name + '.md'), 'utf8')
  .matchAll(new RegExp('^```' + form + '\\n([\\s\\S]*?)^```$', 'gm'))].map((m) => m[1]);

// The expectations below are written apart from the page. A page can only
// promise what these facts allow.
test('a learner who follows the first tutorial sees what it shows and ends with an open question', native, async (t) => {
  const { root, doIt, read } = fixture(t);
  const done = follow(page, root, cli);
  assert.deepEqual(done, { file: 0, sh: 6, text: 9, edit: 1 });
  const { experiments, findings, runs } = await doIt('read', 'delivery');
  assert.deepEqual(experiments.map((q) => [q.id, q.outcome, q.state]),
    [['once', 'no-counterexample', 'review'], ['retry', 'witness', 'review'], ['forget', 'counterexample', 'current']]);
  assert.deepEqual(runs.map((r) => r.id), ['lost-reply']);
  assert.deepEqual(findings.map((f) => [f.id, f.state]), [['retention', 'reopen']]);
  // The last instruction restores the words without a command to copy.
  edit(root, { file: 'forma/delivery/vocabulary.json', replace: 'for one hour', by: 'throughout the retry window' });
  assert.deepEqual((await doIt('review')).work, []);
  assert.match(read('forma/delivery/vocabulary.json'), /throughout the retry window/);
});

test('a learner who writes the model from the second tutorial meets the mistake before the solution', native, async (t) => {
  const { root, doIt, read } = fixture(t);
  assert.deepEqual(follow(tutorial('first-model'), root, cli), { file: 8, sh: 6, text: 6, edit: 0 });
  const { experiments, review, gaps } = await doIt('read', 'last-seat');
  assert.deepEqual(experiments.map((q) => [q.id, q.outcome, q.state, q.assumptions?.map((a) => a.name)]), [
    ['one-buyer', 'no-counterexample', 'current', ['one-piece']], ['both-looked', 'witness', 'current', ['one-piece']],
    ['no-second-test', 'counterexample', 'current', undefined]]);
  assert.deepEqual([review, gaps.map((g) => g.kind)], [[], ['refinement']]);
  // Every constant and every step on the page is one the final model uses.
  assert.match(read('forma/last-seat/designs/sale.spock'), /require self.sold_to == \{\} \|\| !TEST_AGAIN/);
});

test('the README shows the history and the answer that the second tutorial ends with', native, async (t) => {
  const { root, doIt } = fixture(t);
  follow(tutorial('first-model'), root, cli);
  const readme = readFileSync(join(import.meta.dirname, '../../../README.md'), 'utf8');
  const shown = (heading) => new RegExp('## ' + heading + '\\n[\\s\\S]*?```text\\n([\\s\\S]*?)```').exec(readme)[1];
  const answer = await doIt('read', 'last-seat', 'one-buyer'), output = '\n' + print('read', answer) + '\n';
  const controls = shown('A result that could have been different');
  shows(output, controls, 'the controls');
  shows(output, shown('The conditions of a result'), 'the conditions');
  assert.throws(() => shows(output, controls.replace('at step 4', 'at step 5'), 'the controls'), /at step 5/);
  assert.match(readme, /all eight states of the repaired design/);
  assert.equal(answer.result.answer.native.distinct, 8);
  // The table is the history in which the seat is sold twice.
  const names = (list) => list.join(', ') || 'nobody';
  const { trace } = (await doIt('read', 'last-seat', 'no-second-test')).result.answer.native;
  const rows = [...readme.matchAll(/^\| (?:The sale opens|\w+ (?:looks|books)) \| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], m[2]]);
  assert.deepEqual(rows, trace.map(({ state }) => [names(state.sees_free), names(state.sold_to)]));
});

test('a page that promises anything else is caught at the line that promises it', native, (t) => {
  const wrong = (from, to) => {
    assert.ok(page.includes(from), from);
    return () => follow(page.replace(from, to), join(fixture(t).root, 'copy'), cli);
  };
  assert.throws(wrong('once  no-counterexample', 'once  proved'), /shows “once  proved”/);
  assert.throws(wrong('forma run delivery --name lost-reply\n', ''), /shows “Checked”/);
  assert.throws(wrong('| for one hour |', '| throughout the retry window |'), /shows “delivery  Shared change/);
  assert.throws(wrong('forma read delivery once', 'forma read delivery twice'), /No experiment twice/);
  assert.throws(wrong('| throughout the retry window |', '| never written |'), /Expected “never written” once/);
});

test('the files shown in the guides form one project that works', native, async (t) => {
  const { doIt, write } = fixture(t);
  const [system, behaviour, property, assumption] = examples('describe-a-component', 'json');
  const base = 'forma/components/payments';
  write('forma/system.json', system);
  write(base + '/behaviours/repeat.json', behaviour);
  write(base + '/properties/no-double-charge.json', property);
  write(base + '/assumptions/key-returns.json', assumption);
  assert.deepEqual((await doIt('review')).work, []);
  const { theory } = await doIt('init', 'retries', 'Duplicate charges after a lost reply');
  assert.equal(theory, 'forma/theories/retries');
  // In the order of the page. A reader who stops after any of these files
  // still has a theory that Forma can read.
  const [words, header, once, retry, forget, bound] = examples('start-a-theory', 'json');
  const model = readFileSync(join(import.meta.dirname, '../../../base/starter/designs/delivery.spock'), 'utf8');
  for (const [file, text] of [['vocabulary.json', words], ['designs/charge.spock', model], ['theory.json', header],
    ['analysis/once.json', once], ['analysis/retry.json', retry], ['analysis/forget.json', forget], ['vocabulary.json', bound]]) {
    write(theory + '/' + file, text);
    assert.deepEqual((await doIt('review')).work.filter((w) => w.state === 'blocked'), [], file);
  }
  const { answers } = await doIt('run', 'retries', '--name', 'lost-reply');
  assert.deepEqual(answers.map((a) => [a.id, a.outcome, a.asExpected]),
    [['once', 'no-counterexample', true], ['retry', 'witness', true], ['forget', 'counterexample', true]]);
  const { account, assumptions } = (await doIt('read', 'retries')).experiments.find((q) => q.id === 'once');
  assert.deepEqual([account.examines, account.assumes], [['payments/no-double-charge'], ['payments/key-returns']]);
  assert.deepEqual(assumptions.map((a) => a.name), ['retention', 'payments/key-returns']);
  await doIt('find', 'retries', 'key', '--on', 'once,forget', '--conclusion', 'C', '--because', 'B', '--reopen', 'R', '--supports', 'payments/no-double-charge');
  // What the guide leaves for later is what the command says is open.
  assert.deepEqual((await doIt('gaps')).unexamined.map((v) => v.ref), ['payments/key-returns']);
});

test('the recording shown in the guide is one that the small model can explain', native, async (t) => {
  const { doIt, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  write('forma/delivery/conformance/repeat.ndjson', examples('observe', 'text').find((lines) => lines.startsWith('{"state"')));
  write('forma/delivery/conformance/repeat.json', examples('observe', 'json')[0]);
  const { answers: [answer] } = await doIt('trial', 'delivery', 'repeat');
  assert.deepEqual([answer.outcome, answer.native.matched], ['matches', 4]);
});

test('the requests, the replies and the test block shown in the guide fit the tool', native, async (t) => {
  const { doIt, write, read } = fixture(t);
  await doIt('init', 'delivery', '--example');
  const [lines, block] = examples('test-a-program', 'text'), file = 'forma/delivery/designs/delivery.spock';
  write(file, read(file) + block);
  // A server that keeps the key with the change, and a client that asks again.
  write('test/drive.mjs', `import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
let server;
for await (const line of createInterface({ input: process.stdin })) {
  const { op, action } = JSON.parse(line);
  if (op === 'reset') server = { attempts: 0, changes: 0, waiting: true, seen: false };
  else if (op !== 'step') break;
  else if (action === 'Server::lose_reply') server.waiting = true;
  else server = { attempts: server.attempts + 1, changes: server.changes + !server.seen, waiting: false, seen: true };
  const reply = JSON.stringify({ state: server });
  appendFileSync('asked.log', line + '\\n' + reply + '\\n');
  console.log(reply);
}
`);
  write('forma/delivery/conformance/drive.json', { statement: 'The server charges once.', operation: 'test', model: 'service', target: 'delivery',
    test: 'deliveries', driver: 'test/drive.mjs', observes: ['attempts', 'changes'], watch: ['test/drive.mjs'], scope: 'One request.', limits: ['No network.'] });
  const { answers: [answer] } = await doIt('trial', 'delivery', 'drive', '--allow-exec');
  assert.equal(answer.outcome, 'matches', answer.detail);
  assert.equal(read('asked.log').split('\n').slice(0, 4).join('\n') + '\n', lines);
});

test('a reader who follows the guide on proofs meets the step that fails and then the reason it cannot happen', solver, async (t) => {
  const { root, doIt } = fixture(t);
  const example = readFileSync(join(import.meta.dirname, '../../../docs/how-to/prove.md'), 'utf8').split('## Example of ')[1];
  // The solver picks the numbers. The page says so.
  const states = /^ {4}(?:Before|After) the step  (\{.*\})$/gm;
  assert.deepEqual(follow(example.replace(states, '…'), root, cli), { file: 3, sh: 3, text: 2, edit: 0 });
  const { answers: [first] } = await doIt('trial', 'charge', 'always', '--target', 'first');
  const [{ pre, post }] = first.native.failures, shown = [...example.matchAll(states)].map((m) => JSON.parse(m[1]));
  for (const [before, after] of [[pre.state, post.state], shown]) {
    assert.deepEqual([before.charged, before.receipt, after.charged, after.receipt, after.arrived - before.arrived], [1, false, 2, true, 1]);
  }
});
