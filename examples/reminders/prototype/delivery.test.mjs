import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openWorker } from './delivery.mjs';

function project(t) {
  const dir = mkdtempSync(join(tmpdir(), 'delivery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return () => openWorker(dir);
}

test('a restart after acceptance retries the same occurrence and a snooze creates another', (t) => {
  const restart = project(t);
  let worker = restart();
  worker.prepare();
  worker.submit();
  assert.deepEqual(worker.inspect().receipts, [1]);
  worker = restart();
  assert.equal(worker.inspect().finished, false);
  assert.throws(worker.save, /No receipt/);
  worker.prepare();
  worker.submit();
  worker.save();
  assert.deepEqual(restart().inspect().receipts, [1]);
  worker.snooze();
  worker = restart();
  worker.prepare();
  worker.submit();
  worker.save();
  assert.deepEqual(restart().inspect(), { number: 2, finished: true, pending: 0, replied: false, receipts: [1, 2] });
});

test('preparing then stopping leaves nothing at the service', (t) => {
  const restart = project(t);
  let worker = restart();
  worker.prepare();
  worker = restart();
  assert.throws(worker.submit, /No outstanding/);
  assert.throws(worker.snooze, /pending/);
  assert.deepEqual(worker.inspect().receipts, []);
});
