# Recovering a reminder after a crash

The scheduler sends a notification, then records delivery. If the app
stops between those operations, the next process sees the same pending
entry it would see after a crash just before the send. The person has
received one notification in the first case and none in the second.

This project keeps the app, tests and [records](intent/) from Intent’s
Reminders project, available under CC0 1.0 or 0BSD.

## Compare the interrupted histories

From this directory, read the two examinations and their shared claim.

```bash
forma read recovery
forma read policy
forma subject claim:one-delivery
forma-explorer serve
```

In the [Explorer](../../docs/how-to/explore-a-project.md#follow-one-subject-through-two-models),
open `claim:one-delivery` and select **Compare bound questions**.
In `recovery`, align the two TLC traces at `CrashAndRestart`. Follow
`deliveries` through the next action.

| Trace | Interruption | Count at restart | Count at the end |
| --- | --- | --- | --- |
| `retry` | After sending | 1 | 2 |
| `skip` | Before sending | 0 | 0 |

Both traces reach `Recorded`. The state name alone conceals the failure.
The `atomic` operation makes sending and recording indivisible. TLC
checks three distinct states without a violation under that assumption.

## Inspect the recovery rule

In `policy`, Alloy models two histories, two observations and a choice
between retrying and skipping. Each command has overall scope 2.

- `possible` finds an instance in which both histories look pending.
- `blind` finds no rule in scope that delivers exactly once in both
  histories given that shared observation.
- `receipt` finds a rule when a completed send leaves a distinguishable
  receipt. Retry on `Pending` and skip on `Receipt`.
- `every` gives a counterexample to the assertion that every rule works
  when both histories look pending.

The receipt model assumes that recovery can tell whether delivery
occurred. The notifier in the app starts each process with an empty
list. The models leave eventual completion open.

## Return to the software

```bash
forma checks
forma handoff behavior:reminder-fires-time-once-even:fires-once-after-restart
npm test
```

The [restart Check](intent/behavior/reminder-fires-time-once-even.md)
also concerns timing and the late marker. Its test covers three starts
without interrupting a send. The [crash Check](intent/assurance/no-reminder-shown-set-ever-lost.md)
concerns an entry the app has already shown as set. The recovery model
starts with that entry in the store. It leaves the original save
untested. Apply the Checks separately in Intent.

## Repeat the seven operations

Use a copy of this project and choose two new output directories for the
models. Inspect the files and configurations before running them. The
last two commands append results to the copy.

```bash
forma unpack recovery ../recovery-inputs
forma unpack policy ../policy-inputs
forma-toolchain
forma examine recovery
forma examine policy
```
