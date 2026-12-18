// Print one observation to stdout. Redirect to a separate file to compare.
import { session } from './session.mjs';

const paths = {
  retry: ['Queue::stop_after_send', 'Queue::start_late'],
  snooze: ['Queue::finish', 'Queue::snooze', 'Queue::start_late'],
};
const name = process.argv[2];
if (!Object.hasOwn(paths, name) || process.argv.length > 4 || (process.argv[3] && !['--wire', '--observe'].includes(process.argv[3]))) {
  throw new Error('Choose retry or snooze and optionally --wire or --observe.');
}
const app = session();
try {
  for (const action of paths[name]) app.step(action);
  for (const event of process.argv[3] === '--wire' ? app.wire() : app.requests(process.argv[3] === '--observe')) console.log(JSON.stringify(event));
} finally { app.close(); }
