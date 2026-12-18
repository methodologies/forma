# Check a refinement

A provider remembers a receipt so a retry cannot add a second
acceptance. A snooze must still get through. Test the proposal
against a simpler account of what the provider owes the caller.
That comparison between models is a **refinement**.

Work in [`examples/reminders`](../../examples/reminders/README.md).
The `occurrences` theory describes the proposal and a separate
prototype. The app still uses its original scheduler. The commands
below read saved results using the [CLI](set-up.md). To repeat a
model experiment, use [Spock 0.18.0](set-up.md#run-a-model).

## Check the promise first

Read [promise.spock](../../examples/reminders/forma/occurrences/specifications/promise.spock).
Each scheduled instance is an occurrence. In the design a retry keeps its number
and a snooze advances it. The specification tracks that number,
the cumulative count of provider acceptances and whether the
occurrence is complete.

```sh
forma --project . read occurrences accounting
forma --project . read occurrences second --step 6
```

`accounting` checks the simpler model. The provider can accept at
most once per occurrence. To finish, the number of acceptances must
have caught up with the number of occurrences. The search visited
six states.

A provider that never finishes would make that last condition easy
to meet. `second` finds a path through the **proposed design** where
a snooze really does finish. At step 6, `occurrence` and `accepted`
are both 2 and `complete` is true. This witness shows possibility.
We will check eventual completion separately.

## Connect a detailed model

Read [receipt.spock](../../examples/reminders/forma/occurrences/designs/receipt.spock).
The provider remembers a key and can wait for a reply. Its
`Service::visible` function discards those details and returns
the three fields of the simpler model. A lost reply can leave
all three unchanged. A second acceptance cannot. The `conforms`
target names the simpler specification and the function.

```text
refines = [promise::delivery via Service::visible];
```

In the [definition](../../examples/reminders/forma/occurrences/theory.json),
`provider` imports `promise`. The
[experiment](../../examples/reminders/forma/occurrences/refinements/stable.json)
selects `provider` and target
`conforms`. Its operation is `refine` and the additional field has this form.

```json
{
  "refinement": {
    "against": "promise",
    "spec": "delivery",
    "via": "Service::visible",
    "preserves": "Occurrence, total acceptances and completion.",
    "hides": "Attempts, lost replies, the receipt and the wait for the mark."
  }
}
```

Use the declared import ID in `against`. Use the native specification
name in `spec`. For a cross-area import, put the same full reference
such as `api/forma/delivery#promise` in the model's `imports` and in
`against`. Spock still imports by native file name.

## Challenge the mapping

From `examples/reminders`, read the run `receipt-lifetime`. The
design allows one reminder, at most one snooze and sequential
attempts. The provider accepts and records the receipt in one
operation. No experiment here measures a phone alert.

```sh
forma --project . read occurrences stable
forma --project . read occurrences expired --step 4
forma --project . read occurrences reused --step 6
```

| Experiment | Change from `stable` | Decisive observation |
| --- | --- | --- |
| `stable` | None | Spock visited eight states without finding a violation. |
| `expired` | An interruption erases the receipt. | At step 4 the retry raises `accepted` to 2 while `occurrence` is still 1. |
| `reused` | The receipt survives, but the snooze reuses the key. | At step 6 `complete` is true for occurrence 2 with just one acceptance. |

Both counterexamples name `refines promise::delivery via Service::visible`.
A failure of a different property can leave the refinement inconclusive.

```sh
forma --project . compare occurrences expired occurrences reused
```

The saved paths first differ at step 3. One interrupts and the
other marks the send complete. Follow each to its own violating
step before diagnosing the fault.

To run the searches again, use
`forma --project . trial occurrences stable expired reused`.
Spock checks the models and Forma saves nothing. `compare` still
reads the saved answers.

## Completion needs a separate argument

```sh
forma --project . read occurrences interrupted
forma --project . read occurrences progress
```

The `interrupted` history can repeat the send and interruption
forever. The receipt keeps the count at one. Each interruption
takes away the opportunity to mark the send complete.

`progress` changes just the assumption about marking. With strong
fairness, repeated opportunities must eventually lead to a mark.
Spock finds no counterexample under that assumption. Read
[the progress argument](../../base/refinement.md#test-progress-separately)
before relying on it. The software still needs a reason to expect
that opportunity to succeed.

## Carry the promise to a worker

The [worker](../../examples/reminders/forma/occurrences/implementations/worker.spock)
can prepare a request, lose that preparation and start over. The
[lower mapping](../../examples/reminders/forma/occurrences/refinements/worker.json)
forgets the temporary number and exposes the receipt and waiting reply.

```sh
forma --project . read occurrences worker
forma --project . read occurrences volatile-key --step 4
forma --project . read occurrences end-to-end
```

`worker` visits twelve states. In `volatile-key` a restart clears
the last receipt at step 4. The provider specification cannot
explain that step.

Before combining `worker` and `stable`, check the model in the middle.
Compare the `provider` specification and the `conforms` model in
`designs/receipt.spock`. Both use `Service::start` and `Service::next`.
Now follow `DISTINCT_KEYS` and `KEEP_RECEIPT` to their values.
The first line of `implementations/worker.spock` sets both to true
for `provider` when importing `receipt`. The `conforms` model inherits
the same values from `protocol` in `designs/receipt.spock`. Changing
the import alone could break that agreement.

The [direct comparison `end-to-end`](../../examples/reminders/forma/occurrences/refinements/end-to-end.json)
uses `Worker::visible` to project twelve worker states straight to
the promise. If a new action let the worker and its immediate
specification forget an acceptance, both adjacent checks could
still pass. The direct comparison would catch the decrease.
[Observe the worker](observe.md#test-the-proposed-worker) separately
to investigate the program.
