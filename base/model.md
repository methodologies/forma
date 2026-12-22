# Write a property that can fail

A model is worth running when it could have told you something you did not
want to hear. Most weak models are weak in one of two places. They leave
out the step where things go wrong, or they state a property that nothing
could break.

Start from the observation that would change a decision. A property that can
be tested names an identity, an effect and a way to recognise failure.

**Example.** *Retries are safe* cannot be tested. *A retry of this request
never raises the number of accepted changes above one* can.

## Choose the size of a step

One step of a model happens as a whole. Nothing can come between its
parts. Whatever you put inside one step, you have assumed.

Go through each step and ask what the system would do in these cases.

- It stops between two writes.
- A message is lost, repeated or arrives out of order.
- Two actors overlap, and both look before either acts.
- A clock moves, or two clocks disagree.
- Another writer changes the same data.

Each answer goes to one of three places. It becomes a step of the model. It
becomes an assumption with the event that would end it. Or it becomes a
limit of the experiment. An answer that goes nowhere is the one a reader
will miss.

Ask the owner of the storage or the service which of these orders it
really rules out. A transaction covers less than people remember.

**Example.** A server applies a change and records the key of the request.
In one database transaction, these can be one step. In a consumer that
writes to two stores, they are two, and a stop between them admits a
history in which the change exists and the key does not.

## State the property over something disputable

A property has to be about an effect somebody could dispute. The shape of
the question decides the kind of evidence.

| You want to say | It is broken by | Kind |
| --- | --- | --- |
| This can happen. | A first state from which no history gets there | Reachability |
| This never happens. | One history in which it does | Safety |
| This happens eventually. | A history that can go on forever without it | Progress, also called liveness |
| This happens in time. | One history in which the time runs out | A [deadline](deadline.md), which is a safety property about a clock |

Four forms look like properties and check little or nothing.

- **It repeats an assignment.** An action sets a field, and the property
  says the field has that value. Only a change to that line can break it.
- **It guards itself.** One action can break it only by losing its own
  `require`. That is a beginning. Look for a property that needs several
  steps, an overlap or a stop to break.
- **Its condition never becomes true.** `A ==> B` says nothing until some
  history reaches A. Ask for a witness of A.
- **It counts the wrong thing.** Two quantities that should differ have
  been merged into one, so the result is decided before the search.

A property over a log of events is often stronger than one over the current
state. A state forgets how it was reached, and the log does not.

## Give each experiment a home

A theory keeps each part in its own file. Run
`forma init delivery --example` in an empty project to see them.

```text
forma/delivery/
  theory.json                 the situation and the models
  vocabulary.json             the property and the assumption, in words
  designs/delivery.spock      the steps, and three targets
  analysis/once.json          the experiment that matters
  analysis/retry.json         its witness
  analysis/forget.json        its fault
```

The word *model* has two uses here. In `theory.json` a **model** is one
source file with a name of its own, here `service`. Inside the file, each
`model` block is a **target**. It says which steps and which property to run,
so that one file can hold several designs. The experiment
[`once`](starter/analysis/once.json) names both.

```json
{
  "statement": "The server applies the change at most once across both attempts.",
  "operation": "check",
  "model": "service",
  "target": "delivery",
  "examines": [
    "one-change"
  ],
  "assumes": [
    "retention"
  ],
  "scope": "One request, one lost reply and at most two attempts.",
  "limits": [
    "No distinct client requests, timeouts or concurrent writers."
  ]
}
```

`examines` names what is under test and `assumes` what is taken for
granted. Both are defined in `vocabulary.json`, where a
[binding](starter/vocabulary.json) ties each to its line in the model. A
reading then prints your words directly above the text Spock checked. The
binding alone would do, since it names the experiment too. The two lists
are there for whoever opens this file.

The other two targets, `retry` and `forget`, have experiments of their own,
because each makes a different point.

## Make the experiment earn its answer

An experiment that passes has told you little until you know that it could
have failed. Two companions show that.

**A witness reaches the case.** A server that accepts nothing never
duplicates anything. Ask for a history with the second attempt.

**A fault breaks the property.** Take one protection away. This property has
to be false then, and no other. Name the property in the control. A
crash of the tool or an unrelated deadlock shows nothing.

If several properties are selected, Spock stops at the first one that
breaks. To learn whether a fault breaks a second property, select that one
alone. A property that survives every fault you can think of deserves
suspicion before it deserves trust.

```sh
forma trial delivery
forma trial delivery once --target forget
```

The second command puts the original statement against the faulty target.
Its counterexample is unexpected there, and expected in `forget`. The
history is the same. Only what its author expected of it differs.

`"$FORMA_SPOCK" lint FILE` names actions that no reachable state enables.
Such an action is often the step you were most interested in. The same
report finds no coverage for a fault, because its search ends at the
violation. That note asks for no repair.

## Read what the search covered

An exact search covers the model you gave it, and only that. The steps that
can follow depend on the state alone. One visit to each state therefore covers
every history of the model, the endless ones included.

- **The model has bounds.** Two attempts and one client are choices. Say
  so in `scope`, and check that the case in question fits inside them. Many
  mistakes show in small sizes already, which is known as the *small scope
  hypothesis*. It is an experience and proves nothing about a larger size.
- **A search constraint cuts it short.** A model can tell Spock to go no
  further from certain states. What follows them is never explored, whatever
  the property. Prefer a guard in the model, which is visible to everyone who
  reads it. Forma prints every such line under the result, and refuses one
  that could hide missing progress.
- **A symmetry merges states.** Spock then keeps one state for all that
  differ only in names. It is sound only if the names really are
  interchangeable.
- **A proof goes step by step.** It shows that the property holds at the
  start, and that no step can break it once it holds. Each part is an
  obligation, and any can stay unknown. A failed step can begin in a state
  the system never reaches. The answer shows that state and how far the tool
  looked for a way there. If it never occurs, say why in a property of its
  own, and list both under `inductive` in the target.

A proof can establish the wrong property perfectly. Go back to your words
and read them against the text once more.

## Change the scope and look again

A result belongs to the words it was run with. Widen or narrow the scope,
and the old answer may no longer be about the new sentence.

Try it on the theory `delivery`, after saving a run. In the `scope` of
`forma/delivery/analysis/once.json`, replace “at most two attempts” with
“exactly two attempts”. The model has not changed, and the saved search
still covers histories with one attempt.

`forma review` asks for another reading of `once`. `forma review --strict`
exits with 1. Restore the words, and the work clears.

## Test to apply elsewhere

Before you rely on a favourable result, finish these sentences.

1. *It would have failed if …* names a fault you tried.
2. *It reaches …* names a history you have seen.
3. *It says nothing about …* names what a reader might think it covers.
4. *It stops being true when …* names an event somebody can watch for.

If one of them has no ending, that is the next thing to do.
