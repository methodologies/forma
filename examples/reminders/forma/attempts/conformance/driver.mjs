import { createInterface } from 'node:readline';
import { session } from './session.mjs';

let app;
try {
  for await (const line of createInterface({ input: process.stdin })) {
    const message = JSON.parse(line);
    if (message.op === 'quit') break;
    if (message.op === 'reset') {
      app?.close();
      app = session();
      console.log(JSON.stringify({ state: app.state() }));
    } else if (message.op === 'step') {
      console.log(JSON.stringify({ state: app.step(message.action) }));
    } else throw new Error('Unsupported operation');
  }
} finally {
  app?.close();
}
