# Paperclip ERP

At Coil & Clip, collecting a shipment moves the cartons out of stock
and commits Finance to invoice the customer. A lost reply can cause the
warehouse to submit the same collection again. By then Finance may have
issued the invoice and cleared its queue.

The project contains an examination of that retry and a design argument
covering stock, orders and accounts. Read both from this directory.

## A receipt that survives the queue

```bash
forma read collection-retry
forma subject claim:recoverable-invoice
forma handoff behavior:collect-shipment:one-obligation
```

Start with `before-and-after-issue`. Spock finds a path in which the
warehouse retries on both sides of invoice issue. Dispatch and Finance
recognise the shipment by a receipt they keep after the queue entry
disappears.

In `forget-issued-work`, Finance recognises a shipment only while work
is pending. Compare the two histories for shipment A.

| Recorded run | Events after collection, in order |
| --- | --- |
| Spock · `forget-issued-work` | The reply is lost. Finance issues the invoice. The warehouse retries. |
| Quint · `sample-queue-replay` | Finance issues the invoice. The reply is lost. The warehouse retries. |

By the time the retry arrives, Finance has cleared the pending work in
both histories. Dispatch still recognises the shipment. The retry leaves
one stock movement, one invoice and a second obligation to invoice.

For the receipt model Spock checks 324 distinct states without a
violation. Spock and Z3 discharge all 144 proof obligations. The model
fixes one order, two shipments, four cartons and one batch. Its commits
are atomic and serialised. It leaves eventual invoicing open.

The [Intent Check](intent/behavior/collect-shipment.md) also fails if a
successful collection leaves Finance with neither an obligation nor a
way to recover it. Compare the model's stored facts with the
[accounting requirements](design/brief/accounts.md). The wider design
requires the correct customer and amount as well.

## From stock to payment

Read the [brief](design/brief/overview.md) and follow the
[business stories](design/brief/stories.md) through the design.

```bash
forma account orders-and-accounts/claims/durable-invoices
forma account accounts/claims/receipts-once
forma missing
forma box
```

The second claim concerns a **bank receipt**. It limits how a payment
reduces an invoice balance. Follow its two rulings from the model repair
to the property repair. The revised property catches both planted faults.
The developer still needs to consider the premise beyond the checked
bounds. Three other claims have no encoding.

Eight of the twelve design claims are established. Read the premises
alongside each conclusion. The shipment proof contributes its own evidence
to the [examination](../../docs/how-to/explore-a-project.md#compare-a-search-a-proof-and-a-sample).
The standing in the box comes from the design's separate runs and decisions.
