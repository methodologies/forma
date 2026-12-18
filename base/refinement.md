# Refinement of a delivery promise

A reminder promise depends on three quantities. Track the current
occurrence, the number of acceptances and whether the app has
finished this occurrence. In a two-occurrence model the receiver may
accept once per occurrence. Finishing requires acceptance. A snooze
starts the next occurrence.

A design adds attempts, interruptions, receipts and a queue mark. Those
extra steps introduce histories that the simpler promise never mentioned.
A **refinement mapping** says what someone observing the original promise
would see at each point in one of those histories.

## Draw the correspondence

| Design action | Visible effect |
| --- | --- |
| Send with a new key | One acceptance |
| Retry with a remembered key | No visible change |
| Stop and lose the reply | No visible change |
| Mark the entry | Finish the current occurrence |
| Snooze after completion | Start the next occurrence |

Project the current occurrence, acceptance count and completion flag.
Hide the request in flight and the remembered key. Several different
design states can have the same visible state. A step that leaves the
visible state unchanged is called a stuttering step. Check that the
specification admits the relevant stuttering.

In a design file called `receipt.spock`, import `promise.spock` with
`use promise {}`. Give the design a function `Service::visible` that
constructs the specification state. Inside the selected design model
declare `refines = [promise::delivery via Service::visible];`. The
[refinement experiment](../spec/checks.md#experiments) names the direct
import, specification, mapping, preserved effects and hidden detail.
Forma checks the mapping Spock actually selected.

## Attack both sides

If an interruption forgets the receipt, the next attempt can increase
the acceptance count twice for one occurrence. If a snooze reuses the
key, a later mark can finish an occurrence the provider never accepted.
Both histories refute the correspondence, for different reasons.
Check the precise violation. A separate invariant failure may have
stopped the search before it examined this mapping.

Now imagine projecting only the queue mark. The first error can
disappear from view. A useful mapping lets the reader reconstruct
everything needed to judge the original promise. Test that choice
by removing each protection and following the visible steps.

## Join two comparisons carefully

Suppose a worker prepares a request in memory, submits it and
saves the acknowledgement. A restart can discard the preparation
or a received reply. On the provider side there is no step called
*prepare*. A worker preparing the same key again can leave every
provider field unchanged.

Project the worker to a provider state by retaining the last key,
the acceptance count and whether a reply is waiting for a queue
mark. A restart before submission can leave the projected state
alone. One after submission can lose the waiting reply. Losing the
provider's receipt too would reveal a step the provider never offered.

The worker must preserve the provider protocol. The provider must
preserve the visible promise. Read the specification
at the end of the first comparison alongside the starting model
of the second. If the first permits receipt expiry and the second
assumes permanent receipts, two favourable results still leave a
gap. Compare initial states, allowed actions and constants before
carrying an argument across the boundary.

For a critical guarantee, give it a direct check. Project the worker
straight to the visible promise. Read the count and completion flag
from the worker's own state. Try letting the worker and its immediate
specification both forget an acceptance after completion. The lower
comparison can still succeed. A separate provider model that never
forgets can still preserve the promise. The direct check should expose
the loss. It protects against a change to either side of that join.

## Test progress separately

A safe design can repeatedly send, lose the reply and retry. The
projection may remain at one acceptance with no completion forever.
A check of the mapped initial states and permitted steps leaves this
possibility open.

In this loop a mark becomes enabled on every send and loses its chance
on every interruption. Weak fairness for marking only obliges it to run
when it stays enabled. Strong fairness also obliges it when enabled
infinitely often. A liveness experiment can show the difference. The
stronger assumption needs an operational reason. An independent recovery
worker or an interval long enough to complete may be worth modelling.

A refinement check relates two models. To investigate the running
software, decide which part of the mapping an
[implementation observation](implementation.md) can measure.
