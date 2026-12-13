# Claiming an export ticket

A recipient claims a prepared export. A successful claim creates a
durable receipt. The response can disappear after the store commits.
On retry the recipient needs the original receipt, even if the ticket
has since expired.

This project begins with a [design brief](design/brief/overview.md).
The [change to the retry rule](design/brief/changes/v2.md) adds a second
way to create a duplicate. The design argument stands on its own.
There is no Intent project or independent examination here.

## Read an interrupted claim

Run the commands from this directory with [Forma installed](../../docs/how-to/set-up.md).

```bash
forma account export-ticket/claims/no-creation-after-expiry
forma account export-ticket/claims/retry-preserves-receipt
forma box
forma-explorer serve
```

Open **Brief** and follow the ticket through its lifecycle. Compare the
two histories at expiry. If a request passed its first check but never
committed, completion must refuse to create a receipt. If the store
already committed, the same key can retrieve the receipt. The expiry
flag alone cannot distinguish those histories.

## Read the limits

The model covers one ticket, two request keys and at most one retry
for each key. It permits at most three attempted receipt creations and
one expiry event. Losing the reply leaves the store unchanged.

The recorded paths show particular sequences through the design. The
search for agreement between the model and the declared phases ran
out of time at 1,800 seconds. Its result is `unanswered`. That missing
evidence leaves all five claims outside the box. Read the
[standing conditions](../../spec/account.md#standing) before drawing
a conclusion from an individual path.
