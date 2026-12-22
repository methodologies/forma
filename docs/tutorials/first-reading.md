# A first reading

A reminder app asks for a notification at 09:00. At 09:13 it asks again for
the same reminder. A colleague proposes a filter that drops the second
request.

In this tutorial you find out what the filter would break. Someone has
already saved the evidence. You follow one conclusion down to a recording
and come back up to the decision. No model runs, and no program is called.

You need [Forma's commands](../how-to/set-up.md#install-the-commands) and a
[copy of its source](../how-to/set-up.md#get-the-example-projects), which
holds the example projects.

## Open the project

From the root of the copy, start the Explorer on one of the example
projects. The Explorer shows a project in the browser.

```sh
forma-explorer serve --project examples/reminders
```

It prints an address. Open it in a browser and keep it to yourself, because
it lets its holder read the project on this machine. Press Ctrl+C in the
terminal when you have finished.

Each table below tells you what to choose on the page and what you should
find afterwards.

## Start where the filter would run

The filter would sit in the notifier, the part of the app that receives the
requests.

| Choose | Then find |
| --- | --- |
| Notifier | Retries and snoozes at the notifier |

This is a **theory**, the investigation of one concern. It lists its
**findings**, the conclusions somebody reached. Open the first.

| Choose | Then find |
| --- | --- |
| The notifier cannot distinguish a retry from a snoozed reminder using the fields it receives. | Reopen condition |

That sentence is the answer to your colleague. Two different things can
cause a second request. The app can stop before it records the first one
and try again. Or the person can press Snooze. One request is a duplicate
nobody wants, and the other is a reminder somebody asked for. A filter
that sees only these fields has to treat them alike.

That says a great deal. The rest of this tutorial checks it.

## See what the notifier saw

A finding cites saved answers. They stand under **Evidence**. Open the
recording made after a snooze and move to its second step. **Next step** is
the button with the arrow →.

| Choose | Then find |
| --- | --- |
| after-snooze · run same-requests | Recorded observations |
| Next step | 553 |

Minute 553 is 09:13. The flag `late` is true, and `calls` says that this was
the second request. The notifier received the identity, the minute and the
flag, and nothing else. The recorder counted the calls, and the notifier
could do the same.

Look below the table for **Unobserved fields at this step**. Each time a
reminder is due is one **occurrence**. The model gives every occurrence a
number of its own, and the notifier never saw that number. A model can
explain a recording with facts that the program did not have.

## Put the two cases side by side

| Choose | Then find |
| --- | --- |
| Compare run | No differing step |
| Next step | 553 |

The snooze stands on the left and the stop on the right. At both steps
every field agrees. You have now seen the reason for the finding with your
own eyes. No rule over these fields can keep one request and drop the
other.

## Compare the words with the model

Somebody has also written down what the app itself should keep to. Go to the
part that sends the requests.

| Choose | Then find |
| --- | --- |
| System | Reminders app |
| Scheduler | Ask the notifier to send each due reminder and record the send in the queue. |
| Properties | One request per occurrence |
| One request per occurrence | As checked |

A **property** is something that must be true of a component. This one says
that the scheduler makes at most one request for each due occurrence. The
finding beside it challenges the property. A test drove the app, and the
app asked twice.

Now read the text under **As checked**. It is the version that Spock, the
model checker, was given. It speaks only of a reminder due at minute 540,
which is 09:00. The words above it speak of every reminder.

Here the difference does no harm, because one repeated request is enough to
refute the wide statement. Had the check passed, it would have said
nothing about any other time. Make this comparison whenever you read a
result.

## Look at what is taken for granted

| Choose | Then find |
| --- | --- |
| Scheduler | Assumptions |
| Assumptions | The queue remembers what it saved |
| The queue remembers what it saved | No experiment here examines this assumption. |

An **assumption** is something the component relies on and cannot bring
about itself. The scheduler relies on the queue. The page names the event
that would make this false, the experiments that depend on it and the
property of the queue that would settle it.

Nobody has tested it here. That is no mistake. The team can see what it
does not know, and so can you.

## The decision

You can now answer your colleague. With the fields the notifier receives,
the filter would silence reminders that people snoozed. The finding also
says what would change that. A request that carried an identity for each
occurrence could tell the two apart.

| Next | Read |
| --- | --- |
| Build and break a small model yourself | [A first theory](first-theory.md) |
| Read your own project this way | [Explore a project](../how-to/explore-a-project.md) |
| Check whether a new field separates the two requests | [Compare fresh executions](../how-to/observe.md) |
| Judge a favourable result | [The limits of a favourable result](../explanation/favourable-results.md) |
