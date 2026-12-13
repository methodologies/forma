# The lifecycle tool

The lifecycle tool checks the [restatement](SPEC.md#the-restatement).
It reads each part's [lifecycle pages](forms.md#lifecycles), steps journeys
through the lifecycles, finds shortest journeys and reports findings that
block confirmation. The [design contract](design.md) defines which
journeys Forma offers and what each journey pins.

Forma runs the tool on every read of the design, before any design run.
The tool considers every lifecycle and journey, including unconfirmed
entries and the [journeys Forma adds](design.md#code-journeys). For a
[Restate answer](design.md#restate), the tool runs once the
[checks for form, resolution and placement](design.md#restate-checks)
pass. Forma refuses the answer if the tool fails to complete its check.
The findings themselves never cause refusal.

Forma recomputes the lifecycle facts on each read. It stores no separate
record of them and they confer no [standing](SPEC.md#the-account).
The [lifecycle engine](engines.md#lifecycle-engine) examines confirmed
lifecycles in design runs. Standing depends on evidence from design runs
and the developer's decisions.

<a id="as-read"></a>

## A lifecycle as read, and its picture

To obtain the **lifecycle as read**, the tool applies the
[picks in force](decisions.md#pick) to the matrix on the lifecycle page.
For each cell or case outcome posed by a choice, it uses the outcome in
the picked alternative's effects table. Without a pick in force the cell
or case outcome stays posed. A pick changes neither the page nor the
[lifecycle's pin](design.md#pins).

A **move** takes an entity from one phase to the phase given by an
action's cell or, for an action with cases, by a case outcome. A phase
is **reachable** if it is the initial phase or a sequence of moves leads
to it from the initial phase in this lifecycle as read.

### Picture data

Every rendering of a lifecycle uses its **picture**. The picture holds
the following fields in order. The [Explorer](presentation.md#explorer)
or other renderer determines the layout. Neither the picture nor a pin
includes layout information.

| Field | Content |
| --- | --- |
| `format` | `1` |
| `lifecycle` | The lifecycle's entry name |
| `basis` | Pins of the lifecycle and its action columns, picks that filled cells or case outcomes, hashes of the lifecycle and action pages, and the versions of Forma and XState used to make the picture |
| `source` | `null` for the plain picture. A journey picture names the journey and gives a digest of its walk. A trace picture names the question and gives a digest of the trace. |
| `entity` | The lifecycle's entity |
| `initial` | The initial phase and the action that enters it, if any |
| `ends` | The end phases |
| `phases` | Each phase with its `id`, `key` and `classes`, in matrix row order |
| `actions` | The action columns in matrix order |
| `unaffected` | The actions listed as leaving the phase unchanged |
| `cells` | The matrix as read |
| `moves` | The moves in row order, then column order, then the order of cases in the cell |
| `machine` | The moves as an XState configuration |
| `mapping` | State identifiers map to phases, event identifiers to actions and cases, and cell identifiers to source phases, actions and cases. |
| `marks` | Phases held and moves taken in the journey or trace |
| `facts` | Each phase with at least one class, together with its classes |

The picture has its own basis, separate from the
[basis of evidence](evidence.md#basis). Given the same lifecycle as read,
basis, source and marks, the tool produces the same picture byte for byte.
An unchanged showing has a single token.

### Phase classes and moves

A phase can have several classes. Apply them in the order below.
[Findings](lifecycle-tool.md#findings) have separate conditions.

| Class | Condition |
| --- | --- |
| `unreachable` | The phase is neither the initial phase nor reachable from it by moves as read. |
| `stuck` | The phase is outside the ends and refuses every action in the matrix, including every case. With no action columns, every phase outside the ends is stuck. |
| `posed` | A cell or case outcome in this phase is posed by a choice with no pick in force. |
| `empty` | A cell or case outcome in this phase is empty. |
| `visited` | A mark identifies this phase, including either end of a marked move. |

Each move has `id`, `from`, `to`, `action`, `case`, `cell` and `steps`.
Each entry in `steps` gives a step number and whether the step loops
back. Entries are in ascending step order. A phase identifier depends
on the lifecycle and phase key. A move identifier and its cell identifier
each depend on the lifecycle, source phase, action and case. Reordering
the rows or changing the destination leaves those identifiers unchanged.

The machine has one state per phase and an event for each action and
case. The [lifecycle engine](engines.md#lifecycle-engine) uses the same
moves. Reading a picture never executes the machine. An end phase does
not terminate it. A missing transition alone implies nothing. Use the
cells and the accompanying lifecycle and action data to identify refusals,
empty or posed outcomes, guards, entering actions and unaffected actions.

The tool places marks from a [journey's walk](lifecycle-tool.md#stepping)
or a [rendered trace](presentation.md#rendering). Each mark gives the
step numbers, the entity where known and any loop back. A trace that
leaves the moving entity unidentified supplies no move mark for that
step. Refused and unplaced steps remain in the journey or trace.

### Showing a picture

A showing gives the initial phase, each phase with its classes, each move
and each refused, posed or empty cell or case outcome, in that order.
The line `Drawn by the explorer app, forma-explorer.` follows. After a
blank line, the showing includes the picture as JSON indented by two
spaces. The opening fence is three backticks followed immediately by
`json forma-diagram`. The closing fence is three backticks. JSON output
contains the object itself.

A ruling retains the picture in its showing. Later readings use that
picture as recorded, even if the lifecycle has since changed.

<a id="stepping"></a>

## Stepping a journey

An action **moves** exactly the lifecycles of its own part that have a
column for it or that it enters. A lifecycle unaffected by the action
neither admits nor refuses the step. The tool leaves guards unevaluated.

### Entities and starting phases

Determine the entities named for each lifecycle from the whole
[journey](forms.md#journeys). Include every name in its start rows for
that lifecycle. Also include each name in the `Entity` field of a step
that moves it, unless a start row assigns that name to another lifecycle
moved by the same step.

For each step, select one entity in each lifecycle the action moves.

| Names for that lifecycle | Entity the step acts on |
| --- | --- |
| More than one | The name in the step's `Entity` field. If the field names none of them, report `step-entity` and stop stepping. |
| One | The sole named entity |
| None | One entity named by the lifecycle's key |

If no lifecycle moved by the step has more than one named entity,
`Entity` must be `-`. Any other value gives `step-entity` and stepping
continues.

At the start the journey holds each entity in the start table in the
phase its row gives. It begins to hold any other entity on the first
admitted step that acts on it. Such an entity starts in the initial
phase unless that phase is `entered by` an action. In that case the
entity is absent until the entering action occurs for it. While the
entity is absent, the lifecycle refuses every other action in its
matrix for that entity, as in the
[lifecycle engine](engines.md#lifecycle-engine).

### Step outcomes

Step a should-happen journey through its last step and a must-not journey
through its designated refused step, unless stepping stops earlier.
Evaluate each step in order against the phases before that step.

1. An entering action takes the entity to the initial phase, even if the
   journey already holds it. Ignore the action's cell in that lifecycle.
   In every other lifecycle the step moves, use the cell for the entity's
   phase and the action. For an action with cases use the step's case.
   A phase gives the destination of a move. `None.` refuses the step.
2. A refusal in any of those lifecycles refuses the whole step, whatever
   the other cells contain. No entity moves. Stop stepping.
3. If none refuses and any required cell or case outcome is empty or
   posed without a pick in force, stop stepping. Report
   [`unchecked`](lifecycle-tool.md#findings) on the journey and identify
   the affected cells.
4. Otherwise admit the step and apply all its moves together. If the
   step enters an entity the journey already holds, report
   `creates-existing-entity` and continue from the initial phase.
   The [engine's journey check](evidence.md#lifecycle-journeys) refuses
   re-entry.

The journey's **walk** gives the steps taken, the moves each makes and
the phases reached. A journey reaches every phase held by one of its
entities at the start or after an admitted step. The designated refused
step of a must-not journey contributes no reached phase, even if the
lifecycles admit it.

<a id="shortest"></a>

## Shortest journeys

The tool searches all the lifecycles of a part together. Each phase
other than its lifecycle's initial phase is a target for a shortest
journey. A phase reachable in one lifecycle alone can be unreachable
in combination with the others.

1. Start with one entity per lifecycle, none yet held. Each starts in
   its initial phase, or absent if an action enters the lifecycle.
2. Search breadth first. A candidate step is one action of the part
   with one of its cases if it has any. Take the step only if it moves
   at least one lifecycle and every lifecycle it moves
   [admits it](lifecycle-tool.md#stepping). Exclude any step that enters
   an entity the journey already holds.
3. Minimise the number of steps. Break ties by comparing the steps in
   order, first by action key and then by case key, in code-point order.
4. Stop when every target phase has a shortest journey or no further
   combination can be reached.

Count each distinct combination of phases when first reached, including
the start. Absence is distinct from every phase. The limit is 250,000
combinations per part. If the search exceeds it, the tool reports
`unchecked` on every lifecycle of the part and states the limit.

<a id="findings"></a>

## Findings

Each finding gives its code, the lifecycle or journey it concerns and
the relevant phase, cell, step or start row. While the finding stands,
Forma does not offer the [developer](SPEC.md#the-developer) any unit in
the last column for [confirmation](decisions.md#confirm). For each
affected unit without a current confirmation, the
[account](account.md#items) lists the finding under
`findings:<part or span>` for that unit's part or span. A conflict in
an unconfirmed journey can block confirmation of a lifecycle.

| Code | Finding | Bears on |
| --- | --- | --- |
| `unreachable-phase` | Even allowing all outcomes of posed cells, the initial phase has no path to this phase. No phase reached in this search has an empty cell or case outcome. | The lifecycle |
| `no-way-out` | A phase outside the ends refuses every action, including every case. This holds for every non-end phase if there are no action columns. | The lifecycle |
| `end-way-out` | An end phase has a move to a different phase. A move back to itself is allowed. | The lifecycle |
| `empty-cell` | A cell or the outcome of one case is empty. | The lifecycle |
| `posed-cell` | A choice poses a cell or case outcome and has no pick in force. | None |
| `start-phase` | A start row gives a phase unreachable by moves in the lifecycle as read. | The journey and that lifecycle |
| `step-refused` | A lifecycle refuses a step other than the designated refused step of a must-not journey. | The journey and every lifecycle that refuses the step |
| `creates-existing-entity` | An admitted step enters an entity the journey already holds. | The journey |
| `step-entity` | The step fails either [entity selection rule](lifecycle-tool.md#stepping). A missing or invalid name when several entities are named stops stepping. An unnecessary name does not. | The journey |
| `unchecked` | The tool cannot check the lifecycle or journey for one of the reasons below. It identifies the cause. | That lifecycle or journey |

For `unreachable-phase`, start at the initial phase. Follow the moves as
read and also the outcomes of **both** alternatives for each still-posed
cell or case. An empty cell or case outcome in any phase reached this way
suppresses this finding for the whole lifecycle. An empty outcome confined
to an unreached phase has no such effect. The `unreachable` class in the
picture and the `start-phase` finding use only moves as read.

Report `unchecked` in any of the following circumstances.

- A page the tool needs counts for nothing.
- [Check 2 or 3 at read time](design.md#at-read) fails for the lifecycle
  or journey. A citation failure alone belongs to `passage:` and does
  not prevent the check.
- [Stepping](lifecycle-tool.md#stepping) stops at an empty or still-posed
  cell or case outcome without a refusal.
- The [shortest journey search](lifecycle-tool.md#shortest) exceeds its
  limit.
- The tool fails.

An `empty-cell` finding identifies an unspecified transition.
A `posed-cell` waits for the developer's pick. The lifecycle may be
confirmed while the choice is open and the pick fills the cell without
another confirmation. Apart from these two codes and `unchecked`, all
the findings are lifecycle conflicts.

Admission of the designated refused step of a must-not journey causes
no finding in itself. A guard or another part can still prevent the
step. Forma leaves the [refusal question](evidence.md#lifecycle-journeys)
to the model.
