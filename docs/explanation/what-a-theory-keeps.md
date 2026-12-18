# The decision that outlives the bug

The [restart test in Reminders](../../examples/reminders/tests/scheduler/restart.test.js)
starts the app three times. A reminder to call Anna was due at
09:00 while the app was closed. On the 09:20 start the scheduler
sends one request. On the 09:25 and 09:30 starts it sends none.
The test expects `[1, 0, 0]`, and it passes.

Suppose someone reports a duplicate reminder after a restart.
The test began with a reminder the app had never sent. In the crash
case the app stopped **after** sending, before the queue recorded
the send. Both times the scheduler saw a pending entry. Only in the
crash case had the notifier already received the request.

Adding another start to the test would miss the problem again.
Moving the interruption by one operation exposes it.

## Give the disagreement a durable form

In the [`retry-window` finding](../../examples/reminders/forma/attempts/findings/retry-window.json)
the authors keep the order of those operations beside the evidence.
They tried a model that predicts the scheduler will suppress the
retry. The app sent twice. A developer can replay those same calls
after a change.

Suppressing a repeat at the notifier sounds like another way to
solve the problem. The [`same-requests` finding](../../examples/reminders/forma/attempts/findings/same-requests.json)
keeps the reason to hesitate. In the recorded example, reminder 7
causes a request at 09:00 and another at 09:13. A snooze at 09:02
can produce exactly the same pair of requests as an interruption
between sending and marking. Only the snooze calls for a new reminder.

Now suppose the sender includes one more field. The notification
code and its ordinary tests may barely change. An old conclusion
about what a receiver can distinguish deserves another look.

| Added to the notification request | Second call after a stop | Second call after a snooze |
| --- | --- | --- |
| Time of the attempt | 09:13 | 09:13 |
| Scheduled due time | 09:00 | 09:12 |

Both edits change a watched source. Only one separates these two
histories. This is why Forma brings a finding back for review and
leaves the conclusion to the reader. The app even permits someone to complete
reminder 7 and [set it again for 09:00](../how-to/observe.md#a-due-time-can-repeat).
The new reminder then shares both its ID and due time with a retry.

## Keep the promises and the experiments connected

The [snooze Check in Intent](../../examples/reminders/intent/behavior/snoozed-reminder-comes-back-once.md#check-once-after-ten-minutes)
calls for one further notification in a five-second window starting
ten minutes after Snooze, then none in the following hour.
The late 09:13 request falls outside that window. The surrounding
Behavior describes a late start separately.

The [receipt prototype](../../examples/reminders/README.md#a-receipt-for-each-occurrence)
changes what the receiver knows. It gives the snooze a new key.
The provider keeps the earlier receipt through a worker restart,
so a retry can leave the acceptance count alone. That is evidence
about *one* at the provider. The prototype has no clock and never
observes what appears on a phone.

There are two useful ways to revisit the commitment.

- If the team changes the promise, read the experiments linked to the
  Check and reconsider what they cover.
- If a new history exposes an undecided case, start at the finding
  and propose wording for an owner to decide.

A link can outlive a model revision. A finding cites a particular
answer. A new run can change whether its reasoning is persuasive.
Keeping these references distinct lets the team review the right
work when the words, code or observations change.

## Choose the smallest account worth maintaining

An ordinary input constraint may be clear from a test and a line of
code. A theory earns its place when a design depends on an ordering,
an ambiguous observation or a premise that another team can change.
Begin with the smallest pair of histories that makes a real decision
difficult. Give the reader a way to challenge the explanation. Stop
when another detail would make no difference to that decision.

Use the [change guide](../how-to/review.md) on a file you are about
to edit. For a deeper look at this example, follow the [model
mappings](../how-to/refine.md) and [software observations](../how-to/observe.md).
