import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renameSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, native } from './fixture.mjs';
import { print } from '../src/print.mjs';
import { readProject } from '../../../library/src/index.mjs';
import { sealed } from '../../../library/src/record/json.mjs';

const choice = (name, text = 'A lost reply can cause a retry.') => [
  'find', name, 'retention', '--on', 'retry', '--conclusion', text,
  '--because', 'The caller loses the first acknowledgement.', '--reopen', 'The key can change before a retry.',
];
const base = 'forma/requests#retention';
const proposal = 'api/forma/storage#retention';
const consumer = 'client/forma/session#retention';
const saved = 'forma/requests/findings/retention.json';

async function chain(t) {
  const data = fixture(t);
  const { doIt } = data;
  for (const [key, source] of [[base], [proposal, base], [consumer, proposal]]) {
    const [theory] = key.split('#');
    const name = theory.split('/').pop();
    await doIt('init', name, '--area', theory.slice(0, -(name.length + 1)), '--example');
    await doIt('run', '--name', 'once', name);
    await doIt(...choice(name), ...(source ? ['--from', source] : []));
  }
  return data;
}

test('the same edit can reopen reasoning in two other areas while preserving their own evidence', native, async (t) => {
  const { doIt, root, write, read } = await chain(t);
  assert.deepEqual((await doIt('review')).work, []);
  const path = 'forma/requests/designs/delivery.spock';
  const refs = (values) => values.map((v) => v.theory + '#' + v.id);
  for (const file of [saved, path]) {
    const impact = await doIt('impact', file);
    const expected = file === path ? [base, proposal, consumer] : [proposal, consumer];
    assert.deepEqual(refs(impact.findings), expected);
    assert.ok(impact.affected.every((q) => q.theory === 'forma/requests'));
    assert.match(print('impact', impact), /session · finding retention.*storage#retention/);
    const entry = readProject(root).map.files.find((f) => f.path === file);
    assert.deepEqual(refs(entry.findings), expected);
  }
  assert.equal((await doIt('map', 'storage')).theories[0].findings[0].from[0].visible, true);
  const source = (await doIt('map', '--area', 'api/forma')).theories[0].findings[0].from[0];
  assert.equal(source.visible, false);
  assert.equal(source.state, 'current');
  const code = read(path);
  write(path, code + '\n');
  const open = await doIt('review', '--area', 'client/forma');
  assert.equal(open.work.length, 1);
  assert.equal(open.work[0].kind, 'finding');
  assert.match(open.work[0].reasons[0], /storage#retention needs review/);
  const draft = await doIt('propose', 'storage', 'retention', '--layer', 'behavior');
  assert.match(draft.markdown, /Reconsider the evidence first/);
  assert.match(draft.markdown, /Cited finding · forma\/requests#retention/);
  assert.equal((await doIt('handoff', 'storage')).findings[0].from[0].state, 'reopen');
  await assert.rejects(doIt('confirm', 'session', 'finding', 'retention', '--because', 'Unchanged.'), /Review .* before citing/);
  write(path, code);
  assert.deepEqual((await doIt('review')).work, []);
});

test('dependent conclusions keep the cited text and must be revised if that text changes', native, async (t) => {
  const { doIt, read } = await chain(t);
  const before = JSON.parse(read(saved));
  await doIt(...choice('requests'), '--replace');
  const changed = await doIt('read', 'storage');
  assert.equal(changed.findings[0].from[0].state, 'changed');
  assert.deepEqual(changed.findings[0].reasons, [`Cited finding ${base} was judged again, with the same conclusion.`]);
  const confirm = (name) => doIt('confirm', name, 'finding', 'retention', '--because', 'The same argument applies.');
  await confirm('storage');
  await confirm('session');
  assert.deepEqual((await doIt('review')).work, []);
  const sentence = 'The caller remembers the key through both attempts.';
  await doIt(...choice('requests', sentence), '--replace');
  const handoff = await doIt('handoff', 'storage');
  const citation = handoff.findings[0].from[0];
  assert.equal(citation.conclusion, before.conclusion);
  assert.equal(citation.currentConclusion, sentence);
  assert.ok(print('handoff', handoff).includes(sentence));
  const review = await doIt('review', 'storage');
  assert.deepEqual(review.work[0].wordChanges, [{ reason: `Cited finding ${base} changed.`, field: 'conclusion', before: before.conclusion, after: sentence }]);
  assert.match(print('review', review), /Conclusion as cited · A lost reply can cause a retry\.\n {6}Conclusion now · The caller remembers the key/);
  await assert.rejects(confirm('storage'), /cited conclusion changed/);
  const revised = await doIt(...choice('storage'), '--replace');
  assert.equal(revised.from[0].conclusion, sentence);
  const removed = await doIt(...choice('storage'), '--replace', '--clear-from');
  assert.ok(!removed.from);
  await confirm('session');
  assert.deepEqual((await doIt('review')).work, []);
});

test('a damaged source, circular citation or missing collection cannot make the referencing theory disappear', native, async (t) => {
  const { doIt, read, write } = await chain(t);
  const original = read(saved);
  for (const [ref, reason] of [[consumer, /Circular/], [base, /Circular/], ['retention', /full finding/],
    ['absent/forma/missing#gone', /Missing theory/], ['forma/requests#gone', /Missing finding/]]) {
    await assert.rejects(doIt(...choice('requests'), '--replace', '--from', ref), reason);
    assert.equal(read(saved), original);
  }
  write(saved, original + ' ');
  const result = await doIt('map');
  assert.deepEqual(result.issues.map((v) => v.theory), ['forma/requests']);
  assert.deepEqual(result.theories.map((v) => v.findings[0].state), ['reopen', 'reopen']);
  assert.equal((await doIt('read', 'storage')).findings[0].from[0].state, 'unavailable');
  const cycle = JSON.parse(original);
  const last = JSON.parse(read('client/forma/session/findings/retention.json'));
  cycle.from = [{ theory: 'client/forma/session', id: last.id, digest: last.digest, conclusion: last.conclusion }];
  write(saved, sealed(cycle));
  const open = await doIt('review');
  assert.equal(open.work.length, 3);
  assert.ok(open.work.some((v) => v.reasons.some((s) => s.includes('Circular'))));
});

test('references printed in a handoff resolve to the same finding across areas and stay fixed after a name clash', native, async (t) => {
  const { doIt, run, read, root: dir } = await chain(t);
  const fromHandoff = async (target) => {
    const { result, selection } = await run(['handoff', target]);
    return print('handoff', result, selection).match(/From · ([^ ]+) /u)?.[1];
  };
  const replace = (target, ref) => doIt(...choice(target), '--replace', '--from', ref);
  const root = await fromHandoff('storage'), area = await fromHandoff('session');
  assert.equal(root, 'requests#retention');
  assert.equal(area, 'api/storage#retention');
  assert.equal((await replace('storage', root)).from[0].theory, 'forma/requests');
  assert.equal((await replace('session', area)).from[0].theory, 'api/forma/storage');
  await doIt('init', 'requests', '--area', 'client/forma', '--example');
  assert.equal(await fromHandoff('storage'), './requests#retention');
  const file = 'api/forma/storage/findings/retention.json', original = read(file);
  await assert.rejects(replace('storage', root), /Ambiguous theory.*forma\/requests/);
  await assert.rejects(doIt('--area', 'client/forma', ...choice('session'), '--replace', '--from', root), /Ambiguous theory/);
  await assert.rejects(replace('storage', './requests#retention,' + base), /Duplicate/);
  await assert.rejects(replace('storage', '../requests#retention'), /Unsafe path/);
  await assert.rejects(replace('storage', area), /Circular/);
  assert.equal(read(file), original);
  const kept = await doIt(...choice('storage'), '--replace');
  assert.equal(kept.from[0].theory, 'forma/requests');
  const renewed = await doIt('--area', 'api/forma', ...choice('storage'), '--replace', '--from', await fromHandoff('storage'));
  assert.equal(renewed.from[0].theory, 'forma/requests');
  renameSync(join(dir, 'forma/requests'), join(dir, 'forma/moved'));
  const missing = (await doIt('read', 'storage', '--finding', 'retention')).finding;
  assert.equal(missing.from[0].theory, 'forma/requests');
  assert.equal(missing.from[0].state, 'unavailable');
  await assert.rejects(doIt(...choice('storage'), '--replace'), /Missing theory forma\/requests/);
});
