# Connect Intent

Use this guide when a commitment in Intent and an experiment in Forma are
about the same thing. A **Check** is one statement of a commitment that an
observation can refute. Its owner says how it is decided, by a test or by a
reader's judgement.

A **Check link** says which experiments bear on a Check and what they leave
open. A **proposal** goes the other way, from a finding to a change somebody
else decides.

Neither applies a Check. Only the method its owner recorded in Intent does
that.

[Prepare](#prepare-the-collection) · [See what is linked](#see-what-is-linked) ·
[Link](#link-experiments-to-a-check) · [Renew](#renew-a-link-after-a-change) ·
[Propose](#propose-a-change) · [Record](#record-an-accepted-decision)

## Prepare the collection

1. If the project has no `intent/` folder yet, run `forma intent start` at
   its root.
2. Open `intent/intent.json`. `code` lists the folders whose code Intent
   covers, and a new collection covers the whole project. Name the folders of
   the software instead, and leave `forma/` out.
3. If no record makes the commitment yet, [write it](#record-an-accepted-decision)
   with a Check in it. Every step below needs one.

In Intent, covered code may not name a Check, and every link in `forma/`
names one. Forma therefore makes no link while the collection covers that
folder.

**Example.** The file of a shop with its software in `src` and its tests in
`tests`.

```json
{ "name": "shop", "code": ["src", "tests"], "packs": [] }
```

## See what is linked

```sh
forma checks
forma checks --linked
forma handoff CHECK
```

The first counts Checks by **layer**, the kind of record they stand in. The
second lists the connected ones with their full IDs, and `forma checks --all`
lists the others too. The third gathers the evidence for one Check from
every theory. Read **Limit** under each theory against the words of the
Check. The tied tests are named, and their results are elsewhere.

If the project holds several Intent collections, choose one with
`--intent-root DIR`, the folder that contains `intent/`.

## Link experiments to a Check

1. Read the whole record that owns the Check. Its edge cases often say
   where your experiments stop.
2. Find the part of the Check your experiments bear on. If a component
   should keep the precise version for good, [write it as a
   property](describe-a-component.md#refer-to-a-commitment-in-intent)
   first.
3. Make the link. Give the full list of experiments, the reason and what
   stays open.

   ```sh
   forma link THEORY CHECK --on ID,ID \
     --because "TEXT" --limits "TEXT"
   ```

4. If the reason depends on other Intent records, name them in `--relies`.

A link can name experiments that have not run yet, and it can name one that
refutes the statement. The link is about relevance.

## Renew a link after a change

`forma review` lists a link when the Check, its record, the tie to a test, a
record in `--relies` or one of the experiments changed. An edit inside a test
changes nothing here.

1. Compare the words. Each changed sentence is printed as it was at linking
   and as it stands now. An edit elsewhere in the record is named alone, so
   compare that file in Git.

   ```sh
   forma handoff CHECK
   ```

2. Decide which experiments still address it.
3. Choose one of these.

| What changed | Your reason | Use |
| --- | --- | --- |
| An experiment and nothing else | Still holds | `forma confirm THEORY link CHECK --because "TEXT"` |
| The Check, its record, the tie to a test or a record in `--relies` | Still holds | `forma link … --renew` |
| Any of these | Has to be revised | `forma link … --because "TEXT"` |
| The Check no longer fits | | `forma unlink THEORY CHECK` |

`link` replaces the whole list and the whole limit every time. An
experiment you leave out is dropped, and the output names it. Records in
`--relies` stay unless you give new ones or `--clear-relies`.

When the same Check ID is linked at two roots, add `--intent-root` to every
one of these commands. A collection that has appeared nearer to the theory
never takes over an existing link.

## Propose a change

A discovery can show that a promise is missing or says too much.

1. Read the finding, including what would reopen it.
2. Draft the change for the layer its owner would edit. That is `behavior`,
   `assurance`, `blueprint`, `description` or `discipline`.

   ```sh
   forma propose THEORY FINDING --layer behavior --text "TEXT"
   ```

3. Take the draft to that person. It carries the histories, the
   assumptions, the limits and what would reopen the finding.

The command prints a draft and changes nothing. A warning at the top means
that the evidence needs review first.

## Record an accepted decision

With permission to edit the collection, change the record in `intent/`, or
start one.

```sh
forma intent create behavior "TITLE"
forma intent validate
```

Everything after `intent` belongs to the bundled Intent command, and it can
write files. Then link the experiments to the new Check in a separate step.

## Example of one Check and two theories

In Reminders, a Check promises one further notification ten minutes after a
snooze, within five seconds. Work in `examples/reminders`.

```sh
key=behavior:snoozed-reminder-comes-back-once:once-after-ten-minutes
forma --project . handoff "$key"
```

Two theories link to it, and neither settles it. `attempts` covers a start
at 09:13, after the promised moment. `occurrences` covers a prototype
without a clock. The limits say so. The test tied to the Check advances a
clock and measures the time, and applying the Check means running that
test.

On a copy, you could narrow the first link to the model and the recording.

```sh
forma --project . link attempts "$key" --on snoozed,after-snooze \
  --because "A snooze at 09:02 can cause a late request when the app opens again at 09:13." \
  --limits "The observer sees requests. The on-time case and the hour after it stay open."
```

The output names `driver` as removed, because the list was replaced.
