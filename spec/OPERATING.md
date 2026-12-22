# Writing a theory in a project

Use this guide when a decision depends on an order of events, a stop between
two steps, what a participant can tell apart, or a condition somebody else
controls. It leads from the decision to a conclusion a colleague can
challenge.

| Other work | Guide |
| --- | --- |
| Run a model for the first time | `forma guide first` |
| Read an existing result or check an edit | `forma guide using` |
| Give an agent an assignment | `forma guide agent` and `forma guide flows` |
| See each kind of file written, one after another | `forma guide first-model` |

[Decision](#1-name-the-decision) · [Home](#2-find-its-home) ·
[Properties and assumptions](#3-say-what-must-be-true) ·
[Model](#4-model-the-steps) · [Experiments](#5-test-the-property-and-the-test) ·
[Connections](#6-connect-it) · [Conclusion](#7-save-what-explains-the-decision) ·
[Example](#example-of-a-retry-after-a-lost-reply)

## 1 Name the decision

Write down the decision and the shortest **history** that would make it a
mistake. A history is the sequence of states that software passes through,
one step after another. Name who would notice.

One property that an order of events could make false is enough for a theory.
One input with one right result needs a test, and speed needs a measurement.

Name each quantity and each event you do not know, so that the next reader can
look for it.

## 2 Find its home

A **theory** is a folder of small files about one concern. It belongs with
the code whose changes should make someone look at it again, and it can
span several components.

1. Run `forma areas` and confirm the project root. Use `--project DIR` to
   set it.
2. Run `forma system`, then `forma component ID`, to see what the component
   already says about itself. With no system declared, use
   `forma view --tree`.
3. From the folder that owns the code, run
   `forma init NAME "TITLE"`. The output gives the path of the new
   `theory.json`.
4. Put the situation in `context`. Say what can go wrong, who could observe
   it and what depends on it. Name the participants and interactions it
   concerns in `about`, if the project has declared them.

A title that names the concern survives any result. A theory with a title
and a context is already worth committing.

For an independent program inside a larger one, run `forma root` there
first. To name who takes part, see `forma guide system`. To give readers
their own ways in, see `forma guide navigation`.

## 3 Say what must be true

Three kinds of sentence look alike and do different work.

| Sentence | Where it goes |
| --- | --- |
| **Behaviour.** What the component does, as someone outside can observe it. | `components/ID/behaviours/` |
| **Property.** What must be true of those behaviours. | `components/ID/properties/` |
| **Assumption.** What the component takes for granted, with the event that would make it false. | `components/ID/assumptions/` |

Write a property for the component if someone would still rely on it after
the model is gone. Say who stands behind it in `origin`. Keep a prediction
about one experiment in that experiment.

Every favourable result will depend on the assumptions, so write them
before the model. For each, look for the participant that has to keep it
true. If that is another component of the project, ask whether one of its
properties already states it.

A theory can hold a property or an assumption of its own in
`vocabulary.json`. `forma guide accounts` and `forma guide checks` give the
fields.

## 4 Model the steps

A **model** has a **state**, which is the values it remembers at one moment.
It names the states the system can start in and the steps that change them,
each with the condition under which it can happen. Keep every value that the
property or a condition reads, and every step that can change one of these
values. Leave out the rest.

A step happens as a whole. The model therefore takes for granted that nothing
interrupts it.

- Make two steps of two operations that can commit separately, and allow a
  stop between them.
- Give the property a function of its own, true or false in a state, so that
  a reader can find it.
- Put the source in `specifications/`, `designs/` or `implementations/` and
  list it under `models`. Say in `represents` whether it stands for
  existing software, a proposal, a prototype, an alternative or a fault.

`forma guide first-model` writes a model line by line. `forma guide model`
helps to judge one. `"$FORMA_SPOCK" skill` prints the reference of the
language.

## 5 Test the property and the test

An **experiment** puts one statement to the test.

| Field | It holds |
| --- | --- |
| `statement` | A sentence someone could challenge |
| `operation` | The kind of test. `check` is a search. |
| `model`, `target` | The model, and the block in it that this test runs. One file can hold several. |
| `examines`, `assumes` | The property under test, and what the test takes for granted |
| `scope`, `limits` | What the result covers, and what it leaves out |

A **binding** ties your words to the model. It joins a term in
`vocabulary.json` to the line that states the property or builds the
assumption in, for the experiments it names. A reading then prints your words
directly above the text the tool checked. Write the experiment first, because
a binding to one that does not exist stops the whole theory from being read.

Then test the experiment. A favourable answer supports the design when two
things hold. The model reaches the history in which the failure would occur,
and the same property is false in a design without the protection.

1. **A witness.** Search for a history that reaches the situation.
2. **A fault.** Take one protection away. The same property has to be false
   there. Name that property in the `control` of this experiment.
3. Run `forma trial NAME`. It saves nothing. Repeat it while the model
   changes.

Read four things in each answer before the outcome persuades you.

- The exact text of the property that was checked. Compare it with your
  words.
- Each line that says where the search stopped.
- What the experiment assumed.
- Which fault broke the property.

`forma guide investigate` develops this judgement. `forma guide evidence`
defines every outcome.

## 6 Connect it

A model alone says nothing about running software or about a commitment.
Connect it where the decision needs that.

| The decision depends on | Do | Read |
| --- | --- | --- |
| A simpler specification that a detailed design has to stay within | Compare the two models by a **refinement**. A function maps each state of the design to a state of the specification. Try a design you expect to fail. | `forma guide refinement` |
| What the software does | Check a recording, or let the model drive the program | `forma guide implementation` |
| A commitment in Intent | Link the experiments to its Check, or propose a change | `forma guide intent` |
| A limit in time | Put a clock in the model. Counting attempts leaves a deadline open. | `forma guide deadline` |

Recorders and drivers run project code. Read them and their effects before
you pass `--allow-exec`.

## 7 Save what explains the decision

1. Save the answers that belong together with
   `forma run NAME --name RUN`. Choose a name a colleague will recognise.
   An expected failure can be the decisive one.
2. Read what stays open with `forma gaps NAME`.
3. Record the conclusion with `forma find`. Give the experiments, the
   reasoning and the event that would reopen it. If the property belongs to
   a component, say with `--supports` or `--challenges` how the conclusion
   bears on it. A cited experiment has to have examined it.
4. Read `forma handoff NAME` as if you had not written it. Whatever a
   stranger would get wrong belongs in the scope, the limits or the
   finding.
5. Commit the sources, the runs and the findings together.

Keep the run of a design you gave up, with
`forma keep NAME RUN --because TEXT`. It saves someone from trying it
again.

## Titles and statements

Use declarative titles and statements throughout. Name the concern in a
title. State what must hold in an experiment, even when you expect it to
fail. State the possibility for a witness. Put what you concluded in the
finding and nowhere else.

## Example of a retry after a lost reply

A shopper pays. The server accepts, and the reply never reaches the
browser. A developer wants to shorten the time the server remembers request
keys.

| Step | In this case |
| --- | --- |
| Decision | How long the server has to remember a key. |
| Shortest bad history | The reply is lost, the key expires, the browser tries again and the order is placed twice. |
| Property | One request changes the server at most once, however often it arrives. |
| Assumption | The server can recognise the request for as long as a retry can arrive. It fails when a retry outlives the key. |
| Model | Applying the change and recording the key are one action. Losing the reply is another. |
| Experiment | At most one change across both attempts. |
| Witness | The second attempt really happens. |
| Fault | A server that never records the key makes a second change, so the property is false there. |
| Finding | Recording the key with the change prevents a second one, for one client and two attempts. |
| Reopen | A retry can outlive the key, race the first attempt or follow a change whose key was not recorded. |
| Still open | How late a retry can arrive. This model has no clock. |

`forma init delivery --example` creates the model and its three experiments.
`forma guide first` leads from them to the finding.
