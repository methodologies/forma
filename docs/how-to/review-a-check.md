# Review a Check and hand on the result

An Intent **Check** states what the software must do and how to tell
whether it does. Here a customer who retries a payment must pay exactly
once. Link two examinations to the Check, one for a duplicate charge
and one for a missing charge.

[Forma includes Intent](set-up.md). You can link a question in prose
before you have a model or engine.

## Find or create the Check

In an existing project, run `forma checks` at the project root. If you
already have the Check, [read it](#read-the-check) using its full ID.
Substitute your own IDs and reasons below. Keep your existing records.

For the example, start outside any Intent project. Create a fresh folder.
If you have the `orders` project from [Start a project](start-a-project.md),
work in that folder and skip the first line.

```bash
mkdir payment-review && cd payment-review
mkdir src
forma intent start --code-root src
```

Stay in the project root. `--code-root src` confines Intent's code
inspection to the new source folder. Create a Behavior with the Check
and a Blueprint recording how the client identifies a retry.

```bash
forma intent create behavior Payments &&
cat > intent/behavior/payments.md <<'EOF'
---
{"id":"behavior:payments"}
---
# Customers pay once per order

A customer can retry a payment after losing the reply.

## Lost reply

The provider accepts the payment before the reply is lost.

### Check charge-once

**Claim.** After a successful payment, a lost reply and one retry, the
customer pays for the order exactly once.
**Holds when.** The settled ledger shows one charge for that order.
**Fails when.** The ledger shows no charge or more than one.
**Evidence.** Drop the reply, retry and count settled charges. Use a fresh
order for each retry time from minute 0 to minute 15.
**Limits.** One retry reaching the provider 0 to 15 whole minutes after
acceptance.
**Applied by.** test
EOF

forma intent create blueprint 'Retry keys' &&
cat > intent/blueprint/retry-keys.md <<'EOF'
---
{"id":"blueprint:retry-keys"}
---
# Reuse the order key

The client sends the same key on both requests for an order.

## Decision

The provider recognises the key for 20 minutes after the first charge.
A fresh key would let the provider charge again.

## Relations

- serves behavior:payments
EOF
```

## Read the Check

```bash
forma intent validate
forma checks
forma checks behavior:payments:charge-once
forma intent read behavior:payments
```

Fix any validation errors before linking. Expect two records and one
Check. Its full ID joins `behavior:payments` to `charge-once`. Here the
Check declares `test` and has no test tied to it. Find or write one that
catches both zero charges and two. If a Check declares `judgment`, a
test tied to it stays inactive. A reviewer must still judge the Check.

## Link the examinations

Use `forma read` to find existing examinations. If you have no
`lost-reply` examination yet, start one.

```bash
forma init lost-reply "Can a retry after a lost reply charge the same order twice?"
```

Start a second examination for the missing charge. Forma tracks the
Check's own record automatically. Only `lost-reply` relies on the key
policy, so give that link the Blueprint's **record ID** in `--relies`.

```bash
forma init ledger-recovery "Can recovery lose a charge that the provider accepted?"
forma link lost-reply behavior:payments:charge-once \
  --because "A retry with an expired key can add a second charge." \
  --relies blueprint:retry-keys
forma link ledger-recovery behavior:payments:charge-once \
  --because "Recovery could erase the only charge for the order."
forma checks behavior:payments:charge-once
forma read lost-reply
```

From the Check, look for both names. From `lost-reply`, look for the
saved claim, your reason and `Relies on blueprint:retry-keys`. Both
links say `current` even if neither examination has a model.

## Decide what needs doing

In the example, record a new requirement for retries after a restart.

```bash
cat >> intent/blueprint/retry-keys.md <<'EOF'

## Restart

After a restart the client recovers the original key from the saved order.
EOF
forma intent validate
forma intent read blueprint:retry-keys
forma checks behavior:payments:charge-once
```

Look for `Record meaning changed for blueprint:retry-keys.` Only the
`lost-reply` link goes to `review`. The `ledger-recovery` link stays
`current`. Read the link and each native answer separately.

```bash
forma checks behavior:payments:charge-once --json
```

- **Review the link.** In each examination, read `links[].review`.
  Compare the linked revision, Check, method, tests and named records
  with the current ones. If the Check is `missing` or Intent is
  `unavailable`, investigate using the saved claim. You need a live
  Check to renew the connection.
- **Check the native answer.** With only prose, `questions` is empty.
  For each native question, `result: null` means there is no matching
  run. A saved result with `current: false` needs a fresh run. If you
  have the [payment model](start-a-project.md#model-the-retry), inspect
  its saved inputs before running `forma examine lost-reply retry`.

In the payment model, changing the Blueprint leaves the TLC answer
current. Rerunning TLC leaves the link under review. The model assumes
the same key on both requests. If a restart produces a fresh key, the
provider can charge again even while the original key is valid.

If you need the previous reason for the link, save the current examination
record and the Intent records together in version control. Renewing or
removing a link replaces the live record without creating a revision.

If the examination still helps you assess the Check, renew the link
with its limit. Repeat all extra record IDs, separated by commas.
Omitting `--relies` clears that list.

```bash
forma link lost-reply behavior:payments:charge-once \
  --because "We examine expiry assuming the client reuses the key after restart." \
  --relies blueprint:retry-keys
```

## Hand on the result

```bash
forma handoff behavior:payments:charge-once
forma handoff lost-reply
```

The first handoff gathers the examinations for this Check. The second
follows one examination to its Checks. With only prose, both concerns
remain open. Include any results, their revisions and assumptions, even
where they disagree. Give the next person a concrete test to run.

> Drop the reply after the provider accepts payment. Restart the client
> before the retry and compare the two keys. Count settled charges for the
> order. A duplicate or a missing charge fails the Check. Checking expiry
> alone cannot show that the key survives a restart.

Apply the whole Check to the software using Intent's effective method.
For a code change, follow `forma intent guide using`. In a Git project,
`forma intent checks` selects Checks for the change and supplies a report
form. If Git cannot tell what changed, give the paths, for example
`forma intent checks src/payments.js`. Linking alone cannot select a
Check for a change. A Forma handoff runs no test and files no report.

## Remove a link

If you linked the wrong examination, remove just that connection. Try
this in the example after reading the handoff.

```bash
forma unlink ledger-recovery behavior:payments:charge-once
forma checks behavior:payments:charge-once
forma read ledger-recovery
```

Only `lost-reply` remains on the Check. `ledger-recovery` keeps its
revisions and any runs. Its former reason for the link is gone. You can
unlink even if Intent is absent. Track `intent/` and `.forma/examinations/`
together when sharing the project.

After you remove the last link, a live Check remains available with no
linked examinations. If the Check is also gone from Intent, Forma can
no longer select it by ID. Read each examination by name.
