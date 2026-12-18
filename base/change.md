# Revisit a conclusion after a change

A cache team shortens the lifetime of request keys to one hour.
A client can resume a retry the next morning. The old model still
says that a remembered key prevents a second change. The new policy
breaks the premise that a retry still finds its key.

Before the edit, run `forma impact FILE` with one or more paths.
If you give `--project DIR`, name the paths from DIR. Follow the
affected experiments, findings and Check links. In a Git worktree
`forma impact` follows the current changes since HEAD. Use
`--base REV` for another commit. After the edit run `forma review`
to compare the evidence and meaning with the recorded basis.

## Separate the work

| Edit | First action |
| --- | --- |
| An exchange has a different sender or receiver | Check that the model still describes the same boundary. |
| A Spock source, target or mapping changes | Identify the searches and proofs to repeat. |
| The driver, its implementation or a trace changes | Collect fresh observations of the software. |
| A watched design file or a premise changes | Compare the model’s assumptions with the new design. |
| A Check or its test ties change | Identify the part of the revised commitment each experiment addresses. |
| An experiment receives another result | Compare the decisive evidence with the basis of the finding. |

## One premise can affect several experiments

Start with a disposable copy of the `delivery` starter after saving
`lost-reply` in `forma guide base`. Work from the folder containing
`forma/`. In `forma/delivery/vocabulary.json` change only the
`meaning` of `premise:retention` to “The server can recognise the
request for one hour.” Leave the model alone.

```sh
forma review
forma read delivery once --run lost-reply
```

Look for **Shared change**. Both `once` and `retry` depend on that
premise. Their executions still match, but the model has no clock.
Even a successful repeat would leave a retry the next morning open.

If the change only clarifies the wording and one reason covers both
claims, the owner can confirm them together with
`forma confirm delivery experiment once retry --because TEXT`.
Replace TEXT with the reason. Forma checks that the affected
dependencies have the same versions on both sides. Review findings
and links separately. After an interruption, read `forma review`
before resuming. Leave the new one-hour policy open until you can
account for late retries.

## A fault makes the consequence visible

Restore the original wording. With Spock 0.18.0 available, try `once`
against the starter's deliberately faulty server.

```sh
forma trial delivery once --target forget
```

The server never records the key. At step 4 it has applied the change
twice. This is the failure a late retry could cause. The trial says
nothing about how much time elapsed. It saves no run.

The `forget` target already exists in the model. If you instead
replace `const REMEMBER = true;` in a copy and try `--source`, Forma
refuses because `premise:retention` names that exact term. Review
the connection between the premise and the source before revising it.

## Decide what to carry forward

Once the model can express the retention policy, keep the new
evidence with `forma run delivery --name shorter-retention`.
An identical repeat preserves the original citation. The same verdict with
a different witness, solver version or recorded reply can still reopen
a finding. Read the exact supporting histories and the reopening
condition. Use `find --replace` only once you
have reconsidered the conclusion and its limits. Keep superseded prose
in version control. Renew affected Check links separately.

Check `forma runs delivery` for the role of each run. A result
can support a decision, explain a failed approach or give the
basis of a review. During a trial no record is needed. When saving
a comparison worth keeping even after a replacement, give the
reason with `--keep TEXT`.

A revert can reveal why an earlier failure mattered. Use
`forma prune delivery` to list results without a remaining use.
Read one experiment with `forma read delivery once --run NAME`.
Compare the first changed model line with the premise as recorded.
While the file exists, `forma keep delivery NAME --because TEXT` brings it back
as a contrast. Give the distinction the reader should look for.
The current answer stays the same. The preview can include superseded
experiment reviews. Read each reason. Check the files against your
Git history before using the printed `--apply PLAN` command.
If you keep a run, preview again. Forma refuses an earlier command
whose selection changed. Only apply a plan with permission to remove
the listed files.

Keep an experiment's ID for revisions of the same claim. Give a
different experiment a fresh ID. Reusing an ID can replace the review
of the earlier statement.

Removing an experiment leaves its review and run in place. If the
team has retired the experiment, use `forma prune THEORY --release NAME`
to preview that run alone. Check the listed reviews before applying
the plan. This also sets aside the reason for keeping a contrast.

A review can keep the reason a different result mattered after the
full run leaves the reading. See **Recorded comparison** in
`forma read THEORY --finding ID`. The reference reserves the name
while it remains. Each confirmation carries only the immediately
preceding pins. Keep a contrast before pruning if the next reader
needs the replies.

After merging branches, run `forma review`. An unmatched review can
name a missing run or a different one at the same path. Restore the
matching pair from Git. If the merge chose another run, preserve the
other review with its run in branch history and leave it out of the
merge. Review the chosen evidence on its own terms.

A file hash cannot see a provider changing its retention policy. Record
who controls each external premise, how to check it and the event that
would make it doubtful. If the premise is uncertain, keep the conclusion
conditional and try a design in which the premise fails.

`forma review --strict` reports work against the declared dependencies.
That scope excludes unwritten obligations and unobserved changes. A
clean review leaves the engineering decision with the team.

## Carry a decision across theories

Consider a second project. In `forma guide investigate` the notifier
receives the same pair of requests after a retry and after a snooze.
The `attempts` theory explains why the notifier cannot distinguish
these histories. A second theory, `occurrences`, proposes a receipt
for each scheduled reminder. The earlier observations explain why
the team is considering that protocol.

Keep both bodies of evidence. Cite the earlier finding with
`--from forma/attempts#same-requests` when recording the new one.
Adding the due time of each occurrence can separate a retry from
a snooze in these two histories. That changes the motivation for
the proposal while leaving the protocol checks intact.
Follow `impact` from the sender to both findings. Review the earlier
claim first. Save a revised argument if the cited conclusion changed.
