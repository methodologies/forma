# Explaining a surprise

In a trace, a library member pays the same fee twice. The last step is
the second charge. The first mistake may have come earlier, when the
model gave a retry a fresh identity. A proposal to refuse the second
charge could conceal that mistake.

When a design run (`forma run`) answers a question and the result
differs from the expected outcome, Forma records a **surprise**.
It stays open until the developer rules. Repeating the failure on
the same basis opens nothing further. An `unanswered` question
remains work to do.

For a counterexample in a named examination, use
[Explain a trace](examine.md#explain-a-trace). A native result opens
no design surprise and supplies no standing or decision.

## What an explanation is for

Give the developer enough to judge the result against the brief. Identify
the observation that separates your reading from the best competing one.
Distinguish what the run establishes, what you infer from it and what you
recommend. Forma shows your explanation alongside its own rendering.
Only the [developer](developer.md#rule) can rule on the surprise.

An Explain answer covers one open surprise. A session that wrote any
version of the model's `model.md` or engine files cannot explain it. For
a lifecycle model the same restriction applies to authors of the part's
confirmed lifecycle pages. Writing only slots leaves a session eligible
(door contract §receipts). Even a reader who wrote none of the files
can share the author's mistake. Read the expressions that ran. A comment,
operator name or `Meaning` can repeat the very assumption you need to test.

### Establish which run you have

Obtaining an Explain packet can run the model again. With that work in
scope, use `./forma give <item> <folder> --json` for the
`explain:<surprise>` item. Read the surprise's own file first, including
`expected`, `found`, the bounds and the basis. The packet includes the
entries, cited brief material, model and relevant slots, the evidence of
reductions and any weaker forms, and for a path the start evidence where
there is a start question (door contract §gives).

Look under `runs/` for the composed inputs and engine output of the
surprise and each reduction. Check the generated wrapper, configuration
and state values there. If the machine lacks a run on the recorded
basis, Forma runs the question again within the recorded limits using
the inputs available now. This spends no allowance and writes no new
evidence (evidence contract §rerun).

- Check `differ` in `item.json` and any `cannot` in the command output.
  Each file listed in `differ` was generated differently this time.
  If Forma could not run the question, report what you could not check.
- Use the surprise's `trace` and `rendered` for the steps and what they
  meant at the time. Compare the inputs and the sequence of steps before
  attributing values from a fresh run to the original. The same inputs
  can admit several counterexamples. Where the evidence leaves a value
  undecided, say what depends on it.

## Read the trace by the first wrong step

Identify what failed. TLC checks the type invariant first on every
question. A state outside the model's types can end the search before
the claim is tested there. Start with the shortest trace among the
original and its kept reductions, then compare it with the original.
Check the initial state too. A fee already marked paid there can
invalidate the history before the first request leaves the desk.

Suppose the claim says that the provider charges at most once for each
fee. Follow fee 17 through this possible trace.

| Step | What happens to fee 17 |
| --- | --- |
| 1 | The desk sends a request for fee 17 with key A. |
| 2 | The provider charges the card and records the result under A. |
| 3 | The reply is lost. The desk still has no result. |
| 4 | The desk retries fee 17 with key B. |
| 5 | The provider finds no record under B and charges the card again. |

At each step compare the actor's knowledge and effect with the action's
sentence, guard, case and lifecycle cell. Check what the [outside party](world.md)
can do, which misbehaviours the developer struck and what the
[store's isolation](stores.md) permits. Count the effects the claim
names. Two replies carrying the same receipt could both refer to a
single charge.

- If the confirmed retry reuses A, **step 4** is the first departure.
  The provider can behave exactly as specified at step 5. Recommend
  correcting the model's handling of the key.
- If the brief requires reuse but the restatement has lost the distinction
  between a retry and a new request, show where the missing case belongs.
  If the brief leaves it open, give the developer the two histories that
  separate the readings.
- If a new key is part of the design and the provider checks only the
  key, all five steps can be faithful. With a matching claim and encoding,
  the result is a finding. Reusing A is a proposed change. Check separately
  whether [two desks](shapes.md) can still charge the same fee.

A wrong step may be an impossible input admitted by a bound, a missing
frame condition that changes another member's account, or an observation
that the actor could never make. If the history is possible, compare the
last state or transition with the claim's actual words. A property that
counts requests can fail on the second attempt even when the member pays
once.

### When the failure is an absence

For a liveness violation, locate the state that creates the obligation.
Read the whole loop, including the step back. A TLC trace can also end
in stuttering, repeating the last state indefinitely. Check which actor
could discharge the obligation, for which request, and when the action
is enabled. TLC finds a shortest trace for an invariant violation.
A temporal counterexample can be longer than necessary.

A worker may process a fee on every round and always skip fee 17.
Fairness for the worker as a whole can allow that loop. If the premise
promises service to each continuously eligible fee, compare it with
the bindings in TLC's `Fairness` or the antecedent of the Alloy
assertion. Omitting that promise from the encoding asks more than the
claim and supports `property wrong`.

Now let another action briefly disable service to fee 17 on every round.
Weak fairness for each fee still permits the loop. If the encoding
matches the premise and the design allows every step, the claim fails
under the agreed conditions. The same applies if no premise obliges
anyone to serve this fee. Stronger fairness would need the developer's
agreement and grounds for expecting it. Check whether a bound prevents
the worker from acting before attributing the wait to the design. See
[fairness in a slot](slot.md#liveness-and-its-fairness).

### When an expected behaviour is missing

A missing counterexample to a planted fault and a missing path call for
different investigations. Report the recorded outcome first. Label any
history you construct to explain it.

- **Path.** Check the start evidence if the journey has a start table.
  In a private copy try successively longer prefixes of the
  [schedule](slot.md#schedule) with the same start, entities, bindings
  and cases. The first prefix that cannot be reached locates the missing
  step. For a `should happen` journey, test the steps
  separately from the final `End`. If the model can take every step,
  compare `End` with the journey's `Expected end` and the possible final
  states. For a TLC path without a start table, the reason
  `the expected end does not hold after step <n>` establishes that some
  behaviour took all the steps and none finished as required. Alloy and
  TLC with a start table give no such distinction in `not reached`.
- **Refusal.** Read `not enabled` together with the path to the preceding
  step at the same bounds on the same model. An impossible prefix can
  make any refusal appear to hold. For an unexpected `enabled`, check
  the actor, entity, inputs and case of the step the journey forbids.
- **Witness or misbehaviour.** Check the values against the bounds and
  the [witness](slot.md#witness) against the situation it should reach.
  Find the actions that can make `Target` hold. A
  [duplicate delivery](slot.md#misbehaviour-witness) can occur without
  a second charge. Requiring that charge makes the witness fail precisely
  when the receiver handles the repeat well.
- **Fault.** Check which protection the [fault](slot.md#fault) removes,
  whether the attempt can occur and whether this claim forbids the
  resulting effect. A second stated protection can still work. An extra
  guard in the model can have the same effect. Check the guard against
  the brief and any repairs. Leave the second protection intact.
  On [TLC](tlc.md#5-a-fault-as-tlc-sees-it), `Fairness` still names the
  original operator and may exclude the faulty loop. On [Alloy](alloy.md),
  a fact that repeats the original body can bypass the replacement.

For an `enabled` question that found `not reached`, distinguish an empty
parameter domain from a guard that no reachable state satisfies. On
Alloy check `facts` first. If the facts admit no instance in scope, no
witness can succeed. For a `phases` violation, find the first entity
whose projection fails to give one phase and compare the expression
with the state it describes.

## The smallest experiment

An open surprise freezes the model and bounds. If the question concerns
a claim, the freeze also covers that claim's slots on the model (models
contract §freeze). In a private copy, change one thing that would give
different outcomes under the competing explanations. Keep the trigger,
the question and the bounds fixed unless you are testing one of them.
For fee 17, change B to A and still lose the first reply. Check that the
retry actually reaches the provider. A change that suppresses the retry
also prevents the second charge and tells you nothing about key reuse.

A private run can support a diagnosis. It gives no standing. Say under
`## Mechanism` what changed, what happened and what remains possible.
Adding a guard that the brief never states can demonstrate a possible
repair while leaving the original finding intact.

### A fault that the property missed

In Paperclip ERP, Finance must refuse a new £30 receipt against £20
owing. The balance and the customer's exposure must stay unchanged and
the reference must remain available. A planted fault applied £20 and
used up the reference. TLC found `no violation` on the fault question,
which expected `caught`. There was no counterexample trace.

The useful control was a genuine £20 receipt against the same balance.
It should settle the invoice. Both applications can leave the same
entries in the accounts, down to the reference and amount. A property
that checks the arithmetic of the resulting ledger alone can accept both.

Two separate defects mattered.

1. A private comparison showed that the model could give the two inputs
   exactly the same transition. It retained inputs only for the first
   two successful commands of a selected actor, sometimes none. The
   explainer recommended `property wrong` and pointed out the missing
   observation. The developer ruled `model wrong` first. A slot cannot
   introduce the missing state. The repair made input discrepancies
   observable on every business commit and left the encoding unchanged.
2. On that new basis the same fault still went uncaught. A diagnostic
   now showed £30 submitted and £20 stored in a single transition.
   The property took the amount from the resulting receipt. The developer
   ruled `property wrong`. The repair compared the submitted reference,
   invoice and amount with the earlier balance and the resulting records.

With the repaired encoding, the recorded TLC base search found no
violation in 1,135,291 distinct states. At the same bounds the property
caught the clipping fault at depth 9 and a separate fault that omitted
receipt deduplication at depth 10. These results show what the repaired
property can detect in this model. Whether the software refuses an
excessive receipt needs separate evidence.

### Reductions and weaker forms

A reduction changes the bounds. Forma tries up to six for a TLC or
Alloy `base` or `fault` violation and keeps a reduction when the same
property fails. Other inputs are composed as they stand now. Compare
the traces. A race may survive reducing four desks to two and disappear
at one. A failure with one desk might instead be a retry. A shorter
trace establishes neither a minimum nor a common cause. An unanswered
reduction settles nothing (evidence contract §reductions).

A weaker form asks less of the same model at the same bounds. Supply
one or more for a TLC or Alloy `base` surprise where the encoding's own
property failed, namely TLC's `Invariant` or `Property`, or Alloy's
`Claim`. Supply none for any other surprise. Weakening a property cannot
help when TLC stops at the type invariant. The receipt case concerned
a fault question, so the answer gave `Weaker` as `none`.

Choose a consequence of the claim that isolates a particular demand.
For a claim about at most one charge per fee, try allowing two. On a
model with `Fees` and a count `charges` for each fee,
`weaker/two-charges.tla` could contain this invariant.

```tla
Invariant == \A f \in Fees : charges[f] <= 2
```

A violation shows at least three charges for one fee. First check that
the model can represent more than two charges within the bounds. If
the counter stops at two, a pass tells you nothing about the provider.

Other useful changes keep one conjunct, restrict a universal to one
actor or input, add a condition such as the copy being current, or
restrict a step property to the action at issue. For liveness, add one
fairness term for the actor who never acted to test the effect of that
obligation. Mark the extra assumption explicitly. A successful experiment
does not give the developer grounds to carry it.

Use the same encoding rules and extension, with no new variable, constant
or module. List the keys in `Weaker` from strongest to weakest. Explain
under `## Mechanism` what each removes and which forms do not imply
one another. Report private results separately.

While the surprise is open, `forma run` runs each weaker form once.
Forma uses the **last violation in the supplied order** for “the weakest
that fails”. It does not infer implication. Neither a reduction nor a
weaker form counts for standing or opens a surprise (evidence contract
§weaker, §explain).

## Name the shape

Name the [failure shape](shapes.md#the-shapes) and, where relevant,
the [store anomaly](stores.md#the-anomalies). Describe what connects the
steps. Two protections can each work in isolation and still leave an
order that nobody will fulfil.

Recommend treating several surprises together only if one cause and
one direction for repair account for them. Forma groups open surprises
when their claims name a common premise in `Rests on` or their traces
take misbehaviours of the same world row. Both links extend through
the group. On Alloy, a step counts towards that second link only when
no action matches it. Check the step back around the loop too.

A waiting decision is offered when every surprise in it has an accepted
explanation and no reduction remains to run. Weaker forms can still be
outstanding. The developer can rule on several waiting decisions together
with one verdict, level and direction (decisions contract §rulings).

## Recommend the verdict by where the repair lands

| Verdict | What the evidence supports | What the ruling sends back |
| --- | --- | --- |
| `model wrong` | A model, bound, projection or slot such as a witness, fault or schedule misrepresents the confirmed design. | Repair each affected model. Keep the encodings of the claims in the ruling unchanged. |
| `property wrong` | The sentence misstates the developer's requirement, or the encoding asks more or less than the sentence. | Restate the claim for the developer to confirm, or refill the encoding on each affected model without changing the model's own files. State which reading you recommend. |
| `abstraction too coarse` | The restatement lacks a necessary action, case, phase, separate step or choice. | Restate the affected parts with that distinction. |
| `real finding` | The design allows the loss under the stated conditions. | The developer directs a change to the brief, a mechanism on a model, or revocation of a premise's carry, including the carry given by a pick. |

Forma refuses a `property wrong` ruling if none of its surprises concerns
a claim. For a `real finding`, describe a feasible
[mechanism and its cost](mechanisms.md#choosing-the-smallest-mechanism)
under `## Mechanism`. Identify any new action it needs. A model repair
alone cannot add that action. When a real finding leads to a model
repair, the developer must subsequently say whether the brief states
the mechanism or the difference is accepted (models contract §model-repair,
decisions contract §rulings, §expects).

Explain your use of `Level` under `## Failure shape`. The developer settles
its meaning. An `implementation` problem might concern the translation
into the model, as in Paperclip, or software known to depart from its
design. Say which evidence supports that distinction. A `real finding`
at `requirement` level must target the brief.

## Say whether the behaviour is wanted

Before recommending `model wrong`, check what journey the ruling would
keep. An eligible `base` violation of the property or the type invariant
becomes a confirmed `must not` journey, refused at its **last** step.
The first wrong step may have been earlier. If the repaired model
refuses that earlier step, it cannot reach the prefix that the kept
journey requires.

A trace needs at least one step between recorded states, with exactly
one action row per step and no misbehaviour. The step back around a loop
does not count. Each entity present must have one phase. Entry, the
entity acted on and any case must be unambiguous. If the steps act on
several entities of one lifecycle, all of those entities must be present
at the start. A liveness violation cannot be kept this way. See the
decisions contract §kept-journeys for the full conditions.

Say under `## Failure shape` whether the behaviour is wanted and
whether the ruling would keep a journey. If the brief leaves the
answer open, say where. A type invariant may reject a perfectly valid
payment. Keeping its trace would then forbid that payment. Flag the
journey for the developer to decline if they rule `model wrong`.

## A surprise with a reason to settle first

Read the Explain item's `found` in `item.json`. Address any of these
reasons before recommending a verdict (evidence contract §sent-back).

- **Guarded lifecycle transition.** A lifecycle `base` or `lifecycle-path`
  trace took a move, possibly back to the same phase. The lifecycle
  engine leaves data guards unevaluated. Identify the guard and step.
  Compare the evidence on a TLC or Alloy model in `./forma account`
  where available. If the guard would pass, continue reading the trace.
  If it can never pass in that phase, recommend `model wrong` to
  correct the lifecycle cell. If it depends on data, phase alone cannot
  settle the refusal. Look to the TLC or Alloy `refusal` question for a
  `must not` journey. For a base claim that cannot be expressed at phase level,
  recommend `property wrong` so the encoding can give `Cannot express`.
- **Misbehaviour struck now.** Identify the original step. Check whether
  the failure survives without it on inputs composed now. Report a
  changed result alongside the original, with the change of basis.
- **Path whose start was not reached.** The `start` evidence is current
  on this model at these bounds. Compare the schedule's predicate and
  projected phases with the journey's start. Distinguish a wrong
  predicate, a missing action in the model or restatement and a state
  the design itself cannot reach.
- **Lifecycle path refused at step 0.** Check each starting row. A
  lifecycle can be missing from the model or a phase unreachable in that
  lifecycle. Forma tests each row separately. Even when all pass, two
  rows may require incompatible histories. Check whether one history
  reaches the combination before relying on it.

## Write for the developer

Begin `explain.md` with the field table. Copy the question's name and
the first twelve hexadecimal digits of the surprise's basis digest.
Use `implementation`, `specification` or `requirement` for `Level`.
Give each weaker key once, separated by `, `, or write `none`. The only
other files in the answer are the required `weaker/<key>.tla` or
`weaker/<key>.als` files.

Use the three level-two headings below in order. Keep the first two
sections in the brief's terms, free of model operators, files and line
numbers. Reserve the technical detail and proposed repair for the third.
Here is a short version of the recommendation in the second receipt case.

```markdown
| Field | Value |
| --- | --- |
| Question | stock-to-cash/parts/accounts/claims/receipts-once/fault-clamp-excessive-amount.ddfdfd789339 |
| Basis | 7856d007b00f |
| Verdict | property wrong |
| Level | implementation |
| Weaker | none |

## Trace

The search gave no failing journey. In a separate diagnostic, Finance
submitted £30 against £20 owing. The planted defect recorded £20, settled
the invoice and consumed the reference.

## Failure shape

This lifecycle hole lets an excessive receipt settle an invoice that
should remain unpaid. The reference should stay available. Here
implementation means how we translated the payment rule into a check.
This fault leaves no kept journey.

## Mechanism

TLC found no violation with the fault in place. The property reads the
stored amount from db'.receiptAmount[p]. The diagnostic retained the £30
input and showed that the resulting £20 entry satisfied the arithmetic.
I recommend keeping the sentence and checking the submitted amount,
reference and invoice against the prior balance and the resulting records.
```
