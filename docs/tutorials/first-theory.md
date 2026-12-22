# A first theory

A shopper presses **Pay**. The page times out, and nobody can tell whether
the order went through. The shopper presses **Pay** again.

In this tutorial you test a design that keeps the second press from
placing a second order. You see it work, take one protection away and see
it fail. Then you save a conclusion and change one sentence, and Forma
shows you what that sentence was holding up.

You need Forma, Spock 0.18.0 and an empty folder outside any other
project. Spock is a model checker, a program that searches a model.
`forma-toolchain` installs it and prints an `export` line. Run that line in
the same terminal. You need no experience with formal models.

## Start from a working model

```sh
forma init delivery --example
```

```text
Created forma/delivery
  analysis/forget.json
  analysis/once.json
  analysis/retry.json
  designs/delivery.spock
  theory.json
  vocabulary.json
Created forma/view.json, which marks the root of this project
```

The new folder is a **theory**. It holds the investigation of one concern,
which here is a change applied twice after a lost reply. The shopper's order
is the change, and the page is the client.

A **model** describes a server in a few lines. The client sends a request
with a key of its own. The server can apply the change, and the reply can
get lost. After a loss the client tries again with the same key. The server
records each key it has seen, so it can recognise a repeat.

The model remembers four values. They are the attempts handled, the changes
made, whether a request is waiting and whether the key has been seen. These
values at one moment are a **state**. Two steps change them, `apply` and
`lose_reply`, and each has a condition under which it can happen. Spock begins
in the first state and follows every step that is possible.

Nothing here is a real server. The model is in `designs/delivery.spock`. The
[next tutorial](first-model.md) writes such a file line by line.

## Try it

```sh
forma trial delivery
```

Spock runs three **experiments**. Each has a statement and an outcome. Look
for these lines and pass over the others. `forma guide words` explains
the words in them when you want to know.

```text
once  no-counterexample
Under test · The server applies the change at most once across both attempts.
…
retry  witness
…
forget  counterexample · as expected
```

`once` is the experiment that matters. Spock looked at every state the
model can reach and found none with a second change. That is what
`no-counterexample` says.

That is good news only if two things are true. The search has to have covered
a second attempt, and the property has to be false for a server that does not
record the key. The other two experiments show one of them each.

## See the second attempt happen

A server that never receives a second request would pass just as easily.
`retry` rules that out. It is a **witness**. It asks for a history, a series
of steps from the beginning, in which the interesting case really happens.
The steps are in the output you already have.

```text
    1  Initial state  {"attempts":0,"changes":0,"waiting":true,"seen":false}
    2  Server::apply  {"attempts":1,"changes":1,"waiting":false,"seen":true}
    3  Server::lose_reply  {"attempts":1,"changes":1,"waiting":true,"seen":true}
    4  Server::apply  {"attempts":2,"changes":1,"waiting":false,"seen":true}
```

Each line is one step with the state after it. `waiting` says that a request
is there to be handled.

Read the last line. The server has handled two attempts and made one
change. The value of `seen` explains why. It became true in step 2, when
the server recorded the key.

## Take the protection away

`forget` describes the same server without that record. It is a deliberate
**fault**. Its author expects it to fail, and it does.

```text
    2  Server::apply  {"attempts":1,"changes":1,"waiting":false,"seen":false}
    3  Server::lose_reply  {"attempts":1,"changes":1,"waiting":true,"seen":false}
    4  Server::apply  {"attempts":2,"changes":2,"waiting":false,"seen":false}
```

Two attempts, two changes. The shopper would have paid twice. Spock calls
this history a **counterexample**, because it contradicts the statement.

Now you know something about `once` as well. The property it checks can
fail, and it fails when the key is not recorded.

## Read what was really checked

So far you have trusted a sentence. Save the three answers under a name,
then look at what Spock was given.

```sh
forma run delivery --name lost-reply
forma read delivery once
```

```text
…
Checked
  invariant · Server::at_most_once · forma/delivery/designs/delivery.spock:25
    property:one-change · One request changes the server at most once, however often it arrives.
      fn at_most_once(self) -> Bool { self.changes <= 1 }
  With · REMEMBER = true
Witness · retry · reaches Server::after_loss at step 4
Fault · forget · breaks Server::at_most_once at step 4
```

The sentence is the **property** in the author's words. The line below it is
the property Spock checked. It is an **invariant**, which has to be true in
every state the model can reach. Compare the two whenever you read a result. A
person wrote both, and they can say different things.

`REMEMBER = true` makes the server record the key. The fault turns it off.

Further down is what the experiment took for granted.

```text
Assumes · retention · The server can recognise the request throughout the retry window.
    Fails when · A retry can arrive after the key expires or after the server loses its store.
Limit · No distinct client requests, timeouts or concurrent writers.
```

This is an **assumption**. The same `REMEMBER = true` builds it in. The design
records the key, and the model takes for granted that the record lasts for as
long as a retry can arrive. No search of this model could find that false.
Remember the line that starts with **Fails when**.

A **limit** is what the author left out of the model. This one has a single
request, so the result says nothing about two different ones.

## Save a conclusion

A result is about a model. What it means for the software is your
judgement. A **finding** keeps that judgement with the answers it rests on
and the event that would make you think again.

```sh
forma find delivery retention --on once,retry,forget \
  --conclusion "Recording the key together with the change prevents a second change when the client tries again." \
  --because "Both servers receive the request twice. Only the one that never recorded the key changes twice." \
  --reopen "A retry can arrive after the server has forgotten the key."
forma review
```

```text
Saved forma/delivery/findings/retention.json
…
No outstanding review across 1 theory.
Left open · 1 model without a comparison · forma gaps
```

Everything agrees with the files on disk. The last line says that nobody
has compared this design with a simpler description of what it should do. A
design can stand without one, so you can leave it.

## Change one sentence

Six months pass. Storage is expensive, and somebody proposes to keep each
key for one hour. No code of the model changes. Only the assumption does.

Open the file in the table, make the replacement and save it.

| File | Replace | With |
| --- | --- | --- |
| `forma/delivery/vocabulary.json` | throughout the retry window | for one hour |

```sh
forma review
```

```text
delivery  Shared change [review] · once, retry
    subject forma/delivery#assumption:retention
…
delivery  finding retention  [reopen]
```

`subject` names the sentence you changed. Forma did not run the model again,
and it would have passed. Two experiments need another look because they
relied on that sentence. The finding is open again for the same reason.

```sh
forma read delivery --finding retention
```

```text
Reopen · A retry can arrive after the server has forgotten the key.
```

This is the line you wrote. A shopper whose laptop sleeps for an hour is
now a reason to doubt the design. The model has no clock, so it cannot
settle how late a retry may come. Somebody has to find out.

Put the old words back and run `forma review` once more. `forma review` then lists nothing.

## Your project now

You tested one design and learned three habits. Ask for a witness before
trusting a search. Break the design on purpose. Read the exact property and
its assumptions before the outcome.

You also have a project to keep. In six months a colleague can run
`forma handoff delivery` and see what you saw.

| Next | Read |
| --- | --- |
| Write a small model yourself | `forma guide first-model` |
| Write a theory about your own software | `forma guide operating` |
| Change software that already has one | `forma guide using` |
| Judge what to model and what to leave out | `forma guide base` |
