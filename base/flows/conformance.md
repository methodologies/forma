# Conformance compares a program with a model

## Decision

A decision about running software is about to be made on the strength of a
model.

## Read

1. Find out which program was observed. Read `program` in each experiment
   and the entry it runs.
2. Read what the observer reports, and where each value comes from.
3. Read the fields that only the model supplied.
4. For a test, read the coverage and the original failure.

## Write, with authority

- For a known history, add a `trace` experiment and its recording. For
  histories nobody would think of, add a `test` and a driver.
- Take every reported value from the program. A driver that computes the
  answer hides the fault.
- Start each episode from fresh data. Watch the helpers and the sources
  they exercise.
- Running a recorder or a driver needs its own permission. Read it and
  isolate its data first.

`forma trial` on a trace rereads the file. `forma observe` collects new
events. `forma trial … --allow-exec` drives the program and saves nothing.

## Stop

Return the program, the fields, the number of histories and the first
disagreement, or how far the agreement reaches. Name what only the model
knew. Keep the original failure apart from the attempts to shorten it.

A sample leaves the deployed system and every unobserved event open.
Continue with `forma guide implementation` or `forma guide observe`.

## Example in Reminders

The worker model keeps one acceptance. It matters which program was
exercised. Run these in `examples/reminders` of the Forma source.

```sh
forma --project . read occurrences restart --run worker-restart
forma --project . read occurrences drive --run worker-restart
forma --project . read attempts one-call --run retry-after-stop
```

The first read a saved recording. The second drove a prototype through
twelve seeds. The third drove the scheduler of the app against a model that
predicts suppression, and the scheduler sent again. Two requests and one
acceptance can exist together. Only one of these programs is the product.
