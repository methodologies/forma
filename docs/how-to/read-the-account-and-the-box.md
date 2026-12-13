# Read the account and the box

Before you implement a [design claim](build-a-design-argument.md), find the
behaviour the model protects, the assumptions your code must preserve and
any evidence against the design. Use `forma account` for that review.
Read [the box](../explanation/the-box.md) for the conclusions you can
pass on.

With [Forma installed](set-up.md), start in the checkout root. This guide
uses [Paperclip ERP](../../examples/paperclip-erp/README.md). In your own
project, start in its root and use the names from `forma account`. These
commands read saved work. Add `--json` to any Forma command below for one
JSON object.

```bash
cd examples/paperclip-erp
forma account
```

## The account

Start at **Models**. A failed journey rule can hold up every claim on a
model. Then read **Open** in each part and span for claims neither
established nor accepted, journeys that need attention, surprises and
other work. Check **Left out** even when every brief passage has coverage.
An omission counts towards coverage.

### Follow a claim to its evidence

```bash
forma account orders-and-accounts
forma account orders-and-accounts/claims/durable-invoices
forma account orders-and-accounts/journeys/payment-before-invoice
```

The first command lists each model covering a claim or journey in the
span. In this project, follow `stock-to-cash` into the claim and journey
readings.

1. Compare **Page** with **Standing**. The invoice claim requires Finance
   to retain the obligation until it issues the invoice. It also requires
   the correct customer and amount. A search for missing obligations alone
   could miss a bill sent to the wrong customer.
2. Read each model line. One supporting model puts a claim under
   **Established**. Check the failures on the others. Follow `conforming`
   back to **Models** in the span reading. If no model covers
   all the claim's parts, look for `cover:`.
3. Match each outcome in **Evidence** to its question and currency. On
   `stock-to-cash`, look for `no violation` on the base question and a
   violation of `Property` when the fault removes the obligation from
   collection. That violation means the property caught the defect.
   One witness reaches a part-paid invoice with a retry of the invoice
   request pending. It leaves open when the retry arrived relative to
   payment and what processing it would do. If a line says `not current`,
   [find what is due](#what-is-missing) before relying on it.
4. A confirmed journey needs at least one covering model and must conform
   on every covering model to appear under **Established**. On
   `stock-to-cash`, check that `path-to-6` reached collection and
   `refusal-at-7` found payment before invoice issue `not enabled`. Both
   results must be current on the same model bytes and bounds. Without
   the first, refusal could mean nobody can collect the shipment.
   [What a result says](../explanation/evidence-and-standing.md#what-a-result-says)
   explains how to check starts, bindings and ends.

Where the Markdown marks a claim `an addition`, check its citations and
[separate confirmation](confirm-the-restatement.md). The mark appears
when `Origin` is `added` or when every citation is to a
[supplied source](../../spec/design.md#coverage), even if the page says
`stated`. It says where the claim came from. Read its standing separately.

For an established claim, read each supporting model's bounds, faults
caught, witnesses reached, premises, repairs and search details. For
liveness, check the fairness terms against what can make the participants
act. Under **Accepted**, read who accepted the risk, when and why. The
model lines still show the failed [conditions for standing](../explanation/evidence-and-standing.md#standing).

### Follow an assumption in both directions

```bash
forma account orders-and-accounts/claims/durable-invoices --json
forma account stock/premises/serial-commits
forma account stock
```

`thing.premises` gives the premises of the page and its models.
`stock/premises/serial-commits` assumes that each operation commits all
its effects together. Check **What rests on it**. If dispatch can commit
a movement before Finance records the obligation, review every dependent
claim. Under **Assumed** in the part, check the class, provider, falsifier
and carry or pick. **Decided** gives the decisions and their states.
Use **Lifecycles** to follow a journey through the phases and moves.

For a carry with a supporting claim, follow `carry.basis` to that claim
with `forma account` and `--json`. Its `thing.carries` lists the reverse
links and whether each counts. If the carry loses independent support,
the premise has no `carry` field. Read the reason and basis in the Markdown
under **Assumed**. A [strike](carry-premises-and-accept-risk.md#strike-a-misbehaviour)
can still exclude a failure while the premise reads `not carried`.

### Investigate a surprise

Read an open surprise under **Open**, or under **Models** for phases
and facts. Compare the original result with any shorter traces. Look
for `explain:` if an explanation is due. Once Forma accepts it, the
Markdown shows the full explanation, its path and the agent's recommended
verdict and level. Test the proposed mechanism against the steps before
you [rule](rule-on-a-surprise.md). Where the account names
`the weakest that fails`, read the other [weaker forms](../explanation/evidence-and-standing.md#surprises)
too. Even if none has failed, a form marked `not yet run` or `unanswered`
could still change your diagnosis.

For a closed surprise, find the ruling under **Decisions**. For example,
run the following and open the `path` of each `rule` in `thing.decisions`.
The ruling's **Shown** section preserves the explanation the developer
reviewed. Compare the [missed fault](../explanation/evidence-and-standing.md#what-a-missed-fault-tells-you)
there with the later evidence.

```bash
forma account accounts/claims/receipts-once --json
```

## The box

```bash
forma box
```

Find the exact claim and each supporting model. Take the bounds, premises
and [repair mechanisms](../explanation/the-box.md#why-the-box-names-the-mechanisms)
with it. Under **Premises carried**, turn each relevant falsifier into
an observation you can check in the software. If an accepted claim is
absent, check the premises named on its page. All must count before it
can appear as `accepted and not examined`.

### Compare the independent examination

```bash
forma read
forma subject claim:recoverable-invoice
forma handoff collection-retry
```

Compare `prove-collection-receipts` with `forget-issued-work`. In
`shipment_receipt`, dispatch and Finance both remember the collection.
Spock and Z3 proved all 144 obligations for one order and two fixed
shipments with serial, atomic commits. Eventual issue of the invoice
remains open.

In `pending_as_receipt`, Finance consults only pending work. Issuing
the invoice clears that work. Spock found a counterexample to
`State::one_of_each`. After a lost reply, retrying shipment A creates a
second obligation while the movement count stays at one. Both results
can hold because Finance remembers different facts in the two models.

Check which record your implementation consults. Drop the reply after
commit and retry the same shipment in two trials, once before invoice
issue and once after. Check for exactly one movement and one obligation
ever created for that shipment. A single invoice at the end can hide a
second obligation. Check that Finance can recover the obligation before
issue. Check the customer and amount separately. The
[native answers](../reference/native-questions.md#operations-and-outcomes)
give the design claim no standing.

If you use Intent, read the handoff for the full Check ID too.

```bash
forma handoff behavior:collect-shipment:one-obligation
```

The [Check](../../examples/paperclip-erp/intent/behavior/collect-shipment.md#check-one-obligation)
also fails if collection succeeds with neither an obligation nor a way
to recover it. [Review the connection](review-a-check.md) and apply the
whole Check to the software using the method in force. Neither handoff
runs a test or files a report.

## What is missing

```bash
forma missing
forma missing --json
```

Follow each [item](../reference/items.md) to its supplier and anything
it waits for. After the local allowance, look for agent work, runs, your
decisions by checkpoint and finally changes anyone can resolve. The JSON
includes items beyond the inbox cap in full.
A stale claim result may have no `run:` item of its own. Check for a
missing slot, failed journey rule or open surprise first. For
`unanswered:`, read the reason before allowing more time or memory.
A larger allowance cannot repair a faulty model.

Local spending and refusals appear beside the account. They stay out
of the box and the diff. An empty list of items leaves you responsible
for checking the model against the design and the code.

## What changed

In a Git checkout, compare the design account with the commit that added
the latest decision, or name a commit explicitly.

```bash
forma diff
forma diff HEAD
```

If the latest decision is uncommitted, use the explicit comparison.
Outside Git, give the path to an earlier project folder instead. Read
**Went stale** for a loss of standing on just one model. Under
**Changed outcome**, check both results for currency. Even stale answers
can appear there. Read **Opened** and **Closed** for items and surprises,
then **Waits for the developer**. A line can appear under several changes.
The [diff](../../spec/account.md#diff) cannot tell you their sequence.

Both sides use recorded versions and skip regenerating inputs. Compare
**as recorded** and **here** in [Explorer](explore-a-project.md) if the
diff leaves a change in local standing unexplained. For changes to a
named examination, compare its [saved revisions](../reference/native-questions.md#currency-and-history)
and review any linked Checks separately.
