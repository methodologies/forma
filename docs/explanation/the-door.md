# The door

An agent can propose a model. The developer needs to know which version
entered the design, who supplied it and whether a later edit changed what
the checker examined. Forma uses a protocol called **the door** to admit
work to the [design argument](../how-to/build-a-design-argument.md).

An [independent examination](../reference/native-questions.md) has its own
record and revisions. Use `forma save` to record the inputs and
`forma examine` to run the tools. The door governs the design work listed
by `forma missing`.

## Getting and answering a design item

An item names a piece of work, the reason it is due and who can supply it.
Choose an [item an agent can answer](../reference/items.md). Give the
agent a separate working folder and an assignment with explicit limits.

1. `forma give ITEM DIR --json` writes a packet containing available
   project inputs for that item, relevant contracts, Base and `item.json`.
   The last file identifies the item and the refusals kept for it here.
2. The agent writes an answer in a different folder. A packet reserves
   no work. A decision, a run or another accepted answer can change what
   the project needs.
3. `forma answer ITEM DIR --provider NAME --model NAME --session ID`
   checks the submission against the project as it stands now. On
   acceptance Forma records the answer files and their receipts. On
   refusal it reports failures from the checks it reached. A folder or
   session problem can stop the checks before Forma reads the proposed
   model.

Review the [packet contents](../../spec/door.md#project-inputs) before
sharing them. A Restate packet can include regular files the brief reader
ignores. It can also omit a linked file the reader followed. Provide
the needed text as regular files in the brief. Copied text and refusal
reasons can identify a session.

An Explain packet can require
[replay](../../spec/door.md#explain-inputs-and-replay). Authorise that
execution first. Inspect `differ` for changed generated inputs and
`cannot` for problems recovering output. A successful packet can
contain only some of the requested runs.

## Why a hand edit counts for nothing

A [receipt](../../spec/door.md#receipts) binds the accepted file's bytes
to the work that supplied them. For a slot it also records the entries
on which the work depends. If a design page, model file or slot has no
matching receipt, the account treats the file as absent and reports
`change:<path>`. [Restore the recorded file or submit a replacement](../how-to/recover-from-a-change-item.md).

Receipts detect accidental edits. A writer with direct access can supply
matching bytes and a fabricated receipt. Enforce the
[write boundary](../../spec/door.md#door) in the environment. Give agents
access to the assigned Forma operations while barring direct writes to
Forma and the project. The wrapper selects a project. It cannot enforce
permissions.

The developer owns `design/brief/`. You can authorise an agent to write
there directly. In a [standard working session](../how-to/run-agents.md),
keep drafts in the agent's folder and place the reviewed material in the
brief yourself.

## Sessions

A [session](../../spec/door.md#sessions) is the declared combination of
provider, model and session ID. Forma compares the three values. It
cannot authenticate the person or agent behind them.

A deciding session cannot submit a design answer. A session named as
a submitter or author in a valid receipt cannot decide. Every counted
submission also registers the session in this copy, including a refusal.
That local record matters when a session has no accepted work. Another
copy knows only the declarations it has received.

The agent explaining a surprise must be independent of the model's
authors. On a lifecycle model those authors include the sessions that
supplied its part's confirmed lifecycle pages. The
[developer](decisions.md) judges the explanation and records the ruling.

## The allowance

At intake you set limits for answers, runs, time and, for TLC and Alloy,
memory. Each copy tracks its own [spending](../../spec/door.md#spent).
A counted answer costs one even if refused. Argument errors, a path that
is no folder, a clock block and exhausted allowance can all cause refusal
before the answer counts. An existing folder with forbidden contents can
cost an answer.

A chargeable design run spends one when it starts. A packet, including
Explain replay, spends nothing. A run due solely to a version change also
spends nothing while its inputs and pins match. The time and memory
limits still apply. Check `forma missing` for the local `allow` item
and the [limits](../reference/settings.md) that matter to the work.

## The freeze

An open surprise preserves the material the developer has to judge.
The [freeze](../../spec/models.md#freeze) covers the model's files and
bounds. On a lifecycle model it covers the confirmed lifecycle pages
recorded when the surprise opened. A surprise about a claim also holds
its accepted slots on that model.

Until the ruling, Forma refuses answers that supply or remove held
files, even with identical bytes. It also blocks new engine files on
the model and new slots for the affected claim there. Other pages
can still change through an answer, subject to the rules against
removing or re-filing anything the surprise rests on. For a frozen
lifecycle model, confirmations and declines of those lifecycles and
picks that supply their cells must wait.

Read the [ruling guide](../how-to/rule-on-a-surprise.md) before proposing
a repair. A sound repair depends on distinguishing a fault in the design
from a mistake in its representation.
