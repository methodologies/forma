import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pairedPaths, requestComparison } from '@forma/library/requests';
import { different, firstDifference, observed, type Frame } from '../../src/domain/histories.ts';

test('comparison preserves arguments, nested values and list order independently of object member order', () => {
  const a: Frame = { action: 'send', args: [{ n: 7, key: 'A' }], values: { row: { x: 0, y: [1, 2] } } };
  const b: Frame = { action: 'send', args: [{ key: 'A', n: 7 }], values: { row: { y: [1, 2], x: 0 } } };
  assert.equal(firstDifference([a], [b]), null);
  assert.equal(firstDifference([a], [{ ...b, args: [{ key: 'B', n: 7 }] }]), 0);
  assert.deepEqual(different(a, { ...b, values: { row: { y: [2, 1], x: 0 } } }), ['row']);
  assert.deepEqual(different(a, { ...b, values: { row: { y: { 0: 1, 1: 2 }, x: 0 } } }), ['row']);
});

test('blank lines affect source locations without changing observation order or inferred fields', () => {
  const frames = (source: string, line: number, hidden: number) =>
    observed(source, [{ line, action: null, args: [], state: { hidden } }]);
  const a = frames('{"state":{"v":1}}', 1, 1);
  const b = frames('\n{"args":[],"state":{"v":1}}', 2, 2);
  assert.equal(firstDifference(a, b), null);
  assert.equal(b[0]?.line, 2);
  assert.equal(b[0]?.inferred?.hidden, 2);
});

test('the original failure pairs only with a unique driver request sequence including reset', () => {
  const episode = (seed: number) => [{ request: { op: 'reset', seed } }, { request: { action: 'start' } }];
  const failed = { episodes: [episode(1)], failureEpisode: 1 };
  const other = { episodes: [episode(0), episode(1)] };
  assert.deepEqual(pairedPaths(failed, other, {}), { rightPath: 2, aligned: 'right' });
  assert.deepEqual(pairedPaths(other, failed, {}), { leftPath: 2, aligned: 'left' });
  assert.deepEqual(pairedPaths(failed, other, { leftPath: 1 }), { leftPath: 1 });
  assert.deepEqual(pairedPaths(failed, { episodes: [...other.episodes, episode(1)] }, {}), {});
  assert.deepEqual(requestComparison(other.episodes, 1, failed.episodes, 1),
    { shared: 0, left: 2, right: 2, leftPaths: [2], rightPaths: [] });
});
