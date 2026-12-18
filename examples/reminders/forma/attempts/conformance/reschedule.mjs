// Repeat the original due time with a new occurrence. Compare the full
// requests with record.mjs retry --wire, including any new scheduler fields.
import { rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { MINUTE, openApp, storeFile } from '../../../tests/support.js';
import { completeTodo, setReminder } from '../../../src/reminders/reminders.js';

const file = storeFile();
try {
  const { queue, scheduler, notifier } = openApp(file);
  setReminder(queue, 7, 540 * MINUTE);
  scheduler.tick(540 * MINUTE);
  completeTodo(queue, 7);
  setReminder(queue, 7, 540 * MINUTE);
  openApp(file, notifier).scheduler.start(553 * MINUTE);
  for (const request of notifier.sent) console.log(JSON.stringify(request));
} finally {
  rmSync(dirname(file), { recursive: true, force: true });
}
