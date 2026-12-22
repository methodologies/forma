# Using a theory during a change

Use this guide when you are about to edit software that already has a
[theory](SPEC.md#a-theory), or when someone hands you its conclusion. It
leads from the change to the conclusions it puts in doubt.

A theory is a folder that investigates one concern. Its **models** describe
the states and the steps of the software. Its **experiments** test statements
on them, and a **finding** is a conclusion somebody drew. The model checker
Spock did the searching. It visits every state a model can reach and returns a
history that makes the property false, if there is one. If Forma is new to
you, `forma guide first` shows each of these at work.

This page is enough to check an edit, your own or somebody else's, without
writing anything. `forma guide change` is for whoever then has to decide
about the conclusions.

[Find what is at risk](#find-what-is-at-risk) ·
[Read the argument](#read-the-argument) ·
[Choose the next observation](#choose-the-next-observation) ·
[Report or maintain](#report-or-maintain) ·
[Example](#example-of-one-added-field)

## Find what is at risk

Start at the project root, with whatever you have.

| You have | Start with |
| --- | --- |
| A file you plan to change | `forma impact FILE` lists the experiments, findings, component entries and Checks that depend on it. |
| Edits in a Git worktree | `forma impact` covers the changes since HEAD. `--base REV` starts from another commit. |
| A finding someone cited | `forma read THEORY --finding ID` gives the conclusion and what would reopen it. |
| A component | `forma component ID` lists what it does, what must be true of it and what it takes for granted. |
| A property | `forma property COMPONENT/ID` shows the exact text that was checked and the findings for and against it. |
| An assumption | `forma assumption COMPONENT/ID` shows what would make it false and who depends on it. |
| An interaction between two participants | `forma system ID` leads to its models and observations. |
| A Check, which is a statement in Intent that an observation can refute | `forma handoff CHECK` gathers the evidence linked to it. `--intent-root PATH` selects a collection. |

If you know only the product area, browse `forma view --tree`.

**Look at the assumptions first.** A model builds its assumptions in, so no
search of it can report that one has become false. A comparison with your
change can. `forma assumptions` lists them with the event that would end
each one. Compare your change with those events.

**Give the whole change at once.** Name every path, and leave out `--area`,
because a theory elsewhere in the project can depend on them. In
`forma impact --json`, `affected[].checks` holds the Checks reached through
experiments. `links` holds only those reached directly, so an empty `links`
proves nothing.

**An empty list has limits.** `impact` follows declared connections. Read
`issues`, `unresolved` and `unused` before you trust it, then look for
callers in the code. No declaration names a new file that sends the same
request, so `impact` cannot list it.

**Intent can describe the file itself.** No list in Forma has these records,
because they are no evidence. `forma intent fetch FILE` prints them, and one
of them can give the reason for the very line you are about to change.

`review` answers another question. It compares today's files with the
recorded ones, so it stays quiet until something has been edited.

For a review that must leave the disk untouched, set `FORMA_INDEX=off`.
A separate `forma intent` command can still refresh Intent's own index.

## Read the argument

1. Open the finding. Under **Cited results**, follow the printed command
   for the experiment that bears on your change. It names the exact run.
2. Under **Checked**, compare the exact property with the statement in
   words. Read the lines that say where the search stopped. A recording has
   no such section. Look at the fields it holds, and at how many states of
   the model fit one step of it. If several fit, the recording cannot tell
   them apart.
3. Read what the experiment assumed, and when each assumption fails.
4. Separate what the program reported from what the model supplied. A match
   means that the model can explain the recording. Other explanations may
   fit too.

```sh
forma read THEORY EXPERIMENT --run NAME
```

`forma read THEORY --model ID` shows what a model stands for and who else
uses it. `forma map THEORY` follows the wider argument. When two theories
use one word, compare its meanings with `forma subject TYPE:ID`.

## Choose the next observation

Pick the row that matches the edit. Each names the first observation that can
show whether the conclusion still applies.

| What changed | Next |
| --- | --- |
| **The sender** | Look at what is really sent, before a recorder renames or converts it. A recorder is a script that runs the program and writes one line for each event. If two experiments have one, compare a fresh pair with `forma observe THEORY EXPERIMENT OTHER --allow-exec`. Both can differ from their saved files and still agree with each other. |
| **The receiver** | Send the saved requests to today's program with `forma replay THEORY EXPERIMENT --run NAME --allow-exec`. For new sequences use `forma trial THEORY EXPERIMENT --allow-exec`. |
| **The model** | Read the first source difference and the property that ran. If the theory compares this model with a simpler one, check that comparison too. |
| **An assumption** | Decide which conclusions still hold without it. Try the fault that takes it away, which is the same design without one protection. |
| **The commitment** | Compare the saved and the current Check, with its conditions and tests. Decide which experiments still address it. |

Recorders and drivers run project code with your permissions. Read them
first. Use `--allow-exec` only with permission and isolated data. Without
that permission, report the observation you would need. Running a trace
experiment again only reads its saved file.

## Report or maintain

**For a review**, give the finding, the theory, the experiment, the run and
the decisive step. Say which assumption changed and what would settle the
remaining doubt. `forma review --strict` exits with 1 on outstanding work
or when no theory was found. A clean review covers declared dependencies
only.

**With authority to maintain the theory**, change the declarations, then
work outwards.

1. Try the variation with `forma trial`.
2. Collect the observations it needs and save the results that explain the
   decision with `forma run THEORY EXPERIMENT --name NAME`.
3. Review each finding and each Check link by itself. Confirm one only when
   its reasoning survives. Otherwise revise it.
4. Run `forma review` and `forma gaps` again.

If a rejected design explains the decision, keep its run with
`forma keep THEORY NAME --because TEXT`. `forma prune THEORY` previews
files that nothing uses. Apply a plan only with permission to remove them,
after checking that Git holds the history you need.

`forma guide change` works through a change. `forma guide operating` covers
a new theory. `forma guide words` explains the output, and
`forma help COMMAND` gives the options of one command.

## Example of one added field

A scheduler starts to send one more field with each reminder. An earlier
decision had ruled out a filter that would drop a retry and keep a snooze,
because the receiver could not tell them apart.

`forma impact` on the scheduler reaches that finding. Its reopening
condition names a new field in the request. The recordings behind it were
made without the field, so rereading them settles nothing. A fresh pair
does. If the field repeats the time of the attempt, the two requests still
agree and the finding stands. If it carries the time the reminder was due,
they differ, and the filter is worth another look.

The pair shows that the two cases can differ. A filter needs them to differ
every time. A reminder that is completed and set again for the same time sends
the old time once more, in a message somebody has to see. `forma guide observe` leads
to such a third case, and `forma guide investigate` to the reasoning behind
it.

No model of the theory contains the new field, so a new search gives the same
answers whichever time it carries. Only the recordings can tell the two apart.
