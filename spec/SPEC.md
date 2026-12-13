# Forma

Forma connects the meaning of a software design to evidence from formal
tools. An **examination** records a design concern, the models that
represent it and the operations a checker, simulator or prover performs.
Each result remains readable with its inputs, assumptions and limits.

A [project](project.md#tree) can hold any number of independent
[examinations](#examinations). Their current definitions form a shared
description of the system. A project can also contain a
[design argument](#the-record), in which confirmed behaviour, controls and
decisions determine the standing of individual claims. Either kind of work
can begin on its own.

An optional [Intent](#intent) integration relates formal evidence to
expectations written in prose. An examination remains available when its
connection to a requirement needs review.

## Responsibility

| Participant | Responsibility |
| --- | --- |
| Owner | Determines the behaviour required of the software and the risks worth accepting. |
| Developer | Acts for the owner, confirms the interpretation of a brief and makes design decisions. A person or an authorised agent may hold this role. |
| Author | Describes the design concern, the model and the correspondence between them. Identifies the operations, premises and limits. |
| Agent answering a design item | Supplies the restatement, model, slot, explanation or repair an item requires. |
| Formal tool | Executes an operation on precisely specified inputs and reports the outcome in its own terms. |
| Forma | Checks record structure and dependencies, runs the selected tools, retains evidence and computes the readings shared by the CLI and Explorer. |

The author and the reader judge whether a representation captures what
matters. Forma records explicit dependencies and checks their references.
It cannot infer an undeclared dependency or decide whether a property
expresses the intended behaviour.

## Examinations

An examination has a stable name within its project. It may begin with
a statement in prose, a prepared specification or a model with several
native questions. Each question identifies one operation and target,
describes the scope, names the assumptions and states what remains open.

### Identity and revision

`forma init` starts a named concern. `forma save` records an
[authoring folder](checks.md#attachment) containing the manifest and
native sources. The first revision is 1. A changed save under the same
name must identify the current revision. An identical save adds no
revision. A previous revision retains the concern, definitions, native
files and runs recorded there, including questions later removed.
`forma unpack` recovers the editable inputs.

`forma examine` runs one question or every question on the current
revision. Each successful request records the complete set of answers
for that request. A refusal preserves the previous record. A counterexample
is a successful result of a search. Only trusted models should be run.

A saved answer identifies its operation, inputs, Forma build, tool version
and originating revision. Further executions preserve earlier runs.
Reading and exporting saved evidence require no formal tool.

### Subjects and the system

An author may give an entity, state, action, claim, premise or model a
[subject ID](checks.md#subjects). Each definition describes its meaning
within one examination. A binding locates a term in the source and can
name the operations that use the file. A definition can cite a design
page and declare dependencies on other subjects in the examination.

The project reading groups current definitions by exact typed ID.
It exposes each interpretation, differences in wording, direct dependencies
in both directions and the operations associated through bindings.
Definitions with no operation remain visible. Sharing an ID never
transfers a result. The same words under different IDs remain separate.

A declared transition gives a state, an action, a successor state and
an optional condition. It describes the author’s account of the design.
A recorded trace supplies evidence of one execution. A relational instance
can describe a structure with no temporal order. A proof addresses the
obligations of the encoded model. The reader can return to the sources of
each representation.

### Interpreting evidence

Three judgements have different grounds.

1. **Currency.** Match the question ID, executable inputs and Forma build.
   A revision with changed prose can use an earlier answer with its
   provenance visible. Changed inputs without a matching run leave the
   question unrun. An answer from a different build remains readable and
   needs fresh execution.
2. **Relevance.** Check the representation against the live design and
   any linked requirements. A changed or missing design page calls for
   review of the citation. A reader must also consider assumptions the
   author left implicit.
3. **Sufficiency.** Interpret the actual operation, scope and outcome.
   A clean simulation can miss a violation. A proof can hold in a model
   that excludes a necessary behaviour. Retain competing findings and
   unresolved work in the handoff. No combined verdict follows from the
   number of favourable results.

The [native operations](checks.md#tools) are TLC invariant checking,
Alloy instance search and assertion checking, Spock exact search and
proof with Z3, and Quint simulation. Each adapter checks the operation
and subject and preserves the relevant native evidence. The outcomes
are `witness`, `no-witness`, `counterexample`, `no-counterexample`,
`proved` and `inconclusive`. A failed induction step alone establishes
no path from an initial state.

A [reading](checks.md#reading) can select the project, a subject, an
examination or a revision. A handoff adds the remaining actions and the
limit on what the result establishes. A native answer creates no design
standing, surprise, ruling or implementation report.

### Intent

Intent owns the prose of a Check, its methods, active tests and reports
about applying it to software. Forma includes the Intent command.
Creating or selecting an examination never initialises Intent.

A [link](checks.md#intent) states how one examination bears on one Check.
Several Checks can inform one model and several examinations can bear on
a Check. Read in either direction. Preserve the original Check ID,
claim, reason, examination revision and declared dependencies.

A change to the examination revision, the relevant Intent wording,
the enclosing section, the declared or effective method, the active
test ties or the meaning of a relied-on record can require link review.
Renew each connection separately after review. A missing Check or an
unavailable Intent project leaves the formal work readable. Unlinking
preserves the examination and its history. Applying the Check to the
implementation requires its own evidence.

## The record

A **design argument** begins with a brief. It relates an agreed description
of the design to generated questions, runs, controls and developer
decisions. Only this argument gives a claim [standing](#the-account).
The following records are independent of the examination history.

| Record | Contents and authority |
| --- | --- |
| Brief in `design/brief/` | The developer’s documents and supplied sources with their provenance. An agent may draft material for the developer to review. |
| Restatement in `design/` | The part list, tables and individual pages. Forma checks and accepts Restate answers and records permitted redirects. |
| Models in `models/` | The model description, engine files, slots and explanations supplied through answers. Lifecycle models use the confirmed lifecycle pages. |
| Design evidence | Forma records the result, limits and basis for each generated question beside the work it examines. Each open surprise has a separate file. |
| Receipts | Forma records accepted file hashes, the time, the responsible session or decision and any relevant pins or repair details. |
| Decisions | The developer uses `forma decide`. Each decision has its own file in a `decisions/` folder beside the subject or its owner. |

Forma computes the account from the record. `runs/` holds local inputs and
engine output. `work/` holds local spending, refusals and other working
state. These folders stay outside the tracked design record. Removing
them can lose useful history and replay material. Local spending and
refusal information appear beside the account.

## The restatement

The agent proposes [parts](design.md#filing) and the developer confirms
them. Each part describes its interactions in the [page forms](forms.md).
The forms distinguish the following contributions.

| Entry | Meaning |
| --- | --- |
| Action | One indivisible step by an actor, including its cases. |
| Lifecycle | The phases of an entity, initial and end phases, moves, refusals and choices for the relevant actions. |
| Journey | A sequence that should happen or must be refused. It names its start where needed, its steps and an expected end or refusal point. |
| Claim | The behaviour required to protect a stated stake, its kind and the premises it relies on. A liveness claim identifies its fairness premise. |
| Premise | An assumption, its class, why the argument leaves it open, its provider and an observation that would falsify it. |
| Boundary row | A participant, store, clock, queue or entity and its relationship to the design. External behaviour and storage guarantees use the prescribed forms. |
| Surface | Events, stores and outside parties a part shares with others. |
| Choice | Two journeys that distinguish interpretations left open by the brief, with a recommendation for the developer. |
| Omission | A passage deliberately left out of the restatement and the reason. |

[Coverage](design.md#coverage) requires each brief passage to have a
citation or an omission. Material supported only by supplied outside
sources counts as an addition. Review additions independently. A claim’s
parts come from its `Parts` field. A journey’s parts come from its actions.
A span connects parts through their surfaces. Shared interactions require
joint evidence under the [span rule](account.md#journey-rules) or an
explicit decision to carry the gap.

The [lifecycle analysis](lifecycle-tool.md) checks the tables and follows
journeys through them. It can expose contradictory cells, uncovered
actions and unreachable phases. It can offer a shortest journey to a phase
no confirmed journey reaches. [Generated journeys](design.md#code-journeys)
also arise from picks and retained traces. Their authority comes from
the corresponding records. An agent cannot rewrite them as authored pages.

## Models and slots

Start with a single TLC or Alloy model covering every part. A smaller
model must meet the [splitting rule](models.md#one-model-first).
Each model supplies native definitions, an action table, a state projection
and bounds. Forma checks the operators, parameters and phase expressions
and composes the [design operations](engines.md#composition).

[Slots](models.md#slots) give agents separate files for the work that
makes each question precise. Each slot has a defined owner and form.

| Slot | Contribution |
| --- | --- |
| Encoding | A native property for a claim, or a reason the engine cannot express it. Only a property gives rise to a base question. |
| Claim witness | A target showing that the relevant situation can arise. |
| Fault | A change to one action or a lifecycle overlay that removes a named protection. The claim’s own property must detect the defect. |
| Misbehaviour witness | A target showing the effect of an external failure that remains possible. |
| Schedule | The arguments, cases, entities and required end conditions for a confirmed journey on TLC or Alloy. |

A [lifecycle model](models.md#lifecycle-model) uses one part’s confirmed
lifecycles directly. It can examine a forbidden configuration or transition
and its controls at phase level. It needs no Model answer or schedules.
Phase-level results leave data and guards outside their scope.

<a id="the-ceremony"></a>

## Design runs and controls

`forma run` selects the [questions due](evidence.md#questions) and runs
them within the developer’s allowance. Each question kind determines its
expected outcome before execution. Reductions and weaker forms help
interpret a surprise and have no expected outcome. They cannot themselves
establish a claim.

Conformance precedes reliance on claim results. The
[journey rules](account.md#journey-rules) require the applicable confirmed
journeys, including starts and refusals, and a successful journey involving
each covered part. TLC and Alloy also check eligible rows for enablement,
unstruck misbehaviours for their effects and phase projections where
present. Alloy checks that the facts admit an instance. Lifecycle models
use phase-level paths and exploration checks.

A clean search supports a claim only with the required controls on the
same model bytes and bounds. A witness tests whether the relevant case
can occur. A caught fault tests the property’s ability to recognise the
loss. The account distinguishes these observations from the developer’s
judgement that the controls represent the right case.

A resource limit can leave a question `unanswered`. An answered mismatch
can open a [surprise](evidence.md#surprises) on its recorded basis. A
surprise remains open until a ruling. Its question cannot run again while
open. The [freeze](models.md#freeze) protects the files and slots the
ruling needs. Smaller runs can reduce the failure. An independent agent
explains it and recommends a verdict.

## Tracking

The two records track different dependencies. A native question uses
[executable identity](checks.md#results-and-currency). A design question
uses the [basis](evidence.md#basis) of a composed run.

- Forma addresses brief passages and computes [pins](design.md#pins)
  from the canonical content of design entries and the material the
  contract says they depend on. A confirmation can survive reflow or
  a change of key when the relevant content survives.
- A slot receipt includes the pins it relied on. Changed pins can make
  the slot due again even when its own file has not changed.
- Design evidence records the hashes of input files, including generated
  inputs, the relevant entry pins and the versions of the engine, runtime
  and Forma. The [currency rules](evidence.md#currency) distinguish a
  change of basis from a question that has ceased to apply.
- Repeating a design run on the same basis with the same outcome normally
  leaves tracked evidence unchanged. A further unanswered attempt at
  larger limits can update the record. Only the [specified results](evidence.md#keys)
  retain traces. Local run output can supply additional detail.
- The [design comparison](account.md#diff) uses an earlier Git commit or
  another folder. It evaluates both sides using their recorded versions
  and reports changes in currency, findings and outstanding decisions.
  The default comparison uses the commit introducing the latest decision.

Git can carry the records between copies. Forma reads revisions for design
comparisons and includes Git state in the Explorer’s generation check.
It never commits work. Resolve a conflict in a generated file by taking
a complete side and reconciling any remaining work through the relevant
commands. The [read checks](door.md#read-checks) apply again after a merge.

## The developer

A developer inspects the subject of a decision and records the choice
through `forma decide`. Where a [showing](decisions.md#forma-show) is
required, the supplied token must match what Forma shows at decision
time. Recommendations select no answer. Each decision has its own
immutable record. A later decision can supersede an earlier one. Changes
to the subject can cause a decision to lapse or return to force.

| Decision | Effect |
| --- | --- |
| `intake` | Records the initial situation, scope, allowance and settings. |
| `confirm`, `decline` | Accepts or rejects a unit of the restatement. The part list comes first. A decline gives a reason and can require repair. |
| `pick` | Chooses a journey, resolves the corresponding lifecycle cells and carries a choice premise. When a single step distinguishes the alternatives, the unchosen journey requires refusal there. |
| `rule` | Resolves a set of explained surprises. Records the verdict, level, direction and applicable target. |
| `brief` | Locates a repair’s mechanism in the brief or records the owner’s acceptance that the brief omits it. |
| `carry` | Takes responsibility for a premise with its falsifier, or withdraws that responsibility. Includes bounds, store assumptions, strikes and spans. |
| `accept` | Accepts or withdraws the risk of an unestablished claim. |
| `allow` | Adds resources or changes the settings for presenting work. |
| `redirect` | Replaces a claim sentence or introduces a journey, recording the resulting unit as confirmed. |

[Waiting decisions](decisions.md#rulings) group surprises through shared
named premises and observed misbehaviours of the same world row. A ruling
requires the explanations and completion of required reductions. Each
verdict has a distinct destination.

- `model wrong` requires model repair while preserving the affected
  claim encodings. Eligible base traces become retained refusal journeys.
- `property wrong` requires a repair to the claim or its encoding.
- `abstraction too coarse` requires a repair to the affected restatement
  and reopens the relevant claim confirmations.
- `real finding` directs work to the brief, a model, a premise or a choice.
  A finding at requirement level targets the brief. A model repair can
  introduce a mechanism the owner must consider at the
  [carry or allow checkpoint](account.md#waits).

A ruling retains what the developer reviewed. The repair receipt records
the work that met it. The decision itself stays unchanged.

## Agents

An author can prepare a native examination in an editable folder. Saving
a revision records the work. An agent working on a design argument uses
the [work interface](door.md#door). The developer can authorise an agent
to draft the brief. All other design submissions go through `forma answer`.

`forma missing` identifies each item, its supplier and its prerequisites.
`forma give` provides the relevant project material, contracts and Base.
The agent works outside the project and submits an answer of one kind.

| Answer | Work supplied |
| --- | --- |
| Restate | Pages for one or more parts or spans and declared removals |
| Model | A complete model with engine files, table, projection and bounds |
| Fill a slot | One file at the slot’s defined path |
| Explain | A diagnosis, failure pattern, recommendation and any permitted weaker forms |
| Repair | The targeted work with the required repair details |

Forma validates the submission against the current record. Acceptance
writes the files and receipts. A refusal preserves the tracked record.
Counted refusals use local allowance and leave reasons while the item
remains missing. Obtaining an Explain packet can [replay](evidence.md#rerun)
a run to recover local output without adding evidence or spending allowance.

An explainer must be independent of the authors of the affected model.
A declared [session](door.md#sessions) cannot both decide and answer.
Forma checks receipts and local session information, including conflicts
that appear when two copies meet. An agent may propose a changed property
or bound. Its effect on prior decisions and evidence follows the same
rules as any other change.

## The account

Forma computes [standing](account.md#standing) separately for every claim
on every model covering its parts. A claim is **established on a model**
at its bounds only when all seven conditions hold.

1. The unit that contains the claim has a current confirmation.
2. Its property has current base evidence with no violation.
3. The property catches at least one planted fault in current evidence.
4. At least one witness exists and every witness has current evidence
   that reaches its target.
5. The model meets its journey rules.
6. Every premise the claim depends on there counts as carried.
7. No surprise remains open anywhere on the model.

A carry that cites a claim depends on independent establishment of that
claim. Begin with unconditional carries and add supported carries until
no more qualify. A circular argument alone cannot support a conclusion.
A [strike](forms.md#menu) selects an exclusion for TLC and Alloy before
this calculation. Loss of support blocks dependent claims while the
exclusion remains. A lifecycle model has no such menu.

The overall label is `established` when at least one model establishes
the claim. Otherwise it is `accepted` while the developer accepts the
risk, or `not established`. Retain the reasons for failure on each model
even when another supports the claim. Present unresolved work ahead of
established conclusions.

The [box](account.md#box) contains established claims with their
supporting models, bounds, premises and relevant repair mechanisms.
It distinguishes a mechanism the brief states, an accepted omission and
an unresolved omission. A claim accepted without establishment enters
the box only when its named premises are carried. The box identifies that
acceptance explicitly. Carried premises accompany their falsifiers.

## What Forma does not do

Forma cannot establish that an implementation follows a model, that an
external party honours a promise or that the design includes every
important interaction. A result extends only to the behaviour covered
by the operation. The design argument relies on accepted premises.
Session declarations and record digests can expose conflicts and
accidental changes. They cannot establish a person’s identity or protect
against a writer able to replace the records.

## Why

The two forms of work answer different needs. A developer can investigate
a single design choice before agreeing a brief. Establishing a claim
requires a separate account of the behaviour the model must reproduce,
the failures it must detect and the assumptions the owner accepts.
A strong result from an independent examination can inform that judgement
without bypassing it.

In a design argument the developer confirms stated material together
within each part or span so the label *stated* receives actual review.
An agent can supply related parts in one answer because their references
may depend on one another. Authors name mechanisms in the vocabulary of
the design. Forma checks the form of a planted fault and whether the
property detects it. A reader still has to judge whether the fault
isolates the intended mechanism.

The CLI and Explorer use one [computed reading](account.md#explorer-graph).
A person can inspect a history visually and an agent can inspect its
inputs without a browser. Both see the same evidence and dependencies.
A change in presentation cannot create standing.

## Contracts

Use the contract that owns the behaviour for the exact inputs, effects,
limits and refusal conditions.

| Contract | Responsibility |
| --- | --- |
| [Examinations](checks.md) | Revisions, subjects, native operations, results, handoffs and Intent connections |
| [Project](project.md) | Project layout, vocabulary, common commands, Explorer and export |
| [Design](design.md) | Brief, restatement, entries, coverage and pins |
| [Forms](forms.md) | Page formats, tables and generated premises |
| [Models](models.md) | Model files, slots, repairs and restrictions on changes |
| [Engines](engines.md) | Design operations, input composition and replay |
| [Lifecycle tool](lifecycle-tool.md) | Phase diagrams, transitions and journey analysis |
| [Evidence](evidence.md) | Runs, results, currency, surprises and explanations |
| [Decisions](decisions.md) | Authority, validity, effects and rulings |
| [Work interface](door.md) | Packets, answers, receipts, sessions and writer coordination |
| [Account](account.md) | Standing, missing work, the box, comparison and graph |
| [Presentation](presentation.md) | Command output and the design reading in Explorer |
