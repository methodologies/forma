import assert from 'node:assert/strict';
import { test } from 'node:test';
import { address, readAddress, type Route } from '../../src/domain/address.ts';

test('a comparison address preserves both named runs and positions without a launch credential', () => {
  const route: Route = {
    view: 'compare', theory: 'server/forma/delivery', experiment: 'retry', run: 'lost-reply',
    path: '1', step: '4', other: 'worker/forma/delivery', right: 'forget', rightRun: 'new-worker',
    rightPath: '2', rightStep: '3', under: 'Domains/Delivery & notifications', align: 'independent',
  };
  const saved = address(route);
  const restored = readAddress('http://127.0.0.1:3000/#token=secret&otherField=ignored&' + saved.slice(1));
  assert.deepEqual(restored, route);
  assert.equal(address(restored), saved);
  assert.doesNotMatch(saved, /secret|token/);
});

test('an unknown view stays unavailable and a link can select an experiment', () => {
  assert.deepEqual(readAddress('#view=missing&theory=delivery'), { view: 'unavailable' });
  assert.deepEqual(readAddress('#view=experiments&experiment=retry'), { view: 'experiments', experiment: 'retry' });
  assert.deepEqual(readAddress(''), {});
  assert.deepEqual(readAddress(address({})), { view: 'project' });
});
