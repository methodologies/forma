// An experimental delivery worker. The existing scheduler does not use it.
// One client and one service have independent persistent stores.
import { join } from 'node:path';
import { openStore } from '../src/store/store.js';

export function openWorker(folder) {
  const client = openStore(join(folder, 'queue.json'));
  const service = openStore(join(folder, 'acceptances.json'));
  const current = () => client.read().entry ?? { number: 1, finished: false };
  const receipts = () => service.read().entries;
  let pending = 0;
  let replied = false;

  function prepare() {
    const entry = current();
    if (entry.finished || pending) throw new Error('No request to prepare');
    pending = entry.number;
  }

  function submit() {
    if (!pending || replied) throw new Error('No outstanding request');
    const accepted = receipts();
    if (!accepted.includes(pending)) service.write({ entries: [...accepted, pending] });
    replied = true;
  }

  function save() {
    if (!replied) throw new Error('No receipt to save');
    client.write({ entry: { number: pending, finished: true } });
    pending = 0;
    replied = false;
  }

  function snooze() {
    const entry = current();
    if (!entry.finished) throw new Error('The current alert is still pending');
    client.write({ entry: { number: entry.number + 1, finished: false } });
  }

  function inspect() {
    return { ...current(), pending, replied, receipts: receipts() };
  }
  return { prepare, submit, save, snooze, inspect };
}
