# The limits of a favourable result

A tool reports that a model has a property. The report can be correct, and a
conclusion that somebody draws from it can still be wrong. This page gives
five reasons for that and shows where a reading reveals each one.

Hillel Wayne calls the use of formal methods for the impression they make
[formal methods theater](https://buttondown.com/hillelwayne/archive/formal-methods-theater/).
Nobody has to intend it. A reader without the time to check takes the larger
meaning.

## The form of the result

A **model** has a state and the steps that change it. A model checker visits
every state the model can reach. It thereby covers every **history**, which is
every sequence of steps from a first state. When no history breaks the
property, the result has this form.

```text
a model that keeps certain assumptions   has   a certain property
```

A proof gives the same form. A witness says something else, that one history
exists. A match says that a recording fits the model.

The sentence can be true and support very little.

| The reason | The result is about | Beside the result, Forma shows |
| --- | --- | --- |
| **A narrower property** | Something simpler than the statement in words | The exact text the tool checked, with the author's words above it |
| **A partial search** | A part of the model | Each line of the model that ended the search early or skipped a case |
| **A property that cannot fail** | The way the property was written | The fault that broke it, or a gap that says nothing has |
| **A conclusion built in** | An assumption that already contains the property | Each declared assumption, with the event that would make it false |
| **A model nobody compared** | A model alone | A gap for software that no recording or test has observed |

None of these is a verdict. A narrow property can be the right one, and a
restriction can be necessary. The reader needs to see them to judge.

## A narrower property

The tool evaluates the property in the model and never reads the statement
above it. The two can differ in a number, in a condition or in the thing they
count. Only a person can compare them, so Forma prints one directly above the
other.

**Example.** A statement says that a buyer is refunded once. The property in
the model is `self.refunds <= 2`. A search finds nothing wrong, and two
refunds are allowed.

## A partial search

A model can tell the search where to stop. A *constraint* leaves the states
or steps outside it unexplored. A *symmetry* lets one state answer for all
that differ only in names. A condition on the constants fixes which sizes are
tried. Forma calls each such line a **restriction** and prints it in words.

The result covers the states that were visited. A failure behind the
restriction stays unseen. A search that reaches a [limit of the
tool](../reference/toolchain.md#limits-of-one-execution) is another matter. It
saves no result at all.

## A property that cannot fail

A property can be true because of the way it was written, whatever the design
does.

- It repeats what a step assigns, so the step makes it true.
- It describes a state that no history reaches, so it is never tested.
- It is an implication whose condition never becomes true. Formal methods call
  this *vacuously true*.

The search runs as usual, reports no counterexample and prints nothing that
differs from a result with content.

Two experiments expose the case. A **witness** shows that a history reaches the
situation in question. A **fault** removes one protection from the design, and
the same property has to be false there. After both, the reader knows that the
search covered the danger and that the property would have shown the mistake.
One fault speaks for one mistake. It says nothing about any other.

**Example.** A model of a firewall can state that a blocked packet is
blocked. No change to the firewall makes that false. A second property says
which packets may arrive inside. It is false as soon as one rule is missing
and a forbidden packet gets in.

## A conclusion built into the model

A model contains what its author took for granted. When an assumption implies
the property, every model with that assumption has the property. The search
then reports a consequence of what the author wrote and tests nothing about
the design.

An experiment in Forma therefore has two lists. The result can count for or
against what the experiment *examines*. It says nothing about what the
experiment *assumes*. A search or a proof is refused when it examines
something its own model assumes. An observation of the software may still do
so, because a program is free to disagree.

Every model needs assumptions. A reader can judge the result only when each
one is stated with the event that would make it false. Forma prints what was
declared. An assumption that nobody wrote down stays invisible.

## A model nobody compared

A search says what the model does. It cannot say that the program does the
same. A [recording or a test](../how-to/observe.md) compares the two on
particular executions. Until there is one, Forma lists the software as a gap.

## An expectation that was edited

Every experiment has a field `expect` with the outcome its author expects. An
edit to it changes whether a reading says *as expected*, and changes nothing
in the answer. The edit can have a good reason. An exploration that was meant
to succeed often becomes a deliberate fault later.

Forma accepts the edit and remembers what came before it. An answer that
surprised its author under an earlier expectation stays with the experiment,
and says what was expected and what was found.

Each saved record carries a digest of its own bytes, which reveals an
accidental edit. Somebody who replaces the whole record can replace the digest
too. Running the same inputs again shows more. A trial compares its answers
with the saved ones and says when they differ.

## The part that remains yours

A program can put the statement and its exact text on one page. It cannot
tell whether they mean the same thing. It can say that nothing has broken a
property. It cannot say whether the property is worth having.

Three questions stay with a person. Would the property matter to someone
who uses the software? Does the model leave out the step where things go
wrong? Would the owner of each assumption agree that it holds?

## Further reading

- [A property and its assumptions](properties-and-assumptions.md) explains
  the two lists and where they come from.
- [The Base](../../base/model.md) shows how to write a property that can
  fail, and [how to break it](../../base/investigate.md).
- [The evidence contract](../../spec/evidence.md#answers) defines each fact
  a result carries.
