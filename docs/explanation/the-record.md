# The record

An examination travels with its evidence. A colleague can read the exact
inputs, compare revisions and inspect the steps a tool returned without
having the tool installed. A project can keep many independent examinations.
The reading across them is computed from their declarations each time.

## What is tracked

| Path | Contents | Writer |
| --- | --- | --- |
| `.forma/examinations/<name>.json` | Revisions, formal inputs, results and optional Intent links | Forma |
| `design/brief/` | Design documents and attributed sources | The developer |
| Rest of `design/` | Restatement, tables, entries and decisions | Forma records accepted answers and developer decisions |
| `models/<model>/` | A design model, its slots, evidence and open surprises | Forma records accepted answers and design runs |
| `receipt` beside accepted design files | Hashes, authors and repairs by filename. A merge can preserve several lines for one name. | Forma |
| `intent/` | Optional Intent records and their Checks | The project authors and Intent |

## Revisions and runs

`forma save` records the authoring folder. The original folder can change
or disappear. `forma examine` uses the saved inputs and adds a run.
`forma unpack` writes the manifest and sources from a chosen revision
into a new folder. It leaves runs and links in the record.

Use `--replace N` with `save` to revise the same examination. The earlier
revision remains readable. Use another name for an independent line of
investigation. Give shared subjects the same ID where you want readers
to compare their interpretations.

After an edit, the [basis of the operation](../reference/native-questions.md#currency-and-history)
determines whether a result stays current. A reused result identifies
the revision that supplied it. Review a changed design citation or
[Intent link](../how-to/review-a-check.md) against the wording it supports.
Rerunning the model cannot settle that judgement.

A writer replaces a whole [record](../../spec/checks.md#storage)
under a lock. The digest detects accidental changes. A writer with
access to the file can also replace the digest. Restore damaged records
from a trusted copy.

## Local working files

Keep `work/` and `runs/` out of version control.
`work/` holds local spending, sessions and refusals for the design argument.
`runs/` holds composed inputs and engine output. For an Explain packet
Forma reuses a local run whose name and basis match, even if an output
file is missing. Without a match, Forma attempts [replay](../../spec/door.md#explain-inputs-and-replay)
at the recorded limits. Inspect the packet and command result for
differences and missing runs.

Local work affects what this machine can do next. The [standing](evidence-and-standing.md#standing)
of a design claim follows from the tracked record and the versions in use.
The box and the design diff exclude local spending and refusals.

## Why the design keeps one file per thing and per question

The folders under `models/` mirror the structure of `design/`. From a
claim's page and decisions, follow its path into each covering model
to find its encoding, witnesses, faults and results.

Each question has its own [evidence file](../../spec/evidence.md#the-evidence-file).
On TLC and Alloy the filename includes a digest of the bounds.
Different bounds can keep their results side by side. Lifecycle models
operate at phase level, so their filenames omit the bounds digest.
The contents of each evidence file have their own digest.

Two clones that found the same answer on the same basis at different times
can keep different times and run measures. A merge takes one side's evidence
file whole. Check both answers first. Even identical inputs can give
different answers.

On the same basis a run that repeats the outcome, property and step
[keeps the valid evidence file unchanged](../../spec/evidence.md#written).
Its measures, flags and timestamp stay with the earlier result. An
exception applies when the outcome remains `unanswered` at larger
limits. Forma records the new attempt and the largest limits tried.

The project can still change. Reproducing a mismatch can restore a lost
surprise. A run also removes closed surprises. Inspect `opened` and
`removed` in `forma run --json` alongside the question's own evidence.

## Commits and the diff

You commit, merge and restore the project like any other.
`forma diff` compares the account of the project now with an earlier copy, a
commit or a folder ([account.md §diff](../../spec/account.md#diff)).
For independent examinations, compare the tracked records, open the
revisions in the Explorer and run `forma read` to see what needs review.
