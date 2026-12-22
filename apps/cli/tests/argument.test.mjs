// A favourable answer can hide a weak argument. Each rule here puts the
// missing part in front of the reader. See spec/map.md#gaps.
import assert from 'node:assert/strict';
import { renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checked } from '../../../library/src/checks/definitions.mjs';
import { gaps, reliance } from '../../../library/src/gaps.mjs';
import { refuted } from '../../../library/src/reading.mjs';
import { sealed } from '../../../library/src/record/json.mjs';
import { interpretation } from '../src/meaning.mjs';
import { print } from '../src/print.mjs';
import { counter, fixture, native, request } from './fixture.mjs';

const folder = 'forma/delivery';
const conclude = ['find', 'delivery', 'keep-the-key', '--on', 'once', '--conclusion', 'The key prevents a second change.',
  '--because', 'The server compares it.', '--reopen', 'The key expires.'];

async function start(t) {
  const f = fixture(t);
  await f.doIt('init', 'delivery', '--example');
  return Object.assign(f, {
    edit: (path, change) => {
      const value = JSON.parse(f.read(path));
      change(value);
      f.write(path, value);
    },
    show: async (...args) => {
      const { cmd, result, selection } = await f.run(args);
      return print(cmd, result, selection);
    },
    open: async (kind) => (await f.doIt('gaps', 'delivery')).gaps.filter((g) => g.kind === kind),
  });
}

test('a saved answer that is silent about its search gives no evidence', native, async (t) => {
  const { doIt, write, read } = await start(t);
  const run = await doIt('run', 'delivery', '--name', 'original');
  await doIt(...conclude);
  assert.deepEqual(run.answers.map((a) => a.restrictions), [[], [], []]);
  for (const list of ['properties', 'fairness', 'constants', 'restrictions']) {
    const { digest, ...silent } = structuredClone(run);
    for (const answer of silent.answers) delete answer[list];
    write(folder + '/runs/original.json', sealed(silent));
    const { experiments, findings } = await doIt('read', 'delivery');
    for (const q of experiments) {
      assert.equal(q.state, 'stale', list);
      assert.deepEqual(q.reasons, ['The saved answer does not say what it checked and what its search left out. Run it again.']);
    }
    assert.equal(findings[0].state, 'reopen');
  }
  // The record itself stays readable.
  assert.equal(JSON.parse(read(folder + '/runs/original.json')).answers.length, 3);
  assert.match(print('read', await doIt('read', 'delivery', 'once', '--run', 'original')), /Checked[\s\S]*at_most_once/);
});

test('an answer that names its assumptions in an older form does not deny them', () => {
  const said = (extra, ...ids) => {
    const experiment = { ...request('once', 'check'), ...extra };
    const input = { experiment, subjects: ids.map((id) => ({ id, meaning: 'The key is kept.' })), models: [{ theory: folder }] };
    return interpretation(folder, null, experiment, input).find((line) => line.startsWith('Assumes'));
  };
  assert.equal(said({}, 'property:one-change', 'entity:key'), 'Assumes · No assumption is named here.');
  const other = 'Assumes · This record is not in today’s form. Assumptions it names may be missing here.';
  assert.equal(said({ believes: ['The key is kept.'] }), other);
  assert.equal(said({}, 'belief:the-key-is-kept'), other);
});

test('the statement, the property that was checked and the values it used arrive together', native, async (t) => {
  const { doIt, show, read } = await start(t);
  await doIt('run', 'delivery', '--name', 'original');
  const once = await show('read', 'delivery', 'once');
  const property = 'fn at_most_once(self) -> Bool { self.changes <= 1 }', path = folder + '/designs/delivery.spock';
  const line = read(path).split('\n').findIndex((s) => s.includes(property)) + 1;
  assert.match(once, /Under test · The server applies the change at most once/);
  assert(once.includes('Checked\n  invariant · Server::at_most_once · ' + path + ':' + line +
    '\n    property:one-change · One request changes the server at most once, however often it arrives.\n      ' + property));
  // The author's sentence stands over its exact version, once.
  assert.equal(once.split('One request changes the server at most once').length, 2);
  assert.match(once, /With · REMEMBER = true/);
  // The fault changes that one value. Both pages show it.
  assert.match(await show('read', 'delivery', 'forget'), /With · REMEMBER = false/);
  assert.match(once, /Fault · forget · breaks Server::at_most_once at step 4/);
  assert.match(once, /Witness · retry · reaches Server::after_loss at step 4/);
  assert.match(once, /Assumes · retention · .*\n    Fails when · A retry can arrive after the key expires/);
  assert.match(await show('trial', 'delivery', 'once'), /invariant · Server::at_most_once/);
});

test('a narrowed search says so wherever its favourable answer appears', native, async (t) => {
  const { doIt, define } = fixture(t);
  const run = async (...args) => print(args[0], await doIt(...args));
  define('forma/bound', [request('capped', 'check', { target: 'capped' })],
    counter + 'impl State { fn small(self) -> Bool { self.v < 2 } }\nmodel capped { ..count; constraints = [State::small]; }\n');
  await doIt('run', 'bound', '--name', 'capped');
  const line = /Where State::small is false, the search goes no further/;
  for (const args of [['read', 'bound', 'capped'], ['handoff', 'bound'], ['trial', 'bound']]) assert.match(await run(...args), line);
  await doIt('find', 'bound', 'limit', '--on', 'capped', '--conclusion', 'The count stays small.', '--because', 'Nothing larger appears.', '--reopen', 'The bound moves.');
  assert((await run('read', 'bound', '--finding', 'limit')).includes('Where State::small is false, the search goes no further\n      fn small(self) -> Bool { self.v < 2 }\n'));
  assert.match((await doIt('propose', 'bound', 'limit', '--layer', 'behavior')).markdown, line);
  const [q] = (await doIt('map', 'bound')).theories[0].experiments;
  assert.deepEqual(q.restrictions, [{ kind: 'state constraint', name: 'State::small' }]);
  assert.match(await run('compare', 'bound', 'capped', 'bound', 'capped'), line);
  // A list says it in a word, beside the answer.
  for (const args of [['read', 'bound'], ['map', 'bound'], ['read', 'bound', '--model', 'main']]) {
    assert.match(await run(...args), /no-counterexample · restricted by State::small · /, args.join(' '));
  }
  // A proof covers every state. The same constraint takes nothing from it.
  define('forma/proof', [request('capped', 'prove', { target: 'capped' })],
    counter.replace('invariants = [State::safe];', 'inductive = [State::safe];') + 'impl State { fn small(self) -> Bool { self.v < 2 } }\nmodel capped { ..count; constraints = [State::small]; }\n');
  const { answers: [proof] } = await doIt('trial', 'proof');
  assert.deepEqual([proof.outcome, proof.restrictions], ['proved', []]);
});

test('an answer keeps what a fault stood for, and an experiment shows no gap of a model with its name', native, async (t) => {
  const { doIt, define } = fixture(t);
  const source = counter + 'impl State { action jump(self) -> State { Self { ..self, v: self.v + 3 } } }\nmodel loose { ..count; next = State::jump; }\n';
  // This model says nothing about what it stands for. The control does.
  define('forma/same', [request('main', 'check'), request('gone', 'check', { target: 'loose', control: { for: 'main', kind: 'fault', name: 'State::safe' } })], source);
  const { answers } = await doIt('run', 'same', '--name', 'both');
  assert.deepEqual(answers.map((a) => [a.id, a.input.models[0].represents]), [['main', undefined], ['gone', 'fault']]);
  const gone = await doIt('read', 'same', 'gone');
  assert.deepEqual([gone.result.changes, gone.gaps], [[], []]);
  assert.deepEqual((await doIt('gaps', 'same')).gaps.map((g) => [g.kind, g.id]), [['conformance', 'main']]);
  assert.deepEqual((await doIt('read', 'same', 'main')).gaps, []);
});

test('a control says what it reached, even when that is not what it was after', native, async (t) => {
  const { doIt, define } = fixture(t);
  const source = counter + `impl State {
    fn one() -> Temporal { possibly(fn(s: State) { s.v == 1 }) }
    fn two() -> Temporal { possibly(fn(s: State) { s.v == 2 }) }
}
model both { ..count; properties = [State::one, State::two]; }
`;
  const witness = (id, name) => request(id, 'check', { target: 'both', control: { for: 'main', kind: 'witness', name } });
  define('forma/reach', [request('main', 'check'), witness('late', 'State::two'), witness('lost', 'State::three')], source);
  await doIt('run', 'reach', '--name', 'all');
  const text = print('read', await doIt('read', 'reach', 'main'));
  // The first witness of that search arrives a step earlier.
  assert.match(text, /Witness · late · reaches State::two at step 3\n/);
  assert.match(text, /Witness · lost · reaches State::one at step 2, not State::three \[unexpected\]/);
});

test('a property stays an open question until something saved breaks it', native, async (t) => {
  const { doIt, edit, open, show, write, read, root } = await start(t);
  // Nothing is claimed before an answer exists.
  assert.deepEqual(await open('fault'), []);
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  const [gap] = await open('fault');
  assert.equal(gap.id, 'once');
  assert.match(gap.message, /Nothing here breaks Server::at_most_once today/);
  assert.match(await show('read', 'delivery', 'once'), /Left open · Nothing here breaks/);
  // An open question never becomes review work.
  assert.deepEqual((await doIt('review')).work.filter((w) => w.id === 'once'), []);
  await doIt('run', 'delivery', 'forget', '--name', 'fault');
  assert.deepEqual(await open('fault'), []);
  // The fault counts wherever its author filed it, by the engine's name.
  const forget = folder + '/analysis/forget.json';
  edit(forget, (q) => { delete q.control; q.expect = 'counterexample'; });
  await doIt('run', 'delivery', 'forget', '--name', 'ordinary');
  assert.deepEqual(await open('fault'), []);
  // A name in another source is a different property.
  const source = read(folder + '/designs/delivery.spock');
  write(folder + '/designs/copy.spock', source);
  edit(folder + '/theory.json', (doc) => { doc.models.push({ ...doc.models[0], id: 'copy', file: 'designs/copy.spock' }); });
  edit(forget, (q) => { q.model = 'copy'; delete q.examines; });
  edit(folder + '/vocabulary.json', (v) => { v.subjects[0].bindings[0].experiments = ['once']; });
  await doIt('run', 'delivery', 'forget', '--name', 'elsewhere');
  assert.deepEqual((await open('fault')).map((g) => g.id), ['once']);
  unlinkSync(join(root, forget));
  assert.deepEqual((await open('fault')).map((g) => g.id), ['once']);
});

test('a conclusion says what its results checked and what nothing has tried to break', native, async (t) => {
  const { doIt, show, write, read } = await start(t);
  const file = folder + '/designs/delivery.spock', source = read(file);
  const property = 'fn at_most_once(self) -> Bool { self.changes <= 1 }';
  const conclusion = () => show('read', 'delivery', '--finding', 'keep-the-key');
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  await doIt(...conclude);
  const alone = await conclusion();
  assert(alone.includes('    Checked · invariant · Server::at_most_once\n      ' + property + '\n'));
  assert.match(alone, /    Left open · Nothing here breaks Server::at_most_once today/);
  // A fault closes the question. It checks the same property, quoted once.
  await doIt('run', 'delivery', 'forget', '--name', 'fault');
  await doIt(...conclude.map((v) => v === 'once' ? 'once,forget' : v), '--replace');
  const both = await conclusion();
  assert.doesNotMatch(both, /Left open/);
  assert.match(both, /    Expected to fail · The server applies the change at most once even[\s\S]*    Checked · the same properties as once/);
  assert.equal(both.split(property).length, 2);
  // Today's open question belongs to today's answer, not to the one cited.
  write(file, source + '// The same model.\n');
  await doIt('run', 'delivery', 'once', '--name', 'later');
  const { evidence } = await doIt('read', 'delivery', '--finding', 'keep-the-key');
  assert.equal((await doIt('gaps', 'delivery')).gaps.filter((g) => g.kind === 'fault').length, 1);
  assert.deepEqual(evidence.map((p) => [p.id, p.run, p.gaps]), [['once', 'alone', undefined], ['forget', 'fault', undefined]]);
  // A list too long to quote whole keeps its names, one kind to a line.
  const long = (name) => '    fn ' + name + '(self) -> Bool {\n' + '        // A longer reason.\n'.repeat(6) + '        self.changes <= 1\n    }\n';
  write(file, source.replace('    fn after_loss', long('first') + long('second') + '    fn after_loss')
    .replace('invariants = [Server::at_most_once];', 'invariants = [Server::at_most_once, Server::first, Server::second];'));
  await doIt('run', 'delivery', 'once', '--name', 'longer');
  await doIt(...conclude, '--replace');
  const names = await conclusion();
  assert.match(names, /    Checked · invariant · Server::at_most_once, Server::first, Server::second\n/);
  assert.doesNotMatch(names, /A longer reason|self\.changes/);
});

test('a fault that breaks a different property is named on both experiments', native, async (t) => {
  const { doIt, edit, open, show, write, read } = await start(t);
  const file = folder + '/designs/delivery.spock';
  write(file, read(file).replace('    fn after_loss', '    fn one_attempt(self) -> Bool { self.attempts <= 1 }\n    fn after_loss')
    .replace('const REMEMBER = false;', 'invariants = [Server::one_attempt];'));
  edit(folder + '/analysis/forget.json', (q) => { q.control.name = 'Server::one_attempt'; });
  const saved = await doIt('run', 'delivery', '--name', 'unrelated');
  assert(saved.answers.every((a) => a.asExpected), 'every experiment meets its own expectation');
  assert.deepEqual((await open('fault')).map((g) => [g.id, g.message.split(',')[0]]), [
    ['once', 'Nothing here breaks Server::at_most_once today'],
  ]);
  assert.deepEqual((await open('control')).map((g) => g.message), ['This fault is meant to break Server::one_attempt, which once does not check.']);
  // Somebody who reads only the model learns the same.
  const { gaps } = await doIt('read', 'delivery', '--model', 'service');
  assert.deepEqual(gaps.map((g) => g.kind + ' ' + g.id), ['fault once', 'control forget', 'refinement service']);
  assert.match(await show('read', 'delivery', 'once'), /Fault · forget · breaks Server::one_attempt.*This experiment does not check Server::one_attempt/);
  assert.match(await show('read', 'delivery', 'forget'), /Control for · once · It does not check the property this fault is meant to break/);
  // The words that stand over a gap find it.
  for (const words of ['Faults aimed at another property', 'Results nothing has broken']) {
    assert.match(await show('view', 'review', '--filter', words), /delivery · (?:forget|once)/, words);
  }
  // An older answer is compared with the fault on its own. What is open
  // today stays with today's answer.
  write(file, read(file) + '// The same.\n');
  await doIt('run', 'delivery', '--name', 'later');
  const older = await show('read', 'delivery', 'once', '--run', 'unrelated');
  assert.match(older, /This experiment does not check Server::one_attempt/);
  assert.doesNotMatch(older, /Left open · Nothing here breaks/);
  assert.match(await show('read', 'delivery', 'once'), /Left open · Nothing here breaks/);
  assert.doesNotMatch(await show('read', 'delivery', 'forget', '--run', 'unrelated'), /not check/);
});

test('a fault in a file of its own counts for the property that it imports', native, async (t) => {
  const { doIt, edit, open, show, write, read } = await start(t);
  const file = folder + '/designs/delivery.spock', source = read(file);
  write(file, source.slice(0, source.indexOf('model forget {')));
  // The usual way to take one protection away without touching the design.
  write(folder + '/designs/forgetful.spock', `use delivery { const REMEMBER = false; }
model forget { init = delivery::Server::start; next = delivery::Server::next; invariants = [delivery::Server::at_most_once]; deadlock = false; }
`);
  edit(folder + '/theory.json', (doc) => { doc.models.push({ id: 'forgetful', file: 'designs/forgetful.spock', meaning: 'A server with a short memory.', represents: 'fault', imports: ['service'] }); });
  edit(folder + '/analysis/forget.json', (q) => { q.model = 'forgetful'; q.control.name = 'delivery::Server::at_most_once'; });
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  assert.deepEqual((await open('fault')).map((g) => g.id), ['once']);
  assert.deepEqual(await open('control'), [], 'both names lead to one function');
  await doIt('run', 'delivery', 'forget', '--name', 'fault');
  assert.deepEqual(await open('fault'), []);
  const once = await show('read', 'delivery', 'once');
  assert.match(once, /Fault · forget · breaks delivery::Server::at_most_once at step 4\n/);
  // The same name in the other file would be another function.
  edit(folder + '/analysis/forget.json', (q) => { q.control.name = 'delivery::Server::after_loss'; });
  assert.deepEqual((await open('control')).map((g) => g.id), ['forget']);
});

test('the range of a field counts as checked by every target, although Spock lists it nowhere', native, async (t) => {
  const { doIt, define } = fixture(t);
  const source = counter.replace('v: Nat,', 'v: 0..=2,') + 'impl State { action jump(self) -> State { Self { ..self, v: self.v + 1 } } }\nmodel loose { ..count; next = State::jump; }\n';
  define('forma/range', [request('within', 'check'),
    request('over', 'check', { target: 'loose', control: { for: 'within', kind: 'fault', name: 'State.v: 0..=2' } })], source);
  const { answers } = await doIt('run', 'range', '--name', 'both');
  assert.deepEqual(answers.map((a) => a.asExpected), [true, true]);
  assert.deepEqual((await doIt('gaps', 'range')).gaps.filter((g) => g.kind === 'control'), []);
  assert.match(print('read', await doIt('read', 'range', 'within')), /Fault · over · breaks State\.v: 0\.\.=2 at step 4\n/);
});

test('a control that found nothing says so, and no longer reads like one that nobody ran', native, async (t) => {
  const { doIt, show, edit, write, read } = await start(t);
  assert.match(await show('read', 'delivery', 'once'), /Witness · retry · looks for Server::after_loss \[unanswered\]/);
  const file = folder + '/designs/delivery.spock';
  // A second attempt can never happen, so nothing here is about a retry.
  write(file, read(file).replace('self.attempts < 2', 'self.attempts < 1'));
  const { answers } = await doIt('run', 'delivery', '--name', 'vacuous');
  // The search was complete. The answer to the witness is no.
  assert.deepEqual(answers.map((a) => [a.id, a.outcome]), [['once', 'no-counterexample'], ['retry', 'counterexample'], ['forget', 'no-counterexample']]);
  const once = await show('read', 'delivery', 'once');
  assert.match(once, /Witness · retry · does not reach Server::after_loss \[unexpected\]/);
  assert.match(once, /Fault · forget · breaks nothing, expected Server::at_most_once \[unexpected\]/);
  // Its own answer is a property found false. Alone, the name would read
  // like a failure with a history behind it.
  const missing = 'counterexample · does not reach Server::after_loss';
  assert((await show('trial', 'delivery', 'retry')).includes('retry  ' + missing));
  assert((await show('read', 'delivery', 'retry')).includes('Run vacuous · ' + missing));
  assert((await show('review', 'delivery')).includes('Expected witness Server::after_loss, and nothing reaches it'));
  await doIt(...conclude.map((v) => v === 'once' ? 'retry' : v));
  assert((await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'behavior')).markdown
    .includes('### retry · run vacuous · counterexample · unexpected, does not reach Server::after_loss'));
  // The author gives up on the case. The run still says what it looked for.
  edit(folder + '/analysis/retry.json', (q) => { delete q.control; q.expect = 'counterexample'; });
  assert((await show('read', 'delivery', 'retry')).includes('Run vacuous expected witness Server::after_loss, and nothing reached it.'));
});

test('a fault that breaks something else names both properties wherever its result is read', native, async (t) => {
  const { doIt, show, write, read } = await start(t);
  const file = folder + '/designs/delivery.spock';
  write(file, read(file).replace('    fn after_loss', '    fn one_attempt(self) -> Bool { self.attempts <= 1 }\n    fn after_loss')
    .replace('const REMEMBER = false;', 'const REMEMBER = false;\n    invariants = [Server::one_attempt, Server::at_most_once];'));
  const both = 'counterexample Server::one_attempt · expected counterexample Server::at_most_once';
  assert(await show('run', 'delivery', 'forget', '--name', 'other').then((s) => s.includes('forget  ' + both)));
  await doIt(...conclude.map((v) => v === 'once' ? 'forget' : v));
  assert((await show('read', 'delivery', 'forget')).includes('Run other · ' + both));
  assert((await show('read', 'delivery', '--finding', 'keep-the-key')).includes('forget @ other · ' + both + ' · check'));
  assert((await show('handoff', 'delivery')).includes(both));
  assert((await show('review', 'delivery')).includes('Expected counterexample Server::at_most_once, found counterexample Server::one_attempt'));
  const { markdown, histories } = await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'behavior');
  assert.match(markdown, /### forget · run other · counterexample Server::one_attempt · unexpected, expected counterexample Server::at_most_once\n/);
  assert.deepEqual([histories[0].asExpected, histories[0].refutes], [false, 'Server::one_attempt']);
});

test('what stays open is said before one of two runs is chosen, and a witness nobody expected is named', native, async (t) => {
  const { root, doIt, show, write, read, edit } = await start(t), runs = folder + '/runs/';
  edit(folder + '/theory.json', (doc) => { doc.models[0].meaning += ' It is new.'; });
  write(folder + '/designs/delivery.spock', read(folder + '/designs/delivery.spock').replace('    fn after_loss', '    fn two_tries(self) -> Bool { self.attempts <= 2 }\n    fn after_loss') +
    'model tries { ..delivery; invariants = [Server::two_tries]; }\n');
  edit(folder + '/analysis/once.json', (q) => { q.target = 'tries'; });
  edit(folder + '/vocabulary.json', (doc) => { for (const s of doc.subjects) for (const b of s.bindings ?? []) b.experiments = b.experiments.filter((id) => id !== 'once'); doc.subjects = doc.subjects.filter((s) => !s.bindings || s.bindings.every((b) => b.experiments.length)); });
  // Two branches answered the same question, and neither knew of the other.
  await doIt('run', 'delivery', 'once', '--name', 'second');
  renameSync(join(root, runs, 'second.json'), join(root, 'aside.json'));
  await doIt('run', 'delivery', 'once', '--name', 'third');
  renameSync(join(root, 'aside.json'), join(root, runs, 'second.json'));
  const { choices, result, gaps: left } = await doIt('read', 'delivery', 'once');
  assert.deepEqual([choices.toSorted(), result, left.map((g) => g.kind)], [['second', 'third'], null, ['fault']]);
  assert.match(await show('read', 'delivery', 'once'), /Parallel runs\. Choose a result\.[\s\S]*Left open · Nothing here breaks Server::two_tries today/);
  // The engine reached a case that this experiment did not ask for.
  write(folder + '/analysis/seen.json', { ...JSON.parse(read(folder + '/analysis/retry.json')), control: undefined, expect: 'no-counterexample' });
  await doIt('run', 'delivery', 'seen', '--name', 'seen');
  assert.match(await show('read', 'delivery', 'seen'), /Run seen · witness Server::after_loss · expected no-counterexample/);
  assert.match(await show('read', 'delivery'), /Expected no-counterexample, found witness Server::after_loss/);
});

test('a draft for an owner keeps what the page of the finding leaves open', native, async (t) => {
  const { doIt } = await start(t);
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  await doIt(...conclude);
  const draft = async () => (await doIt('propose', 'delivery', 'keep-the-key', '--layer', 'behavior')).markdown;
  assert.match(await draft(), /- Left open — Nothing here breaks Server::at_most_once today/);
  await doIt('run', 'delivery', 'forget', '--name', 'fault');
  assert.doesNotMatch(await draft(), /Left open/);
});

test('an answer keeps its doubt wherever it is read by name, and a later run lifts none from a conclusion', native, async (t) => {
  const { doIt, show, write, read } = await start(t);
  const reseal = (path, edit) => {
    const { digest, ...record } = JSON.parse(read(path));
    edit(record);
    const next = sealed(record);
    write(path, next);
    return next.digest;
  };
  await doIt('run', 'delivery', 'once', '--name', 'silent');
  await doIt(...conclude);
  const digest = reseal(folder + '/runs/silent.json', (run) => { delete run.answers[0].restrictions; });
  reseal(folder + '/findings/keep-the-key.json', (finding) => { finding.pins[0].digest = digest; });
  const words = 'The saved answer does not say what it checked and what its search left out. Run it again.';
  const reasons = async () => (await doIt('read', 'delivery')).findings[0].reasons;
  assert.deepEqual(await reasons(), ['once needs a new run — ' + words]);
  // The experiment is current again. The conclusion still rests on the
  // answer that says nothing about its search.
  await doIt('run', 'delivery', 'once', '--name', 'again');
  assert.equal((await doIt('read', 'delivery')).experiments[0].state, 'current');
  assert.deepEqual(await reasons(), ['once run silent — ' + words]);
  const line = 'Left open · ' + words;
  assert((await show('read', 'delivery', 'once', '--run', 'silent')).includes(line));
  assert((await show('read', 'delivery', '--finding', 'keep-the-key')).includes(line));
  const compared = await show('compare', 'delivery', 'once', 'delivery', 'once', '--left-run', 'silent', '--right-run', 'again');
  assert.equal(compared.split(line).length, 2, 'one of the two answers is silent');
  await doIt('confirm', 'delivery', 'finding', 'keep-the-key', '--because', 'The complete answer says the same.');
  assert.deepEqual(await reasons(), []);
});

test('a fault meets its purpose although the violation leaves another property unchecked', native, async (t) => {
  const { doIt, show, write, read } = await start(t);
  const file = folder + '/designs/delivery.spock';
  write(file, read(file).replace('model forget {\n    ..delivery;', 'model forget {\n    ..retry;'));
  const { answers: [forget] } = await doIt('run', 'delivery', 'forget', '--name', 'both');
  assert.deepEqual([forget.outcome, forget.asExpected, forget.native.unchecked], ['counterexample', true, ['Server::after_loss']]);
  const text = await show('read', 'delivery', 'forget');
  assert.match(text, /\nChecked\n  invariant · Server::at_most_once/);
  assert.match(text, /\nNot decided\n  reachability · Server::after_loss/);
  // Both results are about the same properties, and only one decided them all.
  assert.match(await show('trial', 'delivery', 'retry', 'forget'), /    Not decided · reachability · Server::after_loss\n/);
  // An owner reads only the draft.
  await doIt('find', 'delivery', 'fault', '--on', 'forget', ...conclude.slice(5));
  assert.match((await doIt('propose', 'delivery', 'fault', '--layer', 'behavior')).markdown,
    /\n- invariant · Server::at_most_once\n- Not decided · reachability · Server::after_loss\n/);
});

test('constants that miss an assumption stop everything, and the reading does not claim a check', native, async (t) => {
  const { doIt, define, write, read } = fixture(t);
  define('forma/low', [request('main', 'check')], 'const TOP: Nat;\nfn enough() -> Bool { TOP > 5 }\n' +
    counter.replace('model count {', 'model count {\n    const TOP = 2;\n    assumptions = [enough];'));
  const { answers: [main] } = await doIt('run', 'low', '--name', 'all');
  assert.deepEqual([main.outcome, main.restrictions], ['inconclusive', [{ kind: 'assumption', name: 'enough', unmet: true }]]);
  const text = print('read', await doIt('read', 'low', 'main'));
  assert.match(text, /The constants do not satisfy enough, so nothing was checked/);
  assert.match(text, /\nNot decided\n  invariant · State::safe/);
  assert.doesNotMatch(text, /\nChecked\n|were tried/);
  assert.doesNotMatch(print('read', await doIt('read', 'low')), /restricted by enough/);
  // Another assumption that the constants do satisfy narrowed nothing. A
  // reader would take its line for a search that took place.
  const file = 'forma/low/implementations/count.spock';
  write(file, read(file).replace('fn enough()', 'fn small() -> Bool { TOP < 9 }\nfn enough()').replace('[enough]', '[small, enough]'));
  const both = await doIt('run', 'low', '--name', 'two');
  assert.deepEqual(both.answers[0].restrictions.map((r) => [r.name, r.unmet]), [['small', undefined], ['enough', true]]);
  await doIt('find', 'low', 'none', '--on', 'main', '--conclusion', 'C', '--because', 'B', '--reopen', 'R');
  for (const said of [print('run', both, { repeats: [{}] }), print('read', await doIt('read', 'low')), print('read', await doIt('read', 'low', 'main')),
    print('read', await doIt('read', 'low', '--finding', 'none')), print('compare', await doIt('compare', 'low', 'main', 'low', 'main')),
    (await doIt('propose', 'low', 'none', '--layer', 'behavior')).markdown]) assert.doesNotMatch(said, /satisfy small|restricted by/);
});

test('assumed fairness stands beside every progress result it decides', native, async (t) => {
  const { doIt, define } = fixture(t);
  const source = counter + `impl State {
    fn done() -> Temporal { eventually(fn(s: State) { s.v == 2 }) }
    fn begun() -> Temporal { eventually(fn(s: State) { s.v == 1 }) }
}
model idle { ..count; properties = [State::done, State::begun]; }
model steady { ..idle; fairness = [weakly_fair(State::inc)]; }
`;
  define('forma/fair', [request('idle', 'check', { target: 'idle', expect: 'counterexample' }), request('steady', 'check', { target: 'steady' })], source);
  await doIt('run', 'fair', '--name', 'both');
  await doIt('find', 'fair', 'turns', '--on', 'idle,steady', '--conclusion', 'A turn is needed.', '--because', 'It decides.', '--reopen', 'The scheduler changes.');
  const line = /Assumes weak fairness · State::inc/g;
  assert.equal(print('read', await doIt('read', 'fair', '--finding', 'turns')).match(line).length, 1);
  const pair = await doIt('compare', 'fair', 'idle', 'fair', 'steady');
  assert(pair.changes.includes('assumed fairness'));
  assert.equal(print('compare', pair).match(line).length, 1);
  // Only one of the two has a history. Nothing can differ in how it loops.
  assert.deepEqual([pair.comparable, pair.loopChanged], [false, undefined]);
  const [, steady] = (await doIt('map', 'fair')).theories[0].experiments;
  assert.deepEqual(steady.fairness, [{ kind: 'weak', action: 'State::inc' }]);
  // Progress is judged last. One broken promise leaves the other one open, and
  // every state has been seen by then.
  const { checked } = (await doIt('read', 'fair', 'idle')).result;
  assert.deepEqual(checked.map((d) => [d.name, d.undecided]), [['State::safe', undefined], ['State::done', undefined], ['State::begun', true]]);
});

test('lists say which run was read under another expectation', native, async (t) => {
  const { root, edit, doIt, show } = await start(t);
  const path = folder + '/analysis/forget.json';
  edit(path, (q) => { q.control.name = 'Server::never'; });
  await doIt('run', 'delivery', 'forget', '--name', 'refuted');
  assert.doesNotMatch(await show('read', 'delivery'), /expectation changed/);
  // The same trick works with the name of the property.
  edit(path, (q) => { q.control.name = 'Server::at_most_once'; });
  assert.match(await show('read', 'delivery'), /forget · check · fault for once · .* · expectation changed since run refuted\n/);
  assert.match(await show('read', 'delivery', 'forget'),
    /The expectation changed\. Run refuted expected counterexample Server::never and found counterexample Server::at_most_once\./);
  // The trace survives a missing source, and so does the way to the run.
  renameSync(join(root, folder, 'designs/delivery.spock'), join(root, 'elsewhere.spock'));
  const { current } = await doIt('read', 'delivery', 'forget');
  assert.deepEqual([current.state, current.previous, current.expectedBefore.map((v) => v.run)], ['blocked', 'refuted', ['refuted']]);
});

test('open questions start with what weakens a result, and one question about two models is asked once', native, async (t) => {
  const { doIt, edit, show, write, read } = await start(t);
  write(folder + '/designs/copy.spock', read(folder + '/designs/delivery.spock'));
  edit(folder + '/theory.json', (doc) => { doc.models.push({ ...doc.models[0], id: 'copy', file: 'designs/copy.spock' }); });
  await doIt('run', 'delivery', 'once', '--name', 'alone');
  assert.deepEqual((await doIt('gaps', 'delivery')).gaps.map((g) => g.kind + ' ' + g.id), ['fault once', 'refinement service', 'refinement copy']);
  for (const args of [['gaps', 'delivery'], ['read', 'delivery'], ['map', 'delivery'], ['handoff', 'delivery']]) {
    const text = await show(...args);
    assert.match(text, /fault · once\n[\s\S]*refinement · service, copy\n    Nothing compares this design/, args[0]);
    assert.equal(text.split('Nothing compares this design').length, 2, args[0]);
  }
});

test('an assumption nobody could refute is a gap only while an experiment relies on it', async (t) => {
  const { doIt, edit, open, write } = await start(t);
  assert.deepEqual(await open('assumption'), []);
  const words = folder + '/vocabulary.json';
  edit(words, (v) => {
    delete v.subjects.find((s) => s.id === 'assumption:retention').failsWhen;
    v.subjects.push({ id: 'assumption:unused', meaning: 'Nothing here relies on this yet.' });
  });
  assert.deepEqual((await open('assumption')).map((g) => [g.id, g.message]),
    [['assumption:retention', 'Nothing says what would make this assumption false. Add failsWhen.']]);
  // The reading of a model asks only about what that model relies on.
  edit(folder + '/theory.json', (doc) => { doc.models.push({ id: 'other', file: 'designs/other.spock', meaning: 'Something else.' }); });
  write(folder + '/designs/other.spock', 'model other {}');
  for (const [model, asked] of [['service', ['assumption:retention']], ['other', []]]) assert.deepEqual(
    (await doIt('read', 'delivery', '--model', model)).gaps.filter((g) => g.kind === 'assumption').map((g) => g.id), asked, model);
});

test('an assumption that several theories bring along is one open question', native, async (t) => {
  const { define, save, doIt, run } = fixture(t);
  const owner = define('forma/lib', [], counter, 'designs/lib.spock');
  owner.subjects = [{ id: 'assumption:silent', meaning: 'Nobody else counts.' }];
  owner.models[0].assumes = ['silent'];
  const user = (key, experiments) => {
    const doc = define(key, experiments, counter, 'designs/own.spock');
    doc.models[0].imports = ['forma/lib#main'];
    return doc;
  };
  save('forma/lib', owner);
  for (const key of ['forma/a', 'forma/b']) save(key, user(key, [request('one', 'check')]));
  const all = async () => (await doIt('gaps')).gaps.filter((g) => g.kind === 'assumption').map(({ theory, id, owner, theories }) => ({ theory, id, owner, theories }));
  assert.deepEqual(await all(), [{ theory: 'forma/a', id: 'assumption:silent', owner: 'forma/lib', theories: ['forma/a', 'forma/b'] }]);
  // As soon as its owner relies on it, the question is asked there.
  save('forma/lib', { ...owner, experiments: [request('own', 'check')] });
  assert.deepEqual(await all(), [{ theory: 'forma/lib', id: 'assumption:silent', owner: undefined, theories: ['forma/a', 'forma/b', 'forma/lib'] }]);
  const count = async (...args) => { const { cmd, result, selection } = await run(args); return print(cmd, result, selection).split('\n').at(-2); };
  assert.match(await count('review'), /^Left open · 1 assumption that nothing could end · /);
  // A narrower request still finds it at each of them.
  for (const key of ['a', 'b']) {
    assert.equal((await doIt('gaps', key)).gaps.filter((g) => g.kind === 'assumption').length, 1);
    assert.ok((await doIt('view', 'review', '--theory', key)).groups.flatMap((g) => g.items).some((v) => v.label === 'lib · assumption:silent'));
  }
  // A run ends with the questions its own answers leave open. A namesake
  // with an answer is none of them.
  const own = user('forma/a', [request('one', 'check'), request('two', 'check', { model: 'alone' })]);
  own.models.push({ id: 'alone', file: 'designs/own.spock', meaning: 'It imports nothing.', assumes: ['silent'] });
  own.subjects = [{ id: 'assumption:silent', meaning: 'The room is quiet.', failsWhen: 'Somebody speaks.' }];
  save('forma/a', own);
  assert.match(await count('run', 'a', 'one', '--name', 'first'), /1 assumption that nothing could end/);
  assert.doesNotMatch(await count('run', 'a', 'two', '--name', 'second'), /assumption/);
});

test('a model of software that already runs lacks an observation wherever it is filed', async (t) => {
  const { edit, open, write } = await start(t);
  const becomes = async (represents) => {
    edit(folder + '/theory.json', (doc) => { doc.models[0].represents = represents; });
    return (await open('conformance')).map((g) => g.message);
  };
  assert.deepEqual(await becomes('proposal'), [], 'a proposal has nothing to observe');
  assert.deepEqual(await becomes('existing'), ['This model represents existing software. No recording or drive test here answers for it today.']);
  assert.match((await becomes('prototype'))[0], /represents a prototype/);
  // A declaration observes nothing. Neither does a target beside it.
  write(folder + '/conformance/seen.json', { statement: 'The server changes once.', operation: 'trace', model: 'service', target: 'delivery',
    scope: 'One reply.', limits: ['One server.'], trace: 'conformance/seen.ndjson', observes: ['changes'] });
  assert.equal((await becomes('existing')).length, 1);
  write(folder + '/conformance/seen.ndjson', '{"state":{"changes":0}}\n');
  assert.equal((await becomes('existing')).length, 1, 'a recording that nobody has checked');
  edit(folder + '/theory.json', (doc) => { doc.models[0].variants = { delivery: 'existing' }; });
  assert.deepEqual(await becomes('proposal'), ['Its target delivery represents existing software. No recording or drive test here answers for it today.']);
  assert.equal((await becomes('existing')).length, 1, 'the target says no more than its model');
});

test('a trial says whether the software and the model still give the saved answer', native, async (t) => {
  const { doIt, run, write, show } = await start(t);
  assert.equal((await doIt('trial', 'delivery', 'once')).answers[0].saved, undefined);
  const saved = await doIt('run', 'delivery', '--name', 'original');
  const trial = await run(['trial', 'delivery', '--strict']);
  assert.equal(trial.exit, 0);
  assert.deepEqual(trial.result.answers.map((a) => a.saved), Array(3).fill([{ run: 'original', same: true }]));
  assert.match(await show('trial', 'delivery', 'once'), /Same result as run original/);
  // A valid seal can cover an answer the engine never gave.
  const { digest, ...changed } = saved;
  const [once] = changed.answers;
  once.properties[0].name = 'Server::never_checked';
  write(folder + '/runs/original.json', sealed(changed));
  const again = await run(['trial', 'delivery', 'once', '--strict']);
  assert.equal(again.exit, 1);
  assert.match(print('trial', again.result), /Differs from run original/);
  assert.equal((await run(['trial', 'delivery', 'once'])).exit, 0);
  // An unreadable history leaves a trial useful, and says what it skipped.
  write(folder + '/runs/original.json', '{');
  assert.match(await show('trial', 'delivery', 'once'), /No saved run was compared/);
  assert.equal((await run(['trial', 'delivery', 'once', '--strict'])).exit, 1, 'nothing was compared');
});

test('strict execution fails on an unexpected answer and still saves what happened', native, async (t) => {
  const { edit, run, doIt } = await start(t);
  edit(folder + '/analysis/forget.json', (q) => { delete q.control; });
  assert.equal((await run(['trial', 'delivery', 'forget', '--strict'])).exit, 1);
  assert.equal((await run(['run', 'delivery', 'forget', '--name', 'refuted', '--strict'])).exit, 1);
  const { result } = await doIt('read', 'delivery', 'forget');
  assert.equal(result.answer.outcome, 'counterexample');
  assert.equal((await run(['run', 'delivery', 'once', '--name', 'expected', '--strict'])).exit, 0);
});

test('an expectation edited after an unwelcome answer leaves a trace', native, async (t) => {
  const { edit, doIt, show, read } = await start(t);
  const path = folder + '/analysis/forget.json';
  edit(path, (q) => { delete q.control; });
  await doIt('run', 'delivery', 'forget', '--name', 'refuted');
  assert.doesNotMatch(await show('read', 'delivery', 'forget'), /expectation changed/);
  edit(path, (q) => { q.expect = 'counterexample'; });
  const trace = /The expectation changed. Run refuted expected no-counterexample and found counterexample Server::at_most_once/;
  assert.match(await show('read', 'delivery', 'forget'), trace);
  // A later answer agrees with the new expectation. The first one stays.
  await doIt('run', 'delivery', 'forget', '--name', 'accepted');
  for (const args of [['read', 'delivery', 'forget'], ['handoff', 'delivery']]) assert.match(await show(...args), trace);
  const { retained } = await doIt('runs', 'delivery');
  assert.deepEqual(retained.find((r) => r.id === 'refuted').reasons, ['Unexpected before the expectation of forget changed']);
  assert.deepEqual((await doIt('prune', 'delivery')).removable, []);
  // A prediction that held needs no trace when a design changes with it.
  edit(path, (q) => { q.expect = 'no-counterexample'; });
  assert.equal((await doIt('read', 'delivery', 'forget')).current.expectedBefore, undefined);
  edit(path, (q) => { q.expect = 'counterexample'; });
  // Letting it go takes its name.
  const offer = await doIt('prune', 'delivery', '--release', 'refuted'), { plan } = offer;
  assert.match(print('prune', offer), /    Goes with it · Unexpected before the expectation of forget changed\n/);
  await doIt('prune', 'delivery', '--release', 'refuted', '--apply', plan);
  assert.throws(() => read(folder + '/runs/refuted.json'));
  assert.doesNotMatch(await show('read', 'delivery', 'forget'), /expectation changed/);
});

test('saving a run ends with the questions that run leaves open', native, async (t) => {
  const { show, edit, write } = await start(t);
  assert.match(await show('run', 'delivery', 'once', '--name', 'alone'), /\nLeft open · 1 result nothing has broken · forma .*gaps \.?\/?.*delivery\n$/);
  assert.doesNotMatch(await show('run', 'delivery', '--name', 'complete'), /Left open/);
  // An assumption that only another experiment uses is not a question of this run.
  edit(folder + '/vocabulary.json', (v) => { v.subjects.push({ id: 'assumption:vague', meaning: 'Nothing goes wrong.' }); });
  write(folder + '/analysis/other.json', { ...request('other', 'check', { model: 'service', target: 'delivery' }), id: 'other', assumes: ['vague'] });
  assert.doesNotMatch(await show('run', 'delivery', 'once', 'forget', '--name', 'again'), /Left open/);
  assert.match(await show('run', 'delivery', 'other', '--name', 'vague'), /Left open · 1 assumption that nothing could end ·/);
});

test('a property counts as broken by any answer that shows it false', native, async (t) => {
  const { doIt, define, write } = fixture(t);
  const model = `const TOP: Nat;
struct State { v: Nat }
impl State {
    action init() -> State { State { v: 0 } }
    action inc(self) -> State { require self.v < TOP; Self { v: self.v + 1 } }
    fn tight(self) -> Bool { self.v <= 1 }
}
model one { const TOP = 1; init = State::init; next = State::inc; invariants = [State::tight]; deadlock = false; }
model two { ..one; const TOP = 2; }
`;
  const seen = request('seen', 'trace', { target: 'two', trace: 'conformance/seen.ndjson', observes: ['v'], expect: 'counterexample' });
  define('forma/count', [request('main', 'check', { target: 'one' }), seen], model, 'designs/count.spock');
  write('forma/count/conformance/seen.ndjson', '{"state":{"v":0}}\n{"state":{"v":1}}\n{"state":{"v":2}}\n');
  const open = async () => (await doIt('gaps', 'count')).gaps.filter((g) => g.kind === 'fault').map((g) => g.id);
  await doIt('run', 'count', 'main', '--name', 'holds');
  assert.deepEqual(await open(), ['main']);
  // The recording reaches two, and the path the model follows breaks it.
  await doIt('run', 'count', 'seen', '--name', 'recorded');
  assert.deepEqual(await open(), []);
  const answer = (operation, native) => refuted({ native, input: { experiment: { operation } } });
  assert.equal(answer('check', { outcome: { kind: 'invariant', name: 'State::tight' }, trace: [{}] }), 'State::tight');
  assert.equal(answer('check', { outcome: { kind: 'deadlock' }, trace: [{}] }), 'deadlock');
  assert.equal(answer('test', { actual: 'property(State::done)' }), 'State::done');
  for (const [operation, native] of [['check', { outcome: { kind: 'ok' }, trace: [] }], ['prove', { outcome: { kind: 'failed' } }], ['trace', { outcome: { kind: 'diverges' } }], ['test', { actual: 'diverges' }]]) {
    assert.equal(answer(operation, native), undefined);
  }
});

test('what a model takes for granted follows it into every theory that imports it', async (t) => {
  const { define, save, doIt, write } = fixture(t);
  const owner = define('store/forma/commit', []);
  owner.subjects = [{ id: 'assumption:one-writer', meaning: 'One process writes.', failsWhen: 'A second process starts.' }];
  owner.models[0].assumes = ['one-writer'];
  save('store/forma/commit', owner);
  const reader = define('forma/reader', [request('limit', 'check'), request('more', 'check')], 'model count {}', 'designs/reader.spock');
  reader.models[0].imports = ['store/forma/commit#main'];
  save('forma/reader', reader);
  const [limit] = (await doIt('read', 'reader')).experiments;
  assert.deepEqual(limit.assumptions, [{ name: 'one-writer', theory: 'store/forma/commit', statement: 'One process writes.', failsWhen: 'A second process starts.' }]);
  assert.match(print('read', await doIt('read', 'reader')), /Assumes · store\/commit · one-writer · One process writes.\n    Fails when · A second process starts/);
  const model = await doIt('read', 'store/commit', '--model', 'main');
  assert.deepEqual(model.subjects.map((s) => s.id), ['assumption:one-writer']);
  // The model that imports it takes it over. Its reading names the owner, once.
  const page = print('read', await doIt('read', 'reader', '--model', 'main'));
  assert.match(page, /\nBuilt into the model\n  Assumes · store\/commit · one-writer · One process writes\.\n +Fails when · A second process starts\.\n/);
  assert.equal(page.split('One process writes').length, 2);
  // A selection can leave the owner of a word out, and the model it imports.
  const word = await doIt('--area', 'forma', 'subject', 'assumption:one-writer');
  assert.match(print('subject', word), /^This selection omits other consumers[^\n]*\nassumption:one-writer\nNo declared meaning here\./);
  assert.deepEqual((await doIt('--area', 'forma', 'read', 'reader', '--model', 'main')).model.imports, ['store/forma/commit#main']);
  const asked = async (...args) => (await doIt(...args)).gaps.filter((g) => g.kind === 'assumption').map((g) => [g.id, g.message]);
  assert.deepEqual(await asked('gaps', 'reader'), []);
  // Without its event the question goes to whoever relies on the model, once
  // for both experiments. A word of our own with that name is another word,
  // and nobody uses it.
  delete owner.subjects[0].failsWhen;
  save('store/forma/commit', owner);
  reader.subjects = [{ id: 'assumption:one-writer', meaning: 'One process reads.' }];
  reader.models.push({ ...reader.models[0], id: 'spare', file: 'designs/spare.spock' });
  write('forma/reader/designs/spare.spock', 'model count {}');
  save('forma/reader', reader);
  for (const args of [['gaps', 'reader'], ['read', 'reader', '--model', 'spare']]) assert.deepEqual(await asked(...args),
    [['assumption:one-writer', 'Nothing says what would make this assumption of store/commit false. Add failsWhen there.']], args.join(' '));
  // A model that takes both for granted shows both.
  reader.models[1].assumes = ['one-writer'];
  save('forma/reader', reader);
  assert.deepEqual((await doIt('read', 'reader', '--model', 'spare')).assumptions.map((a) => a.statement), ['One process reads.', 'One process writes.']);
  // The reasons behind a property of the other theory stay there, even when
  // ours has the same name.
  owner.subjects.push({ id: 'assumption:disk', meaning: 'The disk keeps it.' }, { id: 'property:bounded', meaning: 'Two at most.', dependsOn: ['assumption:disk'] },
    { id: 'state:full', meaning: 'Two are stored.', dependsOn: ['property:bounded'] });
  owner.models[0].uses = ['state:full'];
  save('store/forma/commit', owner);
  reader.subjects.push({ id: 'property:bounded', meaning: 'Never three.' });
  reader.experiments[0].examines = ['bounded'];
  save('forma/reader', reader);
  assert.deepEqual((await doIt('read', 'reader')).experiments[0].assumptions.map((a) => a.name), ['one-writer']);
});

test('a model reads the same assumptions as an experiment on it, wherever they come from', async (t) => {
  const { define, save, doIt } = fixture(t);
  const owner = define('store/forma/commit', []);
  owner.subjects = [{ id: 'assumption:silent', meaning: 'Nobody else writes.', failsWhen: 'A second process starts.' }];
  owner.models[0].assumes = ['silent'];
  save('store/forma/commit', owner);
  const reader = define('forma/reader', [request('limit', 'check'), request('quiet', 'check', { model: 'other' })], 'model count {}', 'designs/reader.spock');
  reader.models = [
    { id: 'main', file: 'designs/reader.spock', meaning: 'A counter.', imports: ['store/forma/commit#main'], assumes: ['kept'], uses: ['state:full'] },
    { id: 'other', file: 'designs/reader.spock', meaning: 'Another one.', assumes: ['silent'] }];
  reader.subjects = [
    { id: 'assumption:kept', meaning: 'The disk keeps it.', failsWhen: 'A power cut.', dependsOn: ['assumption:power'] },
    { id: 'assumption:power', meaning: 'The power stays on.', failsWhen: 'The fuse blows.' },
    { id: 'state:full', meaning: 'It shows two.', dependsOn: ['assumption:clock'] },
    { id: 'assumption:clock', meaning: 'The clock runs.', failsWhen: 'Somebody stops it.' },
    { id: 'assumption:silent', meaning: 'The room is quiet.' }];
  save('forma/reader', reader);
  const [limit] = (await doIt('read', 'reader')).experiments;
  assert.deepEqual(limit.assumptions.map((a) => a.name), ['clock', 'power', 'kept', 'silent']);
  // A selection narrows who relies on the model, and not what is in it.
  for (const selection of [[], ['--area', 'forma']]) {
    const model = await doIt('read', 'reader', '--model', 'main', ...selection);
    assert.deepEqual(model.assumptions, limit.assumptions);
    assert.doesNotMatch(print('read', model).split('Vocabulary')[1], /assumption:/);
    // Another assumption with this name belongs to the other model.
    assert.ok(!model.gaps.some((g) => g.kind === 'assumption'));
  }
  assert.deepEqual((await doIt('read', 'reader', '--model', 'other')).gaps.filter((g) => g.kind === 'assumption').map((g) => [g.id, g.owner]), [['assumption:silent', undefined]]);
});

const source = `// A brace in a comment } or a string changes nothing.
struct Queue { n: Nat }
impl Queue {
    // fn safe(self) -> Bool { false }
    fn safe(self) -> Bool {
        let note = "}";
        self.n <= 1
    }
    action push(self) -> Queue { self }
}
impl Log { fn safe(self) -> Bool { true } }
fn alone() -> Bool { true }
`;
const models = [
  { file: 'designs/queue.spock', path: 'forma/q/designs/queue.spock', theory: 'forma/q', source },
  { file: 'specifications/base.spock', path: 'forma/q/specifications/base.spock', theory: 'forma/q', source: 'impl Queue { fn safe(self) -> Bool { false } }' },
];
const located = (...names) => checked({ properties: names.map((name) => ({ kind: 'invariant', name })), input: { models } });

test('a definition is found by its type and module, or keeps its name alone', () => {
  const [own, log, free, imported] = located('Queue::safe', 'Log::safe', 'alone', 'base::Queue::safe');
  assert.deepEqual([own.path, own.line, own.end], [models[0].path, 5, 8]);
  assert.equal(own.text, 'fn safe(self) -> Bool {\n    let note = "}";\n    self.n <= 1\n}');
  assert.deepEqual([log.line, free.line, imported.path], [11, 12, models[1].path]);
  // Say nothing rather than quote the wrong function.
  for (const row of located('Queue::missing', 'other::Queue::safe', 'safe', 'action 3', 'deadlock')) assert.deepEqual(Object.keys(row), ['name', 'kinds']);
  const twice = { ...models[0], source: source + 'impl Queue { fn safe(self) -> Bool { true } }' };
  assert.equal(checked({ properties: [{ kind: 'invariant', name: 'Queue::safe' }], input: { models: [twice] } })[0].text, undefined);
});

test('one function with two roles appears once, and a refinement shows its mapping', () => {
  const term = (id, lines, theory = 'forma/q') => ({ id, theory, meaning: 'Words.', refersTo: 'queue/order', bindings: [{ file: 'designs/queue.spock', lines }] });
  const subjects = [term('property:order', [7]), term('assumption:late', [20]), term('entity:queue', [6]), term('property:other', [7], 'forma/z')];
  const answer = { input: { models, subjects }, properties: [
    { kind: 'invariant', name: 'Queue::safe' }, { kind: 'inductive', name: 'Queue::safe' },
    { kind: 'step property', name: 'refines base::Queue via Queue::push' },
    { kind: 'initial state', name: 'refines base::Queue via Queue::push: initial states' },
  ], restrictions: [{ kind: 'symmetry', name: 'Worker' }, { kind: 'state constraint', name: 'alone' }] };
  const rows = checked(answer);
  assert.deepEqual(rows.map((d) => [d.name, d.kinds, d.line, d.restricts]), [
    ['Queue::safe', ['invariant', 'inductive'], 5, undefined], ['refines base::Queue via Queue::push', ['refinement'], 9, undefined],
    ['alone', ['state constraint'], 12, true],
  ]);
  // A binding inside the definition ties it to the author's words.
  assert.deepEqual(rows[0].terms, [{ id: 'property:order', theory: 'forma/q', meaning: 'Words.', refersTo: 'queue/order' }]);
  assert.equal(rows[1].terms, undefined);
});

test('a violation leaves every other property open, and one about progress only the others about progress', () => {
  const properties = Object.entries({ A: 'invariant', B: 'step property', C: 'safety · always', D: 'liveness · eventually', E: 'reachability', F: 'temporal', deadlock: 'deadlock' })
    .map(([name, kind]) => ({ kind, name }));
  const open = (properties, outcome, unchecked) => checked({ properties, restrictions: [{ kind: 'assumption', name: 'enough' }], native: { outcome, unchecked }, input: { models } })
    .filter((d) => d.undecided).map((d) => d.name).join(' ');
  for (const [kind, name, left] of [
    ['ok', undefined, ''], ['assumption', 'enough', 'A B C D E F deadlock'], ['invariant', 'A', 'B C D E F deadlock'], ['step_property', 'B', 'A C D E F deadlock'],
    ['property', 'C', 'A B D E F deadlock'], ['property', 'D', 'E F'], ['property', 'F', 'D E'], ['deadlock', undefined, 'A B C D E F'],
  ]) assert.equal(open(properties, { kind, name }), left, kind + ' ' + name);
  // A comparison is settled together with all its parts.
  const mapping = 'refines s via V';
  assert.equal(open([{ kind: 'step property', name: mapping }, { kind: 'temporal', name: mapping + ': fairness' }], { kind: 'ok' }, [mapping + ': fairness']), mapping);
});

test('gaps never credit a planted fault with more than the engine reported', () => {
  const models = [{ id: 'm', file: 'designs/m.spock', represents: 'proposal' }];
  const main = { id: 'safe', model: 'm', target: 'm', outcome: 'no-counterexample', run: 'r', refinement: {},
    properties: [{ kind: 'invariant', name: 'A' }, { kind: 'invariant', name: 'B' }, { kind: 'deadlock', name: 'deadlock' }] };
  const input = { models: [{ file: 'designs/m.spock', source: '' }] };
  function kinds(...experiments) {
    const saved = experiments.filter((q) => q.outcome).map((q) => ({ run: q.id, ...q }));
    const runs = saved.map((q) => ({ id: q.run, answers: saved.filter((v) => v.run === q.run).map(({ id }) => ({ id, input })) }));
    return gaps({ key: 'k', models, subjects: [], experiments: experiments.map((q) => saved.find((v) => v.id === q.id) ?? q), links: [], runs }, () => input.models)
      .map((g) => g.id + ' ' + g.message);
  }
  assert.match(kinds(main)[0], /breaks A, B today, so nothing shows that they can fail\./);
  // Spock stops at the first violation, so B may fail there too.
  assert.deepEqual(kinds(main, { id: 'f', model: 'm', target: 'f', outcome: 'counterexample', refutes: 'A' }), []);
  assert.equal(kinds(main, { id: 'f', model: 'm', target: 'f', outcome: 'counterexample', refutes: 'deadlock' }).length, 1);
  // A refinement can fail in its initial states or in a step.
  const refine = { ...main, properties: [{ kind: 'step property', name: 'refines s via V' }, { kind: 'initial state', name: 'refines s via V: initial states' }] };
  assert.match(kinds(refine)[0], /breaks refines s via V today, so nothing shows that it can fail\./);
  assert.deepEqual(kinds(refine, { id: 'f', model: 'm', target: 'f', outcome: 'counterexample', refutes: 'refines s via V: initial states' }), []);
  // Two results of one target are open for the same reason. Each says so.
  assert.deepEqual(kinds(main, { ...main, id: 'proof', outcome: 'proved' }).map((s) => s.split(' ')[0]), ['safe', 'proof']);
  // A comparison nobody has run compares nothing.
  assert.match(kinds({ ...main, run: undefined, outcome: undefined })[0], /^m Nothing compares this design/);
  for (const outcome of ['inconclusive', 'witness']) assert.deepEqual(kinds({ ...main, outcome }), []);
});

test('support for an assumption reaches it only through a judgement', () => {
  const entry = (id, extra) => ({ id, title: id, treatments: [], positions: [], assumedBy: [], assumedIn: [], ...extra });
  const assumption = (extra) => entry('one', { failsWhen: 'Two.', assumedIn: [{ theory: 't', experiments: ['e'] }], ...extra });
  const read = (a, properties = []) => reliance([{ component: 'a', properties: [], assumptions: [a] }, { component: 'b', properties, assumptions: [] }]);
  assert.deepEqual(read(assumption()).unexamined.map((v) => v.ref), ['a/one']);
  assert.deepEqual(read(assumption({ assumedIn: [] })), {}, 'nothing relies on it');
  assert.deepEqual(read(assumption({ treatments: [{ theory: 't', experiments: ['e'] }] })), {});
  assert.deepEqual(read(assumption({ treatments: [{ theory: 't', experiments: [] }] })).unexamined?.map((v) => v.ref), ['a/one'], 'a theory that only names it examines nothing');
  const position = [{ relationship: 'challenges', state: 'current' }];
  assert.deepEqual(read(assumption({ positions: position })), {});
  assert.deepEqual(read(assumption({ properties: ['b/two'] }), [entry('two')]).unexamined.map((v) => [v.kind, v.ref]), [['assumption', 'a/one'], ['property', 'b/two']]);
  assert.deepEqual(read(assumption({ properties: ['b/two'] }), [entry('two', { positions: position })]), {});
  assert.deepEqual(read(assumption({ properties: ['b/two'], positions: position }), [entry('two', { assumes: ['a/one'] })]).circular,
    [['a/one', 'b/two', 'a/one']]);
});
