# A retry and a snooze send the same pair of requests

Reminder 7 is due at 09:00. The scheduler asks the notifier to send it.
At 09:13 the app starts again and the notifier gets a second request.
An engineer proposes a filter that drops retries. Dropping this second
call can cost someone a reminder they asked for.

## The decision at 09:13

Keep both request times fixed. Change what happened between them.

| After the 09:00 request | Due on restart | Effect of dropping the second call |
| --- | --- | --- |
| The app stopped before recording the send. | The original reminder, due at 09:00 | The filter suppresses a retry. |
| The app recorded the send. Someone pressed Snooze at 09:02 and closed the app. | The snoozed reminder, due at 09:12 | The filter suppresses the snooze. |

Each scheduled instance is an **occurrence**. A retry makes another
attempt at the first occurrence. A snooze creates a second one.

Look at just the messages. The [scheduler](src/scheduler/scheduler.js)
sends the same pair in both cases. The `at` field gives the time of
the attempt in milliseconds since midnight in this example.

```jsonl
{"reminderId":7,"at":32400000,"late":false}
{"reminderId":7,"at":33180000,"late":true}
```

Even a notifier that remembers every call has nothing here to tell
the two stories apart. Changing the restart by **one minute** helps.
At 09:12 the retry is late and the snooze is exactly on time. The
scheduler sets `late` on startup only if the due time has passed.
At 09:13 both are late again. One such pair rules out a filter that
must get every case right using these fields alone.

## A recording leaves room for two explanations

Return to the 09:13 restart. Compare the saved [retry](forma/attempts/conformance/retry.ndjson)
and [snooze](forma/attempts/conformance/snooze.ndjson) recordings.
Both contain these two lines.

```jsonl
{"state":{"id":7,"minute":540,"late":false,"calls":1}}
{"state":{"id":7,"minute":553,"late":true,"calls":2}}
```

The [recorder](forma/attempts/conformance/record.mjs) uses a
[session](forma/attempts/conformance/session.mjs) that renames
`reminderId` to `id`, converts `at` to `minute`, keeps `late`
and counts calls. Minute 540 is 09:00 and minute 553 is 09:13.
That explains all four fields. Now suppose we give a
[model](forma/attempts/implementations/requests.spock) a fifth field,
`occurrence`, to keep track of which reminder is due.

Work in `examples/reminders` for every command on this page. You need
[the CLI](../../docs/how-to/set-up.md) to inspect the saved evidence.
These reads run neither the app nor Spock, the model checker.

The team keeps its account of the existing scheduler in a **theory**
called `attempts`. One **experiment**, `possibilities`, asks Spock to
find a path through the model for each explanation. Each path is a
*witness* that the explanation is possible.

```sh
forma --project . read attempts possibilities --path 1
forma --project . read attempts possibilities --path 2
```

At step 2, `Calls::retry` reaches `occurrence` 1. `Calls::snooze`
reaches 2. Both paths still agree on all four recorded fields.

A **trace experiment** checks whether the model can explain a saved
recording. Try to rule out occurrence 1 using only the two lines in
the snooze file. Even the name `after-snooze` belongs to the experiment.
The notifier never received it.

```sh
forma --project . read attempts after-snooze --run same-requests --step 2
```

This **run**, `same-requests`, keeps the answers to several experiments
together. Look at **Observation 2** and **Unobserved model fields**.
Spock found a match. In fact, the path it returned for this snooze
has **occurrence 1**.

To see the value, open the saved answer as JSON.

```sh
forma --project . read attempts after-snooze --run same-requests --json
```

Compare `result.path.steps[1].values` with
`result.answer.native.behavior[1].state`.
Only the model supplies `occurrence`. The reported peak of two
candidate states tells you there was ambiguity at a step. The two
witnesses tell you which explanations fit.

[Restart at 09:11](../../docs/how-to/observe.md#an-earlier-restart)
to see the opposite problem. An ordinary retry can fall outside
the few times the model allows.

## A change to the sender can reopen the decision

A **finding** records the conclusion, the evidence and the conditions
under which to reconsider it. This finding shares the run’s name.

```sh
forma --project . read attempts --finding same-requests
```

The citation `after-snooze @ same-requests` names the experiment
and the run that holds its answer. **Confirmed** explains why the
conclusion survived a review. The team clarified who knows the
occurrence number and widened the reasons for review. The app
still sent the same three fields.

**Reopen** points to a change that could matter. Suppose the scheduler
sends one more timestamp.

| Meaning of the new field | Retry at 09:13 | Snooze at 09:13 | Consequence |
| --- | --- | --- | --- |
| Time of the attempt | 09:13 | 09:13 | The filter still cannot choose. |
| Time the occurrence was due | 09:00 | 09:12 | The filter can separate this pair. |

[Compare both edits on the app](../../docs/how-to/observe.md#compare-fresh-executions).
With either edit the finding reads `[reopen]`. **Previously confirmed**
explains the earlier decision. Compare the two fresh executions to
see whether the new field separates them. Checking the
old files again would leave that field out.

Keep the due time. This time, after the first successful send,
[complete the todo and set reminder 7 again for 09:00](../../docs/how-to/observe.md#a-due-time-can-repeat).
The sample API allows that. The new occurrence looks exactly like a
retry, even with the additional field.

A filter that uses an occurrence key needs two guarantees. The key
must stay the same for every retry **and** change for every new
occurrence. A team that can guarantee the same reminder never reuses
a due time can revisit this last example.

## Examine the current app

The recordings tell us what reached the notifier. The scheduler’s
own queue can explain why the retry happened. In the saved
`retry-after-stop` run, a [driver](forma/attempts/conformance/driver.mjs)
let Spock exercise the file-backed app. An exception interrupted the
scheduler just after it sent the request. The app reopened the store
without its in-memory state.

```sh
forma --project . read attempts one-call --run retry-after-stop --step 3
```

At step 2 the notifier has one call but `fired` is false. At step 3
the scheduler sees an entry still due, sends again and marks it fired.
The `one-call` experiment predicted suppression. **diverges · as expected**
means the app contradicted that prediction as the author anticipated.

The [queue model](forma/attempts/implementations/queue.spock) that
allows a retry matched all six sampled sequences in `driver`.
[Replay the disagreement](../../docs/how-to/observe.md#drive-several-executions)
to test today’s replies, or read the model and the two recorded
experiments in [Explorer](../../docs/how-to/explore-a-project.md).

The [scheduler](forma/components/scheduler/component.json) owns the
[claim about requests](forma/components/scheduler/claims/one-request.json).
The `retry-window` finding challenges it. The separate finding about
the identical requests goes
straight to the behaviour. No one needs to adopt a new requirement
to keep that observation.

```sh
forma --project . component scheduler
forma --project . behaviour scheduler/retry
forma --project . claim scheduler/one-request
```

## Take the discovery to Intent

The team records product commitments in Intent. Its
[restart Check](intent/behavior/reminder-fires-time-once-even.md#check-fires-once-after-restart)
covers a reminder that fell due while the app was closed. The team
[has left the interruption between sending and marking open](intent/behavior/reminder-fires-time-once-even.md#edge-cases).
Read the connection to the existing Check, then draft an addition.

```sh
forma --project . handoff behavior:reminder-fires-time-once-even:fires-once-after-restart
forma --project . propose attempts same-requests --layer behavior \
  --text "A retry of an accepted occurrence must not create a second alert. A snooze creates a new occurrence."
```

`propose` prints a draft. The owner still decides whether a second
call is acceptable and whether to count a request, a provider’s
acceptance or an alert someone sees.

The [snooze Check](intent/behavior/snoozed-reminder-comes-back-once.md#check-once-after-ten-minutes)
also gives the team a commitment to examine. It specifies a count
and a time window. The late start at 09:13 leaves the on-time window
and the following hour untested.

## A receipt for each occurrence

Suppose the team chooses to count **provider acceptances**.
The `occurrences` theory examines this proposal. The sample app
still uses its original scheduler.

The [promise](forma/occurrences/specifications/promise.spock) permits
at most one acceptance per occurrence and requires an acceptance before
completion. A [provider design](forma/occurrences/designs/receipt.spock)
records a receipt together with each acceptance. A retry presents the
same key. A snooze supplies a new one.

A **refinement** checks whether the detailed steps preserve the
simpler promise. Read the results from `receipt-lifetime`. Keep
one reminder, one possible snooze and sequential attempts throughout.

```sh
forma --project . read occurrences stable
forma --project . read occurrences expired
forma --project . read occurrences reused
```

- `stable` preserves the promise in the eight states explored.
- `expired` loses the receipt after an interruption. A retry gets
  accepted a second time.
- `reused` restores retention but gives the snooze the original key.
  The provider treats the snooze as a retry. The queue marks it
  complete without another acceptance.

Even `stable` can be interrupted indefinitely. The
[progress finding](forma/occurrences/findings/progress-needs-an-opening.json)
shows the extra assumption needed. Marking is repeatedly enabled and
then disabled by an interruption. Weak fairness does not force an
action that fails to stay enabled. Strong fairness for marking rules
out this loop. An operator would still have to explain what gives the
worker that opportunity in practice. [Run the refinement](../../docs/how-to/refine.md)
to change the assumption yourself.

## Follow the proposal into code

A [prototype](prototype/delivery.mjs) stores the queue and the
provider receipts in separate files. It can lose a prepared request
or forget a reply. The provider can still recognise the retry.
Follow three mappings in **occurrences**. Two examine the provider.
The third checks the worker against the promise directly.

```text
   promise    One acceptance per occurrence  ←────┐
       ↑      Service::visible       stable       │
   provider   A receipt survives a retry     Worker::visible
       ↑      Worker::service        worker  end-to-end
   worker     Prepare, submit, save          ─────┘
       ↕      restart · drive
   prototype  Reopen both stores and try again
```

Read the [worker](forma/occurrences/implementations/worker.spock)
alongside the [service](forma/occurrences/designs/receipt.spock).
The lower mapping targets the provider specification. The upper
one starts at the `conforms` model. Both use `Service::start` and
`Service::next`. The worker's first line sets `DISTINCT_KEYS` and
`KEEP_RECEIPT` to true on the import. The `conforms` model inherits
both values from `protocol` in the service file. We compared those
settings ourselves. The two experiments
could still pass if the provider specification gained a step that
`conforms` left out. **end-to-end** checks the visible effect of
each worker step against the promise.

```sh
forma --project . read occurrences worker
forma --project . read occurrences volatile-key
forma --project . read occurrences end-to-end
```

The worker preserves the provider protocol. In `volatile-key` a
restart erases the receipt and the mapping fails. So far the
comparisons have all been between models.

**Conformance** brings in the program. Read the [prototype’s recorded
restart](forma/occurrences/conformance/restart.ndjson) or follow
its three submissions in the saved result.

```sh
forma --project . read occurrences restart --run worker-restart
```

At steps 3, 6 and 10 the receipt count is **1, 1, 2**. The retry
leaves it at one and the snooze takes it to two. The `restart`
experiment checked that recording. Only `drive` ran the prototype
in this run, on 12 seeds of up to 16 steps. [Test it again](../../docs/how-to/observe.md#test-the-proposed-worker)
to inspect a fresh execution.

Both experiments assume sequential access. They leave overlapping
submissions, torn writes, the app’s own scheduler and delivery to
a phone outside the evidence.

The [prototype’s claim](forma/components/prototype/claims/one-acceptance.json)
counts acceptances at the provider. Two requests can yield one acceptance.
Use `forma --project . claim prototype/one-acceptance --details` to see which
checks compare models and which result comes from running the prototype.
The current app still sends its original requests.

## The evidence behind a decision

Each run keeps a comparison a reader may need again. For example,
`interrupted-retries` puts the two fairness assumptions side by side.
The result about progress can stand or fall independently of the
result about keeping a receipt.

```sh
forma --project . runs attempts
forma --project . runs occurrences
forma --project . read occurrences --finding progress-needs-an-opening
forma --project . read occurrences --run interrupted-retries
forma --project . read occurrences --finding key-lifetime
```

In **key-lifetime**, follow the citation to **same-requests** in the
app theory. A change to the scheduler brings the reason for adopting
the proposal back into review even if the provider still preserves
the promise.

The [observer premise](forma/attempts/vocabulary.json) now calls for
a fresh comparison after any request field changes. Earlier wording
singled out a stable identity. The [current description of `requests`](forma/attempts/theory.json)
also makes explicit that only the model knows the occurrence number.
Read the [review of the snooze](forma/attempts/reviews/after-snooze.json)
beside the cited run. The current request still has the same fields.
Likewise, the [review of the drive test](forma/occurrences/reviews/drive.json)
limits the observation to the prototype. These reviews keep the
original results and give the reason for the current interpretation.
