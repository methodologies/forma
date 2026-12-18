# Find the first real disagreement

A worker sent a message and stopped before recording the send.
After a restart the worker tries again. The team expects the
receiver to accept the message once. Counting the worker's two
requests cannot settle that claim. Look for the receiver's record
of acceptance.

If an existing recording shows the interrupted send, start there.
If you need to vary the moment of interruption, let Spock guide
the worker through different sequences of calls.

## Choose the least intrusive observation

A `trace` experiment checks a saved recording against a model.
Read an existing result with `forma read THEORY EXPERIMENT`.
Look for **Recorded file**, the observations and **Unobserved model
fields**. A path can fit even when the model supplies part of it.
In `forma read THEORY EXPERIMENT --json` compare the recorded values
in `result.path.steps` with the model path in
`result.answer.native.behavior`.

An observation file has one JSON object per line (NDJSON). Give
each line a `state` object. In the experiment, list the fields the
claim depends on in `observes`. The two lists below tell you how
much you can conclude.

| Field in `result.answer` | Meaning |
| --- | --- |
| `missing` | A required field was absent from at least one line. Any entry makes the answer inconclusive. |
| `native.coverage.missing_fields` | The recording never supplied these model fields. Even with a match, leave any distinction that depends on them open. |

A trace trial rechecks the file. In its JSON output, look under
`answers[0]` for a single experiment. To collect new events the
experiment can also name a recorder. Here `accepted` is the number
of acceptances the receiver reports.

```json
{
  "statement": "The delivery model admits the retry recorded after a restart.",
  "operation": "trace",
  "model": "worker",
  "target": "delivery",
  "trace": "conformance/retry.ndjson",
  "observes": ["accepted"],
  "recorder": { "runtime": "node", "entry": "test/record.mjs", "args": ["retry"] },
  "watch": ["src/send.mjs"],
  "scope": "A single worker restarts with a pending message.",
  "limits": ["The count omits the recipient and message identity."]
}
```

Inspect `test/record.mjs` and its effects before allowing execution.
Use isolated test data. Only `forma observe THEORY EXPERIMENT --allow-exec`
runs the recorder here. It receives the argument `retry` and writes
NDJSON to standard output. Forma leaves the saved file and the review
alone. Add a second trace experiment ID to compare fresh executions.
Also inspect the complete requests. A recorder can discard a new field
before Forma sees it. See `forma guide observe`.

## Vary the interruption

A model-based test gives the model two jobs. It helps choose a
possible next action and predicts what the software can show
afterwards. A **driver** adapts each action into a call to the
program and reports the observation. It runs project code with your
permissions. Inspect it before granting `--allow-exec`.

Use `mode = drive` with `runtime = node` (also `js`) for a Node script
or `runtime = exec` for an executable. The native entry must match
`driver`, including an optional `project:` prefix.
Choose a fresh, deterministic test environment. Reset it between episodes.
Map each enabled action to an operation that the software really offers.
Return fields from the software. A driver that counts calls and
computes the acceptance count itself can hide a receiver error.

In `conformance/send.json` the filename supplies the experiment ID
`send`. Give the Spock test block the name `resets`. Set its `model`
to `delivery` and its `entry` to `test/drive.mjs`. The theory gives the model
containing that target the ID `worker`.

```json
{
  "statement": "After each restart the worker reports the acceptance count the model predicts.",
  "operation": "test",
  "model": "worker",
  "target": "delivery",
  "test": "resets",
  "driver": "test/drive.mjs",
  "observes": ["accepted"],
  "watch": ["src/send.mjs"],
  "scope": "One store per episode. The worker can restart within an episode.",
  "limits": ["The test omits races between workers."]
}
```

Have the driver interrupt the worker after the send and before it
marks the queue entry. Reopen the persisted store and retry. Check
the receiver’s acceptance count. One acceptance can coexist with
two requests. Whether anyone saw an alert remains open.

## Distinguish two kinds of failure

Keep the observations in `conformance/` beside the experiment, for
example `conformance/restart.ndjson` and `conformance/restart.json`.
A trace experiment can refer to a model in any of the three roles.
Use the theory-relative name in `trace`. A `watch` path, a recorder
entry or a driver starts at the parent of `forma/`. A device theory
can watch `project:server/src/store.js` in a sibling component. Give
a shared driver the name `project:tools/device.mjs` in both the
experiment and the Spock test. A recorder or driver with this prefix
runs from the project root. Local entries run from the area owner.

A worker stops and reopens a store. If the recorded count falls
but the model allows no step that loses a receipt, the recording
and the model diverge. Look for an omitted failure, a broken store
or a bad measurement.

Now give the model an action that forgets the receipt, and a
property forbidding a second acceptance. The same kind of recording
may fit the available actions and violate that property. Inspect
the reported name and line. The counterexample tells you what the
property excludes. Deciding whether the behaviour is a defect still
requires a view of the intended promise.

## Try a different driver prediction

Check the competing model's own properties before driving it.
For example, a copied counter starts at zero and predicts an increment
of three. It still carries the old invariant that the counter never
exceeds two. A program that adds one disagrees immediately. A program
that adds three exposes the broken invariant. The drive result in
the second case is `inconclusive`. With the original inputs and an
expectation of `diverges`, the experiment reads `unexpected`. A drive
test can expect only `matches` or `diverges`.

An inconclusive result can still have a failing seed. In
`forma read THEORY EXPERIMENT --run NAME --json` look for
`result.answer.failureEpisode`. Replaying that episode can show
the same reply again. It cannot settle the property.

Use an analysis experiment on that target to check the invariant.
Keep the same requests when comparing the programs. Look for the
first reply that separates the two predictions.

A drive experiment selects a target. The Spock test block selects a
model too. They must match before Forma launches a driver. To try a
different prediction in a disposable Reminders project, copy
`forma/attempts/implementations/queue.spock` to `variant.spock`
at that project's root. In the copy, change `model = measured;`
to `model = just_once;` in `test queue`. Keep the same entry and
inspect the driver, its data and the copied program. From the root run

```sh
forma --project . trial attempts driver --source variant.spock --target just_once --allow-exec
```

This executes the driver without saving evidence. The model now
predicts suppression. The scheduler sends twice. Changing
the target alone leaves the test block pointing at the original model.
Forma refuses that trial before running the driver.
If the difference matters, give the competing prediction its own
experiment and keep both answers.

## Read a disagreement in order

1. Find the reset and the last step that agreed. Confirm the initial data,
   clock, identity and action arguments.
2. Compare the next request with the driver's reply. A model can permit
   a step the implementation refuses. A driver can omit the field that
   explains a legitimate refusal.
3. Check the adapter's view against an independent application test or
   persisted value. Distinguish a wrong model, an observation error and
   an implementation defect.
4. Inspect the original failure before the smaller histories attempted
   during shrinking. Spock can reduce eight actions to two. In that
   case line three of its report follows a reset and two actions. The
   original episode still has nine steps including reset. Two attempts
   of the same length can give different replies.
5. Note the run name before saving another. Inspect the saved inputs
   and the current driver before allowing execution in an isolated
   test environment. Use `--failure` for a recorded failing seed or
   `--episode N` for a particular episode. Choose one.

```sh
forma replay THEORY EXPERIMENT --run NAME --failure --allow-exec
forma replay THEORY EXPERIMENT --run NAME --episode 2 --allow-exec
```

`forma read THEORY --run NAME` shows the saved evidence.
Replay sends the saved requests to the current driver with the recorded
runtime and arguments. A new drive test uses the current Spock block.
Omitting `--run` follows the matching result for this experiment or,
if none matches, the previous result. A revert can restore an earlier
match. A finding may cite a different name. When parallel answers
remain, choose one by name. A changed driver path or test name
prevents replay. Use an earlier checkout for the old path, or start
a new comparison at the new one.

Unchanged replies can reproduce a failure exactly. In Reminders,
the `one-call` experiment predicts suppression. The driver can
return the same three replies again, including the reply showing
two calls. Check which fields the decision depends on. A reply with queue counts can stay
identical while the request sent to a provider gains a new identifier.
Check that request where the provider would see it.

Run a new drive test to compare the current model and implementation
across fresh sequences of calls.

## Keep the observation honest

Include the adapter's helpers and relevant implementation sources in
`watch`. A change to a watched source can make a test stale while
the old binary still answers every request. Rebuild compiled code
before testing it. Compare **Driver SHA-256** in the replay with
your build. If the driver loads another file, watch that output too.

Name what the reset discards, which fields are invisible and
which actions the sample missed. A generated history from `forma generate`
comes from the model. Preserve its origin if you turn it into a fixture.

Read the driver before allowing it to execute. Use isolated test data
and a disposable store. A Forma trial leaves no saved run. The driver
can still write files or call external systems. Read the
[implementation contract](../spec/evidence.md#implementation) before
relying on the result.
