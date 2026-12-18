# Evidence after the sender changes

A team ruled out a filter because a retry and a snooze sent the same
two requests. The scheduler now sends another timestamp. The old
recordings still match the model. To reconsider the filter, compare
what the notifier receives **today** in the two cases.

## The old result tells you where to look

In a project with a trace experiment, run `forma read THEORY EXPERIMENT`
from the project root. Substitute a theory and experiment ID. This
reads saved evidence. Look for **Recorded file** and **Declared recorder**.
The recorder shown there belongs to the saved run. Inspect the current
experiment and the program it names before executing it. A trace can
have a file without a recorder.

The history shows what the recorder kept. A model may supply the missing
parts of a possible history. To see the distinction, use
`forma read THEORY EXPERIMENT --json` and compare `result.path.steps`
with `result.answer.native.behavior`. A snooze can fit a model path that
looks like a retry if the recording lacks the field that distinguishes them.

## Two comparisons answer different claims

Use a disposable copy with test data. Choose two different trace
experiments in the same theory, each with a recorder. The command
executes project code with your permissions.

```sh
forma observe THEORY EXPERIMENT OTHER --allow-exec
```

**Saved** and **Fresh** show the first difference between a file and
today’s execution. An added field can change the first request on
both paths. That tells you the recordings need attention.

**Fresh recordings** compares the new executions with each other.
The two experiment names identify the rows. An exit status of zero
means Forma completed the comparison. Compare the requests that
matter for the decision. If a required field is missing, or the recorder
discards new fields, inspect the complete messages before drawing a
conclusion. A first difference can also be an action, its arguments
or the end of a history.

A timestamp that repeats the attempt time still reads 09:13 in both
second requests. A due time reads 09:00 for the retry and 09:12 for
the snooze. Now try scheduling a new reminder with the same ID and
due time as a previous one. If the product permits that, suppressing
the pair would lose a genuine reminder. Check the precision too.
The due hour is 9 in both histories. A recorder that rounds down to
the hour can hide a distinction that the complete request carries.

## A fresh observation leaves the decision open

`observe` saves no run, changes no recording and checks no model.
For one recording, `--ndjson` prints the fresh events. Redirect only
to an unused path. Check what the new fields mean, which of them the
experiment must require and whether the model can represent them.
Review any finding that relied on the old fields.

For the two histories, read `forma guide investigate`. To add a recorder
or drive the software through other histories, use `forma guide implementation`.
For a change to existing evidence, use `forma guide change`.
