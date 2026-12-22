# Compare fresh executions

Use this guide when the software may have changed under a conclusion that
rests on recordings. You collect what the program shows today and compare
it, first case against case and then with the files.

Recording runs your project's code. Work with test data you can lose.

## Before you begin

You need two things.

- **A trace experiment.** It names a recording in `trace` and the fields
  every line must have in `observes`. If there is none yet,
  [write one](#write-a-trace-experiment).
- **A recorder.** The experiment names a program that prints fresh events
  as one JSON object per line, each with a `state`.

`forma read THEORY EXPERIMENT` shows both once the experiment has a saved
answer. If there is no recorder yet, [add one](#give-an-experiment-a-recorder).

## Compare two cases

A single recording tells you that something changed. Two cases side by side
tell you whether the change separates them, which is usually the decision.

1. Read the recorder and everything it calls. It runs with your
   permissions.
2. Run both.

   ```sh
   forma observe THEORY EXPERIMENT OTHER --allow-exec
   ```

3. Read **Fresh recordings** first. It compares the two new executions with
   each other.
4. Then read **Saved** and **Fresh** for each. It compares a new execution
   with its file.

| Result | Meaning |
| --- | --- |
| The fresh pair agrees, and both match their files | Nothing you recorded has changed. |
| The fresh pair agrees, and both differ from their files | The messages changed. The two cases still look alike. |
| The fresh pair differs | The two cases can now be told apart, at the step shown. |
| A required field is missing | The recorder or the program no longer supplies it. No conclusion follows. |

`observe` saves nothing and checks no model. It exits with 0 when the
comparison was made, whatever it found.

## Check that the recorder sees everything

Two recordings can agree because the recorder threw the difference away.
Look at the complete message at the place where the recipient receives it.
A new field, a rounded number or a changed unit will not show up
otherwise.

Then ask whether the difference you found is always there. Two values that
differ in one case may coincide in the next.

## Keep a changed recording

1. Print one recording to a **new** file in the theory's `conformance/`
   folder. Its name ends in `.ndjson`.

   ```sh
   forma observe THEORY EXPERIMENT --ndjson --allow-exec > PATH
   ```

2. Read it. Check that it holds the events you meant to record.
3. Point `trace` in the experiment at the new file. The path starts in the
   folder of the theory.
4. If the lines have a field the model lacks, give it to the model first,
   because Forma refuses the recording otherwise. Then update `observes` and
   the assumption about what the recipient sees.
5. Try the model on it.

   ```sh
   forma trial THEORY EXPERIMENT
   ```

6. When you can explain the answer, [save it](keep-evidence.md) and review
   the findings that relied on the old recording.

If the model cannot follow a line, read the reason after **First
divergence**. Look first for a value or a step the model leaves out. The
recording may be right.

A step that the software takes and cannot log has to be named as hidden. Give
the recording a target of its own for that, because a drive test never calls
such a step. Name that target in the experiment. The answer then names each
step it had to fill in.

```text
model recorded { ..NAME; hidden = [ACTION]; }
```

## Write a trace experiment

1. Save what the program showed in a file in `conformance/`. Its name ends in
   `.ndjson`. Each line is one JSON object with a `state`, whose fields have
   the names the model gives them. The first line has to fit the first state
   of the model, so begin with the state before anything happens.
2. Add an experiment beside it with the operation `trace`. Name the
   recording in `trace` and the fields the decision needs in `observes`. If
   `forma system` lists the component you watched, name it in `program`.
3. Try it. Forma reads the file and runs none of your code.

   ```sh
   forma trial THEORY EXPERIMENT
   ```

`matches` says that the model can explain the recording. `diverges` names the
first line it cannot explain. All [fields](../../spec/checks.md#observations)
are in the specification.

**Example.** The recording of a server that lost a reply, in
`conformance/repeat.ndjson`, and the experiment about it, in
`conformance/repeat.json`. The model is the one that
`forma init delivery --example` writes.

```text
{"state":{"attempts":0,"changes":0}}
{"state":{"attempts":1,"changes":1}}
{"state":{"attempts":1,"changes":1}}
{"state":{"attempts":2,"changes":1}}
```

```json
{
  "statement": "The model admits the two attempts recorded after a lost reply.",
  "operation": "trace",
  "model": "service",
  "target": "delivery",
  "trace": "conformance/repeat.ndjson",
  "observes": ["attempts", "changes"],
  "scope": "One request, sent twice to a test server.",
  "limits": ["The recording holds counts and no request key."]
}
```

## Give an experiment a recorder

1. Write a program that performs the case. It prints the state at the start
   and one line per event. Send anything else to standard error.
2. Add `recorder` to the experiment, with a `runtime` of `node` or `exec`,
   an `entry` and optional `args`.
3. List the application files it exercises in `watch`.

The [contract](../../spec/checks.md#observations) gives the fields and the
folder it starts in.

## Example of a new field in Reminders

A filter at the notifier has to drop a retry and keep a snooze. The saved
recordings show that it cannot. Somebody adds a field to the request.

Work on a copy, since you will edit the app. Make it from the root of the
Forma source.

```sh
work=$(mktemp -d)
cp -R examples/reminders "$work/reminders"
cd "$work/reminders"
```

Read the [recorder](../../examples/reminders/forma/attempts/conformance/record.mjs)
and its [session](../../examples/reminders/forma/attempts/conformance/session.mjs).
They use a temporary store and a notifier in memory.

```sh
forma --project . observe attempts after-stop after-snooze --allow-exec
```

The fresh observations agree. Now add `extra: now` to the object that
[scheduler.js](../../examples/reminders/src/scheduler/scheduler.js) passes to
`send`, and run the command again. Then change the field to
`extra: entry.due` and run it once more.

The recorder turns the time of the attempt into a minute of the day, so
`minute` 553 is 09:13. It passes the added field on as it was sent, in
milliseconds since midnight.

| Added field | `after-stop`, step 2 | `after-snooze`, step 2 | Fresh recordings |
| --- | --- | --- | --- |
| `now` | 33180000 (09:13) | 33180000 (09:13) | Agree |
| `entry.due` | 32400000 (09:00) | 33120000 (09:12) | First difference at step 2 |

Both edits change every saved file in the same place. Only the second
separates the two cases.

It does not do so forever. Leave the field in place and run two scripts
that print complete requests.

```sh
node forma/attempts/conformance/record.mjs retry --wire
node forma/attempts/conformance/reschedule.mjs
```

Somebody completed the reminder and set it again for 09:00. The new request
is identical to a retry, due time included.

## Example of a model that was too narrow

Begin with a fresh copy of Reminders. In the session script, change
`app.scheduler.start(clock(553))` to start at minute `551`, which is 09:11.
Capture the retry in a new file.

```sh
dir=forma/attempts/conformance
forma --project . observe attempts after-stop --ndjson --allow-exec > "$dir/retry-551.ndjson"
```

Set `trace` in `after-stop.json` to `conformance/retry-551.ndjson` and try
it.

```sh
forma --project . trial attempts after-stop
```

It diverges at line 2. The model in `implementations/requests.spock` allows
minutes 541, 552 and 553 and nothing else. Add `551` to that set and try
again. The recording matches, and nothing in it has changed. The
disagreement was about the model.
