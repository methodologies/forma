# Review a change

A teammate wants to add a timestamp to the scheduler’s requests.
Before editing the sender, find the decisions that depend on what
the notifier receives. Work in [`examples/reminders`](../../examples/reminders/README.md)
for the examples below. These reads need the [CLI](set-up.md) and
use the saved evidence. They run neither the app nor Spock.

```sh
forma --project . impact src/scheduler/scheduler.js
forma --project . review
```

The scheduler reaches seven experiments and four findings. A change
would mean rerunning the drive tests `driver` and `one-call` and
reviewing the other five experiments.
Two Check links depend on those experiments. The count for **Intent
records or tied tests** is zero because the scheduler file is neither
a Check owner nor a test tied to a Check.

`review` reports no outstanding work on the unchanged example.
`impact` follows dependencies even before an edit. `review` compares
the files in front of you with the recorded evidence. After you have
updated the evidence, Git can still see the edit and `impact` can still
list all seven experiments.

The two gaps in the example concern the
[boundary between worker and provider models](refine.md#carry-the-promise-to-a-worker).
Gaps can remain after a clean review.

A file can also lead to an [account](describe-a-component.md) of the
behaviour it affects. Run `forma --project . component scheduler`.
The claim about requests and the separate finding about the two
recordings concern different decisions. Review both if the change
affects what the notifier can see.

## Follow the request

In `examples/reminders`, start at the component that would have to
decide whether to drop a duplicate. The decision depends on which
fields cross the boundary from the scheduler.

```sh
forma --project . system notifier
forma --project . read attempts --model requests
```

Under **Interactions**, `send` names the request from the scheduler
to the notifier. Under **Conformance**, `after-stop` and `after-snooze`
name two experiments. Both check saved recordings against the
`requests` model in the `attempts` theory. The Spock target within
that model also happens to be called `requests`.

The model numbers each scheduled instance, or occurrence. Check
whether the notifier can use that number.

```sh
forma --project . read attempts --finding same-requests
forma --project . read attempts after-snooze --run same-requests --step 2
forma --project . compare attempts after-stop attempts after-snooze
```

The finding `same-requests` cites a run of the same name. At step 2
the app has restarted at 09:13. In one case it retries a send after
a stop. In the other it sends a reminder someone snoozed. The two
recordings agree. **Unobserved model fields** lists `occurrence`.
Dropping both requests would lose the snooze.

The experiment is `current` even though **Compared with today** names
changes. Read **Model description** to see how the authors clarified
who knows the number. Compare **Meanings as run** with **Current
interpretation**. A change to *any* request field now calls for review.
**Confirmed** explains why the earlier observations still apply.

For a proposed timestamp, [compare fresh executions](observe.md#compare-fresh-executions).
The **Declared recorder** and watched hashes belong to the saved run.
They tell you where to look. They cannot establish how someone made
a recording or built an executable. Inspect today's recorder and
the complete request.

The [receipt prototype](observe.md#test-the-proposed-worker) has an
extra key. Check `forma --project . system prototype` before using
that theory to explain the app. The scheduler has no such key.

## Follow the whole edit

From `examples/reminders`, try an edit to each kind of file. You
can inspect the effect of a path without modifying it, even outside
Git. Use the whole project before narrowing with `--area`. A
neighbour can import the model or cite an affected finding.

| Path after `forma --project . impact` | Follow the connection |
| --- | --- |
| `src/scheduler/scheduler.js src/scheduler/queue.js` | Each affected experiment appears once, with both reasons where both files matter. |
| `forma/occurrences/specifications/promise.spock` | Twelve experiments depend on the specification, including uses through the provider and worker imports. |
| `intent/behavior/snoozed-reminder-comes-back-once.md` | Two links depend on the same Check. An edit to this record alone affects no model execution. |
| `tests/scheduler/restart.test.js` | One link names this test. Inspect its assertions and results. The Check can still name the test after someone removes an assertion about later starts. |

For a change in a Git worktree, run `forma impact` from that project's
root to include the changes since HEAD. Use `forma impact --base HEAD^ --json`
to include the last commit too, if it has a parent.

Inspect `issues`, `unresolved` and `unused` in the JSON before trusting
an empty list. With explicit paths also check `missing`. A file in a
system declaration can locate the work without affecting an experiment.
Look for dependencies that the authors missed.

## Follow a moved file

Suppose the scheduler moves from `scheduler.js` to `clock.js`.
From the Reminders root, inspect both paths.

```sh
forma --project . impact src/scheduler/scheduler.js src/scheduler/clock.js
```

After a move, before you update the declarations, `scheduler.js`
appears in `missing`. Seven experiments still depend on that path.
`clock.js` exists and appears in `unused` because no declaration
names it yet. Add `--json` to inspect both lists.
Look under **Declared inputs** or expand **Declared in Forma** in
the Explorer's **Files** view. Four experiments and two premises
watch the scheduler. Edit the four experiment files and the two
entries in `forma/attempts/vocabulary.json`. After the move the new
path should reach the same experiments. If the responsibility split
between files, reconsider each watch.

Check application imports, tests, recorders and Intent Descriptions
separately. The list covers paths declared in Forma.
Keep saved runs unchanged. A change to a driver path also affects
[replay](move-a-theory.md).

## Locate a model change

Use `forma read THEORY` after editing a model. A stale experiment
shows the first differing line of each changed model against its
previous result. The same comparison appears beside that historical
answer in Explorer. Open the line to inspect the current model, then
read **Source as run** for the complete earlier version.

After a revert the current answer can match again. To see the change
that distinguished an earlier failure, use
`forma read THEORY EXPERIMENT --run NAME`. Look for the selected
answer today and the earlier statement under test. Compare the
source excerpts as well as the premise wording. If the declaration
is gone or blocked, the failure remains readable by name and there
is no comparison with today’s inputs.

For example, in [Todos](../../examples/todos/README.md) a filter
that protects a deleted task only until the device reconnects would
miss the old reply. Find the line computing `visible`, then read the
guard that decides when a reply may arrive. A text difference helps
locate the experiment. Only another run can give a result for the edit.

## Decide what to do next

| State | Action |
| --- | --- |
| `open` | State the behaviour to test and add the first experiment. |
| `unanswered` | Inspect the scope, then run the experiment. |
| `blocked` | Repair a missing source, lost binding, invalid record or bad import. Other theories can still be read. |
| `stale` | Read the changed execution inputs. Run the current experiment or restore an earlier input. |
| `review` | Reconsider the interpretation or the connection to a Check. Examine the listed reasons before recording a new basis. |
| `unexpected` | Inspect the actual native outcome, including any named violation and unchecked work. |
| `reopen` | Revisit the reasoning in a finding. Read the pinned run and compare with the newer answer. |
| `current` | Inspect the outcome and scope. An expected fault can be current with a counterexample. |

## Confirm an unchanged conclusion

Work in a copy of the [starter](start-a-project.md#save-the-part-that-will-matter-later)
that has the `lost-reply` run and `retention` finding. With permission
to update the record, clarify the limit in `forma/delivery/analysis/once.json` to say that
both attempts come from one client. Inspect the original run and
compare the new wording with the model.

```sh
forma read delivery once --run lost-reply
forma confirm delivery experiment once --because "Both attempts already belong to one client."
forma review delivery
forma confirm delivery finding retention --because "The retention decision already assumes one client."
```

Confirming `once` records the revised interpretation. The `retention`
finding still needs review. Its confirmation preserves the conclusion
and records why it still holds. Neither command runs Spock.

A Check link remains a separate judgement. For an unchanged Check
and unchanged scope, use `forma confirm delivery link CHECK --because TEXT`. For a trace, collect
fresh observations after changing the software. With a declared,
trusted recorder use [`forma observe`](observe.md#compare-fresh-executions).
Rerunning the trace alone reads the old file.

Before repeating a drive test, find the run a conclusion cites
with `forma read THEORY --finding ID`. Inspect the current driver.
With permission to run project code on isolated data, use
`forma replay THEORY EXPERIMENT --run NAME --allow-exec` to send it
the saved requests. Without `--run`, replay follows the
answer in this reading. Choose by name among parallel answers.
See [the comparison](observe.md).

A new run does not revise a finding or renew a Check connection.
Use `find --replace` for a considered revision and `link --renew`
for a reviewed connection whose reason still holds. Supply the complete
experiment list and limits on [each renewal](intent.md). Select its saved collection with
`--intent-root DIR` when another collection is nearer or the Check ID
is shared. Keep a changed requirement visible in Intent.
Use `review --strict` in CI for the selected boundary.
It fails on pending work or an empty selection.

## One change can affect several experiments

Start with an unchanged [starter run](start-a-project.md#save-the-part-that-will-matter-later).
In `forma/delivery/vocabulary.json` change the meaning of the retention
premise to “The server recognises the original key throughout both
attempts.” The changed premise reaches the safety experiment and its
witness. Inspect both.

```sh
forma review delivery
forma read delivery once
forma read delivery retry
```

Compare the two attempts in the witness with the scope of the safety
experiment. When the same reasoning covers both, name both explicitly.

```sh
forma confirm delivery experiment once retry --because "The server keeps the key through both attempts in each history."
forma review delivery
```

Forma compares the versions on both sides of [the shared change](../../spec/evidence.md#one-change-to-several-experiments).
The same filename in two reviews is insufficient. If either experiment
also changed its scope, consider it separately. A refusal leaves both
reviews alone. An interruption during writing can leave one review
saved. A finding about retention still needs its own judgement.

## Retire unneeded runs

During development use `trial` until a result is worth keeping. For
example, a retry that fails only after a receipt expires can explain
a design constraint to a future maintainer. Save the relevant
experiments together under a name that identifies the case. Use
`--keep TEXT` when the contrast itself will matter later.

```sh
forma runs delivery
forma read delivery --finding retention
forma prune delivery
```

The starter's `lost-reply` record stays while the finding cites it,
even after a new run with the same answers. If you later confirm the
finding on another run, the confirmation keeps the previous name and
digest. Identical results need only one copy. A changed history or
coverage can keep both runs even when the verdict agrees.

A disagreement can also leave a compact reference. Suppose a device
that usually adds one moves to a new directory. It adds two in
`external-change`, then one again in two later runs. The source and
driver moved intact. The first repeat leaves the finding about adding
one open for review. The next repeat cannot settle it either.

The team finds that an unwatched setting supplied two during the move.
The finding still describes the case where that setting is one.
Once the team confirms the finding with that explanation, `compared`
keeps the experiment, run name, digest and outcome of the disagreement.
If nothing else needs `external-change`, the next preview can list it
for deletion. The reference reserves its name. To preserve the replies
for a future replay, use `forma keep` before applying a plan.

Look for **Recorded comparison** in `forma read THEORY --finding ID`.
Confirming again replaces that note. When the last reference disappears
a removed name can become available. Check the digest before restoring
a file from Git. Preserve any different file already using the name
and resolve the [two versions](#recover-from-a-refusal) separately.

A run can hold several results. One remaining use keeps the whole file.
The ordinary reading omits runs without a remaining use. After
reverting an experiment, `prune` can list the very result that
explains the decision. For example, if you tried a design that
forgets a key too soon and saved it as `short-lifetime`, read the
failure before removing anything.

```sh
forma read delivery once --run short-lifetime
forma keep delivery short-lifetime --because "Forgetting the key lets the same retry apply a second change."
forma runs delivery
forma prune delivery
```

The contrast comes back into the reading. The experiment still
selects the answer for the restored design. Forma writes the reason
in `contrasts/short-lifetime.json` and leaves the original run untouched.
If you already removed it, restore its exact file from Git first.
Check that any history still worth recovering is in Git.

A new result can supersede an experiment review. For instance, you
confirmed that the model's initial state still fits the scope, then
saved another run using the revised model. If only that new result is
current and its run lists the reviewed one as a predecessor, the old
review can leave with its run. Check each `reviews/` path and its
reason. Keep the run as a contrast if the earlier judgement still
matters. If a recording still uses a review of its observed fields,
Forma keeps the review and names the earlier run in
`read THEORY EXPERIMENT`.

Preview again after keeping a run. Read the names, outcomes and any
reasons. Use the printed command with `--apply PLAN` to remove exactly
those files. A different selection needs a fresh preview.

To inspect a single run use `forma prune THEORY --release NAME`.
This preview writes nothing. It sets aside the contrast reason and
reviews of experiments that no longer exist. Check two details.

- **Experiment removed** can mean the declaration moved to another
  theory, was renamed or disappeared by mistake. Keep the run if the
  review still explains a colleague’s decision.
- **Earlier statement** gives the wording a colleague reviewed under
  the same ID. Forma treats a reused experiment ID as a revision in
  that theory. Use a fresh ID for different work.

Any other use still protects the run. See [retention](../../spec/evidence.md#retention).

After a merge, preview again before applying. A plan can remain valid
when the selected files stay the same. A changed selection stops removal
before the first deletion. Read a new preview.

On success, compare the files under **Removed** with your preview.
Run `forma review THEORY` again. If removal was interrupted,
[check the writer lock](#recover-from-a-refusal) and compare the
remaining files with your preview. Some files may already be gone.
Restore any records you still need together with their run from Git.

## Recover from a refusal

- A questionable history is still a result. Inspect `read THEORY --run NAME`
  before changing a model. If a tool, adapter or report fails, fix the
  failure and retry. A failed batch leaves no partial run.
- Restore damaged sealed records from version control. Preserve the
  original bytes. A finding or review reserves the name of a missing run.
- Keep independently named files after a merge. Use their names with
  `--left-run` and `--right-run` in `compare`. If the same execution
  gave different evidence, investigate and repeat it under a fresh name.
  Inspect affected findings before confirming or revising them.
- If two branches saved the same name, their records can conflict even
  when the results agree. Preserve both versions in Git. Choose one
  intact file at the original path, with its matching contrast record
  if present. Git can merge `contrasts/NAME.json` cleanly even if
  it belongs to the other run. Leave that reason with its run in
  the branch history and remove the unmatched record from the merge.
  Renaming either sealed file breaks the record.
- Check `forma review` for missing citations and for `reviews/ID.json`
  files left with the wrong run. Read the experiment ID, `run` and
  `runDigest` in `--json`. If the chosen run has a different digest,
  leave the incompatible review with its matching run in the branch
  history. Remove just that review from the merge or restore the pair
  together. Check `review` again before confirming a judgement.
- To recover the other case, restore its inputs, repeat it under a
  distinct name and examine the
  new evidence. Give the repeat its own reason if it merits a contrast.
  Use `find --replace` for conclusions you can support
  again and review any confirmations on that branch. Restore today's
  inputs and check `review` again. A repeat is a new observation.
  Leave the gap open if the earlier result cannot be reproduced.
- If another writer holds `.write.lock`, check the recorded process in
  that environment. Wait for a live writer. Remove an abandoned lock
  only after confirming there is no writer. Reread before trying again.
- For an ambiguous short name, use the full path from `areas`. For a
  missing cross-area import, set `--project` to the common boundary and
  keep the selection narrow with `--area`.
- A missing Intent collection leaves a saved link available for review.
  Restore access or examine the old scope before retiring the link.
  See [the connection guide](intent.md).
