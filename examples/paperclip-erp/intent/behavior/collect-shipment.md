---
{"id":"behavior:collect-shipment"}
---
# Collection moves the cartons and commits the invoice together

At carrier handoff a shipment leaves the warehouse once. Finance can still
find what the customer owes when the first reply is lost.

## Outcome

Collection must recheck the batch release and order, remove the reservations
and create exactly one durable obligation to invoice the shipment.

### Check one-obligation

**Claim.** Repeating collection never creates a second invoice obligation
or removes the cartons twice.

**Holds when.** The warehouse repeats the same collection after a lost reply
and the shipment still accounts for exactly one movement and one obligation.

**Fails when.** A second movement or obligation appears, or collection
succeeds with neither an obligation nor a way to recover it.

**Evidence.** Read the stock, dispatch and accounts journeys together.
Compare the movement and obligation against the shipment identity.

**Limits.** Physical handoff and authorisation are treated as one event.
The payment rail is outside the model.

**Applied by.** judgment
