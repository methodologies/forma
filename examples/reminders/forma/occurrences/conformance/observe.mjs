import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openWorker } from '../../../prototype/delivery.mjs';

export function session() {
  const folder = mkdtempSync(join(tmpdir(), 'delivery-'));
  let worker = openWorker(folder);
  function state() {
    const { number, finished, pending, replied, receipts } = worker.inspect();
    return { number, finished, pending, replied, last: receipts.at(-1) ?? 0, count: receipts.length };
  }
  function step(action) {
    switch (action) {
      case 'Worker::prepare': worker.prepare(); break;
      case 'Worker::submit': worker.submit(); break;
      case 'Worker::restart': worker = openWorker(folder); break;
      case 'Worker::save': worker.save(); break;
      case 'Worker::snooze': worker.snooze(); break;
      default: throw new Error('Unknown action ' + action);
    }
    return state();
  }
  return { state, step, close: () => rmSync(folder, { recursive: true, force: true }) };
}
