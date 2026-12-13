# Rule on a surprise

When `forma run` reports a surprise, you decide what needs to change.
Work in the folder containing your [design argument](build-a-design-argument.md).

A [surprise](../../spec/evidence.md#surprises) records an answer that
differs from the expected outcome. Your ruling covers that question
on its recorded [basis](../../spec/evidence.md#basis) of inputs, pins
and versions. A failure on a new basis can open another surprise. An
`unanswered` result opens none. Neither an independent examination nor
an optional [Intent link](review-a-check.md) opens surprises or grants
design standing.

## 1. Get an independent explanation

```bash
forma missing --json
```

Find the `rule:` item. Its `on` value names the **waiting decision**.
Read `waits` for outstanding work. While a surprise is open, Forma
[freezes the model](../../spec/models.md#freeze). It cannot rerun the
original question for evidence until you rule.

- For `run:<surprise>/reduction`, use `forma run`. It can spend allowance
  on all eligible work. Run only trusted inputs and check any `not run`
  reasons. [Reductions](../../spec/evidence.md#reductions) try smaller
  bounds for TLC or Alloy `base` or `fault` violations where possible.
- [Assign each `explain:<surprise>`](run-agents.md#assign-a-design-item)
  to a session that has made no decision and written none of the model.
  Check [authorship](../../spec/door.md#receipts) of `model.md` and the
  engine files, or the part’s confirmed lifecycle pages. Writing only
  slots leaves a session eligible. Read any `found` reason with the
  agent, such as an unreachable journey start.

### Check the Explain packet

Authorise replay of a trusted model **before** requesting an Explain
packet, including one for a `change:` item. In the agent’s session
folder, replace `ITEM` with the full item name. Use a new or empty folder.

```bash
./forma give ITEM packet --json
```

Forma checks each run separately. A matching name and basis in the
local `basis.json` suffice for reuse, even if raw output is missing.
If the record is missing, unreadable or mismatched, Forma attempts
[replay](../../spec/door.md#explain-inputs-and-replay) from current
files with saved limits and each reduction’s saved bounds. It can use
a filled slot even when the slot is due again or the model is unusable
for ordinary runs. Each replay replaces its local run folder, spends
no allowance, writes no evidence and opens no surprise.

Read the command’s JSON even on success.

- Check `files` for output under `runs/<question>/` and each reduction’s
  own folder. If output is missing despite a matching basis, try the
  machine that ran the question.
- `differ` lists generated inputs with a changed or missing recorded
  hash. Forma can still run them. Use the tracked surprise to describe
  the original failure and label observations from different inputs.
- `cannot` gives the last problem. Forma checks a fresh replay’s finish
  time as well as its name and basis. It omits unavailable runs and
  folders whose `basis.json` changes during collection, even if
  `differ` is empty. Other runs can still be present. Resolve the cause
  and request a new packet if needed. A [clock refusal](../../spec/door.md#clock)
  leaves no packet.

### Submit the explanation

Have the agent prepare [`explain.md`](../../spec/evidence.md#explain)
in a separate answer folder. Its field table gives `Question` (the
question name), `Basis` (the twelve hexadecimal digits after
`.surprise-`), the recommended `Verdict` and `Level`, and `Weaker`.
Follow it with `## Trace`, `## Failure shape` and `## Mechanism`, in order.

For a TLC or Alloy `base` violation of the encoding’s own property,
include one or more `weaker/<key>.tla` or `weaker/<key>.als` files to
match the encoding. List the keys strongest to weakest in `Weaker`,
separated by a comma and a space. Otherwise, including a TLC type
violation, write `none` and omit the files. Then
[submit the answer](run-agents.md#request-and-answer-an-item).

## 2. Read the whole waiting decision

Check `forma missing --json` again. Once `waits` is absent, substitute
the `on` value for `NAME` in both ruling commands. Leave off `rule:`.

```bash
forma show rule NAME
```

Forma [groups surprises](../../spec/decisions.md#rulings) through shared
premises in claims’ `Rests on` fields and misbehaviours of the same
world row. The links can form a chain. On Alloy, count a misbehaviour
only on a step with no matching action, including the step back around
a loop. To rule on several whole groups together, give their names as
one comma-separated argument.

Compare `Expected` with `Found` for each surprise. Review the explanation
against the original trace and retained reductions, shown shortest first.
Check each search and its bounds. The pictures use the lifecycles
confirmed now. For witness and misbehaviour questions, inspect the
target. For a TLC or Alloy path, read the schedule even without a trace.
For a journey that should happen, compare `End` with its `Meaning` and
the expected end. If a slot says `(changed since the run)` or `(gone)`,
look for the original input in the run folder or project history.

The ruling does not wait for weaker forms. To see their results, run
`forma run` for outstanding `run:<surprise>/weaker-<key>` items and
show the decision again. Check whether the agent’s ordering makes sense.
[Weaker forms](../../spec/evidence.md#weaker) and reductions help explain
the failure. Neither contributes to standing.

## 3. Choose the verdict

Suppose the `base` question for `orders/claims/one-charge` on `orders-tlc`
reports a violation. Follow the order number through the
[lost reply and retry](build-a-design-argument.md#write-the-brief).
Two requests are expected. Did the customer pay twice? Check what
the property counts. A check for at most one charge would also allow
a successful order with no charge.

- Choose **`model wrong`** if the model omits an agreed protection.
  Repair each model the surprises ran on, preserving the affected
  encodings there. Check which original base traces Forma will keep and
  confirm as [must-not journeys](../../spec/decisions.md#kept-journeys).
  Liveness claims never qualify.
- Choose **`property wrong`** if the claim or encoding counts requests
  instead of charges. At least one surprise must concern a claim.
  Restate or remove all affected claims so none remains at its recorded
  pin, or [repair their encodings](../../spec/decisions.md#expects).
- Choose **`abstraction too coarse`** if a single step for charging and
  replying hides the loss between them. Repair a page of at least one
  part or span in the ruling. Earlier `confirm` decisions lapse for
  units containing claims whose `Parts` overlap the affected parts.
- Choose **`real finding`** if the design permits a second charge.
  Only this verdict takes a target.

| `--target` | Effect of a real finding |
| --- | --- |
| Existing model key | Repair that model, even if the failure arose elsewhere. |
| `brief` | [Edit the brief](respond-to-a-brief-change.md). |
| `premise:<premise>` | Revoke earlier carries at the target pin. |
| `choice:<part>/<choice>` | Revoke only the pick’s carry at that pin. |

Before directing a real finding about a claim to a model, check that
the repaired model can cover an affected claim and support both a
property and a matching fault. An existing model can be a valid ruling
target while leaving the agent unable to complete that repair.

Review any resulting [`carry:` items](carry-premises-and-accept-risk.md)
or `pick:` items. A pick’s journeys and cells stay in place.

## 4. Record the ruling

Review the inputs under `basis.files` before ruling. Forma saves the
question, basis digest, project paths and hashes in the ruling, then
removes the closed surprise. Keep a copy of the inputs in version
control if you need the exact contents later.

Suppose you control the provider and decide to change its charge action.
At a terminal, use your name and replace `TOKEN` with the latest `shown:`
token. Choose `implementation`, `specification` or `requirement` for
the level. A real finding at `requirement` must target `brief`.

```bash
forma decide rule NAME --verdict "real finding" --level specification \
  --target orders-tlc --shown TOKEN --by "Your Name" \
  --words "Check the order number and record a first charge in one store action."
forma missing --json
```

If you rely on outside evidence, give its location and the premise in
`--basis`. An agent acting as developer or a caller outside a terminal
must also [declare a session](../../spec/decisions.md#who-decides).
If the token fails, show the decision again and review what changed.

Use the printed decision path. Its filename without `.md` is the
**ruling name** used in subsequent items. The ruling keeps what you
reviewed. Forma removes the closed surprises and their companion files
and retains the questions’ own evidence. Other surprises can still
freeze the same model.

## 5. Assign the Repair

Use the exact `repair:<ruling>/<model>` item for each model or
`repair:<ruling>` for the restatement. A `property wrong` item with a
model suffix also allows a restatement repair. A real finding on the
brief, a premise or a choice needs no agent repair.

Check `waits` and [which files remain frozen](recover-from-a-change-item.md#check-the-freeze).
Even supplying an unchanged held file causes refusal.
[Assign one target](run-agents.md#request-and-answer-an-item) to a
session that has made no decision. The model author can do this work.
Use the direction in the packet’s `item.json` under `decision`.

Every [Repair answer](../../spec/door.md#repair-answer) needs a
top-level `repair.md` containing only a table like this one.

```markdown
| Field | Value |
| --- | --- |
| Mechanism | Check the order number and record its first charge atomically. |
```

Add, change or remove a file of the target at its project path.

- For the restatement, include the [Restate pages and removals](../../spec/design.md#restate).
- For TLC or Alloy, supply slots, the complete model or both. If you
  supply any model file, include `model.md` and every engine file to
  keep. Forma removes omitted engine files.
- For a lifecycle model, supply slots, the part’s currently confirmed
  lifecycle pages or both.

The packet preserves the entire ruling. After a merge, check which
surprises it [still governs](../../spec/decisions.md#in-force). A later
ruling can take over just one. Give the agent the remaining names.

For a model on which a ruled surprise ran, have the agent read
`decision.surprises.files` in the packet’s `item.json`. Change at least
one file read by a question this ruling still covers on that model.
A rerun can have different inputs. If the ruling has no file table,
use only [evidence](../../spec/evidence.md#question-names) with the
same full basis digest as the ruling.

For `property wrong`, match each surprise to the claim and pin it read.
Set aside claims that have changed or disappeared. On each model still
owed a repair, change the encoding of one remaining claim. Check the
inputs of the remaining surprises on that model. A witness question
can omit the encoding, so you may also need to change a witness.
Leave the model’s own files, including lifecycle pages, unchanged.

You can repair an encoding on one model and restate the claims on
another. Check `forma missing` after each change. A Repair answer on
the restatement must resolve all the remaining models.

Suppose the ruling covers duplicate charges and missed refunds. You
redirect the charge claim. Its new sentence can require a fresh encoding.
Changing that encoding alone cannot repair the refund claim. Look for the
remaining `repair:` item on the model that exposed the refund problem.

For a real finding on a model, check the surprises the ruling still
covers. If any concerns a claim, include a [fault](../../spec/engines.md#fault)
for one such claim on the target model. Match the full claim name,
including its part or span. Copy `Mechanism` exactly from `repair.md`.

For Payments, change the charge action and supply a fault that skips
the check. The new fault alone would leave the base question’s inputs
unchanged. With one engine file, the answer could contain these files.

```text
repair.md
models/orders-tlc/model.md
models/orders-tlc/Orders.tla
models/orders-tlc/parts/orders/claims/one-charge/fault-skip-check.md
```

In a [model Repair](../../spec/models.md#model-repair), each supplied
slot must exist on the resulting model. A claim’s witness or fault
requires an encoding that gives a property after the repair. The slot
need not be due and the model need not be usable for ordinary runs.

To retire filled slots, list their project paths once each in top-level
`removed.md`, one per line without blanks. Omit the retired files and
supply a different slot in each affected claim, journey or world row
folder. Keep each affected claim’s encoding and, for a property, at
least one witness and one fault. Removing a slot also removes its
question evidence at every bound.

## 6. Check the affected questions

Run `forma missing` after acceptance. A change to `model.md` or any
engine file makes all evidence on that model stale. A slot change
affects the questions that read it. Check for `confirm:`, `model:`
and `slot:` items. A [filled slot](../../spec/models.md#slot-currency)
is due again if it exists on a usable model but its pins or checks
fail. If the slot no longer applies or the model is unusable, Forma
keeps it without asking for a new answer. Resolve prerequisites first.

```bash
forma run
forma account
forma box
```

For Payments, use `forma account orders/claims/one-charge`. Check that a
witness reaches the retry. On the same model and bounds look for
current results of `no violation` on the base question and `violation`
on the new fault. The expectation for the fault is `caught`. Check
`matches: true` in its evidence. A TLC type violation alone cannot
satisfy that expectation.

Check the new fault individually. A different fault can already satisfy
the [`controlled` condition](../../spec/account.md#standing).

If the claim questions do not run, check the
[journey rules](../../spec/evidence.md#questions) and skipped work. An
open surprise anywhere on the model prevents
[establishment](read-the-account-and-the-box.md) there.

Changed bounds can give a question a new name and require a new carry.
TLC omits the `constraint` row for liveness. Changing only that row
preserves the liveness question’s name and [bounds pin](../../spec/decisions.md#carry)
but changes `model.md`, so its evidence still loses currency.

## 7. Check whether the brief states the mechanism

Once the model repair of a real finding is met, look for
`brief:<ruling>/<model>`. You can decide immediately. Use the item’s
`on` value for `REPAIR` and a fresh token from the matching showing.

If the brief states the mechanism, give the same distinct passage
addresses to both commands, one per line. The original Payments brief
leaves the provider’s behaviour open. To adopt the check, append a
section headed `## Atomic recheck` to `design/brief/orders.md`. State
that the provider checks the order number and records the charge in
one store action, charging only if the order has no charge yet.

```bash
forma show brief REPAIR --words "design/brief/orders.md#atomic-recheck"
forma decide brief REPAIR --choice stated --shown TOKEN --by "Your Name" \
  --words "design/brief/orders.md#atomic-recheck"
```

Check for the new `passage:` item. The
[brief decision](../../spec/decisions.md#the-brief-decision) lapses if
a named passage changes hash or ceases to be citable.

If you accept the omission, show the decision without words and give
your reason only when recording it.

```bash
forma show brief REPAIR
forma decide brief REPAIR --choice accepted --shown TOKEN --by "Your Name" \
  --words "The provider owns the choice of store operation."
```

Read `forma box` again. Under every claim established on that model,
look for the mechanism and `the brief states it` with the addresses,
`not in the brief, accepted` with your reason, or `not in the brief`
while no decision applies.
