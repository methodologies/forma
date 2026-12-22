# A retry and a snooze look the same

Reminder 7 is due at 09:00. The scheduler asks the notifier to send it. At
09:13 the app starts again, and the notifier gets a second request for the
same reminder. An engineer proposes a filter that drops repeated requests.

This project works that decision through, from the two messages to a
different design and a program that tries it. You can stop at the end of
any part.

[The decision](#the-decision-at-0913) ·
[Two histories](#two-histories-with-one-recording) ·
[The account](#the-account-of-the-scheduler) ·
[A chain of assumptions](#a-chain-of-assumptions) ·
[A reason to reopen](#a-reason-to-reopen) ·
[The app today](#the-app-as-it-runs-today) ·
[The commitment](#the-commitment-in-intent) ·
[A design with a receipt](#a-design-with-a-receipt) ·
[A prototype](#a-prototype-of-the-design) ·
[Open points](#open-points)

Run every command from `examples/reminders`, which is what `--project .`
stands for. They read saved evidence, so you need [the
command](../../docs/how-to/set-up.md) and nothing else. No model runs, and
neither does the app.

## The decision at 09:13

Keep both request times fixed. Change only what happened in between.

| After the 09:00 request | Due at the restart | Dropping the second request |
| --- | --- | --- |
| The app stopped before it recorded the send. | The original reminder, due at 09:00 | Suppresses a duplicate |
| The app recorded the send. Someone pressed Snooze at 09:02 and closed the app. | The snoozed reminder, due at 09:12 | Loses a reminder somebody asked for |

Each time a reminder is due is one **occurrence**. A retry is a second
attempt at the first occurrence. A snooze creates a new one.

Now look at the messages alone. The [scheduler](src/scheduler/scheduler.js)
sends the same pair in both cases. `at` is the time of the attempt, in
milliseconds since midnight.

```jsonl
{"reminderId":7,"at":32400000,"late":false}
{"reminderId":7,"at":33180000,"late":true}
```

A notifier that remembers every request still has nothing here to tell the
two apart. One such pair is enough to defeat a filter that has to be right
every time.

## Two histories with one recording

The team investigates its scheduler in a **theory** called `attempts`. One
**experiment** asks a small [model](forma/attempts/implementations/requests.spock)
whether each story is possible.

```sh
forma --project . read attempts possibilities --path 1
forma --project . read attempts possibilities --path 2
```

```text
Path 1 of 2 · Witness · Calls::retry · reachability · 2 steps
…
  2  Calls::again  {"id":7,"minute":553,"late":true,"calls":2,"occurrence":1}
…
Path 2 of 2 · Witness · Calls::snooze · reachability · 2 steps
…
  2  Calls::again  {"id":7,"minute":553,"late":true,"calls":2,"occurrence":2}
```

Minute 553 is 09:13. The two histories agree on every field except
`occurrence`. The notifier never receives that one. The model adds it to
keep count.

A recording of the app shows the consequence. Someone captured what the
notifier received after a real snooze, and Spock looked for a path of the
model that explains it. The [recorder](forma/attempts/conformance/record.mjs)
writes the time as a minute of the day, counts the calls and leaves nothing
out. Its option `--wire` prints the messages as they were sent.

```sh
forma --project . read attempts after-snooze --run same-requests --step 2
```

```text
2 of 2 observations match model requests.
…
  2  Observation 2  {"id":7,"minute":553,"late":true,"calls":2}
…
Up to 2 model states fit the same step
…
Unobserved model fields · occurrence
```

It matches, and it settles nothing. Two states of the model fit the second
line. The path Spock returned for this snooze even carries occurrence 1,
the number of a retry. Add `--json` to see it in
`result.answer.native.behavior`.

## The account of the scheduler

A theory comes and goes. What the scheduler does, what must be true of it
and what it takes for granted stay with the scheduler itself.

```sh
forma --project . component scheduler
```

```text
Behaviours
  A retry after a stop · forma --project . behaviour scheduler/retry
  A second request after a snooze · forma --project . behaviour scheduler/snooze

Properties
  One request per occurrence · Hypothesis · challenged by 1 finding · forma --project . property scheduler/one-request

Assumptions
  The queue remembers what it saved · no finding yet · forma --project . assumption scheduler/saved-entries-remain
```

The two behaviours are the two stories of 09:13. The property is what an
engineer reading the code might expect. It is marked as a hypothesis,
because nobody has promised it. And it is already in trouble.

```sh
forma --project . property scheduler/one-request
```

```text
  Challenges · A stop after sending can cause the current scheduler to request the original occurrence twice.
…
  Checked as · Queue::one_call_per_occurrence · forma/attempts/implementations/queue.spock:32
```

## A chain of assumptions

The property has a third neighbour that is easy to pass over. After a
restart the scheduler believes whatever its queue tells it.

```sh
forma --project . assumption scheduler/saved-entries-remain
```

```text
Fails when · An entry the queue reported as saved is missing or damaged after a stop.
…
Would follow from
  Saved entries survive a stop · Owner requirement · no finding yet · forma --project . property queue/saved-entries-survive
```

What the scheduler assumes is a property of the queue. The queue in turn
assumes something about the disk.

```sh
forma --project . assumption queue/rename-lasts
```

```text
Once the file system reports the rename as finished, the new file is there whatever happens next.
Fails when · The phone loses power before the file system writes the rename to disk. The store never asks it to.
…
No experiment here examines this assumption.
```

Three short entries lead from a duplicate notification to a call that
[the store](src/store/store.js) never makes. It renames the new file into
place and does not ask the disk to keep it. No model found that. Writing
down what each part takes for granted did.

## A reason to reopen

A **finding** keeps a conclusion together with its evidence and the event
that should make somebody look again.

```sh
forma --project . read attempts --finding same-requests
```

```text
same-requests [current] · The notifier cannot distinguish a retry from a snoozed reminder using the fields it receives.
…
Reopen · The notifier receives a stable occurrence identity, or the app supplies another observable distinction.
```

Say the scheduler begins to send one more time with each request. The
meaning of that time decides everything.

| The new field | Retry at 09:13 | Snooze at 09:13 | The filter |
| --- | --- | --- | --- |
| Time of the attempt | 09:13 | 09:13 | Still cannot choose |
| Time the occurrence was due | 09:00 | 09:12 | Can separate this pair |

Checking the old recordings again would miss the new field. Two fresh ones
show it. [Compare fresh executions](../../docs/how-to/observe.md#example-of-a-new-field-in-reminders)
makes both edits on a copy, and then finds a third history in which the due
time repeats and the filter fails again.

## The app as it runs today

The recordings show what reached the notifier. The scheduler's own queue
explains why the retry happened. In the run `retry-after-stop` a
[driver](forma/attempts/conformance/driver.mjs) let Spock choose the calls
to the real scheduler and stopped it right after a send.

```sh
forma --project . read attempts one-call --run retry-after-stop --step 3
```

```text
one-call [current]
The evidence is current. The experiment expected a disagreement. Ask whether this one still refutes the statement.
…
  2  Queue::stop_after_send  {"due":540,"fired":false,"calls":1,"late":false}
  3  Queue::start_late  {"due":540,"fired":true,"calls":2,"late":true}
```

At step 2 the notifier has been called, and `fired` is still false. At step
3 the scheduler finds the entry unfinished and calls again. The model behind
`one-call` allows a single call, so the program contradicts it. Its author
expected that. A second model that allows the retry agrees with the app on
every sequence tried.

[Test a program](../../docs/how-to/test-a-program.md#example-of-a-prediction-the-app-refutes)
repeats this against the scheduler as it is now.

## The commitment in Intent

What the product has promised is kept in Intent. One
[Check](intent/behavior/reminder-fires-time-once-even.md#check-fires-once-after-restart)
covers a reminder that fell due while the app was closed. The record
[leaves the other case open](intent/behavior/reminder-fires-time-once-even.md#edge-cases),
where the app stops between sending and marking.

```sh
forma --project . handoff behavior:reminder-fires-time-once-even:fires-once-after-restart
forma --project . propose attempts same-requests --layer behavior \
  --text "A retry of an accepted occurrence must not create a second alert. A snooze creates a new occurrence."
```

The second command prints a draft and changes nothing. The owner still has
to say what should be counted. A request, an acceptance by the provider and
an alert somebody sees are three different things.

## A design with a receipt

The theory `occurrences` examines one answer, for an owner who chooses to
count acceptances by the provider.

The [promise](forma/occurrences/specifications/promise.spock) is short. Each
occurrence is accepted at most once, and nothing is finished without an
acceptance. In the [design](forma/occurrences/designs/receipt.spock) the
provider stores a receipt with each acceptance. A retry shows the same key,
and a snooze brings a new one. A **refinement** then checks that every step
of the design stays within the promise.

```sh
forma --project . read occurrences stable
forma --project . read occurrences expired --step 4
forma --project . read occurrences reused --step 6
```

| Experiment | What changed | What happens |
| --- | --- | --- |
| `stable` | Nothing | The design keeps the promise in all states searched. |
| `expired` | A stop erases the receipt | The retry is accepted a second time. |
| `reused` | The snooze keeps the old key | The snooze is taken for a retry, and nobody is reminded. |

The two faults fail in opposite directions. A design that passes both has
to keep the receipt for as long as a retry can come **and** use a new key for
every new occurrence.

[Check a refinement](../../docs/how-to/refine.md#example-of-a-receipt-in-reminders)
follows these results further, to a design that keeps its promise and never
finishes.

## A prototype of the design

A [prototype](prototype/delivery.mjs) keeps the queue and the receipts in
two separate files. It can lose a prepared request or forget a reply, and
the provider can still recognise the retry.

```
   promise    One acceptance per occurrence  ←────┐
       ↑      Service::visible       stable       │
   provider   A receipt survives a retry     Worker::visible
       ↑      Worker::service        worker  end-to-end
   worker     Prepare, submit, save          ─────┘
       ↕      restart · drive
   prototype  Reopen both stores and try again
```

The arrows that point up compare models. Only the last one reaches a
program.

```sh
forma --project . read occurrences restart --run worker-restart
```

At steps 3, 6 and 10 the receipt count is 1, 1 and 2. The retry leaves it
at one, and the snooze takes it to two. This experiment read a recording.
`drive`, in the same run, let the model choose the calls to the prototype
over twelve seeds, and every reply fitted.

```sh
forma --project . property prototype/one-acceptance
```

```text
Design constraint · The provider records at most one acceptance for a scheduled occurrence, even when the worker submits its key again.
```

This property counts acceptances. The scheduler's counts requests. Two
requests can end in one acceptance, so a prototype that keeps the one
says nothing about an app that breaks the other. The app still sends its
original requests.

## Open points

```sh
forma --project . gaps
```

The first entry names `volatile-key` and `worker`. It marks the place where
the comparison of the worker meets the comparison of the provider. The two
use different targets of one file, and nobody has shown that these agree.
`end-to-end` compares the worker with the promise directly, so the conclusion
does not hang on it.

One property of the queue follows, and then five assumptions, each with the
event that would end it. No experiment here examines any of the six. That is
where a reader who knows the phone, the provider or the operating system can
overturn a conclusion without running anything.

The findings hold on to each other as well. `key-lifetime` adopts the
design *because of* `same-requests`. A change to the scheduler reopens the
first conclusion and then the second, even while the design still keeps its
promise.

```sh
forma --project . read occurrences --finding key-lifetime
```

| Next | Guide |
| --- | --- |
| Follow the same evidence in the browser | [A first reading](../../docs/tutorials/first-reading.md) |
| Write such an account for your own component | [Describe a component](../../docs/how-to/describe-a-component.md) |
| Change the scheduler and see what reopens | [Review a change](../../docs/how-to/review.md) |
