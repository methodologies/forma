# Mechanisms and their costs

<a id="mechanisms-what-designs-use-against-each-failure-and-what-each-costs"></a>

Two desks can charge the same library fee before either learns that the
other has acted. Suppose the library adds a unique constraint so it can
store only one payment for the fee. The order of the writes matters.

If the desk charges the card first, the library can end up with one
record and the member with two charges. Now have the desk mark collection
as “in progress” before charging. It can stop just before the charge or
just after it, leaving the same entry in the library's records. The
next desk needs a way to distinguish those outcomes or to repeat the
request safely.

A **mechanism** is what the design does to prevent a particular failure,
detect it or recover from it. Place it at the step where it changes the
outcome. Name the actor, the information available there and what can
still go wrong. The [index by failure shape](#shapes-and-the-mechanisms-that-answer-them)
suggests alternatives. Check where the design specifies the protection
before modelling it. Look at the action, the lifecycle cell and any
pick or ruling by the developer.

## Three rules for every entry

1. **A mechanism that needs a step of its own cannot enter by a model
   repair alone.** On TLC and Alloy the Actions table has one row per
   action of each part covered, and no others (engines contract
   §model-actions). Sending, retrying, reconciling and releasing a hold
   each need an action if they can happen independently. Hiding one
   inside another operator or an Alloy fact changes the design.
   If the brief describes the step and the restatement missed it,
   recommend `abstraction too coarse`. If the design allows the loss and
   preventing it needs a new step, describe the `real finding` and
   recommend changing the brief. Keep [the model](model.md#one-operator-for-each-action-row)
   faithful until a decision directs a repair.
2. **A fault cannot split a step.** If a lock works only because the
   model has made a read and a later write indivisible, there is no
   lock test to remove. Where the design separates the actions, keep the
   earlier observation in the actor's state and show what the later
   action tests, such as the owner of the lock or the current version.
   If indivisibility alone guarantees the claim in this model, report
   why the fault cannot test it. Review the
   [grain of the actions](restate.md#set-the-grain-of-the-actions).
3. **Remove one protection and keep the attempt it should withstand.**
   To test deduplication, the model must allow a repeat to reach the
   receiver. Striking duplicates at the boundary can eliminate that
   attempt. The fault uses the base question's unchanged encoding.
   Witness and fault evidence count only on the same model bytes and
   bounds as the base evidence (account contract §standing).

The [fault slot](slot.md#fault) gives six useful ways to make the change.
Drop a guard conjunct, duplicate an event, skip a step, reorder two
actions, widen a set or remove a frame condition. Skipping a write leaves
the value explicitly unchanged. Removing its frame allows a value that
should have stayed fixed to change within its type. To reverse an order,
remove the condition that makes one action wait for the other.

On TLC and Alloy, replace one action with `Fault` or `pred Fault` using
its parameters. A misbehaviour cannot be the fault's `Action`. To plant
a duplicate, change the action that sends or applies the event. TLC
changes only the table row. A call in `Fairness` still refers to the
original operator. Alloy replaces the predicate wherever it is called.
At phase level, set `Action` to `-` and overlay the lifecycle cells that
implement the protection (engines contract §slot-forms).

A fault counts as `caught` when this claim's encoding fails. TLC checks
the type invariant first. If that fails, even in the same state, the
fault remains uncaught.

Compare the trace with the ordinary model. If both allow a second charge,
the violation alone tells you little about the protection you removed.
If removing the test leaves a second guard in force, establish where the
design specifies it. Removing both to get a violation loses the evidence
about either one alone.

## The catalogue

### An idempotency key with a durable record

The sender gives each request a stable key. The receiver commits the
key, effect and result together. A repeat with the same key and inputs
gets the saved result. Two attempts arriving together must compete for
that key, for example through a unique constraint. A lookup followed
by an independent write lets both see the key as free.

Check the lifetime and scope of the record. A key derived from a changing
field can differ on retry. A record held in memory disappears on restart.
Stripe's API v1 can remove keys once they are 24 hours old. A separate
“in progress” record needs a way out after a stop. Expiring it while the
first attempt can still act reopens the race.

**Fault.** Drop the test for an existing result. Try a repeat while
the first attempt is in progress and another after a lost reply.
Count charges per fee. Include two desks using different keys as a
control for what the key protects.

### A unique constraint

The store rejects a second row with the same key even when the inserts
overlap. For seats, the key may need both seat and showing. A key on
the seat alone also refuses tomorrow's sale. A cancelled booking that
retains the full key can prevent resale at the original showing.

Every path that creates a booking must meet the same constraint.
Check shard boundaries, case distinctions and missing values. PostgreSQL
treats nulls as distinct by default in a unique constraint. Follow the
losing writer through a retry and check the outcome the customer sees.

**Fault.** Remove the uniqueness test on one insert. Look for two sales
of one seat at the same showing. Check that both sales can be represented.
A set containing just the occupied seat would hide the second sale.

### A conditional write on a version

A writer keeps the version it read. In one step the store checks that
the version still matches and, only then, writes the change and a fresh
version. An application that checks before asking the store to write
leaves a gap for another writer.
Two accepted updates from the same version expose a missing check or
a writer that failed to advance it. Using a value such as a balance as
the version misses a withdrawal followed by an equal deposit.

A losing writer must reread, merge or give up. Even a writer scheduled
regularly can lose every comparison under contention. Two writers
updating different records can both pass their comparisons and still
break a rule over the pair through write skew.

**Fault.** Drop the comparison or, in a separate fault, omit the version
advance. Let both writers read before either commits. Check whether a
confirmed change disappears, including a completion racing expiry.

### A lock for each key

An actor takes the key's lock before reading and holds it until the
write is secure. Identify every writer, including maintenance jobs.
PostgreSQL advisory locks depend on their co-operation. A row lock
also leaves a rule about a wider set exposed.

Model acquisition, use and release where other work can intervene.
A session lock can survive rollback. A stopped holder can strand every
waiter unless the lock ends with the session or expires. Two holders
taking keys in opposite orders can deadlock. If locks and data live
in separate stores, check who can still write after losing a lock.

**Fault.** Drop the ownership test on the protected action. Try an
update while another actor holds the lock. Separately stop the holder
and check the waiters' progress with the lock intact.

### A lease with expiry

A lease lets the grantor give a right to someone else after a period
without renewal. If the holder stops, another worker can take the job.
If the holder is merely slow, it can lose its right to finish. Check
that a late renewal cannot restore a superseded grant.

Where a holder relies on its own clock, name the drift and pause margins
it needs. A fast grantor or a slow holder can exhaust the margin. Even
with perfect clocks the holder can pause between checking and acting.
Let it resume after expiry with the result of its earlier check.

**Fault.** Omit the effect that frees an expired lease. Test the claim
that a waiting worker eventually gets the job under the stated fairness
premises. With expiry restored, also check the resumed holder's write.

### A fencing token

The grantor issues successively larger tokens, including across restarts.
The resource remembers the highest token it has accepted and rejects
lower ones on every write. A repeated number for a new holder defeats
the comparison. A resource that cannot check tokens needs another
protection, and someone must deal with work it refuses.

Pause a worker holding token 7 until its successor has token 8. Vary
only the order in which their writes reach the resource. Before the
resource accepts 8, it can still accept 7. After it accepts 8, it must
refuse 7. Comparing with the grantor's current counter instead would
model a stronger design.

**Fault.** Drop the resource's comparison. Test that no older grant can
overwrite a write already accepted under a newer one. A demand that the
old holder's writes stop at expiry would already fail in the first history.

<a id="one-transaction-at-a-named-isolation"></a>

### A transaction at a named isolation level

A transaction can commit several local writes together or roll them all
back. Its isolation determines which interleavings other transactions
can observe. Check the [permitted anomalies](stores.md#the-anomalies)
against the forms contract §store-premises. A rollback cannot recall a
request another service has already acted on.

Where isolation permits interference between a read and the write it
decides, use a start and a completion in the restatement. Keep the
observation until completion and apply the writes together. Include
conflict failures and the work a retry must repeat. A claim that needs
the isolation names `store:<row>` in `Rests on` for a store in its part.
An `unknown` isolation permits every listed anomaly. No isolation level
prevents a second transaction from repeating a successful one.

**Fault.** Skip one local write and check the agreement of the records
that should change together. This tests the effect of missing a write.
It cannot split a transaction to expose an intermediate state.

### A read that locks for update

A locking read such as `SELECT … FOR UPDATE` protects the rows it locks
until the transaction ends. A writer that decided on an earlier plain
read can still act on stale information after waiting for the lock.
Check that each decision uses the protected read and the write shares
its transaction.

Try a search that finds no booking. Locking existing records can leave
the gap open. With InnoDB the index, search and isolation matter. A
range protected at repeatable read can admit a matching insert at read
committed. A call to another service while holding the lock delays every
waiter. Deadlock can force a retry.

**Fault.** Remove the condition that excludes a competing holder.
Check the resulting balance or booking. If an insert into the gap was
possible all along, removing the lock explains nothing about that race.

### A single writer

One process reads, checks and applies each request for a key in turn.
Sending it a value calculated from the caller's earlier read can still
lose an update. Two desks each sending “set the stock to four” after
reading five leave four in stock after two sales.

Check scripts, backfills and the interval during failover. Two writers
able to commit in one term break the premise. While the writer is down
every caller waits. Its input queue can lose a request, and a reply can
go missing after a commit.

**Fault.** Widen the set of writers admitted by one action within its
parameter domain. Look for a lost update. If the model has only one
possible writer by construction, report that limit.

<a id="storing-before-acknowledging-an-inbox"></a>

### An inbox for incoming messages

The receiver stores a message with the identifier the sender gave it
before acknowledging it. It refuses a second entry for the same message.
Only one worker can claim an unfinished entry at a time. That worker
applies the effect and records completion in the same transaction.
Test the workers as well as the deliveries. Two workers can both act
on a single entry if each sees it unfinished and neither claims it.

Identify what the sender's key denotes. Stripe can issue distinct events
for the same occurrence. A key per event cannot recognise that pair.
The inbox also leaves ordering open. Work follows acceptance, an unusable
message can wait indefinitely, and a remote effect can succeed before
the local completion record is written.

**Fault.** Acknowledge without storing and then stop the receiver. Check
whether a paid order is ever fulfilled. Separately drop the completion
test and check whether the order can be fulfilled twice.

<a id="storing-with-the-change-and-sending-after-an-outbox"></a>

### A transactional outbox

An action records a change and a message in one local transaction. A
separate sender reads committed messages, delivers them and records the
acknowledgement. A rollback leaves nothing to send. After a commit the
obligation survives a stop, even though the warehouse may still know
nothing about the order.

Stop the sender after delivery and before it records success. A second
delivery is possible. Recording success before sending would lose a
message on the other side of the same stop. Test how the receiver copes
with repeats. If order matters, one refused message can block all those
behind it.

**Fault.** Omit the message from the transaction. Check whether the
warehouse eventually learns of every paid order. This needs a sender that
continues to act and a warehouse that eventually accepts delivery. If
the warehouse can fail for ever, identify any alternative outcome the
developer has actually authorised.

### Applying only what is newer

The source gives each change a higher number than the previous change
to that object, even after a restart.
The receiver applies a replacement only if its number exceeds the last
one it applied to that object. Store the number with the replacement.
A single number for the whole stream can discard a different object's
first update. Two Stripe events can share a timestamp.

Apply version 8 before version 7. For a complete account snapshot,
discarding 7 can be right. For two separate credits, it loses money.
An update that never arrives can also escape notice.

**Fault.** Drop the comparison and allow reordering. Check that the
payment record never reverts to an earlier version. Even the correct
receiver can lag behind the source during ordinary delivery.

### A guard on the lifecycle

A lifecycle cell can refuse an action in a phase. A data guard can
restrict it further. Every path, including a script, must check the
relevant state and commit the move before a conflicting change can
intervene. Check what happens to a customer who can no longer cancel
after dispatch.

**Fault.** On a lifecycle model replace a `None.` cell with the forbidden
destination. On TLC or Alloy remove the phase test from the action.
Check the specific move, such as dispatch after cancellation. A claim
that an entity occupies only one phase of one lifecycle at a time holds
by construction in the lifecycle engine.

### A hold that expires (a reservation in two steps)

A hold takes capacity out of circulation while the customer pays. The
holder can confirm the reservation. Expiry releases an unconfirmed hold
even if the customer leaves. A lost tick can strand it. Fairness may
ensure eventual release, but gives no elapsed time.

Try confirmation and release in both orders at the deadline. Establish
which should prevail and who handles a payment that arrives after release.
The hold makes part of the work provisional. The provider can still
collect money for a seat the customer no longer holds.

**Fault.** Drop the condition that the hold is still unconfirmed before
release. Check whether a confirmed seat can be sold again. Separately
omit the release and test progress for an abandoned hold.

### A compensation

When a later step fails, the design can undo earlier effects in business
terms, usually in reverse order. A refund is another payment operation.
It can fail outside the refund window, happen twice or arrive before
the original charge settles. A sent message remains sent.

**Fault.** Omit one compensating effect. Check the recovery claim that
the order eventually completes or every effect requiring reversal is
reversed. Let a delayed success arrive after the attempted reversal.
A rule against even temporary disagreement needs a different mechanism.

### A reconciliation job that detects and repairs

A scheduled job compares authoritative records and repairs or reports
differences. It needs to run, cover every relevant record and distinguish
an unfinished operation from one that has gone wrong. A cached answer
can make it undo a correct update. Sampling can miss the same account
every time.

A discrepancy that arises just after the job reads an account can last
a full period before the next visit, plus scheduling, reading and repair
time. A fairness premise alone allows any finite delay.

**Fault.** Leave one class of discrepancy out of the comparison. Check
that every affected order is eventually repaired or reported, as the
claim requires. A report alone cannot satisfy a promise to repair.

### A timeout with retry and backoff

A caller gives up waiting after a set time and tries again, increasing
the delay and varying it at random up to the retry limit. A timeout
shorter than ordinary response time can keep several attempts active.
Three attempts at each of five layers can produce 243 attempts at the
last service for one request.

A timeout leaves the first attempt's effect uncertain. Reuse its key
where the receiver supports that guarantee. Even eventual recovery of
the service can come too late for a finite retry policy. Check the
outcome after the last attempt, including permanent failure.

**Fault.** Suppress the retry after a dropped request. Check the progress
claim under conditions that would let a later attempt succeed. With the
retry intact, lose just the reply and check the number of effects.

<a id="a-dead-letter-with-a-person-told"></a>

### A dead-letter queue with notification

After repeated failures the consumer sets the message aside and alerts
someone who can act. Later messages can now overtake it, even with an
Amazon SQS FIFO queue. Follow the oldest unhandled message through the
time allowed for a decision. Resubmission can repeat an earlier effect.

**Fault.** Skip the notification. Test the claim that the system
eventually processes the order or alerts the operator. Check what
evidence counts as an alert. A message in a dead-letter queue proves
only that it was set aside. The developer must agree to any change in
the promise.

### A recovery point after a stop

Each step commits its effect with a record of the progress made. After
a stop the next worker reads that record and resumes. Recording progress
too soon can skip an effect. Recording it after a remote call can repeat
the call. If only the original client can resume, its departure can
strand the whole operation.

**Fault.** Let the record advance while omitting the effect. Stop and
resume using only durable state. Check that the required effect occurs.
“At most one charge” also holds with zero charges. A history in which
the worker simply waits can preserve its memory and locks. See
[stops in the team's services](shapes.md#our-own-services-stop-too).

### A signature check on an incoming event

The receiver verifies the sender's signature over the exact bytes and
checks the signed timestamp against its tolerance. This relies on the
secret remaining with the two parties and every endpoint checking the
original body. Re-encoding the body or clock skew can lead to a valid
event being refused. In Stripe's verification libraries a tolerance of
zero disables the recency check.

A valid event can arrive twice within the tolerance. A new signature
on a redelivery can also pass the time test. Follow the
[webhook](world.md#webhook) through the separate test of its identity.

**Fault.** Drop signature verification and look for an accepted event
that the provider never sent. The menu has no forgery item. The model
needs a source of such requests in the restatement to test this fault.
Identify the omission if it has none.

### Reading from the primary after a write

An actor needs a read mode that includes its own write. Check the
snapshot the read uses even on the primary. If the guarantee is only
read-your-writes, allow any version at least as recent as that write.
A later read can still go backwards from a newer value the actor saw
in between. Other readers and failover need separate consideration.

Follow the decision through every access path. In DynamoDB a strongly
consistent read costs twice the read capacity of an eventually consistent
read of the same item. A global secondary index offers no strong read.
A cache or search index can also reintroduce lag.

**Fault.** Widen the read to allow an older copy. Check the decision
that uses the value, such as whether someone can spend credit they
have already used. See [copies and read guarantees](stores.md#replicas-and-caches).

### Invalidating or bypassing a cache

A writer removes the cached value after the store commits. A decision
that cannot tolerate a stale copy can bypass the cache and use an
appropriate read mode at the store. This costs another store read.

Try an invalidation that arrives on time. A reader misses the cache,
reads the old value and pauses. The writer commits and invalidates the
entry. The reader then fills the cache with the old value. In Facebook's
Memcache design, a reader needs a token to fill the entry. Invalidation
revokes that token. A lost invalidation or one sent before commit raises
a separate problem.

**Fault.** Omit invalidation. Check a decision made through the cache.
Keep the read and the fill separate so that the competing explanation
remains possible even with invalidation restored.

### A coordinator for a commit across services

The coordinator asks each participant to prepare. It records a commit
decision only if all prepared, then tells the participants. A prepared
participant must honour that decision even after a restart. A participant
in doubt can hold its locks until the coordinator recovers. Try a stop
between recording and announcing the decision, then a stop after telling
only one participant. If the coordinator announces a decision before
recording it, recovery can produce a different decision.

Separate validity, agreement and progress. Commit requires every
participant to have prepared. No participant may commit while another
aborts. Progress depends on reaching a decision and learning it. The
first participant can commit before the last hears the decision without
breaking agreement. A service that offers no prepare operation, such as
a card provider with only charge and refund, cannot join this protocol.

**Fault.** Drop the test that everyone prepared. Have one participant
refuse. The validity claim can catch the decision even if the others
have yet to act on it.

<a id="a-deadline-checked-when-it-is-used"></a>

### Checking a deadline at the point of use

Store the deadline with the hold. Every action that depends on it
checks the time when it acts. A check at the start of a long operation
can pass before expiry and let the effect occur afterwards. If two
clocks are involved, state the permissible offset and what an error
larger than that would allow.

**Fault.** Drop the comparison at confirmation. Let the sweep arrive
late and check whether the hold can be confirmed after its deadline.
Even a correct refusal can leave the seat counted as taken until the
sweep runs.

<a id="access-checked-at-use-from-the-current-grants"></a>

### Checking access against current grants

Each protected action checks the actor's current grants when it acts.
A permission copied into a token can outlive revocation. If a separate
service supplies the answer, identify what can happen between the reply
and the use. If the brief leaves the fate of work already authorised
open, put that choice to the developer.

**Fault.** Drop the check on one path. Revoke access before that action
and check whether the reader can still obtain the document. Also try
a user who retains a valid grant after the change.

### A tenant on every record and every query

Each record identifies its tenant. Every query restricts results to
the acting tenant, using an identity the caller cannot choose freely.
Check each role the application uses. PostgreSQL superusers and roles
with `BYPASSRLS` bypass row security. Table owners normally bypass it
unless subject to `FORCE ROW LEVEL SECURITY`.

Shared jobs must either assume each tenant's role in turn or enforce
the separation themselves. Trace their results through indexes and
caches, where an identifier unique only within a tenant can collide.

**Fault.** Widen one query's result to include records of another
tenant. Give the tenants the same local identifier and check who can
reach each record through the returned relations.

<a id="a-rule-over-many-records-checked-where-every-path-writes"></a>

### Enforcing a rule across several records

Two owners of a group each see the other still present and leave.
A version check on each membership can succeed. To preserve an owner,
this design checks the remaining set and makes the change in a single
serialisable operation on every removal path. Check the store's actual
isolation and every route to removal, including account deletion.

Refusing the last departure can strand an owner who needs to leave.
Check the journey that transfers responsibility before closing the
account. Where the store permits write skew, keep the read and write
separate unless the design supplies further protection.

**Fault.** Drop the check on just one removal path. Check that every
group still has an owner. With the check restored, let both owners
attempt to leave concurrently.

<a id="a-migration-checked-one-to-one-before-the-old-records-go"></a>

### A one-to-one migration

Keep the old records until every one has exactly one successor and
no two share one. Check that writes during the migration also reach the
new records. Pausing writes costs availability. Writing to both stores
requires handling a failure on either side and keeping both copies
until the check is complete.

**Fault.** Widen the mapping so that two old records can share a
successor. Check the relation itself. As a control, drop one account
and copy another twice. The total count still agrees.

## Shapes and the mechanisms that answer them

Start with the [failure shape](shapes.md#the-shapes). The entries below
suggest where to look. The design still has to put the protection in
the path that led to the loss.

| Shape | What to compare |
| --- | --- |
| Double charge or booking from a race | For the same request, check the [idempotency key](#an-idempotency-key-with-a-durable-record). For competing requests, compare a [unique constraint](#a-unique-constraint), a [version check](#a-conditional-write-on-a-version), a [lock](#a-lock-for-each-key), a [single writer](#a-single-writer), a [hold](#a-hold-that-expires-a-reservation-in-two-steps) and a [serialisable transaction](#a-transaction-at-a-named-isolation-level). |
| Lifecycle hole | Check the [cell and guard](#a-guard-on-the-lifecycle) on every route into the phase. |
| Permission gained or lost through a transition | Compare [access at use](#checking-access-against-current-grants) with the [transition](#a-guard-on-the-lifecycle) that changed the grant. |
| Tenancy leak | Follow the [tenant](#a-tenant-on-every-record-and-every-query) through each query and copy. |
| Retry that is not idempotent | Compare the [key](#an-idempotency-key-with-a-durable-record) with the [unique record](#a-unique-constraint) and the [retry policy](#a-timeout-with-retry-and-backoff). |
| Webhooks out of order or twice | Check [version order](#applying-only-what-is-newer) and [inbox identity](#an-inbox-for-incoming-messages) separately from the [signature](#a-signature-check-on-an-incoming-event). |
| Half-applied saga | Locate the [recovery point](#a-recovery-point-after-a-stop), the [outbox](#a-transactional-outbox) and any [compensation](#a-compensation) or [reconciliation](#a-reconciliation-job-that-detects-and-repairs). |
| Split commit across services | Compare [coordinated commit](#a-coordinator-for-a-commit-across-services) with a [provisional hold](#a-hold-that-expires-a-reservation-in-two-steps), [later delivery](#a-transactional-outbox) or [later repair](#a-reconciliation-job-that-detects-and-repairs). |
| A global rule broken three components away | Check [all the writers](#enforcing-a-rule-across-several-records) and the [isolation](#a-transaction-at-a-named-isolation-level) of the check. |
| Expiry racing a completion | Compare the [phase](#a-guard-on-the-lifecycle), [version](#a-conditional-write-on-a-version) and [time](#checking-a-deadline-at-the-point-of-use) at completion. |
| Deadline or timer hole | Separate [refusal at use](#checking-a-deadline-at-the-point-of-use) from release of a [hold](#a-hold-that-expires-a-reservation-in-two-steps) or [lease](#a-lease-with-expiry). |
| Time of check to time of use | Compare [fencing](#a-fencing-token), a [version check](#a-conditional-write-on-a-version), a [locking read](#a-read-that-locks-for-update) and [current grants](#checking-access-against-current-grants). |
| Exactly-once mechanism defect | Follow the [key](#an-idempotency-key-with-a-durable-record), effect and [recovery point](#a-recovery-point-after-a-stop) across a stop. |
| Work lost at a crash | Locate the last durable obligation in the [inbox](#an-inbox-for-incoming-messages), [outbox](#a-transactional-outbox) or [recovery record](#a-recovery-point-after-a-stop). |
| Abandoned flow | Look for [resumption](#a-recovery-point-after-a-stop), [expiry](#a-hold-that-expires-a-reservation-in-two-steps), [compensation](#a-compensation), [reconciliation](#a-reconciliation-job-that-detects-and-repairs) or [human intervention](#a-dead-letter-queue-with-notification). |
| Store anomaly | Check the [transaction](#a-transaction-at-a-named-isolation-level), [locking read](#a-read-that-locks-for-update), [version check](#a-conditional-write-on-a-version), [key lock](#a-lock-for-each-key) or [single writer](#a-single-writer) against the particular anomaly. |
| Stale or backward read | Follow the [read mode](#reading-from-the-primary-after-a-write), [cache](#invalidating-or-bypassing-a-cache), [conditional write](#a-conditional-write-on-a-version) and [version order](#applying-only-what-is-newer). |
| Ownership hole | Check [the whole set](#enforcing-a-rule-across-several-records) on each [transition](#a-guard-on-the-lifecycle). |
| Migration that loses or merges records | Compare the [mapping](#a-one-to-one-migration), [unique keys](#a-unique-constraint) and [reconciliation](#a-reconciliation-job-that-detects-and-repairs). |
| Our own services stop too | Identify what shares a [transaction](#a-transaction-at-a-named-isolation-level) and what a [new worker](#a-recovery-point-after-a-stop) can recover. |

## Choosing the smallest mechanism

Return to the library fee. If the provider already accepts a key for each
fee, using that same stable key at both desks might cover both the
retry and the race. Check that different fees still get different keys,
that simultaneous requests compete at the provider and that the key
survives the longest permitted retry. The evidence of two charges alone
establishes none of those conditions.

Prefer a mechanism that fits the confirmed actions and uses guarantees
the design already pays for. Among those that protect the same claim,
choose the one that needs the fewest additional premises. Prefer a
premise with a clear [falsifier](restate.md#premises), such as two
writes accepted on one version. A bound on the longest possible pause
can be harder to justify. Prefer prevention where the developer has
yet to accept a period of disagreement. Identify any extra action the
solution requires.

For a [Repair on a model](model.md#repairing-a-model), give the change in
the brief's terms. For example, a ruling might direct both desks to use
the same key. This example gives the whole of `repair.md`.

```markdown
| Field | Value |
| --- | --- |
| Mechanism | Both desks use the fee's permanent reference as the payment key on every attempt. |
```

For a `real finding` sent to a model, if any ruled surprise concerns a
claim, include a fault on such a claim in the same answer. Its
`Mechanism` must match the one in `repair.md` exactly. In this example,
allow one desk to send a different key while leaving the provider's
behaviour intact. If none of the surprises concerns a claim, the
original question tests the repair. Update the affected slots together
(models contract §model-repair, door contract §repair-answer).

The developer then decides whether the brief states the added mechanism
or the difference is accepted. A repair receipt identifies the change.
Fresh evidence is needed to judge the claim on the changed model.

<a id="then-ask-what-it-strands"></a>

## Work the repair can leave unfinished

A service that refuses every payment can satisfy “at most one charge per
fee”. Check a `should happen` journey that takes a valid fee through
payment and receipt. Try two genuinely different fees for the same member.
A key based on the member alone could pass the duplicate test by blocking
every later payment.

A successful journey shows one way to finish. Check the liveness claims
against a worker who keeps losing the race, a fee left in progress and
a retry that meets permanent failure. Keep the relevant
misbehaviours in play unless the developer has struck them. If no claim
or journey covers a consequence of the repair, identify the gap in your
report.

## Detecting is not preventing

A refund can restore the balance after a second charge. The member may
already have lost access to the money. If the claim forbids two charges
at any instant, that history still violates it. A sweep, reconciliation
job or alert likewise leaves a period before anyone acts.

A promise to recover eventually is a liveness claim. Name who must act
and the fairness premises that justify expecting it. A promise to recover
within two ticks is a bounded safety claim if the model records the
clock and the outstanding obligation. Relating those ticks to elapsed
time requires an end-to-end timing guarantee. The job's nominal period
alone cannot supply it.

- **When restating**, if the brief leaves the interval open, show the
  developer a second charge refused and a second charge later refunded.
  Identify what the customer loses and what the refund restores.
- **When explaining**, say which proposals can only detect or compensate.
  Recommend `property wrong` only if the sentence or encoding misstates
  what the developer intends. A [weaker form](explain.md#reductions-and-weaker-forms)
  uses existing model state and follows the original claim's encoding
  rules. A TLC safety encoding has no `Fairness`. A promise requiring
  new state or a new kind of claim belongs in the proposal.
- **When repairing**, follow the ruling and report any violation that
  remains. A sentence redirect preserves `Kind` and `Rests on`. If the
  developer changes either to express recovery, the claim needs to be
  restated and confirmed, as in a restatement repair after `property wrong`
  (decisions contract §redirect, §expects).

## Sources

- Stripe, “Idempotent requests”,
  `https://docs.stripe.com/api/idempotent_requests`
- Stripe, “Receive Stripe events in your webhook endpoint”,
  `https://docs.stripe.com/webhooks`
- PostgreSQL, “Constraints”,
  `https://www.postgresql.org/docs/current/ddl-constraints.html`
- PostgreSQL, “Explicit Locking”,
  `https://www.postgresql.org/docs/current/explicit-locking.html`
- PostgreSQL, “Row Security Policies”,
  `https://www.postgresql.org/docs/current/ddl-rowsecurity.html`
- MySQL 8.4, “Transaction Isolation Levels”,
  `https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html`
- Amazon Builders' Library, “Timeouts, retries, and backoff with jitter”,
  `https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/`
- Amazon SQS, “Using dead-letter queues”,
  `https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html`
- Amazon DynamoDB, “Read consistency”,
  `https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html`
- Nishtala and others, “Scaling Memcache at Facebook”,
  `https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf`
