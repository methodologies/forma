---
{"id":"description:tests.reminders.snooze-test-js"}
---
# Tests of snoozing

The tests of what snoozing does to the reminder that is snoozed and to the
others.

## How it works

Each test sets reminders, fires them with the scheduler, snoozes one and then
moves the clock by calling `tick` with later times. The scheduler records
the time of the tick that sends the notification. A reminder due at nine
minutes would look on time if the clock jumped straight from eight to ten.
`comes back once` ticks a millisecond before ten minutes and at both ends of
the five-second window. It keeps ticking for an hour after the window closes
to catch a second return. No test stops the process or runs two phones.

## What callers rely on

- The tests read notifications from the notifier's list, never from the
  queue, so they count what a person would see.

## Relations

- applies behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes, "comes back once"

## Read against

- tests/reminders/snooze.test.js sha256:9a9e55a45aaffd2a
- behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes sha256:9cffa6f0d4d6abfb
