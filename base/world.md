# The world outside the machine

<a id="the-world-what-its-parties-really-do"></a>

A library member owes £12, tries to pay a £6 late fee and receives two
receipts for it. The desk shows £6 still due. The mail service could
have delivered one receipt twice. The payment provider could also have
collected £6 twice. If two workers each read £12 and each wrote back
£6, the balance would look right even after the second collection.

Start with the loss the brief rules out. To tell whether the member paid
twice, follow the fee into the provider's record of charges. To explain
two receipts for one charge, follow the notification through each delivery,
each decision to issue a receipt and each attempt to send it. If the
provider recorded two charges and the balance fell only once, follow
the [writes to the account](stores.md).

## The menu at an exchange

A seam is where the machine deals with a party outside its control.
The library calls the provider to collect a fee (`request-response`).
The provider calls the library to report a payment (`webhook`). Give the
exchanges separate [boundary rows](restate.md#draw-the-boundary-by-control).
Both rows describe the same service. A lost reply leaves a different
party waiting on each.

In the design argument every `world` row of kind `actor`, `service`,
`queue` or `clock` has the whole misbehaviour menu. Its `Seam` is one of
`request-response`, `webhook`, `queue`, `clock` or `person`. An actor can
be another team's program. Choose the seam by how it interacts with the
machine. A `machine` row, a store and an entity each take `-` for `Seam`
and have no menu (forms contract §boundary and §menu).

Consider each item wherever the party can act. The spelling in the middle
column goes in `model.md` and paths.

| Item | Key | What the parties experience |
| --- | --- | --- |
| drop | `drop` | A request, delivery, reply or tick never arrives. The provider can collect the fee even if the reply never reaches the desk. |
| duplicate | `duplicate` | The same request, delivery or tick arrives again. The first worker may still be processing the payment when the second starts. |
| delay | `delay` | Work stays pending while other steps pass. A reply can arrive after the desk has given up or retried. |
| reorder | `reorder` | Two messages arrive in reverse order. The library can hear of a refund before it hears of the payment. |
| fail forever | `fail-forever` | From some point every attempt returns a failure. The provider has no route back to success. |
| fail then succeed | `fail-then-succeed` | The desk sees a failure and a later attempt at the same request succeeds. The first attempt may already have had an effect. |
| crash | `crash` | The provider stops. It loses working memory and retains durable writes. A restart, if the design includes one, takes a separate step. |
| go silent mid-step | `go-silent` | The provider starts work, then never finishes it or answers. A hold it placed on the member's funds can remain. |

Three failed attempts fit both “fail forever” and “fail then succeed”.
Inspect what the model still allows after the third. If a fourth attempt
can succeed from that state, the three errors alone leave open how the
desk copes with a permanent outage.

## Request and response

Follow the request out, the effect at the other end and the reply back.
Suppose the desk retries after a timeout. In one history the provider has
yet to act when the retry arrives. In another it has charged the member
and only the reply is missing. The desk can make the same decision in
both histories. If the desk checks for a charge before retrying, model
the enquiry and the reply it actually receives. The provider can report
no charge while the first request is still in flight. That request can
even arrive after the retry.

An idempotent request has the same intended effect on the server whether
the client makes it once or several times. The replies can differ. If
communication fails before the client can read the reply, HTTP permits
an automatic retry of `PUT`, `DELETE` and the safe methods. For other
methods RFC 9110 §9.2.2 advises against an automatic retry unless the
client knows the operation is idempotent or can tell that the first
request never took effect. A proxy must not automatically retry a
non-idempotent request. The RFC also advises clients against a second
automatic retry. Look for the code that repeats the desk's `POST`.

Keep the fee, the idempotency key, each attempt and each resulting charge
distinct. Check which endpoint the desk calls and what it sends on each
attempt. Stripe's two API namespaces give different answers even when
the sender reuses a key.

- In **`/v1`**, Stripe saves the first status code and response body for
  a keyed `POST` once execution begins. While it retains the key, a
  retry with the same parameters gets that response, even a `500`.
  Changing the parameters gives an error. A validation failure or a
  conflict that prevents execution leaves no result to replay. Stripe
  can remove a key once it is at least 24 hours old. Reusing it after
  removal starts a new request.
- In **`/v2`**, a `POST` or `DELETE` counts as a replay when it repeats
  the key on the same API in the same account or sandbox within 30 days.
  Stripe skips successful work and retries failed or partly completed
  work where possible. It can return an updated response even after a
  success. If the replay can no longer succeed, Stripe returns an error.

Suppose the desk creates and confirms a PaymentIntent in one call to
`POST /v1/payment_intents` with `confirm=true`. One PaymentIntent can
produce at most one successful charge. Asking to confirm that same
PaymentIntent again cannot account for two collections. Repeating the
creation call with a fresh key can create a second PaymentIntent for
the same £6 fee. If the payment method allows another collection, both
can succeed.

Even a `500` can follow a charge. If the model undoes the charge on
every error, it gives the desk a reason to start again that the reply
alone cannot supply.

## Email

Trace a receipt across the handover to the mail service. The receiving
SMTP server accepts the message, but the sender times out waiting for
the final `250` reply to `DATA`. The sender may then submit the same
message again. One call from the library to its mail service can account
for both copies in the member's inbox.

Give the mail service its own row. Choose the seam by how the library
submits mail, for example a queue or a request and response. For SMTP,
RFC 5321 generally recommends waiting at least 30 minutes before retrying
that destination and allowing four to five days or longer before giving
up. These intervals are configurable. They put no limit on the library's
call to a mail API.

After acceptance the server can still report a delivery failure by mail
to the envelope return address. Find out who reads that mailbox. If the
brief promises to notify the member, distinguish submission, acceptance
and delivery. Which of these can the library observe?

## Webhook

Now suppose the library itself sent both receipts. A worker recorded
the payment and issued the first receipt. The provider saw no timely
acknowledgement and sent the event again. Returning success earlier
would change the risk. If the worker acknowledges before saving the
work and then stops, the provider can have a successful delivery on
record while the member receives nothing.

Check the delivery rules for the provider and deployment in the brief.

| Observation | Stripe | GitHub.com |
| --- | --- | --- |
| Identity | One event can arrive repeatedly. One change can also produce two Event objects with different identifiers. | A redelivery retains the original `X-GitHub-Delivery` identifier. |
| Order | Events can arrive out of order. Two snapshot events can have the same `created` value in seconds. | Deliveries can arrive out of order. |
| Automatic retries | In live mode Stripe retries with exponential back-off for up to three days. In a sandbox it retries three times over a few hours. If the destination is disabled or deleted at retry time, Stripe stops retrying that event. | GitHub does not automatically redeliver failed deliveries. |
| Other attempts | After event creation, Stripe allows manual resends for up to 15 days in the Dashboard and up to 30 days in the Stripe CLI. A successful resend leaves automatic retries scheduled. | The web interface and REST API allow redelivery of webhooks from the past three days. |
| Slow receiver | Return `2xx` before slow work. A timeout counts as failure and can trigger a retry. | Return `2xx` within 10 seconds. |
| Authentication | The signature covers the timestamp and raw request body. Stripe signs each attempt afresh. | The signature authenticates the payload bytes. It cannot establish the value of the delivery ID header or the age of the delivery. |

A `200` after 15 seconds is too late for GitHub.com. It meets the
30-second deadline on GitHub Enterprise Server 3.23. An immediate `500`
fails on both.

Two valid Stripe signatures can belong to two deliveries of one event.
Compare the event identifiers. If they differ, compare the event type
and the identifier of the object in `data.object`. A `charge.succeeded`
and a `charge.refunded` can refer to the same charge. A worker that
ignores every later event for that charge can miss the refund.

Now suppose the model admits two distinct events reporting one successful
collection. Deliver one before the refund and the other after it. Even
a worker that remembers every event identifier can apply the old payment
status again, undoing the refund in the library's view. Compare the
provider's record with the order in which the worker applied the events.

A redelivery requested by the library's own code is an action of the
machine. Even if the developer strikes duplicate delivery by the
provider, the library can still request another attempt.

## Queue

A worker receives the payment message and reads the balance. Before
the worker updates the account or deletes the message, the message
becomes visible again. A second worker can now receive it and read the
same balance. Waiting for the first worker to stop before allowing
redelivery would conceal that [race](stores.md#the-anomalies).

Amazon SQS distinguishes the sender's guarantee from the consumer's.

- **Standard queues** provide at-least-once delivery with best-effort
  ordering. Allow duplicates and reordering.
- The **visibility timeout** defaults to 30 seconds. The 12-hour limit
  includes all extensions and runs from the moment SQS receives the
  `ReceiveMessage` request. A second delivery is possible even during
  the timeout.
- For five minutes after a successful send, a **FIFO queue** accepts a
  repeat send without enqueuing another copy if the deduplication ID
  matches in the configured scope. With `DeduplicationScope` set to
  `queue`, the ID covers the whole queue. With `messageGroup`, reusing
  the ID in another group can enqueue a second copy. Deleting the first
  message leaves its ID in force for the rest of the interval.
- **FIFO delivery** preserves order within a message group. One receive
  can return up to ten messages. Further messages in the group wait for
  deletion or expiry of visibility. A consumer that starts all the work
  in a batch at once can still finish it out of order. An undeleted
  message can come back even if the sender sent it only once.
- **Retention** defaults to four days and ranges from 60 seconds to
  14 days. Expiry can lose work. A redrive policy can move an undeleted
  message to a **dead-letter queue** when its receive count exceeds
  `maxReceiveCount`. Moving it aside can break the order of FIFO operations.

What does a high receive count tell the desk? SQS can record a delivery
that the worker never saw. The worker can also finish the collection
and lose its request to delete the message. The count alone cannot tell
the desk whether the member paid.

In the model, let the worker repeat the PaymentIntent creation call with
the same key and parameters 25 hours after the first charge. With four
days' retention and no redrive, the queue can still hold the undeleted
request across several receives. Try both histories. If Stripe retains
the key, the worker gets the saved result. If Stripe has removed it,
the worker can create a second PaymentIntent and collect another £6.
The queue message has the same ID in both histories. To tell them
apart, compare the PaymentIntent identifiers for that fee.

Include time in the queue when judging how late a retry can arrive.
If the outcome of a real `/v1` request remains unknown 24 hours after
the original attempt, Stripe advises the caller to stop retrying and
reconcile the payment against Stripe's records.

A consumer outside the team's control has its own world row and menu.
For a [worker the team runs](shapes.md), locate the actions between
which it can stop. Let a later worker see only what survived. A queue
that never duplicates a message could still lose work if the consumer
deletes it before recording the payment.

<a id="clock-schedulers"></a>

## Scheduled work

A nightly job retries unanswered collections. If a run takes more than
a day and the scheduler allows overlap, two runs can be active even
when every tick arrives exactly once and on time. In the
[restatement](restate.md#set-the-grain-of-the-actions), separate a run's
start and completion where another run can intervene. Try a late tick
as a delay, a tick that never comes as a drop and a second run for one
scheduled time as a duplicate.

A **Kubernetes CronJob** can create two Jobs or none for a scheduled
time. Without `.spec.timeZone` the controller uses its local time.
The `.spec.concurrencyPolicy` setting applies only to Jobs from the same
CronJob. The default, `Allow`, permits overlap. With `Replace`, a new Job
takes the place of the running one. With `Forbid`, the controller skips
the start while the previous Job runs.

Suppose the previous Job finishes eight minutes after the next one was
due. With `startingDeadlineSeconds` set to 600, the controller can still
create a Job for the latest missed time. With 300, it is too late.
The deadline limits when the controller creates the Job. Its Pod can
start work later.

**Google Cloud Scheduler** offers at-least-once delivery. It normally
delays the next scheduled execution of a job while one is outstanding.
If an HTTP handler misses its reply deadline, the scheduler can retry
even while the handler's work continues. Suppose the handler put the
fee on a queue before the timeout. A retry can put it there again while
a worker is collecting it. Configured retry intervals can double, then
grow linearly up to a cap. Retries can displace the next scheduled run.

In **Cronie** 1.7.2, `0 0-23/2 * * *` and `0 */2 * * *` both schedule
work at the start of each even hour on an ordinary day. Suppose the
daemon's local clock jumps from 01.59 to 03.00. Cronie catches up the
missed 02.00 run for the first expression. The second has a wildcard
in the hour field, so Cronie checks it at 03.00 and misses the run.
If the clock goes back an hour and 02.00 occurs twice, Cronie avoids
repeating the first job but can run the second twice. Check how the
installed version classifies the schedule. Frequency alone cannot tell
us which rule applies.

<a id="clock-time-itself"></a>

## Time on different clocks

To check the age of a signed Stripe delivery, the receiver subtracts the
sender's timestamp from its clock reading. A message that appears six
minutes old may have spent all six in transit. It may have taken just
one minute if the receiver's clock is five minutes fast.

Suppose instead that the sender's clock was five minutes slow at signing
and corrected itself during that one minute. Both clocks now agree, yet
the message still appears six minutes old. Ignoring rounding, the apparent
age is the elapsed time plus the receiver's error at verification minus
the sender's error at signing. Count a fast clock's error as positive.
To bound the elapsed time, bound each error when the reading was taken.

Stripe's webhook libraries default to a five-minute tolerance. The
receiver can change it. In `stripe-node` 18.5.0 the default age check
rejects ages over 300 seconds. A reading of 300 passes and 360 fails.
If the receiver's clock is slow, an old message can pass. Even a
timestamp ahead of that clock passes this check alone. Check the
deployed version if the claim turns on that comparison. A freshly
signed retry can carry news of an old change. Keep the time of the
change separate from the time of signing.

Two readings can put events in the reverse of their actual order. A
deadline can have passed for the library while the provider still accepts
a request. Choose the clock for each decision and check its behaviour.

- The NTP algorithm in RFC 5905 normally corrects small offsets gradually.
  A larger offset can cause a step at start-up or after the offset
  persists. A step can move the clock backwards. Even the threshold
  differs between §11.3 (125 ms) and the example code in Appendix A.5.5.6
  (128 ms). Check the implementation and settings before choosing a
  threshold or assuming when a step will occur.
- On Linux, `CLOCK_REALTIME` can jump when set. `CLOCK_MONOTONIC` avoids
  those jumps and pauses during system suspend. Gradual adjustments can
  affect both clocks. Suppose the desk measures a retry interval with
  `CLOCK_MONOTONIC` and its computer spends a day suspended. The
  provider can discard the key while the desk's timer stands still.

## Person

A member can submit twice before the page changes. Let the two requests
overlap just as two members' requests could. The browser's Back button
can restore a form showing the old balance even after the page has expired.
Submitting it may repeat an earlier request or start a fresh one based on
an old reading. Unless the brief bounds its age, let the page predate
any relevant change.

A member can also leave without telling the library what happened.
If a Stripe Checkout Session stays `open`, it expires automatically
24 hours after creation by default. The library can set `expires_at`
from 30 minutes to 24 hours after creation or explicitly expire an open
Session. Expiry generates `checkout.session.expired`. The library can
learn of it later.

Now let the member leave when the Session is `complete`. Payment can
still be in progress. If the design authorises a payment for later
capture, follow the hold separately. An uncaptured authorisation can
expire and release the funds. Closing the browser tells the desk neither
that the fee was collected nor that the funds are available again.

## What an unstruck item must do in a model

Give the item its full effect at every applicable point. Keep enough
state to tell a lost reply from one still in flight, a second delivery
from two ordinary sends and a late reply from a party that has gone
silent. Let other steps continue for as long as the delay lasts, past
any deadline at stake. If a bound cuts off an overlap or a late attempt,
name the case it excludes.

Give each unstruck item on each covered seam its own row and operator
in the `Misbehaviours` table of a TLC or Alloy model. List the parameters
with their domains, or write `none`. In this excerpt from `model.md`,
the TLC operator `LoseMessage` takes one message as its parameter.

```markdown
| Row | Item | Operator | Parameters |
| --- | --- | --- | --- |
| fees/collection | drop | LoseMessage | m \in Messages |
```

Suppose each transmission has a distinct identifier. Sending adds it to
both `sent` and `inFlight`. Delivery moves it from `inFlight` to `received`.
Only delivery or loss removes an identifier from `inFlight`. The sets
`sent` and `received` retain their histories. The
[misbehaviour witness](slot.md#misbehaviour-witness) in
`world/fees/collection/drop.tla` under that model contains just this
definition.

```tla
Target ==
  \E m \in sent :
    /\ m \notin inFlight
    /\ m \notin received
```

Here the three sets concern this seam alone. If a cancellation can also
remove a message, the same target could succeed on a cancellation.
In a separate copy, remove the loss and check whether the target is
still reachable. If it is, identify what else removes a message and
refine the target to exclude it. A slot adds no state. Report any
history the model lacks. On Alloy the corresponding `.als` file defines
only `pred Target` (engines contract §model-misbehaviours and §slot-forms).

For each unstruck item, two questions need current `reached` results
before Forma asks the model's claim questions. The `enabled` question
looks for a reachable state in which some binding enables the row's
operator. The `misbehaviour` question looks for the target. They can
succeed on different histories. Here `LoseMessage` might be enabled
only for requests. Losing one would reach the target without ever
testing a retry after collection. Lifecycle models have neither question
(account contract §journey-rules, evidence contract §questions).

For the claim about charging twice, seek a [claim witness](slot.md#witness)
in which the provider collected the fee, the reply was lost and the
provider then received the desk's retry for that fee. If the design
allows a retry after 25 hours, look for the case where the provider
has already removed the key. Leave the outcome open. A second charge
would be the violation itself.

A reached target establishes one possible history within the bounds.
Forma keeps a trace for a reached claim witness. The evidence for a
successful `misbehaviour` question omits the trace. To inspect state
values, use matching engine output in `runs/` while available (engines
contract §trace, evidence contract §runs).

## Striking an item

Only the [developer](developer.md) can strike an item. This decision
carries the premise `strike:<part>/<row>/<item>` of class `world`.
For example, `strike:fees/collection/drop` says the party never drops
anything at that seam. It excludes the lost reply as well as the lost
request. Forma offers `an observed <item> at <the row's names>` as the
falsifier. The developer can keep or edit it. Use the menu name in prose,
such as “go silent mid-step”, and `go-silent` in the key (decisions
contract §carry).

Look for a passage in the brief defining the party or a guarantee in
its documentation that excludes this precise behaviour at this seam.
SQS FIFO deduplication covers repeat sends with a matching ID in the
configured scope for five minutes. It leaves redelivery to a consumer
possible. A receiver's own record of processed events gives a reason
to keep duplicates in the model and test the defence. Forma cannot judge
the source. Where the evidence leaves the item open, retain it and explain
the uncertainty. An impossible target can prompt a ruling. Removing a
possible loss can conceal the failure altogether.

The strike's pin covers the item and the row's `Names`. If the service
changes from a request and response to a webhook under the same key
and name, the strike can survive that change. Review the guarantee for
the new direction of delivery.

Read `struck` in the packet's `item.json` (door contract §gives).
The row can remain after a strike. Its witness, if filled, is kept
but no longer current. Forma asks neither question for it. [TLC](tlc.md)
omits the row from the next-state relation. [Alloy](alloy.md) excludes
steps that satisfy the struck predicate and no Actions predicate. Check
for a failure hidden in an ordinary action. It can survive the strike
on either engine.

Every claim on a TLC or Alloy model depends on every strike that excludes
an item in any part the model covers. Lifecycle models work at phase
level and inherit no strikes. This matters when a developer cites another
claim as the basis for a strike. The basis claim's `Parts` must exclude
the part containing the row. Even a claim about mail alone depends on
the collection strike on a model covering mail and fees. Establishing it there
would require the very carry it is meant to support. Look for a model
on which the claim can be established independently.

Forma selects the exclusions before it checks that support. If the
basis loses standing, the item stays excluded and the claims that
depend on the strike fail `carried`. Independent support can restore
the carry without a new decision (account contract §standing, decisions
contract §in-force).

Withdrawal, revocation or the absence of a decision at the current pin
restores the item. If the receipt for `model.md` records the strike at
acceptance, TLC needs a new Model answer even if the row remains. Forma
checked any retained Alloy row at acceptance. If the row is missing,
supply it (forms contract §menu, models contract §parts-change and
§slot-currency).

## Sources

- HTTP [idempotent methods (RFC 9110 §9.2.2)](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
  and [browser history (RFC 9111 §6)](https://www.rfc-editor.org/rfc/rfc9111.html#section-6).
- Stripe [idempotent requests](https://docs.stripe.com/api/idempotent_requests),
  [API v2 replay rules](https://docs.stripe.com/api-v2-overview#idempotency),
  [when to retry a POST](https://docs.stripe.com/error-low-level#post-requests),
  [PaymentIntents](https://docs.stripe.com/api/payment_intents)
  and [creation with confirmation](https://docs.stripe.com/api/payment_intents/create).
- SMTP [timeouts (RFC 5321 §4.5.3.2)](https://www.rfc-editor.org/rfc/rfc5321.html#section-4.5.3.2),
  [retries (§4.5.4.1)](https://www.rfc-editor.org/rfc/rfc5321.html#section-4.5.4.1)
  and [responsibility after acceptance (§6.1)](https://www.rfc-editor.org/rfc/rfc5321.html#section-6.1).
- Stripe [webhook delivery and retries](https://docs.stripe.com/webhooks#event-delivery-behaviors),
  [duplicate events](https://docs.stripe.com/webhooks#handle-duplicate-events),
  [snapshot Event fields](https://docs.stripe.com/api/events/object)
  and [event types](https://docs.stripe.com/api/events/types).
- GitHub.com [response deadline and delivery ID](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks),
  [failed deliveries](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries),
  [redelivery](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks),
  [delivery order](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/troubleshooting-webhooks)
  and [signature verification](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries).
  Compare the [GitHub Enterprise Server 3.23 deadline](https://docs.github.com/en/enterprise-server@3.23/webhooks/using-webhooks/best-practices-for-using-webhooks).
- Amazon SQS [standard queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html),
  [visibility](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)
  and [the limit on extensions](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/best-practices-processing-messages-timely-manner.html).
- Amazon SQS [queue settings](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_CreateQueue.html),
  [deduplication IDs](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_SendMessage.html),
  [repeat sends](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html)
  and [FIFO delivery](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-understanding-logic.html).
- Amazon SQS [recorded deliveries](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/avoiding-inconsistent-message-processing.html),
  [dead-letter queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)
  and [retention](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html).
- Kubernetes [CronJobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)
  and [Jobs and their Pods](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Google Cloud Scheduler [delivery](https://docs.cloud.google.com/scheduler/docs/overview),
  [job schedules and deadlines](https://docs.cloud.google.com/scheduler/docs/reference/rest/v1/projects.locations.jobs)
  and [retry settings](https://docs.cloud.google.com/scheduler/docs/configuring/retry-jobs).
- Cronie 1.7.2 [step values](https://github.com/cronie-crond/cronie/blob/71894fee3c74f3787e77f21a24fbbe0dffb59e7f/man/crontab.5#L201-L228),
  [wildcard flags](https://github.com/cronie-crond/cronie/blob/71894fee3c74f3787e77f21a24fbbe0dffb59e7f/src/entry.c#L225-L241),
  [clock changes](https://github.com/cronie-crond/cronie/blob/71894fee3c74f3787e77f21a24fbbe0dffb59e7f/src/cron.c#L392-L479)
  and [job selection](https://github.com/cronie-crond/cronie/blob/71894fee3c74f3787e77f21a24fbbe0dffb59e7f/src/cron.c#L531-L597).
- Stripe [signed timestamps](https://docs.stripe.com/webhooks#preventing-replay-attacks)
  and the [age check in `stripe-node` 18.5.0](https://github.com/stripe/stripe-node/blob/33519ee545190e96e8ba00a5552139756093be47/src/Webhooks.ts#L398-L409).
- NTP [clock discipline (RFC 5905 §11.3)](https://www.rfc-editor.org/rfc/rfc5905.html#section-11.3)
  and [sample implementation (Appendix A.5.5.6)](https://www.rfc-editor.org/rfc/rfc5905.html#appendix-A.5.5.6).
  See also the [Linux clock descriptions](https://man7.org/linux/man-pages/man2/clock_gettime.2.html).
- Stripe Checkout [automatic expiry](https://docs.stripe.com/api/checkout/sessions/create#checkout_session_create-expires_at),
  [explicit expiry](https://docs.stripe.com/api/checkout/sessions/expire),
  [expiry event](https://docs.stripe.com/api/events/types#event_types-checkout.session.expired),
  [Session status](https://docs.stripe.com/api/checkout/sessions/object)
  and [authorisation holds](https://docs.stripe.com/payments/place-a-hold-on-a-payment-method).
