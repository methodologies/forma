# What goes wrong between the steps

<a id="shapes-what-goes-wrong-between-the-steps"></a>

A member reports two charges for one library fee. The library's records
show two requests to the card provider. A lost reply could explain the
second request. To explain the member's loss, follow both requests as
far as the provider and count the charges it made.

Try two histories with the same fee and amount.

1. The provider charges the card. Its reply is lost. The desk sends the
   same request again, with the same key. Look for the record the provider
   consults on the second attempt. If it returns the first result, the
   desk gets a receipt and the member pays once.
2. Two desks each see the fee as unpaid. Each sends a request with a
   different key. The provider charges once for each key. Every retry
   could return the right receipt and the member would still pay twice.

If the record expires, try the first history with a retry just after
expiry. In the second history, deliver every reply promptly, but let
both desks send before either has heard back. Keeping the record longer
cannot prevent that race. The provider can honour “at most one charge
per key” while the library breaks “at most one charge per fee”.

Use the [seven questions about interactions](principles.md#6-between-the-steps)
on each action, shared record and exchange. A **failure shape** names a
pattern worth investigating. Several can account for the same loss.

## The shapes

| Shape | How the loss arises | Case that helps locate it |
| --- | --- | --- |
| Double charge or booking from a race | Two buyers see the same seat free and both pay. One buyer submitting twice can start the same race. | Let both attempts read before either commits. Then try the second after the first commits. |
| Lifecycle hole | A cancellation goes through after dispatch, a refund exceeds the part shipped, or an order leaves a final phase. | Try the same action on either side of dispatch. Check for conflicting statuses held in separate records. |
| Permission gained or lost through a transition | Moving a document, changing a role or restoring a grant gives someone access they never had or locks out an owner. | Follow both the person who should lose access and the one who should keep it. Try revocation followed by a new grant. |
| Tenancy leak | A chain of relations or a shared service exposes one tenant's data to another. | Give two tenants the same local identifier. Follow the result through a queue, a shared job, a replica and failover. |
| Retry that is not idempotent | A second attempt repeats an effect whose outcome the caller never learnt. | Lose the request before it arrives, retry while work is in progress, then lose just the reply after the effect. Compare the effects in all three cases. |
| Webhooks out of order or twice | An older event replaces newer information, or the receiver applies one change twice. | Reverse two distinct changes. Separately redeliver one event, then try two event identifiers for one change where the provider allows it. |
| Half-applied saga | A later step fails after an earlier one committed, or compensation undoes only part of the work. | Stop after each commitment. Let a delayed success arrive after an attempt to undo it. |
| Split commit across services | One participant commits while another aborts. A participant left waiting for the decision can block other work. | Have one participant refuse to prepare. Separately lose the decision after all have prepared and inspect who still holds locks. |
| A global rule broken three components away | Several features each respect their local rule while their combined effects bypass a limit. | Use credit in two channels before either reports the sale to accounts. Compare total exposure with the limit. |
| Expiry racing a completion | Both actions can start from a hold. One completes on an earlier observation after the other has already taken effect. | Try both orders at the deadline. Check whether a paid seat becomes available again or a released seat can still be confirmed. |
| Deadline or timer hole | A delayed, lost or reordered tick leaves a hold in force or a trial still open. | Attempt the protected action after the deadline but before the sweep. Check separately when the capacity becomes available. |
| Time of check to time of use | An actor relies on an earlier lease, balance or permission after it has changed. | Pause just after the last check, revoke the right and resume. Identify what the resource checks when it acts. |
| Exactly-once mechanism defect | A restart resets a sequence, or a call succeeds before the caller records the key. The design repeats or loses work despite its protection. | Stop on either side of the durable write. Compare the identity and result available to the next worker. |
| Work lost at a crash | A consumer acknowledges before it stores the work or its effect. The sender stops trying and a paid order goes unfulfilled. | Stop just after acknowledgement. Look for a durable obligation elsewhere, particularly with at-most-once delivery. |
| Abandoned flow | A customer leaves after paying. Only the customer could have created the order or released the hold. | Let every service keep running and the customer never return. Identify who can finish or undo the work. |
| Store anomaly | Concurrent transactions leave a wrong balance or count, or make a decision on values that never held together. | Write down the reads and commits that the store permits. Check whether the writers changed the same record, different records or the result of a search. |
| Stale or backward read | A replica or cache supplies an old value and someone acts on it. A write may appear to vanish. | Compare the version returned with the last commit, the reader's own write and the reader's previous observation. These can all differ. |
| Ownership hole | An object has no owner, a cycle of owners, or a sole owner who can give up access and never recover it. | Follow the chain to someone who can administer the object. Let the last two owners leave concurrently. |
| Migration that loses or merges records | An old record has no successor, or two old records share one. | Match identities in both directions. Drop one record and copy another twice to see whether a check on counts notices. |

Use [Stores](stores.md) to identify the permitted anomaly and
[The world](world.md) to check what an outside party can do at this
particular exchange. A second delivery, for example, can be entirely
consistent with a queue's guarantee about duplicate sends.

## Our own services stop too

Suppose the library records the fee as paid and then sends a receipt.
A stop between those steps leaves a paid fee. A history in which the
second step simply never happens can show that the member is still
waiting. It can also leave the unsent receipt in memory, ready for a
worker that will never return.

To test recovery, let a new worker start with only what survived. A paid
flag tells it that the member paid. The same flag would be present if
the first worker had sent the receipt and stopped before recording the
send. If the new worker always sends a receipt, it risks a duplicate.
If it never sends one, the member in the first history goes without.
Identify the observation or the protection at the receiver that lets
the worker act safely.

The misbehaviour menu applies to a `world` actor, service, queue or clock.
A strike on the queue cannot prevent the team's own worker from stopping.
Give a restart, takeover or compensation its own action where the brief
describes one. If the restatement has no way to represent the loss of
memory or the recovery, say which claims that leaves open. See
[where to separate actions](restate.md#set-the-grain-of-the-actions)
and [what a step may read](model.md#what-a-step-may-read).

## Using a shape

- **Restating.** Name who can lose what. Write the claim the brief
  supports, propose a `must not` journey to show a particular loss, or
  [pose a choice](restate.md#between-the-steps) if two readings lead to
  different outcomes. Bring an unresolved risk to the developer.
- **Planting a fault.** Identify the [mechanism](mechanisms.md#shapes-and-the-mechanisms-that-answer-them)
  the design actually uses. Remove that protection alone and check that
  the claim about the loss catches the fault. Keep the ordinary success
  and the attempt that puts the mechanism to the test within the bounds.
- **Explaining a surprise.** Find the [first wrong step](explain.md#read-the-trace-by-the-first-wrong-step)
  before naming the shape. Recommend considering related surprises
  together when the same cause and repair account for both. Forma groups
  them by shared premises or misbehaviours of a common world row. The
  developer decides whether to rule on several groups together.
