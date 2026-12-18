# Observe an application and replay a disagreement

The scheduler now sends another field. To see whether that helps a
notifier distinguish a retry from a snooze, [compare fresh executions](#compare-fresh-executions).
To reconstruct the original decision, open the [saved evidence](#check-one-recorded-execution).
Both routes use [Reminders](../../examples/reminders/README.md).

## Make a disposable copy

Use [Node.js and the CLI](set-up.md). Spock checks the models.
You need it only for trials, model generation and new runs on this
page. For each exercise that edits a file, start with a fresh copy.
Run these commands from the checkout root.

```sh
work=$(mktemp -d)
cp -R examples/reminders "$work/reminders"
cd "$work/reminders"
```

## Check one recorded execution

Work in `examples/reminders` or at the root of a copy. In the
`attempts` theory about the current app, `after-stop` checks a
retry after a crash and `after-snooze` checks a second request
after a ten-minute snooze. Read the answers saved in `same-requests`.

```sh
forma --project . compare attempts after-stop attempts after-snooze
forma --project . read attempts after-snooze --run same-requests --step 2
```

**These recorded steps agree.** The second request in each file is
for reminder 7 at minute 553 (09:13), marked late. You have compared
saved answers. No app or model ran.

The [snooze experiment](../../examples/reminders/forma/attempts/conformance/after-snooze.json)
names a recording in `trace`. Each line contains a `state` object.
`observes` requires the ID, minute, late flag and call count on
every line. Inspect the model’s explanation in the saved answer.

```sh
forma --project . read attempts after-snooze --run same-requests --json
```

Compare the observed values in `result.path.steps` with these fields
in `result.answer`.

| Field | Value here | Interpretation |
| --- | --- | --- |
| `missing` | `[]` | Every required field is present on every line. Omit the second call count and the result becomes `inconclusive`. |
| `native.coverage.missing_fields` | `["occurrence"]` | The model tracks an occurrence number. No observation contains it. |
| `native.behavior[1].state.occurrence` | `1` | Spock can explain the snooze recording as a retry. The script knows the person snoozed. The notifier cannot see that. |
| `native.most` | `2` | At most two candidate states fit at any step. This number alone cannot identify either history. |

Read [both witnesses](../../examples/reminders/README.md#a-recording-leaves-room-for-two-explanations)
to identify the explanations. Matching a trace establishes that a
model path fits the observed steps. With [Spock installed](set-up.md#run-a-model),
`forma --project . trial attempts after-snooze --json` checks the
file again. Read the same fields under `answers[0]` for that trial.

## Compare fresh executions

Work at the root of a [disposable copy](#make-a-disposable-copy)
of [Reminders](../../examples/reminders/README.md), alongside `src/`
and `forma/`. A filter at the notifier should drop a retry at 09:13
and keep a snoozed reminder at the same time. Each scheduled instance
is an occurrence. A retry keeps the original one. A snooze creates
another.

The theory `attempts` covers the current app. Its two trace experiments
name saved recordings. `observe` runs the recorder declared in each
experiment to see what the app sends today.

| Experiment | Recorder case | Cause of the second request |
| --- | --- | --- |
| [after-stop](../../examples/reminders/forma/attempts/conformance/after-stop.json) | `retry` | The app stopped after sending the 09:00 request and before recording the send. |
| [after-snooze](../../examples/reminders/forma/attempts/conformance/after-snooze.json) | `snooze` | The person snoozed at 09:02. The next occurrence was due at 09:12. |

Inspect the [recorder](../../examples/reminders/forma/attempts/conformance/record.mjs)
and [session](../../examples/reminders/forma/attempts/conformance/session.mjs)
first. The next command runs project code with your permissions.
This example uses a [temporary store](../../examples/reminders/tests/support.js)
and an [in-memory notifier](../../examples/reminders/src/notify/notifier.js).
For a read without executing either recorder, [compare the saved answers](#check-one-recorded-execution).

```sh
forma --project . observe attempts after-stop after-snooze --allow-exec
```

Each step here is one request to the notifier. On the original app,
look for **These fresh observations agree.**
Add `extra: now` to the object passed to `send` in
[scheduler.js](../../examples/reminders/src/scheduler/scheduler.js).
Repeat the command. Then change just the field to `extra: entry.due`
and repeat once more.

**Saved** and **Fresh** show a difference at step 1 twice for either
edit. Both new recordings contain a field their files lack.
For the filter decision, read **Fresh recordings**. That section
compares the two new executions with each other. The added times
below are milliseconds since midnight in this fixture.

| Value sent in `extra` | `after-stop` at step 2 | `after-snooze` at step 2 | Fresh recordings |
| --- | --- | --- | --- |
| `now` | 33180000 (09:13) | 33180000 (09:13) | Agree |
| `entry.due` | 32400000 (09:00) | 33120000 (09:12) | First difference at step 2 |

Only the due time separates this pair. [A due time can repeat](#a-due-time-can-repeat).
All three commands exit successfully when the comparisons complete.
`observe` saves nothing and checks no model.

If you open `forma --project . read attempts --finding same-requests`,
both edits put the finding in `[reopen]`. **Previously confirmed**
explains the old decision. An edit to a watched file can trigger
review before anyone has checked its effect.

If the plain recorder stops with **The request changed**,
[inspect the full requests with `--wire`](#inspect-the-complete-requests)
before replacing evidence. The [test for the exact message](../../examples/reminders/tests/scheduler/restart.test.js)
will fail with either edit.

## Inspect the complete requests

From the Reminders copy, inspect the [recorder](../../examples/reminders/forma/attempts/conformance/record.mjs)
and its [session](../../examples/reminders/forma/attempts/conformance/session.mjs)
before running the app. Compare the messages as the notifier received them.

```sh
node forma/attempts/conformance/record.mjs retry --wire
node forma/attempts/conformance/record.mjs snooze --wire
```

`--wire` leaves `at` in milliseconds. The recorder Forma invokes
with `--observe` converts `at` to minutes, counts calls and keeps
new fields such as `extra` in their original units. The plain recorder
stops with **The request changed** if the fields change. If another
recorder drops a field, two recordings may agree even when their
messages differ.

## A due time can repeat

Keep `extra: entry.due` in the disposable copy of Reminders. Leave
the retry alone. Replace the snooze with a completed todo and a new
reminder for the same time. Inspect the [script](../../examples/reminders/forma/attempts/conformance/reschedule.mjs),
[sample API](../../examples/reminders/src/reminders/reminders.js)
and [test setup](../../examples/reminders/tests/support.js) before
running these scripts. Each creates and removes a temporary store.

```sh
node forma/attempts/conformance/record.mjs retry --wire
node forma/attempts/conformance/reschedule.mjs
```

Both commands print the same two messages. Both requests still
carry `extra` 32400000. A filter keyed by reminder ID and due time
would lose this new occurrence. A product that rules out such reuse
would need evidence of that restriction.

## An earlier restart

Start at the root of a **fresh** disposable copy of Reminders. This
time keep the original request format. Inspect the [recorder](../../examples/reminders/forma/attempts/conformance/record.mjs)
and [session](../../examples/reminders/forma/attempts/conformance/session.mjs)
before executing them. Change only `app.scheduler.start(clock(553))`
in the session to use minute `552` (09:12).

```sh
forma --project . observe attempts after-stop after-snooze --allow-exec
```

Under **Fresh recordings**, `after-stop` is late, `after-snooze`
is on time. Change `552` to `551` (09:11) and repeat. This time
the snooze recording ends after one request. The snooze is due
at 09:12 and the script stops at restart.

A trial still reads the original 09:13 files. To check the 09:11
requests, capture them in **new** files. In this disposable copy
check that neither destination exists before continuing.

```sh
dir=forma/attempts/conformance
forma --project . observe attempts after-stop --ndjson --allow-exec > "$dir/retry-551.ndjson"
forma --project . observe attempts after-snooze --ndjson --allow-exec > "$dir/snooze-551.ndjson"
```

Check the files contain two observations and one respectively.
In `conformance/after-stop.json` under `forma/attempts` set `trace`
to `conformance/retry-551.ndjson`. In `after-snooze.json` set it
to `conformance/snooze-551.ndjson`. Run Spock on the two new files.

```sh
forma --project . trial attempts after-stop after-snooze
```

`after-stop` diverges at line 2. The [model](../../examples/reminders/forma/attempts/implementations/requests.spock)
allows minutes 541, 552 and 553. Add `551` to that set and repeat
the trial without touching either recording. Now both retry
observations match. The original disagreement exposed a limit in
the model. The one matching observation in `after-snooze` says
nothing about the send that might follow at 09:12.

## Keep a changed recording

In your own project, inspect the declared recorder and use a fresh
destination for `observe THEORY EXPERIMENT --ndjson --allow-exec`.
Check the captured events before changing the experiment’s `trace`
path. Review the model, required fields and assumptions about what the
recipient can see. Save a [named run](review.md) only after a trial
on the new file yields a result you can explain.

After a new run, `review` flags gained or lost fields if the scope,
limits, assumptions and premise meanings are unchanged. Examine each
affected statement. [Confirm](review.md#confirm-an-unchanged-conclusion)
only interpretations that still hold. A change to the sender can
overturn a finding even when the model admits both old recordings.

## Inspect the failed prediction

From `examples/reminders`, read the saved result of a different test.
A program called a *driver* applies steps chosen by Spock and reports
what the app did. The `one-call` experiment predicts that a restart
suppresses a retry.

```sh
forma --project . read attempts one-call --run retry-after-stop --step 3
forma --project . compare attempts driver attempts one-call
```

At step 3 the scheduler has called the notifier twice. `one-call`
predicted one call. The disagreement was expected. The shorter episodes
are Spock’s attempts to reduce the failure.

**These recorded steps agree** means the same driver requests
produced the same replies. The model in `driver` accepts those replies.
The model in `one-call` rejects them. Try changing the left history.

```sh
forma --project . compare attempts driver attempts one-call --left-path 2
```

Now the drivers start with different seeds. The suggested `--left-path 1`
identifies a history with the same requests as the failure. Read
`forma --project . read attempts driver --path 2` to see the other case.

## Drive several executions

Work at the root of an unmodified copy of Reminders. Inspect the
[driver](../../examples/reminders/forma/attempts/conformance/driver.mjs)
and [session](../../examples/reminders/forma/attempts/conformance/session.mjs).
The commands with `--allow-exec` execute project code.

Before replay, inspect **Driver settings** with
`forma --project . read attempts one-call --run retry-after-stop`.
Explorer shows **Replay settings**. Replay sends the recorded arguments
to the current driver under the original runtime. The trials use the
current Spock block. Neither saves a result.

```sh
forma --project . replay attempts one-call --run retry-after-stop --failure --allow-exec
forma --project . trial attempts driver --allow-exec
forma --project . trial attempts one-call --allow-exec
```

Replay reports **3 recorded requests · 0 changed replies**. The
driver repeated the replies that contradicted the old prediction.
`driver` matches six sampled sequences. `one-call` still diverges
at seed 0. A replay alone cannot tell you what a revised model predicts.

Use `--episode N` in place of `--failure` to replay one reset and its
steps, including a reduction attempt. Omit both selectors to replay
the full transcript. Keep the run name before saving another result.
Without `--run`, replay follows the selected answer, including after
a revert. Select a parallel answer or earlier citation by name.
A changed test name or driver path stops replay. See
[moving a theory](move-a-theory.md).

Use `forma --project . run attempts driver --name retry-after-change --allow-exec`
only if you want a new saved answer. Review findings that depended
on its predecessor.

## Connect your own driver

The [queue model](../../examples/reminders/forma/attempts/implementations/queue.spock)
contains a Spock drive block. Its test name, model and entry must
agree with `test`, `target` and `driver` in the
[experiment](../../examples/reminders/forma/attempts/conformance/driver.json).
For `runtime = node` or `runtime = js` the entry runs under Node.
For `exec` it must be an executable file. The working directory is
the parent of `forma/` for a local driver. A shared `project:` entry
runs at the project root.

For compiled code, put the source and relevant build inputs in
`watch`. Use the project’s build command before testing the edit.
An unchanged executable can still return the old replies after you
change its source. Compare **Driver SHA-256** in `forma replay` with
the digest of the build you intended to test. Explorer shows the
recorded digest under **Source as run**. For a script that loads a
separate build, watch that output too.

When two models predict different replies, check each model's
properties with an analysis experiment first. A disagreement with
the program can hide a property the model itself violates. If the
drive result reports a property failure, inspect that path. The
answer is `inconclusive` even if you expected a disagreement.
See [competing predictions](../../base/implementation.md#try-a-different-driver-prediction).

Implement a line-oriented adapter. On `reset`, discard the previous
session and prepare fresh data. On `step`, perform the requested action
with its arguments. For each request write one JSON response with
the observed `state` to standard output. Use standard error for
diagnostics. Handle end of input and `quit` by closing the session.
Include implementation files, fixtures and helper modules in `watch`.

Treat the transcript as project data. Remove sensitive inputs before
the experiment.

## Test the proposed worker

The [receipt prototype](../../examples/reminders/prototype/delivery.mjs)
uses separate stores for the worker and provider.
Inspect [the test entry](../../examples/reminders/forma/occurrences/conformance/drive.mjs)
and [observer](../../examples/reminders/forma/occurrences/conformance/observe.mjs).
Run from an unmodified copy of Reminders. Each command with
`--allow-exec` executes the prototype. The `restart` trial checks
only the saved file.

```sh
forma --project . observe occurrences restart --allow-exec
forma --project . trial occurrences restart
forma --project . trial occurrences drive --allow-exec
forma --project . replay occurrences drive --allow-exec
```

The provider's receipt count stays at one across the second
submission. A snooze permits a second acceptance. Line four reopens
the worker. If the provider store has been lost, examine the
disagreement there before changing the mapping. The recording and
test concern the prototype. They do not exercise the sender in the app.

## Obtain a model history

From a project with the [delivery starter](start-a-project.md), use
`forma generate delivery once --seed 9 --steps 5`. The output is
model-generated NDJSON. A target with a branching property such as the
starter's `retry` needs a search. Use `forma trial delivery retry`
for that witness. Neither command observes the app.
