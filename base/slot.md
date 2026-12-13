# Filling a slot

A library permits at most two renewals per loan. Suppose the encoding
mistakenly allows three. The model stops at two, the search finds no
violation and a witness reaches the second renewal. Remove the limit
altogether in a fault and the property fails at the fourth renewal.
All three outcomes match what Forma expects.

Change the fault so that the third renewal becomes possible and the
fourth stays out of reach. The intended property catches the fault.
The weaker one misses it. Inspecting which renewal broke the property
reveals an error that the outcome `caught` alone conceals.

## What each slot is evidence of

A slot supplies one part of the design argument on one model. Forma fixes
the expected outcomes below before the design run. The engines contract
§slot-forms gives the exact contents. The [principles](principles.md)
explain why even a matching outcome can leave the claim untested.

| Slot | Expected outcome | What to establish when writing it |
| --- | --- | --- |
| Encoding | `no violation` within the bounds for a property | The property excludes every behaviour the claim forbids and admits what it allows. |
| Witness | `reached` | The claim's trigger or limiting case occurs. The target distinguishes it from the states leading up to it. |
| Fault | `caught` | Removing one mechanism exposes a violation of this claim's property. On TLC the type invariant holds through the violating state. |
| Misbehaviour witness | `reached` | The particular world failure has occurred. An ordinary history cannot reach the same target. |
| Schedule | `reached` for the path and any start, `not enabled` for a required refusal | With the intended inputs, the steps lead to the expected end or the model refuses the designated step after taking all those before it. |

Each claim needs an encoding on every model covering its parts. When the
encoding is a property, the claim needs at least one witness and one fault
there. For establishment, current evidence must show that the model reaches
**every** declared witness and that the property catches **at least one**
fault, on the same model bytes and bounds as the base result. An open
surprise anywhere on the model still blocks establishment there (account
contract §standing).

Forma checks the form of your answer and composes the question. Compare
the slot with the entry to judge whether the target, mechanism or bindings
mean what the developer intended. A result from a separate examination
fills no slot.

## Which way each question errs

First look for mistakes that would let the expected outcome through.
A mistake in the other direction can produce a surprise even if the
design is sound. When an approximation is unavoidable, favour the error
a reader can see and describe it in your report.

| Question | A misleading match | A misleading surprise |
| --- | --- | --- |
| `base` | A loose limit, narrowed quantifier, impossible antecedent or wrong variable hides the failure. Extra fairness excludes a failing history. | The property requires too strict a limit or constant agreement between copies. Missing fairness admits a history the premise excludes. |
| `witness` | A disjunction needs only the easy half. An implication holds before the trigger. | The target requires the violation itself or an input outside the bounds. |
| `misbehaviour` | An in-flight message counts as lost, two ordinary sends count as a duplicate, or a flag records only that the operator ran. | The target also demands a consequence the design can prevent. |
| `fault` | Removing two protections, changing an unrelated effect or testing the operator's name produces the violation. | Another protection holds, the types fail first or the bounds exclude the extra effect. |
| `path` | An easier binding, an untested case or a weak `End` admits another story. | A different entity, an unavailable input or an extra condition in `End` rules out the intended path. |
| `refusal` | The wrong actor, entity or argument disables the step before the intended protection matters. | Substituting a permitted input enables the step. |
| `start` | A weaker predicate admits a state before the necessary data exists. | The predicate and the starting phases never hold together. |

For a safety property, the stricter reading can expose a disagreement.
For a reachability question, require the whole situation. For a fault,
remove as little as possible. Keep a schedule faithful to the journey
even when you can already see why the model will refuse it.

## Encoding

### Place the claim before you encode it

Identify the observation that would falsify the sentence. For the late
fee, count charges to the member for the same fee across all attempts.
Counting receipts at the desk would miss a charge whose reply was lost.
Suppose the [model](model.md) counts the charges made for each fee in
`charges[f]`. This TLC `encoding.tla` permits at most one per fee.

```tla
Invariant == \A f \in Fees : charges[f] <= 1
```

Choose the form that expresses the whole claim. On TLC a safety or
structure encoding defines exactly `Invariant` or `Property`. A liveness
encoding defines `Property` and `Fairness`. On Alloy, `encoding.als`
contains one assertion, `assert Claim`. A slot adds no variable, constant
or import.

| Observation | TLC | Alloy | Lifecycle engine |
| --- | --- | --- | --- |
| A state, such as a loan renewed three times | `Invariant` | `always` for changing state | A forbidden combination if the phases express the whole rule |
| A step, such as a due date moving backwards | A temporal `Property` over both states, such as `[][due' >= due]_vars` for a date that must never decrease | `always` over current and primed values | One forbidden transition if a single move captures it |
| History, such as a repeat charge or a grant after revocation | A count, log or phase the model keeps, or a temporal formula over observable events | Past operators such as `once`, or `after always` inside `always` | Only if the phases already reduce it to one combination or move |
| A response, such as every overdue loan eventually being returned or charged | `Property` under `Fairness` | `eventually` under the premise's fairness | `Cannot express` |
| A structure, such as one borrower per loan | An invariant over the represented relations | An assertion over the relations, with no temporal operator needed for fixed relations | Only a structure expressible by a forbidden form |
| A reply within two modelled clock ticks | An invariant over the clock and outstanding request | A condition over the modelled clock | `Cannot express` |

For a decision, check the values at the step that makes it. A rule about
the record the desk uses to approve a loan can allow two copies to differ
between decisions. Requiring them to agree at every instant could make a
fault appear useful by catching a delay the brief permits.

Prefer to describe the effect through the model's state. If an encoding
names the action being faulted, [TLC](tlc.md) still uses the original
operator in the encoding. A faulted step can fall outside that operator
and escape an implication about it. [Alloy](alloy.md) uses the replaced
predicate wherever it is called. The property can change meaning with
the fault even though its text is identical. Where naming the action is
unavoidable, test the fault and explain why the sentence itself detects
the failure.

A repeat that changes no variable looks like stuttering to TLC. A slot
cannot add the missing history, and TLC refuses a temporal formula
nested inside an action. Alloy can distinguish successive positions in
a trace, but the model must still distinguish a real repeat from an
idle step. If the claim depends on a distinction the model cannot show,
name the missing observation.

Use `encoding.md` with the single field `Cannot express` and the reason
when a faithful encoding is impossible. Examples include a deadline on
a model with no clock, continuous wall time, a probability, a percentile
or a hyperproperty that compares separate behaviours. A reason supplies
no base, witness or fault question on that model. If every covering model
gives a reason, the claim needs another engine or the developer's acceptance
of the risk. Running out of time or memory does not show that the engine
cannot express the claim. Leave any revision of the claim to the developer.

### Exact in both directions

Test the last permitted renewal and the first forbidden one. Limits of
two, three and nine all permit zero renewals and forbid ten.

1. **Two renewals must be allowed.** In a private TLC trial of a state
   invariant, check the encoding first, then the negation of the target
   as a second invariant. Look for the second invariant to fail while the
   encoding still holds. For a temporal property, stopping at a target
   cuts the history short. Instead check the property on a copy restricted
   to the permitted behaviour, including its continuation.
2. **Three must break the claim.** In the action that admits a renewal,
   replace the guard `renewals[l] < 2` with `renewals[l] <= 2`, keeping
   the increment and all other tests. Inspect the actual violation.
   If it takes four renewals to break the encoding, this fault will
   expose the mistake by going uncaught.
3. Report both behaviours and what each trial showed. If two renewals
   were impossible for an unrelated reason, say what excluded them.

### Liveness and its fairness

Use only the actors and actions the claim's `fairness` premises name.
Check when each action is enabled and whose work it must eventually
serve. The design run may precede the developer's carry. Establishing
the claim requires that carry.

Consider a return desk that can keep processing loans. Its Actions row
uses the operator `Return` with parameter `l \in Loans`. These two weak
fairness terms impose different obligations.

- `\A l \in Loans : WF_vars(Return(l))` applies to each loan separately.
  If a particular return stays enabled, that return must occur.
- `WF_vars(\E l \in Loans : Return(l))` applies to the row. While some
  return is always possible, the row must act. A stream of returns on
  other loans can satisfy it while one eligible loan waits for ever.

Neither weak fairness term implies the other in general. If eligibility
alternates between two loans for ever, the row can stay enabled while
each individual return keeps losing its opportunity. Fairness per loan
then permits a history with no returns at all. Use `SF_vars` only when
the premise requires an action enabled infinitely often, even
intermittently, to occur. Fairness sets no deadline.

In `Fairness` conjoin terms over Actions operators only. Apply each
operator to its parameters by name in row order. Bind each parameter
once over its domain as written in the row, under one outer `\A` or
one `\E` at the head of the action inside the fairness term. A varying
domain requires the inner `\E`. Constant-level conditions may restrict
the parameters. A row without parameters needs no quantifier. A wider
domain could leave a permanently enabled instance that the model never
takes, excluding the very behaviours you need. Forma refuses that form.
Report any required fairness that would have to name a Misbehaviours
operator (engines contract §slot-forms).

On Alloy put the stated fairness in the assertion's antecedent. A fact
would restrict every question. In a private trial seek an instance
satisfying the antecedent and reaching the trigger together. A witness
for the trigger alone can succeed even if no fair history contains it.

## Witness

A witness puts the claim to the test without requiring it to fail.
For an implication reach the antecedent. For a guarded action show that
the guard held and the action occurred. For a response reach its trigger.
For a limit reach the limit exactly. For a repeat, reach the second
arrival even if the design prevents a second effect.

Suppose the library retries after a lost reply. In one history the first
request is lost and the desk retries. In another the first attempt
charges the member, the reply is lost and nobody retries. Separate
witnesses for a retry and a lost reply could both succeed on a model
that never retries a fee already charged.

Even requiring both events in one state can miss the point. The desk
could have retried before the first charge while the original request
was delayed. Require the events in order for **the same fee**. Suppose
the model records the original attempt's charge and the loss of its reply,
then the sending and arrival of that fee's first retry. It stores the
position of each event in the history, starting at one and using zero for
events that have yet to happen. A `witness-<key>.md` can then ask for
the whole sequence.

| Field | Value |
| --- | --- |
| Meaning | The provider charged a fee and its reply was lost. The library then tried again and the provider received that retry for the same fee. |

```tla
Target ==
  \E f \in Fees :
    /\ 0 < firstChargeAt[f]
    /\ firstChargeAt[f] < firstReplyLostAt[f]
    /\ firstReplyLostAt[f] < retrySentAt[f]
    /\ retrySentAt[f] < retryDeliveredAt[f]
```

Read the trace. Check that the provider actually charged on the first
attempt, that its reply left transit without reaching the desk and that
the two retry positions refer to the same attempt. Matching the first
retry's send to a later retry's arrival would give a false witness.
The desk need not know the reply was lost. These observations belong to
the model. If it records only the final balance, report which history is
missing. A slot cannot add the record it needs.

Use a conjunction for the facts that must coincide. An implication can
hold in the first state merely because nothing has happened. An initial
state is a good witness only when it already contains the intended
situation. Check that the bounds contain the values and dates required.
On Alloy the fenced block defines `pred Target`.

Give independent situations their own witnesses. Forma lists the first
missing witness and fault for a current property. To add another, request
`slot:<the claim's folder on the model>/witness` or the corresponding
`/fault` item with `forma give` and answer under an unused key. For
example, `slot:library/parts/loans/claims/renewal-limit/witness` names
the item without `models/`. These items remain available when absent from
`forma missing`, subject to the freeze (models contract §owed, door
contract §forma-give).

## Fault

Remove one protection and explain why the resulting violation depends on
that removal. On TLC or Alloy change one action from the `Actions` table.
Leave the property, the types and the world's failures unchanged.

In `fault-<key>.md` give `Action` as the table writes it and `Mechanism`
in the developer's terms. Then supply a fenced `tla` block defining
`Fault` or an `alloy` block defining `pred Fault` with the action's
parameters. The [lifecycle form](#slots-of-a-lifecycle-model) uses an
overlay.

Suppose the provider stores the result against the fee and tests for an
existing result before charging. Remove just that test. Keep the request,
the retry, the first charge and the stored record. Follow the actions
from the first step the test would have prevented to the charge that
breaks the property. They may be several steps apart. For liveness,
follow the whole loop and identify the obligation left outstanding.

The witness and fault run separately. The witness can reach a retry
after a lost reply while the fault exposes two charges from concurrent
requests before either reply is due. That violation can show the test
protects against overlap. It leaves its role after a lost reply open.
In a private copy with the test removed, follow the lost reply with the
same retry. Check whether that retry can cause a second charge.

Read the violation before crediting the mechanism. If the ordinary model
already admits two charges, finding them again after the change tells
you little about the test. If the fault also deletes the old record,
you cannot tell which change allowed the charge. If the action, guard,
pick and repairs supply no such test, report the extra protection in the
model.

Use the [mechanism](mechanisms.md) to choose the smallest change.

| Kind | How to change the action |
| --- | --- |
| Drop a guard conjunct | Remove the relevant test. For a limit, move the boundary by one, as with `<=` for `<`. |
| Duplicate an event | Leave the input available for a second application. Use a second step when the order of arrivals matters. Apply twice in one step only if the design can do so. Say which in `Mechanism`. |
| Skip a step | Omit one necessary effect, such as saving the key. Keep its variable unchanged. |
| Reorder | Remove the condition that puts one action after another. A fault cannot reorder the inside of a single step. |
| Widen a set | Test membership of a larger set or add more in the update. Keep the row's parameter domains. |
| Remove a frame condition | On TLC replace `UNCHANGED x` with `x' \in S` for a finite set covering the intended range of `x` within its type. Leaving `x'` unassigned or enumerating `Nat` makes the run unanswered. Report a missing finite domain. On Alloy remove the frame constraint. |

The two engines replace actions differently.

- **TLC** applies `Fault` in the selected row alone. Other definitions,
  including a misbehaviour that calls the operator, still use the original
  action. So does `Fairness`. If the fault skips an effect in a fair
  action, its steps may no longer satisfy the original action. A loop
  that keeps the original action enabled without taking it can disappear
  as unfair. Prefer a fault in another relevant action or a change that
  preserves the original steps and admits more. Check that a fair
  behaviour remains.
- **Alloy** replaces the predicate in a copy of its defining file.
  Every call uses the replacement, including calls in other predicates.
  A fact that repeats the body instead of calling it escapes the change.
  Check which route produced the violation and that the names used in
  `Fault` are visible in the defining file.

If the property misses a fault, locate the first obstacle to the
violation before trying another.

- If TLC's type invariant says `renewals \in [Loans -> 0..MaxRenew]`,
  with `MaxRenew` set to two, a third renewal breaks the type first.
  The result is `violation` and the fault does not count as `caught`.
  The model needs a domain containing the forbidden value.
- If a lock protects the loan only because the model combines the read
  and write, no fault can split the action. A model with a distinct
  observation and a test of the lock can make that protection removable
  where the restatement permits it.
- A second guard may be an accidental restriction, or two independent
  safeguards may each suffice. Check each against the design. Keep the
  other safeguard intact. If no single removal exposes a violation,
  report why the claim lacks a qualifying fault on this model. Removing
  both could produce `caught` while showing nothing about either alone.

## Misbehaviour witness

A misbehaviour's `Target` holds once the misbehaviour has happened.
Make sure the same target cannot be reached without that particular
failure at that seam. A flag the operator sets on entry shows only that
the operator ran. Look for the change it made to the exchange.

Each unstruck menu item on a world row with a seam needs a witness on
each covering TLC or Alloy model. The file is native text alone, exactly
`Target` in `<item>.tla` or `pred Target` in `<item>.als`. The claim
witness's `Meaning` and fence do not belong here.

| Item | Distinguishing observation |
| --- | --- |
| `drop` | A particular send has left transit without ever reaching its recipient. Exclude ordinary consumption, cancellation or expiry that would look the same. |
| `duplicate` | The same request or event has arrived again. Record its identity separately from the send attempts so you can exclude two ordinary sends. Count applications separately. |
| `delay` | Work remains pending beyond the ordering point or deadline that matters at the seam. Show what passed it. |
| `reorder` | Two identified sends arrived in the opposite order. |
| `fail-forever` | Failure has occurred and the party is in a state from which success is impossible. A finite string of errors alone cannot show this. |
| `fail-then-succeed` | The caller observed failure and a later attempt at the same request succeeded. |
| `crash` | The party stopped, lost what it held only in memory and retained its durable state. A restart is a separate action and requires a premise if the claim relies on it happening. |
| `go-silent` | The party stopped partway through its work and can neither finish it nor reply. Identify what it did before stopping. Distinguish silence from a reply still on its way. |

Test a copy with the failure removed. On TLC omit its row from the
next-state relation. On Alloy remove the behaviour from the facts.
Keep the other actions, failures and bounds the same. The target should
be reachable with the failure and unreachable without it. If both trials
reach it, read the second history for a competing explanation. If neither
does, inspect the bounds, the operator and the target. When the state
cannot distinguish the two histories, keep the strongest defensible
target and report the missing record. [The world](world.md) describes
the differences between seams.

## Schedule

A schedule binds a confirmed journey to a TLC or Alloy model covering all
its parts. A journey generated from a pick, offered by the lifecycle tool
or kept by a ruling has no page. Read `journey` in `item.json` for its
terms (door contract §gives).

Suppose a journey requires refusal of a third renewal. Binding the final
step to a different member could produce `not enabled` because the member
has no loan. The refusal would match even if the renewal limit were
missing. Retain the borrower, loan and every other eligibility condition.
On a private copy with just the limit removed, check that the same
attempt can now succeed.

Write `schedule.md` against the journey as given (engines contract
§slot-forms and §composition).

1. **Entities.** Give one constant-level value for each named entity and
   for each entity a step with a case moves. On Alloy the expression must
   identify one atom in the first state, even when the entity will enter
   later. An expression that returns several atoms cannot identify it.
2. **Start.** Give a `Start` table exactly when the journey has a start
   table. Require the data the journey assumes. Forma looks for a
   reachable state satisfying that predicate and the starting phases
   together. Without a start table the path begins in the initial state.
   For a lifecycle `entered by` an action, a listed entity must be present
   in `Over` at the specified phase. An unlisted one starts absent, even
   if another entity has a start row. This applies even to a refusal
   at step one.
3. **Steps.** Give a row for each step in order, with a binding for
   every parameter of its action. Write
   `<parameter> = <native expression>`, separating pairs by `; ` outside
   brackets and strings, or `none` for no parameters. Escape a table
   cell's `|` as `\|`, even inside a code span. Evaluate the intended
   inputs in the state left by the preceding step. No free step can
   intervene. Report a missing action or an input outside the bounds
   instead of substituting an easier one.
4. **Cases.** For each case, follow the scheduled entity from its
   previous phase to the outcome in every lifecycle with the action as
   a column. Where none has that column, the question tests the operator
   alone. Its evidence lists the step in `cases`. Report the untested
   distinction.
5. **End.** For `should happen` give `Meaning` explaining how you read
   `Expected end` and a fenced state predicate `End` on TLC or `pred End`
   on Alloy. Test it immediately after the last step. A path that takes
   every step may still leave the desk without the promised receipt.
   A `must not` schedule has no end.

Read the results together. A journey that should happen needs one history
with all the steps and `End`. A `must not` journey needs a `path` that
takes every step before the refusal. The `refusal` result `not enabled`
says no behaviour taking that prefix enables the designated step with
those bindings and case. It can hold even when no behaviour takes the
prefix. With a start table, the separate `start` question must reach the
start too. A journey result alone establishes no safety claim.

## Slots of a lifecycle model

The lifecycle engine explores one entity per confirmed lifecycle of a
single part, with all cases possible and no guard evaluated. A claim
about that part alone needs an encoding. There are no schedules or
misbehaviour witnesses. Each slot depends on every lifecycle of the
part. A change to any of their pins makes all those slots due again
while they exist on a usable model (models contract §slot-currency).

- **Encoding.** For safety or structure use `encoding.md` with a forbidden
  combination, `| Lifecycle | Phase |`, with at least one row and at most
  one per lifecycle, or one row of `| Lifecycle | From | Action | To |`.
  A single move cannot express a prohibition on moves to several different
  destinations. Give `Cannot express` for liveness or a claim that needs
  data, two entities of the same lifecycle or an order of moves the
  phases do not record. A claim covering another part as well has no
  slot here.
- **Witness.** After `Meaning` give a combination or transition to reach.
  Prefer a path without a guarded transition. A witness reached through
  one shows only phase-level reachability. A data guard could prevent the
  step, and Forma does not send back a reached witness for that reason.
  State the limit if no other path suffices.
- **Fault.** Give `-` for `Action` and name the mechanism. The overlay
  `| Lifecycle | Phase | Action | Outcome |` replaces at least one cell,
  each at most once. If one refusal prevents the move, change just that
  cell to the outcome it prevents. Leaving the outcome empty lets the
  engine try every phase and may break the claim by an unrelated route.

Only a forbidden form calls for a witness and fault here. Claim questions
wait for confirmation of the lifecycles their slots name and for the
journey rules apart from `explored`. That rule depends on the base result
itself (evidence contract §questions).

## Before you submit

A Fill-a-slot answer contains one file at its project path. For a slot
owed again, compare the previous text with the changed entries and return
it unchanged only if it still fits. An open surprise freezes the model
files. For a claim question the freeze also covers all that claim's slots
on the model, including new ones. Even an identical held file causes
refusal. Other claims' slots and schedules remain available unless held
by another surprise (models contract §freeze).

When your assignment permits local trials, use your own folder and the
composition described for [TLC](tlc.md) and [Alloy](alloy.md). Parse the
slot with exactly the model's imports. Give concurrent Java processes
separate `-Djava.io.tmpdir=<folder>` settings so TLC and SANY do not
overwrite one another's unpacked modules.

Check the base property, the nearest permitted behaviour and the fault
that admits the nearest forbidden one. For liveness compare a trial
without fairness and inspect which behaviours the premise excludes.
Read the histories that reach each target and compare the trials with
the failure or protection removed. Check the scheduled start, bindings,
end or refusal. Report what the trials showed and any uncertainty that
remains. Only the design run supplies evidence for standing.
