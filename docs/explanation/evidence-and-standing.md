# Evidence and standing

A checker reports `no violation` twice. The first time it examines a
model. The second time it examines the same model with a protection
removed. The first answer supports the encoded property within the
bounds. The second gives you a reason to question what that property
can detect.

**Standing** tells you whether a [design claim](../how-to/build-a-design-argument.md)
has the evidence, controls and decisions it needs on a particular model.
Forma computes it from the design record each time you read the account.
Only design questions from `forma run` supply that evidence. A
[native operation](../reference/native-questions.md#operations-and-outcomes)
from `forma examine` can expose a flaw independently. It changes no
standing and opens no design surprise.

## Questions and evidence

Forma composes a [question](../../spec/evidence.md#questions) for one
engine from the restatement, one model and the relevant slots. The kind
of question fixes the expectation before the run. A `base` question
expects `no violation`. A `fault` question expects the claim's own
property to catch the planted defect. A `witness` question expects at
least one execution to reach a specified situation. Reductions and
weaker forms have no expectation. They help explain a [surprise](#surprises).

### What a missed fault tells you

In [Paperclip ERP](../../examples/paperclip-erp/design/brief/accounts.md#recording-payment),
Finance must refuse a £30 bank receipt against a £20 balance. A
[planted fault](../../examples/paperclip-erp/models/stock-to-cash/parts/accounts/claims/receipts-once/fault-clamp-excessive-amount.md)
applies £20 and consumes the reference. The balance reaches zero and the
books agree. A legitimate £20 receipt could leave exactly those records.

From the checkout root, inspect the claim and the paths to its decisions.

```bash
forma --project examples/paperclip-erp account accounts/claims/receipts-once
forma --project examples/paperclip-erp account accounts/claims/receipts-once --json
```

TLC initially found `no violation` with the fault in place. Two explanations
fit. The model might lose the amount submitted, or the property might
ignore it. In the [first ruling](../../examples/paperclip-erp/design/parts/accounts/claims/receipts-once/decisions/20261112T153259Z-rule-ae0cdb6f8ab5.md)
the developer chose `model wrong` despite a recommendation of
`property wrong`. Some transitions made the two inputs indistinguishable.
The repair made the discrepancy observable. The fault still went
uncaught. The [second ruling](../../examples/paperclip-erp/design/parts/accounts/claims/receipts-once/decisions/20261212T213912Z-rule-a8e2239ced35.md)
addressed the property, which had taken the amount from the resulting
receipt. The [repaired encoding](../../examples/paperclip-erp/models/stock-to-cash/parts/accounts/claims/receipts-once/encoding.tla)
compares the request with the balance before application. The later
fault run reports `violation` of `Property`. The control worked.

The developer had [withdrawn the bounds carry](../../examples/paperclip-erp/design/parts/accounts/claims/receipts-once/decisions/20261112T171504Z-carry-04991650df16.md).
That left `carried` unmet even after TLC caught the fault. The model
allows three receipt references. More time for that search would never
introduce a fourth.

The lifecycle model cannot distinguish the amounts. Its `Cannot express`
reason explains why it asks no base question here. TLC could ask, but
the original test missed a known defect. Neither tells you how the
running system handles excess payments. Test both amounts against a £20
balance. After refusing £30, check that the balance and customer exposure
are unchanged and submit a valid £20 payment with the same unused
reference. Checking only the final balance would miss the defect again.

### Which evidence still applies

Forma keeps one [evidence file](../../spec/evidence.md#keys) for each
ordinary question that has a result.
Its basis identifies the project and generated inputs by hash, the
restatement entries by pin, and the engine, runtime, applicable library
and Forma build. A pin identifies the content an entry depends on. The
`established` time in this file dates the result. It says nothing about
a claim's standing.

Evidence is [current](../../spec/evidence.md#currency) while Forma still
asks the question, the recorded files and pins match, the question
composes with the required inputs and identical generated files, and
the versions and Forma source digest match here. An answer can regain
currency without a new run when those conditions return. Having no
allowance left changes no existing result.

- An accepted change to `model.md` or an engine file affects every
  question on that model. A changed slot affects the questions that
  read it. A changed entry pin may require a fresh `slot:` answer first.
  An action's `enabled` question can be ready sooner.
- Rewrapping a paragraph or changing an entry's own heading can preserve
  its pin. [Changing its key](../../spec/design.md#removal) creates a
  new entry. A decision can still apply by pin even when the new claim
  or journey needs fresh slots and runs.
- An unrecognised change can produce a [`change:` item](../how-to/recover-from-a-change-item.md).
  Forma treats the file as absent. A missing input can block the question.
  Missing evidence for a question still asked normally makes a run due.

A different [toolchain or Forma build](../reference/toolchain.md#versions-in-the-evidence)
can make a result stale. An older Forma package cannot replace evidence
written by a later package version. Explorer's **as recorded** mode and
`forma diff` check the files and pins for the questions asked in each
copy, use the versions in each basis, skip regeneration and ignore
`work/`. This [reading](../../spec/account.md#explorer-graph) recomputes
standing on the files you have. It cannot recover the project as it
stood on the run date. Decisions and `forma box` use **here**.

## Standing

Forma checks all [seven conditions](../../spec/account.md#standing) on
each model covering all the claim's parts. To establish the claim, one
model must meet all seven at its own bounds.

| Condition | What counts on this model |
| --- | --- |
| `confirmed` | A confirmation is in force at the current pin of the unit containing the claim. An added claim has its own unit. |
| `examined` | The encoding supplies a property and its current base evidence records `no violation`. |
| `controlled` | Current evidence shows the claim's own property caught at least one of its faults. |
| `witnessed` | The claim has at least one witness and current evidence records `reached` for every declared witness. |
| `conforming` | The model meets all its [journey rules](#the-journey-rules). |
| `carried` | Every premise the claim relies on here counts as carried. |
| `no open surprise` | No question on this model has an open surprise, even one concerning a different claim. |

A [fault](../../spec/engines.md#slot-forms) removes a mechanism from one
action on TLC or Alloy, or overlays cells on a lifecycle model. A TLC
type violation takes precedence and cannot count as catching a fault.
Faults and witnesses count only on the same model bytes and bounds as
the base evidence. Together, `controlled` and `witnessed` clear the
[flags](../../spec/evidence.md#flags) for an instant pass, tiny state
space, scope or trace. Read the witness target and trace anyway. A
witness for an invoice need never exercise the disputed retry.

For a liveness claim, inspect the fairness terms. Which participant
must eventually act, and what makes that credible in the software?
TLC omits the model's `constraint` from [every question](../../spec/evidence.md#bounds)
on a liveness claim, including faults and witnesses. Check the bounds on
the claim itself before comparing it with a safety result.

One supporting model gives the claim the overall label `established`.
Otherwise the label is `accepted` while a risk acceptance is in force,
or `not established`. Keep the failed conditions on the other models
in view. A model that cannot express the claim leaves it open there.
A model that admits a violating execution gives you a case to explain.
Look for the first step the supporting model excludes and check whether
the implementation excludes it too. If both admit the steps, compare
the inputs they remember and what their properties count.

### When a carry depends on another claim

Start with the premises named in `Rests on`. A choice can be carried by
a pick. Premise pages and store premises need a [carry](../how-to/carry-premises-and-accept-risk.md).
A plain boundary reference affects the pin without adding a carry.
A property also needs a bounds premise, including `phase level` on a
lifecycle model.

On TLC and Alloy, every claim also depends on every **strike** on any
part the model covers. A strike excludes a possible misbehaviour when the
latest decision at the current premise pin says `carry` and remains
unrevoked. Forma selects these exclusions before testing support and
omits each struck item's `enabled` and `misbehaviour` questions. Lifecycle
models have no such menu.

A carry can cite a claim on disjoint parts as its `Basis`. Disjoint
parts alone cannot prevent a circle. Suppose you cite a claim about a
message broker to exclude duplicate delivery to the orders service.
On a joint model covering both parts, the broker claim itself relies on
that exclusion. Look for a model that establishes the broker claim
independently, for example by checking how the broker suppresses repeat
deliveries even when a sender retries.

Forma starts with current, unrevoked carries needing no basis. It adds
carries whose basis claims are established with the carries already
counted, repeating until no more qualify. Accepting a risk supplies no
support. The exact claim name in `Basis` matters even if a re-filed
claim keeps its pin.

If independent support alone is lost, the carry lapses. The strike
still excludes the behaviour and dependent claims fail `carried` on
that model. Independent establishment can restore the carry without a
new decision. To put the behaviour back in scope, [withdraw the strike](../how-to/carry-premises-and-accept-risk.md#strike-a-misbehaviour).
Revocation or loss of a matching decision also restores the item.

### The journey rules

The `base`, `witness` and `fault` questions wait until the model meets
every [journey rule](../../spec/account.md#journey-rules) except `explored`.
Each required result must be current and match its expectation. On TLC
and Alloy, read the failures under **Models** against these requirements.

| Rule | What the model needs |
| --- | --- |
| `rows` | Its model and engine files count and no Model answer is due. |
| `journeys` | A path for each confirmed journey it covers, including those Forma adds. Check the start where specified and the refusal for a must-not journey. |
| `progress` | At least one successful should-happen path involving each covered part. This leaves eventual progress open. |
| `enabled` | Each action and unstruck misbehaviour can be enabled. Only actions taken exclusively by alternatives rejected by a pick in force are exempt. |
| `misbehaviours` | The model reaches the effect of each unstruck menu item on every world row with a seam in a covered part. |
| `phases` | Where there is a projection, it gives a valid phase for every entity in its domain. |
| `facts` | On Alloy, the facts admit an instance in scope. |

A lifecycle model checks `journeys` and `progress` for its part at phase
level. It has no scheduled end to test. An unresolved cell can leave the
[journey without a question](../../spec/evidence.md#lifecycle-journeys).
Read the question name. `admitted` on `lifecycle-path-to-2` confirms
only the first two steps. A guard or another part may have to enforce
refusal at step three. Look for `refused` at step three on
`lifecycle-path-refused-at-3` for evidence of that refusal at phase
level. A refusal at step zero concerns the start.

The `explored` rule uses the base results themselves. An unreachable
phase, untaken action or open pair flagged in any current base evidence
blocks standing across that model. No fault or witness clears these flags.

A shared interaction has a separate span rule. Look for current answers
on one model covering both parts. A joint claim needs its base answer.
A joint journey needs its path and, where required, its refusal. An
adverse answer counts. `unanswered` does not. A [span carry](../how-to/carry-premises-and-accept-risk.md#carry-a-span)
can close the gap without a run. The absence of a `span:` item alone
says nothing about whether the parts work together correctly. The rule
adds no condition to an individual claim's standing.

## Surprises

An answered mismatch opens a [surprise](../../spec/evidence.md#surprises)
unless it is already open or a ruling names it on that basis. The
surprise has its own file. It blocks a fresh evidence run of that
question even if the evidence goes stale. The [freeze](../../spec/models.md#freeze)
protects the model files or the confirmed lifecycle pages held at
opening. A claim question also freezes that claim's slots on the model.

Read the engine result before the accepted explanation. An agent who
wrote none of the model gives the **Trace**, **Failure shape** and
**Mechanism** and recommends a verdict and level. Acceptance records the
explanation. The verdict remains yours. Check the Explain item's
[`found` reasons](../../spec/evidence.md#sent-back) for a guarded step,
a misbehaviour now struck, an unreachable start or a lifecycle refusal
at step zero. Each can change whether the path represents the design.

- A [reduction](../../spec/evidence.md#reductions) tries smaller bounds
  for a TLC or Alloy `base` or `fault` violation. Forma tries up to six
  reductions. It stops earlier if no smaller bounds remain or no
  reduction from the last kept bounds retains the violation. The account
  shows the original trace and those that violate the same property,
  shortest first. A shorter path can fail for a different reason.
- A [weaker form](../../spec/evidence.md#weaker) replaces the encoding at
  the same bounds. Only a TLC or Alloy `base` surprise violating the
  encoding's own property requires and permits these forms. Both kinds
  of investigation use the other inputs as they stand. Neither can open
  a surprise or contribute to standing.

Read **the weakest that fails** as the last violation in the order the
agent supplied, strongest to weakest. Forma does not check logical
strength. Suppose a claim forbids both a second movement and a second
invoice obligation. Each condition alone weakens the claim. Neither
implies the other. If the first passes and the second fails, investigate
how Finance recognises a retry even when dispatch handles it correctly.
If no run has found a violation of a weaker form, check for `not yet run`
and `unanswered`. Either leaves a form open.

One [ruling](../how-to/rule-on-a-surprise.md) can cover surprises linked
through shared named premises or observed misbehaviours of the same
world row. It waits for every explanation and required reduction.
Outstanding weaker forms do not delay it. If an answer would affect
your ruling, wait for it. Ruling removes the surprise files, explanations
and weaker forms. The decision preserves what you reviewed. It cannot
change a violating base result into `no violation`.

Follow the [repair](../../spec/decisions.md#rulings) and its evidence.
For a real finding sent to a model, check the mechanism named on the
repair receipt against [the brief](the-box.md#why-the-box-names-the-mechanisms).
For one sent to the brief, the developer edits it. A real finding on a
premise revokes its carry at the targeted pin. A choice loses only the
carry supplied by its pick.

## What a result says

Read a [design result](../../spec/evidence.md#outcomes) with its question.
`no violation` applies within the stated bounds. `reached` shows that at
least one behaviour reaches the target. A successful journey cannot
establish a safety property. Read current results together on the same
model bytes and bounds. For TLC and Alloy, compare the journey's steps
with the entities and bindings in `schedule.md`. A step listed in
[`cases`](../../spec/engines.md#scheduled-steps-and-cases) has no
lifecycle column for its action. Forma tests the operator alone there.

- **Start.** Without a start table, the steps begin in the initial state.
  With one, check for `reached` on `start`. The schedule's predicate and
  all [starting conditions](../../spec/engines.md#starting-conditions)
  must hold together. An unlisted entity begins in its initial phase
  unless an action creates it. If a ticket is already open and another
  enters later, the first must be in the lifecycle's `Over` and open.
  The second must start outside `Over`. On Alloy each still needs one
  identifying atom fixed in the first state.
- **Should happen.** A `reached` path takes the steps in order and
  satisfies `End` immediately after the last. Compare that predicate
  with the required outcome. On Alloy, `not reached` alone cannot
  distinguish impossible steps from a failed end. On TLC, for one or
  more steps without a start table, `not reached` at depth one greater
  than the step count means some behaviour took every step but none
  satisfied `End`.
- **Must not happen.** For refusal at step three, check `reached` on
  `path-to-2` and `not enabled` on `refusal-at-3` on the same model
  bytes and bounds. If no behaviour takes the prefix, the refusal
  succeeds without testing a possible attempt. Even a refusal at step
  one needs `path-to-0` as well as `refusal-at-1`.

A design run that returns `unanswered` settles no question. Read the
reason and the time or memory limit. A skipped run supplies no new result.
An earlier result still on file belongs to its own basis.

For an independent examination, read the [native report](../../spec/checks.md#tools)
even when the overall answer is `inconclusive`. Spock can report a run
that violates one requirement while leaving another unchecked. Keep
the violating path and the open requirement together. A failed induction
step alone can start in an unreachable state. Seek a path from an
initial state before treating it as a reproduction. A clean Quint sample
can miss the path altogether. None of these outcomes settles an
[Intent Check](../how-to/review-a-check.md) about the software.
