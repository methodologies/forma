# The box

A claim can appear in `forma box` while another model of the same design
still shows a way to break it. The box names the models that establish
the claim. The [account](../how-to/read-the-account-and-the-box.md) shows
every covering model, including the failures. Read both before deciding
which behaviour to implement.

Under `What the software may be said to guarantee`, the
[box](../../spec/account.md#box) distinguishes two reasons for including
a claim.

- **Established.** At least one model meets all seven
  [conditions for standing](evidence-and-standing.md#standing). Each
  supporting model has its own bounds, premises and repair mechanisms.
  Keep them together. A successful search on one model cannot borrow
  a witness from another.
- **Risk accepted.** No model establishes the claim. The
  developer accepts the risk and every premise named on the claim page
  counts as carried. The box marks the claim `accepted and not examined`
  and gives the premises, who accepted the risk, when and in what words.
  The label describes the basis for including the claim. The account
  can still contain partial searches or a violation.

**Premises carried** lists every premise whose carry counts, including
bounds, store assumptions, choices, strikes and spans. Each has a
falsifier, an observation that would show the premise false. A bounds
carry takes responsibility for extending a conclusion beyond the search.
The engine still examined only the stated bounds. The box ends with
[what the account cannot know](../../spec/account.md#cannot-know).

If a claim is missing, check its account. A model may admit a violation,
lack a way to express the requirement or depend on an unsupported premise.
Check the model names again after a change. A claim can stay in the box
after losing support on the model that most closely represents your code.

## Why the box names the mechanisms

In [Export Ticket](../../examples/export-ticket/design/brief/overview.md#claim-design),
a service checks that a ticket is active. Later it creates a receipt
using the remembered check. Expiry can occur between those operations.
The brief forbids a new receipt after expiry, yet the operation it
describes permits one.

From the checkout root, inspect the journey and the claim separately.

```bash
forma --project examples/export-ticket account export-ticket
forma --project examples/export-ticket account export-ticket/journeys/no-late-creation
forma --project examples/export-ticket account export-ticket/claims/no-creation-after-expiry
forma --project examples/export-ticket box
```

The [ruling](../../examples/export-ticket/design/parts/export-ticket/journeys/no-late-creation/decisions/20261112T033610Z-rule-bbb6826c3c80.md)
records that TLC found completion enabled after expiry. The repair
checks that the ticket is still active in the same atomic store action
that creates the receipt and marks the ticket claimed. The
[developer accepted the difference](../../examples/export-ticket/design/parts/export-ticket/journeys/no-late-creation/decisions/20261112T035321Z-brief-1e457de59e89.md)
between that mechanism and the brief. This `brief` decision concerns
the written design. The repaired model still relies on the atomic check.

The later TLC run reached the check and expiry at `path-to-2`. It found
completion `not enabled` at `refusal-at-3`. That answers the question
about this journey. The [recorded search](../../examples/export-ticket/README.md#read-the-limits)
for valid phases ran out of time after 1,800 seconds. Its `unanswered`
result prevented every claim on this model from meeting `conforming`.
The repair still matters even with no claim in the box. Check **Models**
for the rules that fail on your machine.

When a model does establish a claim, the box lists every mechanism
added to that model by a completed repair of a `real finding` whose
ruling remains in force. This is a list for the whole model. It does
not tell you which mechanisms are necessary for this particular claim.
The [`brief` decision](../../spec/decisions.md#rulings) determines how
each reads.

| Wording | What to check for this repair |
| --- | --- |
| `the brief states it` | Follow the cited passages. Do they place the check and the write in the same operation? |
| `not in the brief, accepted` | Read the developer's reason. Preserve the mechanism when implementing the repaired design. |
| `not in the brief` | No decision is in force. Find the `brief:` item. A previous decision may have lapsed after a change to a cited passage. |

## What it never says

Forma reserves the word `guarantee` in its own output for the box's
heading. It preserves the developer's claim as written. The software
needs its own evidence.

A correct implementation of the original description could reproduce
the failure. Even adding a second check leaves a race if the store
can commit expiry between that check and receipt creation. Inspect
the transaction boundary on both the ordinary and the
[retry path](../../examples/export-ticket/design/brief/changes/v2.md).

Exercise the distinction in the software. Let a request pass its check,
commit expiry and then resume completion. No receipt should appear.
In a second trial, complete before expiry, lose the reply, expire the
ticket and retry with the same key. Check that the recipient can recover
the original receipt and that the store created only one. Refusing
every expired request could pass the first trial and fail the second.

Expiry here is an event. A requirement about a wall-clock deadline would
also need evidence connecting that event to the clock. Keep such gaps
and contrary [examination handoffs](../reference/commands.md) with the
conclusion you pass on. A native operation can expose a missing case
without changing the box. If the project uses Intent, [apply the Check](../how-to/review-a-check.md)
to the implementation using its effective method.
