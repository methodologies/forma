# Examining a design

Start with a behaviour whose interpretation would change a design decision.
Express it from the perspective of someone who could observe the difference.
Give the examination a name that will still make sense if the answer changes.

A concern about a duplicate charge can outlive several designs for retrying
a payment. Keep that identity stable. Use a new revision to change the
provider’s retention period. Use a separate examination for an independent
argument about reconciling the ledger. Give the two arguments a shared
subject when both concern the same charge.

## Read before modelling

Use `forma read` to see the current examinations. Read the nearest one with
`forma handoff NAME --json`. Inspect the definitions, the material named
as a dependency and the source of each recorded answer. In an agent
session use the supplied `./forma` wrapper and stay within your assignment.

Identify a failure that should be possible if the design lacks a particular
protection. Write down what would discriminate that failure from a permitted
outcome. For payment retries, counting requests cannot tell whether the
customer paid twice. Counting settled charges could. Establish how the
model represents that observation.

An Intent Check can supply the expectation. Read `forma handoff CHECK --json`
using its full ID and inspect the owning record. Compare the claim, conditions
for failure and limits with the model you propose. “Exactly once” can fail
through a second charge or through no charge. A check of an upper bound
covers only one of those losses.

## Describe the model

Record the concern in `question`. Break it into native `questions` that a
tool can answer. Describe the exact operation in `ask` and identify the
source, target and configuration it will use. The authoring rules are in
`checks.md`, *Authoring and revision*.

- In `scope` name the population, units and limits of the search. Compare
  them with the actual constants, command or invariant.
- In `assumptions` state the guarantees the argument needs. “Requests use
  the same order key” and “the provider remembers that key for 20 minutes”
  are separate commitments. Identify who can substantiate each one.
- In `limits` give the nearest cases the operation cannot settle. One
  retry leaves repeated loss open. A bound in whole minutes leaves clock
  skew and events between ticks open.

Declare the subjects that a reader will need to follow. Choose a typed ID
for each. Describe its meaning here, including the distinctions this model
loses. Use `dependsOn` for a specific reliance, `design` for a page in the
design record and `bindings` to locate the native representation. Bind a
term to an operation only when that operation examines the representation
you intend. Inspect every matching line. The same text can occur in a
comment, an unused definition and the expression actually selected.

Use a transition to explain an observable change. Identify the prior state,
action and resulting state. Add the condition that distinguishes it from
another outcome of the same action. The author draws this relationship.
To establish that the model can actually take the step, seek a reachable
path. Keep a missing path explicit. A reader should be able to distinguish
an absent operation from a completed search that found no witness.

## Choose the operation

Match the operation to the inference you need. See [Choosing a tool](engines.md)
for the modelling consequences.

| Intended evidence | Operation | What to inspect |
| --- | --- | --- |
| A reachable violation of an invariant | TLC `check` | The specification and constants in the configuration, the named invariant and the first violating state |
| A structure or history that satisfies a predicate | Alloy `run` | The labelled command, facts, scope, step bounds and the relations required by the predicate |
| A structure or history that refutes an assertion | Alloy `check` | The assertion selected by the command and the part of the instance that falsifies it |
| An exact state search or a reachability witness | Spock `check` | The selected model, checked stage, completion, violations, each named witness and unchecked requirements |
| Discharged proof obligations | Spock `prove` | The obligations, assumptions, failures, unknowns and unchecked requirements |
| An example of an invariant failure during sampling | Quint `simulate` | The selected invariant, initial state, failing sample and trace seed |

Read Alloy’s instance in the direction of the operation. Keep a witness
question beside a check when the facts might exclude the situation. If the
witness search also finds nothing, inspect the scope and facts before using
the negative result.

In an inductive proof the step has to hold for states satisfying the
hypothesis. Some of these states may be unreachable. A failed step can
indicate a weak hypothesis even when the desired property holds. Seek a
path from an initial state before claiming a reachable failure. Account for
all obligations and any unchecked requirements separately.

For a simulation, identify the actual path and the values observed. A
clean sample is inconclusive. For an interrupted search, state the limit
that stopped it. Preserve what the tool actually reported in either case.

## Save and run

Use a dedicated authoring folder. Every file you supply becomes part of
the record and can appear in a JSON handoff and an offline export. Remove
local paths, secrets, private data and unrelated material.

Save with `forma save DIR`. For a revision, unpack the current examination
into a new folder, edit the copy and use `forma save DIR --replace N` with
the revision you read. On a conflict, read the current record and reconcile
the changes before saving. Never replace a revision you have not inspected.

Before execution, read the stored inputs with `forma read NAME --json`.
Run only trusted models within your assignment. `forma examine NAME ID`
runs one question. Omitting the ID runs every question in the current
revision. A successful command can record a counterexample. Read
`result.outcome` and `result.detail`. If Forma refuses a batch it records
none of those answers. A result still visible afterwards can belong to an
earlier run.

## Explain a trace

Follow one identity through `result.steps` from the initial state. Use
`result.native` to recover details a rendering may omit. Identify the first
point where the real design could refuse a step. Establish which mechanism
would refuse it and how a developer could observe that refusal. If the
design permits the whole sequence, state the loss in its own terms.

When histories disagree, align them by effect. A restart after a send can
have the same stored state as a restart before the send. Compare what the
recipient saw. A field called `sent` might count requests on one side and
deliveries on the other. Check identities, initial conditions, bounds,
event order and targets before attributing the difference to a tool.

Keep opposing answers together. A witness in which a reminder fires once
and a counterexample in which it fires twice can be valid observations of
the same model. [Interpreting evidence](interpretation.md) develops this
argument across models and revisions.

## Read it again after a change

Review these dependencies separately.

1. **Formal input.** Inspect `current` and `fromRevision`. A matching run
   can predate the present wording. Compare the original concern, assumptions
   and limits with `forma read NAME --revision N`. A change of build can
   require a fresh execution.
2. **Design.** Inspect each cited subject’s `review` reasons. Read the
   changed page. Save a revision after checking whether the representation
   still agrees. If the argument needs a new property, change it explicitly.
3. **Intent.** Inspect the status and reasons of each link. Check the live
   wording, effective method, active tests and additional records. Renew
   only the connection you have reviewed. Supply the whole reason and
   dependency list again. A missing Check leaves the original claim visible.
   Never choose a replacement by similarity of wording.

A new test tie can change the relevance of an examination without changing
any state. Editing a test body can change what the test establishes without
changing its tie. In either case the person applying the Check needs
implementation evidence.

## Hand on what remains

Read `forma handoff NAME` for the examination and `forma handoff CHECK` for
each relevant Check. Give the reader the inference that the commands
cannot supply.

> The duplicate occurs at minute 15, when the key has expired but the
> client can still retry. Extending retention to 20 minutes prevents that
> failure in the one-retry model. Establish how long the provider actually
> remembers a key and how late a queued retry can arrive. Count settled
> charges at the boundary. The model leaves repeated retries open.

If the project also has a design argument, read its account and box.
Report any contrary result even when the claim is established on another
model. A native examination creates no design standing, ruling or Intent
report. Apply the whole Check independently using Intent’s effective method.
