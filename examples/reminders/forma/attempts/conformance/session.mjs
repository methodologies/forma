// Exercise the actual store, scheduler, queue and snooze implementation.
// An exception after the notifier accepts a request interrupts markFired.
// Reopening discards the app objects and keeps only the file and observer.
import { rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { MINUTE, openApp, storeFile } from '../../../tests/support.js';
import { setReminder } from '../../../src/reminders/reminders.js';
import { snooze } from '../../../src/reminders/snooze.js';
import { openNotifier } from '../../../src/notify/notifier.js';

export function session() {
  const file = storeFile();
  const id = 7;
  const clock = (minute) => minute * MINUTE;
  const notifier = openNotifier();
  const interrupted = new Error('Stopped after send');
  let app = openApp(file, notifier);
  setReminder(app.queue, id, clock(540));

  function step(name) {
    if (name === 'Queue::stop_after_send') {
      app = openApp(file, {
        send(request) {
          notifier.send(request);
          throw interrupted;
        },
      });
      try { app.scheduler.tick(clock(540)); }
      catch (error) { if (error !== interrupted) throw error; }
      app = openApp(file, notifier);
    } else if (name === 'Queue::finish') {
      app.scheduler.tick(clock(540));
    } else if (name === 'Queue::snooze') {
      snooze(app.queue, id, clock(542));
    } else if (name === 'Queue::start_late') {
      app = openApp(file, notifier);
      app.scheduler.start(clock(553));
    } else throw new Error('Unknown model action ' + name);
    return state();
  }
  function state() {
    const entry = app.queue.entry(id);
    return { due: entry.due / MINUTE, fired: entry.fired, calls: notifier.sent.length, late: notifier.sent.at(-1)?.late ?? false };
  }
  function wire() {
    return structuredClone(notifier.sent);
  }
  function requests(preserveAdditions = false) {
    for (const request of notifier.sent) {
      const fields = Object.keys(request).sort();
      if ((!preserveAdditions && fields.join(',') !== 'at,late,reminderId') || typeof request.late !== 'boolean' ||
          !Number.isSafeInteger(request.at) || !Number.isSafeInteger(request.reminderId)) {
        throw new Error('The request changed. Inspect record.mjs with --wire before choosing the fields to model.');
      }
    }
    return notifier.sent.map(({ reminderId, at, late, ...extra }, index) => {
      const state = { id: reminderId, minute: at / MINUTE, late, calls: index + 1 };
      if (Object.keys(extra).some((key) => Object.hasOwn(state, key))) {
        throw new Error('A new field overlaps the projection. Inspect record.mjs with --wire.');
      }
      return { state: { ...state, ...extra } };
    });
  }
  return { step, state, wire, requests, close: () => rmSync(dirname(file), { recursive: true, force: true }) };
}
