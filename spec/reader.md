# Explorer

A reading uses the [map](map.md) and the [evidence](evidence.md) of
one generation. The [service and export](project.md#explore) provide
the same meanings. Give local and offline readings distinct labels.
A snapshot can report what needed review at capture time. It cannot
check today's files.

## Find the argument

On a visit without a selection, open **System** when the project declares any
[participants](system.md). Otherwise open **Theories**. A saved address
takes precedence. Allow entry through a part of the software, a theory,
a subject, a file, an Intent Check or work requiring attention.

```text
System ─── participant ─── interaction ─── other endpoint
                │               │
                └─ theories ────┘
                      │
Theories ─ branch ─ theory Map ── experiments ◀── Check link ── Intent
                      │                │
                    finding ────▶ answer in a named run
                      │                ├── model and scope as run
               reopen condition        ├── recorded observations
                                       └── driver requests and replies
```

A Check link selects experiments. A finding cites particular answers.
A file leads to the experiments, findings and Check links affected
by a change, through the same dependencies as
`forma impact`. Identify the editable locations that name that input,
including the fields of a shared premise. Keep the owner path with a
repeated name. A finding opens within **Map**. Allow direct visits
to experiments, models, Intent connections, comparison and review.
A missing selection has an explanation and a route back. Never
substitute a different theory
or answer when a saved address no longer resolves.

In project and theory review, show [gaps in the argument](map.md#gaps-in-the-argument)
after outstanding work. Group gaps with the same explanation. Each
entry leads to its model, experiment or Check link in the owning
theory. A gap can be intentional and leaves the work count unchanged.

Show the project's words first. Keep the relevant qualification with
each claim. A model's source and the source that ran can differ. Let
the reader inspect both. A binding must locate the named term in the
right file. From a subject, prefer a bound source. Without a binding,
follow a model that explicitly lists the subject in `uses`. Let the
reader visit each such model. Only a binding can locate a subject on a line.
Avoid pairing a subject with an unrelated model. If a saved address
names a model and a subject whose connection has gone, explain the
missing connection and keep the subject reachable.

A declared transition describes an author's account.
Identify recorded transitions separately.

For a linked Check keep the owning record, surrounding section, test
ties and method with the claim. Show the saved wording if Intent is
unavailable. When the context changes, allow the reader to compare it
with the basis of the link. The record and test paths lead to the
[files](map.md#from-a-changed-file) they identify in the project.

## Follow a part of the system

At entry, show the declared components and their children. Offer
actors, external systems and interactions only when present. Within
an account, lead with the behaviours of the selected component.
For a structural entry lead with its children. Distinguish duplicate
names with their IDs. A direction identifies the sender and recipient
of a declared interaction. Listing order implies no event order.

A selected part leads to the theories associated with it, its direct
interactions and any files or Intent records in its declaration. Show
a finding here only if a cited experiment connects it to that part.
Prefer a named program, then a model referring to that part. Include
contained components and the interactions of these participants.
Show which connection brought the reader here. A theory with no
such finding still has a route to its map. A participant without
a theory remains visible with the limits of its declaration.

Use the current declarations for navigation. On a cited answer,
use the program and the role of the model recorded in the run.
A changed name can put an experiment into review. It must never
rewrite the account of what ran.

## From a response to a decision

Give the [component](accounts.md) a short responsibility and lead with
the response titles. When a sole component gives the system its name
and has children, keep the children on the first screen. Offer that
component’s behaviours and claims alongside them.

```text
Component ──▶ Behaviour ────▶ States and transitions
   │              │
   │              ├─────────▶ Related finding ────────────┐
   │              │                                       │
   └────────────▶ Claim ────▶ Supports or challenges ────▶ Finding
                  │                                       │
                  └─────────▶ Current experiments         └─▶ Cited answer
```

On an interaction or another participant, **Related behaviours** leads
back to the component responsible for the response. Name the owner
beside the response. On a component with its own behaviours, put
these other responses after the local ones on the same page.
Hide the section when it has no entries.

A reader who knows a claim can open it directly. Keep its behaviour
in reach. Label the author’s basis for making the claim, such as
**Hypothesis**. An experiment can exist before anyone judges its
bearing on the claim. A finding can stand without a claim.

```text
Behaviour alone     → description, optional steps, any related findings
Unexamined claim    → statement, authority, scope, associated behaviours
Theory attached     → named investigation, relevant experiments if present
Finding attached    → author's direction and cited evidence
Evidence changed    → review state beside the direction, original citation
Selection lost      → unavailable entry and a route back
```

Show the steps of one state at a time. Group the outcomes of the same
action and name the condition for each. Keep loops, incoming paths and
states without a declared next step. These are the author's transitions.
Following them executes nothing. Keep the selected state in the address.
Do not treat an absent step as a claim that a program has terminated.

A current Intent reference can lead to the linked Check. Keep a changed
reference visible with both wordings and a missing one with its last
reviewed wording, when available. Keep this context distinct from the
judgement about a particular result.

## Filter the reading

Use the [project view](map.md#the-project-view) for Theories, Checks,
Subjects, Files and Review. Put the view names, path and next branches
above the list. Give each branch level its own row. Show a count of
distinct theories beside a branch. At a leaf keep its siblings in reach.
Offer routes back from a theory to the branches that contain it.

A branch or theory selection follows readers between these five pages.
**System** has its own hierarchy. Where the directory offers several theories,
a short label narrows the list. The title opens the theory map.
Count each page's groups within the selection. Keep the group names
available at narrow widths. Limit long directories to twelve items
at a time. Retain the position in the address. A shared entry can
still lead to all its connections inside the project. Clearing filters
stays within its root.

In **Files**, lead from a declaration to the model, subject or
experiment that names the input. When an input has no linked work,
show the declaration directly. Keep the counts of experiments,
findings and links separate from the number of declarations.

Keep **Search** in the header. It covers the project, including
branches outside the current selection. A matching file can also
lead to its experiments, findings and linked Checks. Name the kind
of each result and open the matching item directly.

Use short theory labels in lists. Retain the canonical address for
navigation and commands. Inside a theory use groups appropriate to the work,
such as model roles and kinds of experiment. Retain the selected
filters in the address so a reader can return to the same list.
If a branch, group or theory disappears, identify the lost selection
and offer **Reset**. A saved theory and branch can both still exist
after a regrouping that separates them. Explain the mismatch. Let the
reader keep the theory on the same project page without the old branch.
An unavailable selection has no item count or review verdict.
Keep a directly addressed file, subject or Check readable when only
its former branch has gone. Never silently widen the list.

## Resolve the evidence

```text
open a finding ──▶ reason and reopen condition
       │
       └── choose a citation
                ├── missing run or digest mismatch ──▶ explain the loss
                └── exact match ──▶ open the cited answer
                                          └── close ──▶ return to citation

open an experiment without a run
       ├── no result ──────────▶ statement and scope
       ├── several candidates ─▶ choose by name
       └── one result ─────────▶ selected or previous answer
                                             │
                        changed meaning ─────┤──▶ show the two readings
                        stale inputs ────────┘──▶ give the reason to rerun
```

Keep a reopened finding readable beside its reasons. Display the
experiment's review status separately from the outcome and the
author's expectation at recording. A changed model description can
have a reviewed interpretation while the original answer is still
selected. Give the two descriptions for the selected or previous
answer when the [map supplies them](map.md). Do not attribute
that difference to another run.

## Inspect the observation

Lead with what the observer measured. Name the fields only the model
supplied. A reader may ask to see those values as one possible explanation.
Keep them out of a comparison of observations. Unobserved fields,
unknown proof obligations, missing actions, a loop and the
boundary of the executed test can all change the decision. Put these
beside the result. A recorded fault can meet the author's expectation.

Compare recorded actions, arguments and observed state, ignoring
object member order and preserving exact integers. A shorter side
ends at its last step. Allow independent positioning and explicit
alignment by ordinal step. Matching ordinals alone have no semantic
meaning. A shared result must be recognisable as one run.

For two drive tests, apply the [same choice of episodes](map.md) as
`forma compare`. Compare the complete requests, including reset,
separately from the visible actions and returned state. Retain an
explicit choice of paths even when another pair would agree. Mark
the original failure and subsequent reduction attempts. Keep a
shortened failure report separate from the selected episode.

Show a loop's closing action and destination separately. Two paths
can have identical displayed steps and differ in requests, loops
or experiment outcomes. Identify each such difference beside the
comparison. A match over selected steps alone cannot establish
that both experiments made the same prediction.

Show only the [retained runs](evidence.md#retention). An explicit
comparison from a particular answer keeps that run. For an experiment
or a comparison side without an explicit name, apply the same
[selection](evidence.md#selection) as the CLI. The Library supplies
the candidate names in `runChoices`. When several answers remain,
offer their names and wait for the reader to choose. Keep both
names in a link to a comparison.

## Return

Give the system part, theory, view, item, run, history and step a
shareable fragment. Preserve `view=project` for **Theories** and
`view=findings` for the findings in a theory's **Map**.
Identify the selected history with `path` and the position with `step`.
Keep both sides of a comparison, including positions and alignment.
Moving a step must not fill browser history. Following another item
makes a new visit. Back returns to the origin, including the selected
step and reading position. Reopening the address in an authorised
reading takes the reader to the same evidence. Share only the reading
fragment. In a live session, replace the fragment in the tab that
already opened the launch URL. Never put a launch credential in a
reading link. A live tab without session storage can use its credential
for the life of the page. On reload require the launch URL again.

A keyboard reader can open, inspect and leave a related reading.
Keep a return to the originating passage when reading supporting
material. Let the relationship survive reflow and enlarged type.
On reload or a new generation, restore the explicit run, history and
step when they still exist at that address. A change of grouping
alone leaves those selections intact. A move to a different theory
address requires a new selection. Live project lists follow new
generations automatically. A reader looking at a system part, a
theory, a Check, a subject or a file chooses when to load the new
reading.

```text
live list    ── change ──▶ refresh list and resolve saved filters
open detail  ── change ──▶ hold the earlier reading
                                ├── earlier detail lost ──▶ offer refresh
                                └── load new reading ──▶ same address
                                                         ├─ present ─▶ restore
                                                         └─ gone ────▶ explain
offline copy ────────────▶ captured reading only
```
