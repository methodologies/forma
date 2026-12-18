import { createInterface } from 'node:readline';
import { session } from './observe.mjs';

let worker;
try {
  for await (const line of createInterface({ input: process.stdin })) {
    const { op, action } = JSON.parse(line);
    if (op === 'quit') break;
    if (op === 'reset') {
      worker?.close();
      worker = session();
      console.log(JSON.stringify({ state: worker.state() }));
    } else if (op === 'step') {
      console.log(JSON.stringify({ state: worker.step(action) }));
    } else throw new Error('Unknown operation ' + op);
  }
} finally { worker?.close(); }
