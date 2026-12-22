# Using Forma

Forma searches models of your software and keeps the models, the experiments,
their answers and the conclusions in files beside the code. These pages are of
four kinds. A tutorial teaches on one worked case, a guide gives the steps of a
task, an explanation gives a reason, and a reference page gives exact facts.

## First time

Two short tutorials lead to a model of your own. A third reads the work of
somebody else.

1. [A first theory](tutorials/first-theory.md) runs a small model we supply,
   breaks it on purpose and saves a conclusion.
2. [A first model](tutorials/first-model.md) writes one from an empty file.
   Its first version hides a failure inside one step. The second finds it,
   and the third repairs the design.
3. [A first reading](tutorials/first-reading.md) follows a conclusion
   somebody else saved, down to the recording behind it.

The first two need [the commands and the model checker](how-to/set-up.md) and
an empty folder. The third needs the commands, a browser and [a copy of the
source](how-to/set-up.md#get-the-example-projects). It can be read before the
others.

## The course of the work

Forma enters a project at five moments. The first three come once for each
part of the software that needs them. The fourth comes with every change.

| Moment | The work | Commands |
| --- | --- | --- |
| **A feature is planned** | [State its properties](how-to/describe-a-component.md) and the assumptions they rest on. | `forma component` |
| **A design has to be chosen** | [Model the candidates](how-to/start-a-theory.md), search each one, save the answers and record the conclusion. | `forma init`, `forma trial`, `forma run`, `forma find` |
| **The code exists** | Compare it with the model by [a recording](how-to/observe.md) or by [calls that the model chooses](how-to/test-a-program.md). | `forma trial --allow-exec` |
| **The code is about to change** | [See what depends on the file](how-to/review.md) before the edit, and settle afterwards what the edit put in doubt. | `forma impact`, `forma review` |
| **There is time for more** | See what nothing has tested yet. | `forma gaps` |

Most parts of a program need an ordinary test and no theory. [One
page](explanation/what-a-theory-keeps.md#the-smallest-account-worth-keeping)
says which parts do.

## Example of a booking page in a calendar

A host publishes a page on which visitors book a free time. Two visitors can
act at the same moment, and the host's other calendars change outside the
program.

1. **Plan.** The component `booking` gets two properties. Two visitors never
   get the same time, and no visitor gets a time at which the host already has
   an event. The second one rests on an assumption, that events from the other
   calendars have arrived. It fails when the next sync has not run yet.
2. **Design.** One design checks the time when the page loads. A search finds
   a history in which two visitors load the page before either of them
   confirms, and both get the time. A design that checks again as it saves has
   no such history. The finding names both designs and the reason.
3. **Code.** A recorder runs the booking code and writes one line for each
   event. If the code checks only when the page loads, the recording holds a
   second booking at a step where the model allows one.
4. **Change.** Before an edit to the sync, `forma impact` names the assumption
   about the other calendars and the event that would end it.
5. **Open.** `forma gaps` lists the second property until an experiment
   examines it.

The time zone of a visitor, a missing address and the width of the page have
one right answer each. They need ordinary tests. [A first
model](tutorials/first-model.md) writes the model of a case like this one, with
every file and every command.

## A task on your own project

| To | Guide |
| --- | --- |
| Install the commands and the model checker | [Set up Forma](how-to/set-up.md) |
| Settle a decision that the code alone cannot | [Start a theory](how-to/start-a-theory.md) |
| Write down what a component does, what must be true of it and what it assumes | [Describe a component](how-to/describe-a-component.md) |
| Read the experiments and conclusions of a project in the browser, compare or share them | [Explore a project](how-to/explore-a-project.md) |
| Change software that a theory covers | [Review a change](how-to/review.md) |
| Record the program again and compare what it sends | [Compare fresh executions](how-to/observe.md) |
| Let a model drive the running program | [Test a program](how-to/test-a-program.md) |
| Show that a property holds where a search would never end | [Prove a property](how-to/prove.md) |
| Check a detailed model against a simpler specification | [Check a refinement](how-to/refine.md) |
| Connect a commitment in Intent, the tool that records what a team has promised | [Connect Intent](how-to/intent.md) |
| Save a result, or clear away unused ones | [Keep evidence](how-to/keep-evidence.md) |
| Move a component with its evidence | [Move a theory](how-to/move-a-theory.md) |
| Get past a refusal, a merge or a damaged file | [Recover](how-to/recover.md) |

## The reasons

- [The limits of a favourable result](explanation/favourable-results.md)
  shows how a true report can mislead, and what to look at beside it.
- [A property and its assumptions](explanation/properties-and-assumptions.md)
  explains behaviours, properties and assumptions, the idea they share with
  formal methods and how they relate to Intent.
- [The decision that outlives the bug](explanation/what-a-theory-keeps.md)
  says what is worth keeping, and when nothing is.

The [Base](../base/README.md) is a set of pages on the judgement a model
needs. They cover what to model, how to write a property that can fail and
how to read an answer.

## Facts to look up

| For | Page |
| --- | --- |
| A word in the output | [Words](reference/words.md) |
| Every command and option | [Commands](reference/commands.md) |
| Fields of `--json` | [Structured output](reference/output.md) |
| What each file is for and where a name starts | [Files and names](reference/project-tree.md) |
| The installation of Spock and the limits of a run | [Spock and Z3](reference/toolchain.md) |
| The exact rule | [The specification](../spec/SPEC.md) |

The [example projects](../examples/README.md) keep real investigations with
their results. In a terminal, `forma guide` lists the pages that come with
the command, with a line about each.
