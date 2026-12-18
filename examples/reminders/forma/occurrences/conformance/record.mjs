import { session } from './observe.mjs';

const worker = session();
try {
  console.log(JSON.stringify({ state: worker.state() }));
  for (const action of ['prepare', 'submit', 'restart', 'prepare', 'submit', 'save', 'snooze', 'prepare', 'submit', 'save']) {
    console.log(JSON.stringify({ action, args: [], state: worker.step('Worker::' + action) }));
  }
} finally { worker.close(); }
