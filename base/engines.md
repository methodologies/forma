# Which engine answers which question

Two customers see the same seat free. Both buy a ticket. If the second
sale overwrites the first name in the booking register, the register
looks just as it would after a single sale. To find out whether both
customers can turn up with valid tickets, model the tickets they hold.

## Choosing a native operation

A named examination can start from this concern alone. It can ask
several questions without a design argument or an Intent Check.
Choose each operation by what you need to see.

| Operation | When to use it for the sale | How to read the answer |
| --- | --- | --- |
| Alloy `run` | Find two outstanding offers for the same seat. | A witness shows that the facts and bounds admit that situation. Whether both sales can succeed remains open. |
| Alloy `check` | Check the assertion that each seat has at most one ticket holder. | An instance breaks the assertion. With fixed relations it shows a configuration. Reaching it through sales is a further question. |
| TLC `check` | Check a named TLA+ invariant on ticket holders across the possible orders of reads and sales. | A counterexample shows one order that breaks the invariant. `no-counterexample` means TLC completed the configured search from at least one initial state and found no violation. |
| Spock `check` | Use exact search on a named model to find a double sale or a path to both offers. | Read each reachability witness separately from any violating trace. A violation counts even if the suite expected it. An unchecked requirement leaves the result inconclusive. |
| Spock `prove` | Prove that the invariant holds initially and every step preserves it, including a second sale. | `proved` requires at least one obligation, all proved and no unchecked requirements. A failed induction step can start in an unreachable state. |
| Quint `simulate` | Sample executions for a violation of a named Boolean invariant on ticket holders. | One violating sample refutes it. A clean sample is `inconclusive`. Check whether the retained trace shows two reads before either sale. |

Suppose the seller tests a stored `free` flag and clears it in the same
step as issuing a ticket. An induction step can start with one valid
ticket and `free` still true. This satisfies “at most one” and allows a
second sale. Look for a path from the initial state to that combination.
If the model can reach it, inspect the step that left the flag true.
If it cannot, try proving the additional condition that a free seat has
no valid ticket. Assuming that condition would hide a step that wrongly
restores the flag.

Report the operation, target and scope with the result. See
[Choose the operation](examine.md#choose-the-operation) for the inputs
and limits of `forma examine`. An examination can suggest work for a
design argument. Its results supply neither evidence for standing nor
a developer decision. If an Intent Check prompted the work, assess the
implementation against that Check separately.

## Engines in the design ceremony

A design argument starts from the brief. The first [Model answer](model.md)
covers every part and uses TLC or Alloy. Forma also examines each part's
confirmed lifecycles directly. In a design run (`forma run`), Forma
composes questions for these three engines from the restatement, models,
slots and journeys, using accepted answers and decisions in force.

| Engine | What the model must preserve | Extent of a completed search |
| --- | --- | --- |
| [TLC](tlc.md) | The order of actions, including retries, crashes, restarts and cancellations. A deadline or rate needs a clock or counter in the model. | TLC attempts an exhaustive search for the chosen constants. A [state constraint](tlc.md#3-what-makes-the-state-space-large) limits expansion except on a liveness claim's questions. A fingerprint collision can hide a state. |
| [Alloy](alloy.md) | The relations that make a configuration possible, such as who owns which tickets. Include transitions to ask whether actions preserve the rule. | Scoped by the populations, integer bitwidth and, for temporal behaviour, the steps. |
| Lifecycle engine | A forbidden combination of phases or a forbidden move in one part, and the steps its lifecycles admit or refuse. | Exhaustive at phase level for a claim. Stepping a journey follows the entities and cases it names. |

### The choice between TLC and Alloy

Keep each availability check separate from the sale unless the brief
makes them indivisible. If the restatement combines steps that can
actually interleave, [report the gap](model.md#when-an-action-hides-a-read-and-a-later-write).
[TLC builds its next-state relation from the rows](tlc.md#1-what-forma-composes).
In Alloy the facts must allow both reads before either sale. Seek a
witness with both offers outstanding. Where the seller checks again
at issue, remove that last check in a fault. A witness to one sale
alone would miss a model that serialised the whole purchase.

If a TLC model spends most of its search constructing sets of pairs, ask
which configurations the design permits independently of how they arose.
Alloy can search those relations directly. Where the route matters, a
static instance alone cannot establish reachability. Include the steps
and allow for the [cost of observing them](alloy.md#5-what-the-observers-cost)
before changing a bound in response to a memory failure.

For a promise that a waiting customer eventually gets a reply, identify
a loop that would keep them waiting under the stated fairness premise.
An Alloy counterexample needs room for the prefix and the loop. If
the shortest one needs five states, a four-state search can report
`no violation` without a flag. Use Alloy when you can justify the
[step bound](alloy.md#3-time-in-alloy-6) and express fairness as the
assertion's antecedent. TLC can check the reachable graph of a finite
model for such loops without a separate step bound. Its
[`Fairness` terms](tlc.md#4-properties-under-forma) must express the
premise too. Whether the real scheduler honours it needs separate
evidence.

### What follows from phases

For safety or structure, the lifecycle engine can search for a forbidden
move or combination of phases. A liveness claim needs a `Cannot express`
reason on this model. The search holds one entity of each lifecycle
and considers every case without evaluating data guards. A single
ticket's phases may rule out a move from `cancelled` to `valid`. They
cannot rule out two tickets for the same seat.

To carry an exclusion from phases to the design, show that the tables
allow every relevant design move. The `phases` question on TLC or Alloy
checks that each entity in the domain has exactly one phase. A model
that calls every ticket `valid` could pass this check. Test its fidelity
to the brief with a journey that cancels a ticket and requires it to
end in `cancelled`.

A guard can prevent a move the table permits. A witness reached that
way shows reachability at phase level only. Forma sends a lifecycle
`base` or `lifecycle-path` surprise that takes a guarded transition to
an agent for explanation first. Try the step with the same data and
guard in TLC or Alloy. A different customer or an earlier check of
availability can change the answer.

An empty cell or a choice awaiting a pick has different consequences
for a claim and a journey. The claim search admits every destination
phase. Forma flags each open cell it encounters as `open-pair` only
on a `base` result of `no violation`. The flag blocks establishment on
the model. Stepping a journey stops at the open cell and the lifecycle
model has no question for that journey until the cell is settled.

A lifecycle journey needs no schedule. It can name several entities.
A should-happen journey there tests admission of the steps alone.
For a must-not journey, check whether the question asked for refusal at
the stated step or only admission of the preceding steps. A guard or
another part can still refuse the next step.

On TLC and Alloy, a [schedule](slot.md#schedule) supplies the arguments
for each step. Forma calls the operator directly. Check that each
argument belongs to its row's domain in the state where the step
begins, including a step the model should refuse. In Alloy also check
that each atom argument denotes exactly one atom. A successful path
can otherwise depend on an input the row never offers.

A should-happen path must reach `End` after the last step. For a must-not
journey, read `not enabled` together with a `reached` path to the point
of refusal on the same model and bounds. If neither customer could
buy the first ticket, the second sale would also be impossible.

### When a model cannot answer

Give each claim an [encoding](slot.md#encoding) on every model covering
its parts. Where the whole claim cannot be expressed, give `Cannot express`
with the reason. Counting clock ticks leaves the relation to elapsed time
open. These design questions give no direct measure of a probability
or percentile and do not compare two behaviours for non-interference.
Forma does not check that a detailed model preserves a coarser model's
guarantees. When one part depends on another's guarantee, record a
`promise` premise.

Each property needs at least one fault and one witness on its own
model. One model can establish the claim. Its current evidence must
show `no violation`, at least one fault caught by that property and
every declared witness reached on the same model bytes and bounds.
The claim also needs current confirmation, carried premises, a model
meeting the journey rules and no open surprise on that model (account
contract §standing). If every covering model gives a reason and no
acceptance of the risk is in force, `express:` calls for another engine
or the developer's acceptance of the risk.

Running out of memory leaves a design question `unanswered`. Forma
records a timeout as `unanswered` only when the question runs alone.
If a concurrent run times out, Forma writes no evidence for that
attempt and retries once if the question is still due and can run.
Both attempts can spend allowance (evidence contract §limits).

Neither limit tells you whether the engine can express the claim. First
[look for a smaller search](model.md#keep-it-searchable) that
preserves the interactions across parts. A split needs current
`unanswered` evidence on a model being split, or a claim the smaller
model covers that is owed another engine. In the latter case the new
engine must differ from every engine it splits from. Forma checks this
at submission. Only TLC and Alloy models count towards the size test
(models contract §one-model-first).
