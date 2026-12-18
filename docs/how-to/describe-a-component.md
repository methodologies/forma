# Give a component an account

The app can stop after sending a request and before recording it.
A maintainer working on recovery needs to find that behaviour even
if the team has replaced the queue model twice.

## Start with the observable response

Use `forma system` to find the component that can explain what happens.
Look up an existing account with `forma component ID`. From
[Reminders](../../examples/reminders/README.md), run

```sh
forma --project . component scheduler
forma --project . behaviour scheduler/retry
```

Starting from the receiver gives the same route. Run
`forma --project . component notifier`. Under **Related behaviours**,
both entries belong to the scheduler. In Explorer open **Notifier**
and choose **Related behaviours**, then **Scheduler · A retry after a stop**.

Read [the response](../../examples/reminders/forma/components/scheduler/behaviours/retry.json).
It names the request and the queue mark. The gap between them explains
why the app can send again. In Explorer, **States and transitions**
shows both ways out of **Requested**. The app either records the send
or restarts with the entry due again. Following those steps helps a
reader understand the account. Evidence comes from the investigation.

For your own component, declare it in [the system](../../spec/system.md).
Start with one [behaviour file](../../spec/accounts.md#the-smallest-account)
in the same area. State the event, the condition that matters and the
observable response. Add transitions if the order or alternatives are
hard to follow in prose. Supply `transitions` on the behaviour, with
`from`, `action` and `to` drawn from the component’s vocabulary.
Stop here if this is all the team needs.

## Keep one claim across designs

A team investigating duplicate reminders might decide to examine the
rule “The scheduler makes at most one request for each due occurrence,
even if the app restarts.” The rule matters whether the team uses a queue
flag, a receipt or another design. Give it one
[claim](../../examples/reminders/forma/components/scheduler/claims/one-request.json)
beside the behaviour. Name every behaviour it concerns.

```sh
forma --project . claim scheduler/one-request
forma --project . read attempts --finding retry-window
```

The author labelled the claim a hypothesis. The current app challenges
it. Keep that distinction when a test deliberately reproduces the
failure. The test did what the author expected. The app still made a
second request.

The [invariant](../../examples/reminders/forma/attempts/implementations/queue.spock)
examines only the original occurrence. Its [local meaning](../../examples/reminders/forma/attempts/vocabulary.json)
explains this limit and uses `refersTo` to point to the claim.
The [driven test](../../examples/reminders/forma/attempts/conformance/one-call.json)
addresses the claim directly. Read both with
`forma --project . claim scheduler/one-request --details`.

When an experiment yields a conclusion, use
[`forma find`](../reference/commands.md#preserve-the-interpretation)
to record the reasoning and its limits. Use `--challenges scheduler/one-request`
in this case. A finding that applies only to a particular observation
can stand alone. For example, the two recordings are indistinguishable
at the notifier. Follow that finding from either scheduler behaviour.

## Choose the boundary deliberately

Keep a claim on the smallest component that owns the outcome. If
several components own it together, use their common parent. A client
that relies on an independently run service can record the assumption
about that service locally. Only a component can own a behaviour.
The [receipt prototype](../../examples/reminders/forma/components/prototype/claims/one-acceptance.json)
relies on its worker and provider together. A second submission can
still produce a single acceptance. Changing the thing counted changes
the claim. The result about receipts leaves the scheduler’s request
count and the number of alerts a person sees open.

## Reuse a commitment when it exists

Open `forma --project . behaviour scheduler/snooze`, then
`forma --project . context scheduler`. The Check names the promised
timing at the phone. The scheduler contributes to that promise. Its
late request alone cannot establish it.

In a project with Intent, [reference the owning record or Check](../../spec/accounts.md#intent-context).
A local response can refer to it without making a second copy of the
promise. After reviewing all references in the component, use
`forma context ID --save`. Use a [Check link](intent.md) when a set of
experiments bears on a particular Check.

In Reminders the snooze Check allows five seconds after the ten-minute
interval. Tightening that allowance to two seconds would put the
scheduler’s reference and both Check links into review. The two
investigations cover the app and the prototype separately. Saving the
scheduler’s context leaves both links for their authors to reconsider.
A result about repeated requests alone cannot settle the new deadline.

Without Intent, name the authority for a claim locally. If the team is
still considering a rule, keep it as a hypothesis. Neither running an
experiment nor connecting a Check changes that choice.

## Revisit the account after an edit

Run `forma impact FILE` across the project. Open the affected behaviours
before changing the model. The result distinguishes navigation from work
to do. A file can lead to a behaviour without supplying an experiment
input. Watch the file explicitly if a change to its contents should
force a review or a fresh execution.

Use `forma review` after editing. Review changes to meaning, run
changed executable inputs again and revisit any dependent findings.
An edit to Intent calls for a separate [reading of the commitment](review.md).
Preserve the cited result even when the claim changes.
