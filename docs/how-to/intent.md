# Connect a finding and a commitment

A snooze should cause one further notification ten minutes later.
Start from [the Check](#start-from-a-check) to see which part the
experiments address. Start from [the finding](#start-from-a-finding)
when a discovery suggests a change to the promise.

## Start from a Check

Work in a disposable copy of [`examples/reminders`](../../examples/reminders/README.md).
Use the [CLI](set-up.md) to read the existing links. The Check ID
combines the Intent layer, record and Check name. Keep the shell
variable `key` for the commands in this section.

```sh
key=behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes
forma --project . handoff "$key"
```

Read **Limit** under each theory against the
[owning Behavior](../../examples/reminders/intent/behavior/snoozed-reminder-comes-back-once.md).
For a snooze at 09:02 the Check calls for one notification between
09:12:00 and 09:12:05, then none in the following hour.

- `attempts` covers a **late start**. The app reopens at 09:13 and
  asks the notifier to send. The Behavior describes this case
  separately. It cannot demonstrate the five-second window.
- `occurrences` investigates a **proposal**. The provider can accept
  a snoozed occurrence separately from a retry. The prototype has
  no clock and cannot show what a person saw.

Under **Tests named by Intent** find
[`comes back once`](../../examples/reminders/tests/reminders/snooze.test.js).
It checks request times and counts at the sample notifier as the
test advances the clock.

To **apply a Check**, use the method its owner recorded under
**Applied by** to judge the change. Here that means running the
named test on the changed app and reading its result. The handoff
only names the test. A Check that calls for judgement still needs
its judge, even if a test supplies evidence. Linking experiments
or confirming a link gives no verdict on the Check.

For the timing argument alone, see [the open app and polling
worker](../../base/deadline.md) or run `forma guide deadline`.

To find other commitments, use `forma --project . checks` for counts
by layer and `forma --project . checks behavior: --linked` for linked
Behavior Checks. `checks --all` includes unlinked Checks. `view checks`
follows the linked Checks through the project's views.

## Revise a link

In the same copy, `forma --project . handoff "$key" --json` gives
the saved scope. The link from `attempts` covers `snoozed`,
`after-snooze` and `driver`. The edit below deliberately drops
`driver` to keep just the model witness and the recording.
Use it only with permission to replace the link.

```sh
forma --project . link attempts "$key" --on snoozed,after-snooze \
  --because "A snooze at 09:02 can cause a late notifier request on reopening at 09:13." \
  --limits "The observer sees requests. The exact on-time case and subsequent hour remain open."
forma --project . handoff "$key"
```

To keep the previous rationale when renewing after a change, replace
`--because TEXT` with `--renew`. Both forms replace the entire
experiment list and the limits. For example, `--on once` drops
`retry` from a link that covered `once,retry`. Give `--limits` in
full. Check the scope in the acknowledgement.
Use `--relies ID,ID` for additional records the connection depends on.
At the same address, both replacement and renewal keep the earlier
list by default. Supply `--relies` to replace that list or
`--clear-relies` to clear it. `unlink` removes only that theory's
saved connection.

For several Intent collections use `--intent-root PATH` to select the
directory containing `intent/`. For example, `--intent-root checkout`
selects `checkout/intent/intent.json`. The root and Check ID together
identify the connection. A new collection can be nearer than the one
the author linked. If the same theory already links this ID outside
the nearest collection, select the root explicitly to add, revise or
renew a link. With two links, name the root on `confirm` and `unlink`
too. Use `forma review` to see the owner and copy its handoff command.

A new collection can have the same Check ID and a different claim.
`forma checks --linked` and `forma handoff CHECK` use one collection.
They list connections to the same ID elsewhere separately. A theory
handoff shows each saved address and its dependencies. These reads
leave the Intent index alone.

For example, if the connection still belongs to the project root,
review the Check there before renewing it. A changed Check rules
out `confirm`. The original reason can still apply to part of it.

```sh
forma --project . handoff "$key" --intent-root .
forma --project . link attempts "$key" --intent-root . --renew \
  --on snoozed,after-snooze \
  --limits "The observer sees requests. The on-time case and subsequent hour remain open."
```

## Start from a finding

Work in `examples/reminders`. The notifier cannot distinguish the
two recorded histories. Draft a rule the owner could adopt.
`propose` prints a draft and leaves Intent untouched.

```sh
forma --project . read attempts --finding same-requests
forma --project . propose attempts same-requests --layer behavior \
  --text "A retry preserves the occurrence. A snooze creates a new one."
```

Inspect the draft and its evidence. A reopened finding carries a warning,
including when the meaning of a premise changed and no new run
exists. Restore an unavailable citation before relying on it.
The owner decides what counts as delivery, whether two calls are
ever allowed and where occurrence identity should be recorded. Take an accepted
decision to the appropriate Intent record in a separate action.

## Record an accepted decision in Intent

Use `forma intent --help` to inspect the bundled CLI. Arguments
after `intent` belong to Intent and can request writes. An author
with permission to revise the collection can edit the existing
Markdown record in `intent/`. If the decision needs a new Behavior,
`forma --project . intent create behavior "Retries preserve the original effect"`
starts a record in this collection. Supply the agreed outcome, edge
cases and Checks under the headings Intent gives you. This command
does not import the draft or decide any of its open choices.

Run `forma --project . intent validate` for structural feedback. Use
`forma --project . checks --all` for the full Check ID and link the relevant
experiments separately. To inspect Intent’s selection for uncommitted
changes in a Git worktree, run `forma intent checks --list --base HEAD`.
Without `--list`, that Intent command can write a report form. Even
an inspection can refresh Intent’s ignored index. See
[the two directions of work](../../base/intent.md) for the distinction
between a model property and the application of a Check.
