# Running sessions

Assign work at the point where the argument needs another observation or
another judgement. Name the output and what would make it useful. Keep
responsibility for resolving disagreements with the developer.

## Choose the work

For a named examination, read `forma handoff NAME`. Give a reader the
revision, question IDs and the distinction you need explained. Give a
modeller the behaviour at stake, the available sources and the alternative
that would change a decision. Specify whether the agent may prepare files,
save a revision, change a link or run a particular operation. Each is a
separate action. A useful first reading often needs no executable at all.

When Intent supplies a requirement, include its full Check ID. Identify
the record that gives the expectation and any further decisions the model
relies on. Use `forma handoff CHECK` to compare how the different
examinations bear on it. Have a reader investigate opposing results even
if one of them is a proof. The disagreement can be about the design
boundary or the claim itself.

For a design argument, begin with the brief and the developer’s intake.
Assign work from `forma missing`. Use `forma account` to understand the
implications of an item. An existing examination can identify a loss worth
pursuing. The design argument needs its own models, controls and decisions.

## A session

Give each agent a fresh folder outside the project and Forma. Provide
a `./forma` wrapper selecting the project with `--project`, the
[session instructions](session.md) and a scope. For an examination, copy
`spec/checks.md` and `base/` into that folder. A design packet supplies
the relevant contracts and guidance. Make the pinned parsers available
before a session submits an answer containing native design text.

Treat the wrapper as a convenience. Enforce filesystem and process access
separately where necessary. Agents need access to material within their
assignment. Native inputs and outputs can appear in the saved record and
offline exports. Review them before sharing.

Give every session a distinct name. Forma recognises an answering session
by the provider, model and session it declares. A session that has answered
cannot decide. Its answers cease to count if it has also made a decision,
even when the records meet later from separate copies. Use a separate
session for anyone acting in the [developer’s role](developer.md).
The contracts describe the limits in `decisions.md`, *Who decides*, and
`door.md`, *Sessions*.

## A scope for a design item

Specify the item or set of items, the parts the agent may work on and when
to stop. Include explicit permission for any use of `forma run`. Obtaining
an Explain packet can replay the model. Include that authority separately
and ask the agent to inspect the JSON response for replay differences and
failures.

Give each item its own answer where the contract requires it. Allow an
agent to correct a refusal within the agreed allowance. Several passages
can be covered by one Restate answer. Use the kind of work and its files
to decide what belongs together.

## One writer for a model

A Model answer supplies the complete model. Two agents starting from the
same copy can each undo the other’s changes. Assign a model or its repair
to one session. Start slot work once the model is ready. Split independent
slots by part and by path. A writer lock serialises submissions. It
cannot reconcile competing interpretations of the same action.

Apply the same reasoning to a named examination. One agent can propose
a revision while another independently reads the existing result. If two
people propose changes, agree how to combine them before saving the next
revision. Recheck the stored inputs before execution.

## Organising the design argument

Use the current items and their prerequisites to decide what is ready.
A first round of work on a brief usually follows this sequence.

1. The developer supplies the brief and intake, including the allowance.
   One session restates the whole brief so shared events and surfaces
   have consistent names.
2. The developer reviews the part list, then the units in each part.
   Record the choices and carry only premises the developer can support.
3. Have one session write the first TLC or Alloy model covering all parts.
   Forma derives each lifecycle model from the part’s confirmed lifecycles.
4. Divide schedules and misbehaviour witnesses among agents. Assign a
   claim encoding on each model covering the claim. Include the part’s
   lifecycle model where applicable. Follow a property with its witness
   and fault. An explicit reason that the engine cannot express a claim
   calls for a different response.
5. Run the questions that are ready. Check what was skipped. The design
   runs test conformance before relying on a model’s claims.
6. Give each surprise to an independent explainer. A session that authored
   the model cannot explain its surprises. For a lifecycle model consider
   the authors of the part’s confirmed lifecycle pages.
7. Let the developer review related surprises together. Every surprise
   the ruling covers needs an accepted explanation and its required
   reductions must have run.
8. Assign each repair to the right files. Review changed units and ask the
   developer to locate each mechanism a real finding’s repair introduced
   in the brief or record it as new. Refill the outstanding slots and
   rerun what changed.
9. Check for further surprises and unresolved items. Review bounds and
   premises with the developer. Compare the account and box with the brief
   and any relevant examinations.

After each session, read its report. Verify the recorded changes through
the commands. Investigate any `change:PATH` item before relying on what
depends on it. Follow the recovery rule for that file kind in `door.md`,
*`change:<path>`*. Commit complete project records together where the project uses
Git. Reconcile conflicting generated records through their owning commands.
Never splice two versions of a decision, receipt or evidence file by hand.

## While a surprise is open

An open surprise protects the files that gave rise to it. The freeze
includes the model files, or the relevant lifecycle pages, and for a claim
question all its slots on that model, including a proposed new slot. Even a
byte-identical submission of a frozen file can be refused. Removing or
refiling something the surprise rests on can also be refused. Read
`models.md`, *The freeze*, before assigning a repair.

Continue work on independent items outside the freeze. A model repair
that changes the model files must wait for other open surprises on that
model. Arrange the explanations and rulings before starting that repair.

## What to expect

Estimate work from the number of models covering each claim and journey.
Each usable property needs controls. Each applicable model must also meet
its own conformance requirements. A mismatch there can reveal an error
in a schedule or a misunderstanding of the design before a single claim
question runs.

An answer can cost allowance even when it is refused. A change to a
model file can invalidate every run that read it. Inspect the outstanding
work and allow for repairs. The allowance and spending displayed on one
machine do not describe what another machine has spent.

## Between runs

Keep a consistent build while developing a design argument. A change of
version can require a fresh design run. A run due solely to versions spends
no allowance but can take substantial time. Native operations have their
own limits and run only when requested.

Retain `work/` on the machine doing the work. It holds spending, refusal
reasons and the sessions seen here. Deleting it loses that history and
does not improve the evidence. Keep it and local run output out of the
tracked record.

If a run reaches its time limit alongside other work, check the outcome of
its isolated retry where applicable. A second timeout leaves a real choice
between more time, a smaller representation that preserves the necessary
interactions and an unanswered question.
