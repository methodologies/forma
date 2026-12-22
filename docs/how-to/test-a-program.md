# Test a program against a model

Use this guide when the decision depends on running software and you want
more histories than somebody would write by hand. The model chooses the
next call and predicts what the program can show afterwards.

A test runs your project's code. Read the driver and give it data you can
lose. For one recorded history, [compare recordings](observe.md) instead.

[Connect a driver](#connect-a-driver) · [Run the test](#run-the-test) ·
[Read a disagreement](#read-a-disagreement) · [Repeat it](#repeat-the-saved-requests) ·
[Compiled code](#test-compiled-code) · [Keep the result](#keep-the-result)

## Connect a driver

A **driver** turns each step of the model into a call to your program and
reports what the program shows. It reads one JSON request per line from
standard input and writes one JSON reply per line.

1. When `op` is `reset`, throw away the last session and prepare fresh data.
2. When it is `step`, perform the `action` with its `args`.
3. Reply with the observed `state`. Give it every field of the model that the
   program can show, and take every value from the program. A driver that
   works out the expected value itself will agree with anything.
4. Write diagnostics to standard error. Forma shows them when the driver
   stops before it has answered. On end of input or `quit`, close the
   session.
5. In the Spock file, add a test block with `mode = drive`, the model, the
   runtime and the entry. `seeds` says how many series of calls to try, and
   `steps` how long one can get.
6. Add a `test` experiment in `conformance/`. Its `test`, `target` and
   `driver` must match the block. List the fields the decision needs in
   `observes`, and the program, its helpers and its fixtures in `watch`. If
   `forma system` lists the component you test, name it in `program`.

The [contract](../../spec/checks.md#observations) gives the runtimes and
the folder the program starts in.

**Example.** The first two requests of a series, each with its reply below
it.

```text
{"faults":{},"op":"reset","run":0,"seed":0}
{"state":{"attempts":0,"changes":0,"waiting":true,"seen":false}}
{"action":"Server::apply","args":[],"op":"step"}
{"state":{"attempts":1,"changes":1,"waiting":false,"seen":true}}
```

**Example.** The test block behind them, for a driver in Node.js. It drives
the model that `forma init delivery --example` writes.

```text
test deliveries {
    model = delivery;
    mode = drive;
    runtime = node;
    entry = "test/drive.mjs";
    seeds = 6;
    steps = 5;
}
```

## Run the test

```sh
forma trial THEORY EXPERIMENT --allow-exec
```

| Outcome | It means |
| --- | --- |
| `matches` | Every sampled reply is one the model allows. |
| `diverges` | The program did something the model rules out. |
| `inconclusive` | A required field was missing, a property failed on the model's own path, or the calls missed an action or a field of the model. |

Spock asks for every action and every field of the model. **Actions outside
coverage** and **Fields outside coverage** name what is missing. For an
action, raise `seeds` or `steps` in the test block. An action in the
`hidden` list of the target is never called, so test a target without that
line. For a field, let the driver report it, because no number of calls
makes up for that. When a part is enough, say `coverage = partial` in the
test block. Nothing was learned about the rest.

Check the properties of the model with an experiment of its own first. If a
property fails on a path the model shares with the program, the test
cannot tell you which of them is wrong.

## Read a disagreement

1. Open the original failure. The shorter histories after it are attempts
   to reduce it, and some of them pass.

   ```sh
   forma read THEORY EXPERIMENT --run NAME
   ```

2. Find the last step that agreed. Compare the next request with the reply.
3. Compare the reply with something the driver does not touch. The stored
   data or a test of the application will do.
4. Decide which of three things is wrong. The model may forbid something
   legitimate. The driver may measure the wrong value. The program may
   have the defect.

To see how two models judge the same replies, compare their experiments
with `forma compare`. Make sure first that both were asked the same things.

## Repeat the saved requests

After a change to the program, send it exactly what it was sent before.

```sh
forma replay THEORY EXPERIMENT --run NAME --failure --allow-exec
```

`--failure` repeats the original failing episode, `--episode N` another one,
and neither repeats everything. Replay compares replies. It asks no model,
saves nothing and settles no finding.

| You see | Do this |
| --- | --- |
| No changed replies | The program still behaves as recorded. With `--failure` that means it still disagrees. |
| Changed replies | Run the test again to learn what today's model says about them. |
| A refusal that names the test or the driver | One of them was renamed. Run the test under its new name to learn about today's program. A checkout from before the change repeats the requests against the program of that time. |

Always name the run a finding cites. Without `--run`, replay takes the
answer selected today.

## Test compiled code

Put the source and the build inputs in `watch`, and any file the driver
loads. Build before you test. A change to a source marks the evidence as
stale, and the old executable goes on giving the old replies.

`forma replay` prints the hash of the driver. Compare it with the build you
meant to test.

## Keep the result

Save a test that explains a decision with
`forma run THEORY EXPERIMENT --name NAME --allow-exec`. The transcript of
requests and replies becomes part of the project, so remove anything
sensitive from the data first. Then review the findings that relied on the
earlier answer.

## Example of a prediction the app refutes

The model behind `one-call` in Reminders predicts that a restart suppresses
the second request. Work in `examples/reminders` and read what happened.

```sh
forma --project . read attempts one-call --run retry-after-stop --step 3
```

At step 3 the scheduler has called the notifier twice. The model allows one
call, so the test diverges. Its author expected that. The experiment exists
to show that the app does not behave the way the proposed rule needs.

On a disposable copy, repeat the failure after reading the
[driver](../../examples/reminders/forma/attempts/conformance/driver.mjs).

```sh
forma --project . replay attempts one-call --run retry-after-stop --failure --allow-exec
```

Three requests, and no changed replies. The scheduler still calls twice.

## Example of a separate prototype

The theory `occurrences` drives a prototype with a store for its worker and
another for its provider. On a disposable copy, read the [test
entry](../../examples/reminders/forma/occurrences/conformance/drive.mjs)
first.

```sh
forma --project . trial occurrences drive --allow-exec
```

The provider's count of receipts stays at one when the worker submits
again, and a snooze permits a second acceptance. The test says nothing
about the scheduler in the app, which has no receipts. The experiment names
the prototype in `program`, so nobody has to remember that.
