# Writing a model

Two histories leave the library desk waiting for a late-fee receipt.
In one, the provider never received the request. In the other, it charged
the member and the reply was lost. If the model records payment only in
the desk's `paid` flag, both histories end in the same state. The search
can explore every retry from there and still miss a second charge.

## What a model is for

In the design argument, a model represents the [restatement](restate.md)
at a scale an engine can search. The claim about the member's money
needs to distinguish those histories. The desk has to act on the same
information in both.

A Model answer supplies a TLC or Alloy model. The lifecycle engine works
directly from confirmed lifecycles. These are the [three engines](engines.md)
used for standing. A named [examination](examine.md) can use its own TLC,
Alloy, Spock or Quint inputs independently. Its native results confer no
standing on a design claim.

Give the developer enough detail in the journeys, traces, bounds and
your report to assess the model without reading its source. Two models
can agree on every confirmed journey if the desk always gets a reply
in those journeys. Compare them where the receipt goes missing.

## One operator for each action row

Read `item.json` alongside the pages in the packet. It identifies the
confirmations, picks and strikes in force, including the outcome each
pick gives to each cell the choice poses (door contract §gives). These
decisions do not appear on the pages.

Give every action of each covered part one row in `Actions` and its own
operator or Alloy predicate. Use `<part>/<action>` and give the parameters
in order with their native domains, or `none`. No two rows in `Actions`
and `Misbehaviours` can share an operator (engines contract §model-actions).

Derive the step from the action's sentence. Take the test on data from
its `Guard` and combine it with the phase conditions in every lifecycle
the action moves.

- A cell naming a phase admits the action and moves the entity to that
  phase. For a cell with cases, use the outcome for the case the inputs
  produce.
- `None.` refuses the action or case in that phase.
- `choice:<key>` takes the outcome of the developer's pick in force.
  Report an unresolved choice that affects the model.
- An action listed in `Unaffected` neither depends on nor changes that
  lifecycle's phase.
- An `entered by` action creates the entity in its initial phase. An
  entity still to be created is absent from that lifecycle's `Over`.

Project each lifecycle in `Phases`. For every entity in `Over`, the
expression must return one phase, written as the lifecycle's exact string
on TLC or an atom of the corresponding signature on Alloy, with hyphens
in phase names replaced by underscores. For a scheduled case, Forma checks
the move from the entity's phase before the step to the designated outcome
after it in every lifecycle with that action as a column. If none has the
column, Forma checks only the operator and lists the step in `cases`.
Even a correct phase cannot distinguish cases with the same move.

Suppose the brief says the desk retries an unanswered request. A guard
that allows a retry only while the provider has yet to collect would
rule out a retry after a lost receipt. Find the action, pick or agreed
repair that supplies each test, ordering or restriction on a value.
If the stated actions allow a journey that must be refused, keep it
possible. A design run can expose the discrepancy for the developer
to rule on.

Keep the world's failures separate from the actions. On [TLC](tlc.md),
Forma builds the next-state relation from the Actions rows and the
unstruck Misbehaviours rows. It ignores the entry's own `Next`. If you
build loss or duplication into a send, a strike cannot remove it and
the trace attributes the failure to the send. On [Alloy](alloy.md),
the facts determine which steps can occur. Use the row predicates in
the step relation. The rows observe what the facts allow. A step can
satisfy several predicates or none.

## What a step may read

An action can base a decision only on what the actor has. A copy may be
old. A message may arrive late, out of order or never. A guard that
reads another service's table as it writes the local one assumes an
indivisible operation across the seam.

On the provider's side, record each charge, the fee and attempt it
belongs to and the reply sent. On the library's side, retain the request
and any reply actually received. The claim can compare both records.
Give the retry operator only the library's view. Try the same retry after
each loss. A difference in what the desk can do needs a difference it
can observe.

### When an action hides a read and a later write

The first desk sees a copy on the shelf. The second desk lends it. The
first desk now tries to lend it on the strength of its earlier check.
If the restatement has separate `check-copy` and `lend-copy` actions,
keep each attempt's observation until completion. If it gives one action,
identify the mechanism, premise or pick that justifies treating the check
and loan as indivisible. Store isolation protects only the work inside
the transaction and only against the anomalies it excludes.

Suppose the design permits an intervening write but the restatement gives
one action. A Model answer cannot add the missing step. You can still
show the stale read and explain what the approximation leaves open.

1. Let the operator use a value the record actually held at a permitted
   read point, including an earlier one. Evaluate the check and compute
   the write from that observation. Apply the write to the current state,
   preserving unrelated changes. Use a parameter for the observation so a
   schedule can bind it. Follow the transaction and snapshot limits in
   [Stores](stores.md). A stale message from another party belongs to
   delay or reordering at that seam.
2. Name the read, the write and the intervening action in the report.
   Explain the approximation and what it can miss. There is no field for
   this in a Model answer. The developer can decline the unit containing
   the action and direct a repair of the restatement.

Check the observation in the trace. On TLC, Forma adds bindings to a
retained trace only when the model has Phases rows and replay succeeds.
Otherwise infer a binding only where the original state values in the
engine output determine it.

An old value can expose a lost update. It cannot show another actor
seeing a half-completed operation, such as a hold before payment, or a
lock left in place while the worker waits. Keep the single step and name
each affected claim in the report. A successful run leaves that interval
open. Resolving it takes separate start and completion actions, or a
justified `atomicity` premise identifying what cannot intervene. Two steps
hidden in one row leave every schedule a step short. A misbehaviour row
for the second half would assign the team's work to the world.

A worker making two independent writes can stop after the first. If that
leaves every entity in a phase of its lifecycle, allow the operator
to finish with just the first write as one possible outcome. Report it
for the developer to judge. A strike cannot remove it. If the lifecycles
cannot represent that state, keep the one step and report the missing
state and the claims it affects.

## State

Work back from the observations each guard, claim, phase, journey,
witness and misbehaviour target needs. Keep the variables they read and
the values their updates depend on. A slot adds no state. Drop a variable
only if nothing retained depends on it. If an approximation loses a
distinction, identify which failures it can hide or suggest incorrectly.

For the late fee, distinguish the fee itself, each attempt to collect it,
each delivery of a request and each charge. Retrying one fee, receiving
one send twice and collecting twice have different causes. A set of paid
fees hides a second charge because adding the same fee leaves the set
unchanged. A count per fee can distinguish zero, one and more than one.
Keep the actual amounts too if a claim compares sums.

Group values below, at and above a limit only when every relevant guard,
update and observation treats members of each group alike. Separate
durable records from working memory so a stop loses exactly what the
party has yet to store. Preserve any history a claim needs. On TLC the
actions can maintain a count or log. On Alloy a past-time expression may
suffice, though a row that reads the past can increase the number of
steps the observers need.

Keep the TLC type invariant to the domain of each variable. If the claim
limits renewals to two, the model needs room to represent a third without
breaking the type invariant. TLC checks types first on every question.
If the type invariant itself enforces the limit, the [fault](slot.md#fault)
cannot show that the claim detects the third renewal.

## The world at its worst

For each world row with a seam in the covered parts, give each unstruck
item its own Misbehaviours row. The `enabled` question asks whether some
binding enables the operator in a reachable state. The
[misbehaviour witness](slot.md#misbehaviour-witness) asks whether its
target can be reached. Both can succeed on a harmless imitation of the
failure. Compare what the parties experience with the behaviour at the
[actual seam](world.md).

| Item | Behaviour to represent | A restriction that hides the risk |
| --- | --- | --- |
| `drop` | Remove an in-flight request, event or reply without notifying the sender. Allow the provider to charge and lose only the reply. | Losing only requests before the effect, dropping only after receipt, or supplying an automatic resend the brief never gives. |
| `duplicate` | Let the same request or event arrive again, during the first handling where it can overlap and after completion. The receiver's stated rules decide the effect. | Collapsing identical messages in a set, adding a test for prior receipt, or allowing only one of the two timings. |
| `delay` | Keep work pending as other steps pass, including a timeout, retry, deadline, later message or change of phase. Let it arrive afterwards. | Combining send and arrival, capping delay below the timer it races, or changing nothing that could show delay. |
| `reorder` | Let two messages in flight arrive in reverse order. | Holding only one, always taking the queue head, or adding a sequence check absent from the design. |
| `fail-forever` | From some point every attempt fails visibly to the caller. Success remains impossible. | Allowing recovery, permitting failure only before the first request or leaving the caller unaware. |
| `fail-then-succeed` | Let the caller see failure and later succeed on a retry of the same request. Unless a documented guarantee or premise excludes it, an effect may precede the error in part or in full. | Failing only when no retry can follow, or assuming every failure undoes all work. |
| `crash` | Stop the party during work. Lose volatile state and preserve durable writes. A restart, if the restatement provides one, is a separate action that may come later. | Crashing only while idle, keeping all memory, restarting immediately or assuming acknowledgement alone guarantees durability. |
| `go-silent` | Let a party do part of the work, then neither finish nor answer. Preserve the effects so far. | Dropping the request before work starts, answering later or undoing the partial effect. |

Without a restart action a crashed party stays down. Say so in the report.
A struck item may still have a row. TLC omits that row. Alloy excludes
a step that satisfies the struck predicate and no Actions predicate.
If an ordinary action can also explain the step, the step remains
possible. Check the facts for overlap and for ways to produce the
failure outside its predicate (forms contract §menu, engines contract
§alloy).

[The team's own services](shapes.md) can stop between actions too. No
world row introduces that stop. A worker that simply takes no further step
can still hold memory and locks, with nobody taking over. If the actions
and phases cannot show lost memory, takeover or restart, identify the
claims this leaves open. The restatement may need an action or an explicit
`omission` premise.

A store has no menu either. Model the anomalies its boundary row permits.
`unknown` permits every listed anomaly. Giving the store stronger isolation
can remove exactly the race the claim ought to withstand.

<a id="choice-not-selection"></a>

## Representing every choice

Two desks trying to lend one copy must be able to choose the same copy.
Drawing a different copy for each desk prevents the race before a guard
ever runs. Check which item, value or actor can be chosen first and when
two parameters from the same domain may coincide. Exclude a binding only
where the design or a premise justifies it, and declare the bounds.

On TLC, put choices in row parameters or existential quantifiers. Forma
ranges over every binding in the stated domains. `CHOOSE` picks one
value. Give each operator that uses it a `choose <Operator>` row in
`Bounds`, with `-` for `Value` and a `Meaning` that says what goes
unexplored. On Alloy, the facts must allow the choices and the table's
domains must let the observers see them.

## Bounds

Start with the smallest world that can show the failure. One fee, two
attempts and two possible charges can expose a retry after a lost reply.
Two distinct fees are needed to see a key for one suppress collection of
the other. A reorder needs space for two messages in flight. A renewal
limit needs room for one beyond the limit. Check dates too. Settling the
first obligation on the last available day may leave no date for the
next. Check the bindings of every schedule against the same bounds.

In each `Meaning`, tell the developer what fits and what falls outside.
Give a `constant <Name>` row for every constant declared by the TLC entry
and the modules it uses. On Alloy, `scope` bounds atoms, `steps` bounds
the trace and `int` gives the integer bitwidth. For each claim with a
property the developer carries the applicable bounds with a falsifier.
Changing a bound lapses the corresponding carries and creates new
questions wherever it applies. The old questions keep their evidence.
Answering the new ones costs runs. Editing only a `Meaning` can lapse a
carry without changing the question's name (engines contract §bounds,
evidence contract §question-names).

A TLC `constraint` cuts the search. State which branches it cuts and
check that the claim's trigger still occurs. Without a witness there may
be no sign the cut removed it. A liveness claim is examined without the
constraint. This includes its witnesses, faults, reductions and weaker
forms. Cutting off a behaviour that never settles a fee could make
settlement look inevitable. Keep the model finite through its constants
and representation of state. Otherwise the search can exhaust its limits
before it answers.

## Keep it searchable

Start with one TLC or Alloy model covering the whole part list, even
if the project already has lifecycle models. Keep each action close to
its one sentence. Roughly 50 to 200 lines per part is a useful guide
when judging whether someone could restate the model in a sitting.

When testing in your own folder, report how long the slowest run took.
Forma can run several questions at once on up to half the processors,
subject to memory limits. A question that times out alongside another
leaves no evidence from that attempt. Forma retries it alone if the
allowance permits, which can cost two runs. A timeout alone leaves it
`unanswered` (evidence contract §limits).

If a search is too large, reduce populations while preserving contention.
A smaller library can still have two desks racing for the last copy.
Removing a desk action or a possible failure would leave a different
design. If needed, keep all parts and explore a bounded set of worked
examples in full. Describe their starting situations, inputs and omissions
in the bounds, including interactions that cross examples.

Reducing the number of parts a model covers is a split. So is creating
a model that covers fewer parts than another TLC or Alloy model, or
making it smaller than one it previously matched or exceeded. Rewriting
an already smaller model without dropping a part does not repeat the
test. Forma accepts a split on either of two grounds at submission
(models contract §one-model-first).

- A question on a model it splits from has current `unanswered` evidence.
  An earlier timeout followed by an answer no longer qualifies.
- The proposed engine differs from every engine it splits from and the
  model covers a claim owed another engine. Every covering model, including
  any applicable lifecycle model, gives a `Cannot express` reason and the
  developer has not accepted the risk.

Separate results for two parts leave their interaction open. A span still
needs a claim or journey covering both parts answered on one model, or
the developer's carry (account contract §journey-rules). Where one part
relies on another, identify a `promise` premise for the dependent part
and a claim for the part that makes the promise. Report any gap. Without
that support, let the receiver face every input the other part could send.

## Liveness and fairness

Put only the [fairness](slot.md#liveness-and-its-fairness) the claim's
premises describe in the encoding. On TLC it goes in `Fairness`, on Alloy
in the antecedent of the assertion. Putting it in the model would restrict
other questions too. The developer must carry the premise for standing.

Trace a single outstanding obligation. A worker might always clear another
fee first. Even fairness for that particular fee may be too weak if a
competing action keeps disabling the worker. TLC runs with deadlock
checking off. If no row can act, read the state as stuttering for ever
when assessing a liveness property. Before blaming the worker, check
whether the bounds left it a next date, an available identifier or space
for a reply.

## Recital

A model can faithfully repeat a textbook protocol and still misrepresent
the brief. Suppose a provider accepts request keys. It is tempting to
model a retry that always returns the original receipt. Look for the
action that saves the key with the charge, how long the provider retains
it and how the desk recovers it after a stop. If the key disappears first,
the next attempt may collect again.

Compare the order of events, possible repeats and obligations left after
each step. Two models can reach the same set of phases and differ on all
three. Report a missing message, vote, lock or recovery step. Identify
whether the restatement missed something the brief supplies or the design
itself lacks the mechanism.

## Lifecycle models

`lifecycles-<part>` consists of that part's confirmed lifecycles and exists
while at least one is confirmed. It has no `model.md` or engine files.
Forma refuses a Model answer for it. A repair can change the
[slots](slot.md#slots-of-a-lifecycle-model), the confirmed lifecycle pages
or both. Forma checks each page as in a Restate answer.

Each claim about that part alone needs an encoding there. Give a forbidden
form if it expresses the whole claim, otherwise a `Cannot express` reason.
The developer carries a phase-level bound for each claim with a property
here. The search uses one entity per lifecycle, tries every case and
evaluates no data guards.

For conformance, each confirmed journey of that part alone must match
its lifecycle path question, including at least one that should happen.
The engine checks the steps without a schedule or `End`. When the phases
admit the step to be refused, the engine can check just the prefix and
leave refusal to a guard or another part. Once a refusal has been asked,
an edit that admits the step will fail that question. Matching the prefix
alone no longer suffices (evidence contract §lifecycle-journeys).

No current base evidence on the model may flag an unreachable phase, an
untaken action or case, or an open pair. The `explored` rule depends on
base evidence, so the claim questions can run before that rule is met
(account contract §journey-rules).

## Check before you submit

A Model answer holds `models/<model>/model.md` and every engine file of
that model. An engine file you omit from a replacement goes away. Forma
checks the tables, coverage, names, domains and native text, among other
conditions (models contract §model-answer). Acceptance leaves the model's
fidelity for you and the developer to judge.

On TLC and Alloy, Forma waits to ask the claim questions until the model
meets the journey rules. A failure on another part of the same model can
hold up every claim (evidence contract §questions).

When your assignment includes local checks, use the same imports, rows,
observers and bounds as Forma. Work in your own folder. Report what you
found and what you could not test. These trials give no standing.

- Parse every file, including modules the entry never uses.
- Find a reachable state enabling each required action or misbehaviour,
  allowing for picks and strikes. Produce each unstruck failure with an
  observable effect. On Alloy check that the facts admit an instance
  at the bounds.
- Follow each confirmed journey the model covers. Check the start, the
  expected end or the prefix and the exact refusal. For each part find
  a `should happen` journey that succeeds. Check that each Phases
  expression gives the right single phase in every reachable state.
- Try the action that could break each claim where it could do the most
  harm. Read the traces, including those that reached a target, for the
  first departure from the design.

<a id="when-a-question-fails-three-responses-and-no-others"></a>

## When a question fails

Correct an error in your own translation at the first step that differs
from the design. If the design allows the failure, keep it in the model
and report the finding. If the expected behaviour needs revision, explain
the conflict for the developer to decide. Weakening the property,
restricting a race, shrinking a bound or narrowing the claim to obtain a
pass would hide the evidence.

A surprise from a design run (`forma run`) stays open until the developer
rules. Only a session that wrote none of the model can supply the
[explanation](explain.md). The freeze holds the model's files and bounds
or the confirmed lifecycle pages named in the surprise's basis. For a
claim question it also holds that claim's slots on the model. An answer
including a held file, even unchanged, a new engine file or a new slot of
the frozen claim is refused. Wait for every ruling that releases the
files you need (models contract §freeze).

## Repairing a model

Read the decision in `item.json`. Submit a separate answer for each
`repair:<decision>/<model>` with a top-level `repair.md`. Its one field,
`Mechanism`, describes the change in the developer's terms. On a model
where a ruled surprise arose, change at least one input of a question the
ruling still covers on that model. Read `decision.surprises.files` in
the packet. A later run of the same question may have read different
files. The [ruling](../spec/decisions.md#rulings) preserves the original
paths and hashes. A real finding directed to a different model is exempt
from that particular test.

- **Real finding on a model.** Add the smallest [mechanism](mechanisms.md)
  the team can build within the existing actions. Identify any missing
  release or recovery step that needs a change to the restatement. When
  a ruled surprise concerns a claim, include a fault for such a claim
  with exactly the same `Mechanism` as `repair.md`. If none concerns a
  claim, the original question tests the repair. Recheck progress and
  liveness wherever the mechanism can strand work. Once the repair is
  met, the developer decides whether the brief states the mechanism or
  the difference is accepted.
- **Model wrong.** Correct the model files, slots or both. Leave unchanged
  the encodings of claims the ruled surprises concern.
- **Property wrong on a model.** Correct the affected encoding and leave
  the model's own files alone. If the engine cannot express the sentence,
  give the reason. A change to the sentence belongs in the restatement.

Update dependent slots in the same answer. To retire a redundant witness
or fault, give the replacement a fresh key and list the old slot file
by project path in `removed.md` at the answer's top, one per line. Remove
only filled slots for a claim, journey or world row also served by a slot
in the answer. Leave each affected claim its encoding and, for a property,
a witness and a fault. The freeze applies to repairs and removals too
(models contract §model-repair).

If the restatement has changed, the first answer supplying model files
must already fit the current parts. Base each later answer on the files
the earlier ones left in place.
