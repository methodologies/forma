import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpSync, existsSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readModel, readProject } from '../../../library/src/index.mjs';
import { print } from '../src/print.mjs';
import { fixture } from './fixture.mjs';

test('a reader follows an interaction to a model and a specific counterexample without assuming coverage', async (t) => {
  const { root, doIt } = fixture(t);
  cpSync(new URL('../../../examples/reminders/', import.meta.url), root, { recursive: true, filter: (p) => basename(p) !== '.index' });
  const provider = await doIt('read', 'occurrences', '--model', 'provider');
  assert.equal(existsSync(join(root, 'forma/.index/forma.sqlite')), false);
  const { map } = readProject(root);
  assert.deepEqual(provider, readModel(map, 'forma/occurrences', 'provider'));
  assert.deepEqual(provider.importedBy, ['forma/occurrences#worker']);
  assert.deepEqual(provider.model.imports, ['forma/occurrences#promise']);
  assert.deepEqual(provider.incoming.map((q) => [q.id, q.refinement.spec, q.refinement.via, q.outcome]), [
    ['volatile-key', 'provider', 'Worker::service', 'counterexample'],
    ['worker', 'provider', 'Worker::service', 'no-counterexample'],
  ]);
  assert.deepEqual(provider.experiments.filter((q) => q.refinement).map((q) => q.id), ['expired', 'reused', 'stable']);
  assert.ok(provider.experiments.every((q) => !q.observation));
  assert.deepEqual(provider.findings.map((f) => f.id), ['key-lifetime', 'progress-needs-an-opening']);
  assert.equal(provider.links.length, 1);
  assert.match(print('read', provider), /Nothing shows that they behave alike\. Compare their initial states, actions and constants/);

  const route = await doIt('system', 'send');
  const lines = print('system', route);
  assert.match(lines, /implementation · forma .*read .\/attempts --model requests/);
  assert.doesNotMatch(lines, /step|Drive test|Recording/);
  const notifier = print('system', await doIt('system', 'notifier'));
  assert.match(notifier, /Conformance.*Recording · after-stop.*Related theories.*--model requests/s);
  assert.match(notifier, /after-stop → model requests · target requests/);
  assert.doesNotMatch(notifier, /requests\.requests/);
  assert.doesNotMatch(notifier.split('Related theories')[0], /--model/);
  // A conclusion says which program its recordings came from.
  assert.match(print('behaviour', await doIt('behaviour', 'scheduler/retry')), /Cites · Saved recording · Notifier, Model check\n/);
  const requests = await doIt('read', 'attempts', '--model', 'requests');
  assert.deepEqual(requests.interactions.map((v) => v.id), ['send']);
  assert.deepEqual(requests.experiments.map((q) => q.id), ['possibilities', 'after-snooze', 'after-stop']);
  assert.equal(requests.experiments[1].observation.program, 'notifier');
  assert.match(print('read', requests), /recording of notifier/);
  const queue = await doIt('read', 'attempts', '--model', 'queue');
  assert.match(print('read', queue), /alternative · diverges · as expected · run retry-after-stop/);
  assert.match(print('read', queue), /read .\/attempts one-call/);
  const answer = await doIt('read', 'attempts', 'one-call');
  assert.equal(answer.result.answer.outcome, 'diverges');
  assert.equal(answer.result.run, 'retry-after-stop');
});

test('incoming refinements, direct importers and similar local names remain distinct across areas', async (t) => {
  const { doIt, write, save } = fixture(t);
  const owner = 'server/forma/delivery';
  function model(key, imported) {
    save(key, { format: 4, title: 'Delivery', models: [{
      id: 'service', file: 'designs/' + key.split('/')[0] + '.spock', meaning: 'One request.',
      ...(imported && { imports: [imported + '#service'] }),
    }] });
    write(key + '/designs/' + key.split('/')[0] + '.spock', 'model ' + key.split('/')[0] + ' {} // No engine needed to read declarations.');
  }
  model(owner);
  model('client/forma/delivery', owner);
  model('other/forma/delivery', owner);
  model('stub/forma/delivery');
  model('remote/forma/delivery', 'stub/forma/delivery');
  const key = 'client/forma/delivery';
  write(key + '/refinements/visible.json', {
    statement: 'An acknowledgement implies a receipt.', operation: 'refine', model: 'service', target: 'client',
    scope: 'One attempt.', limits: ['No interruption.'],
    refinement: { against: owner + '#service', spec: 'delivery', via: 'State::visible',
      preserves: 'Receipt count.', hides: 'The attempt number.' },
  });
  const read = (...options) => doIt('read', 'server/delivery', '--model', 'service', ...options);
  const all = await read();
  assert.deepEqual(all.importedBy, ['client/forma/delivery#service', 'other/forma/delivery#service']);
  assert.deepEqual(all.incoming.map((q) => [q.theory, q.id, q.state]), [[key, 'visible', 'unanswered']]);
  assert.deepEqual(all.experiments, []);
  assert.match(print('read', all), /read client\/delivery visible/);
  assert.doesNotMatch(print('read', all), /remote|stub/);
  const local = await read('--area', 'server/forma');
  assert.deepEqual(local.incoming, []);
  assert.deepEqual(local.importedBy, []);
  assert.match(print('read', local), /omits other consumers/);
  write('other/forma/delivery/theory.json', '{');
  const partial = await read();
  assert.deepEqual(partial.importedBy, ['client/forma/delivery#service']);
  assert.equal(partial.issues[0].theory, 'other/forma/delivery');
  await assert.rejects(doIt('read', 'other/delivery', '--model', 'service'), /theory.json/);
});

test('a focused model has an address and preserves incomplete inputs', async (t) => {
  const { doIt, root, read, write } = fixture(t);
  await doIt('init', 'delivery', '--example');
  await assert.rejects(doIt('read', '--model', 'service'), /Choose a theory/);
  await assert.rejects(doIt('read', 'delivery', '--model', 'once'), /No model/);
  for (const rest of [['once'], ['--run', 'good'], ['--finding', 'choice']]) {
    await assert.rejects(doIt('read', 'delivery', '--model', 'service', ...rest), /--model alone/);
  }
  unlinkSync(join(root, 'forma/delivery/designs/delivery.spock'));
  const broken = await doIt('read', 'delivery', '--model', 'service');
  assert.ok(broken.experiments.every((q) => q.state === 'blocked'));
  assert.ok(broken.review.some((w) => w.kind === 'model'));
  assert.match(print('read', broken), /delivery  model service  \[blocked\]\n    No regular file at designs\/delivery\.spock\.\n    Repair the source of service or its entry in forma\/delivery\/theory\.json\./);
  // Two models that import each other end the reading in a reason too.
  const path = 'forma/delivery/theory.json', doc = JSON.parse(read(path)), [service] = doc.models;
  write(path, { ...doc, models: [{ ...service, imports: ['copy'] }, { ...service, id: 'copy', file: 'designs/copy.spock', imports: ['service'] }] });
  assert.match(print('read', await doIt('read', 'delivery', '--model', 'service')), /Model import cycle through forma\/delivery#service\./);
});
