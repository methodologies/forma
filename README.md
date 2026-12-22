# Forma

Forma lets you build an executable theory of your software.

A theory is a folder of files beside your code that investigates one
concern. It holds models of the software, the tests run on them, the results
and the conclusions somebody drew. A model describes what the software can do
in a form that a program can run, and that makes the theory executable.

Forma is made for failures that depend on the order of events. Two requests
race, a process stops between two writes, a lost reply is sent again, or data
from another service arrives late. An ordinary test runs one order that
somebody thought of. With a model, a program can try every order that the
model allows.

You and your coding agents work on the same files. A colleague can return to
the experiment that ruled out a design, change one assumption and find out
whether the objection still holds.

## A failure between two steps

The values that software remembers at one moment are its **state**. A
**step** changes the state, and each step has a condition under which it can
happen. A **history** begins in a first state, and each later state follows
from the one before by one step.

A step happens as a whole, so nothing comes between its parts. Between two
steps, any other step can come whose condition is met. A failure can lie
there while every single step does what it should.

**Example.** A page sells the last seat. A visitor sees that the seat is free
and books it a moment later. In this history two visitors do both, and each
step follows its rule.

| Step | Sees the seat free | Has bought it |
| --- | --- | --- |
| The sale opens | nobody | nobody |
| Ana looks | Ana | nobody |
| Ben looks | Ana, Ben | nobody |
| Ana books | Ana, Ben | Ana |
| Ben books | Ana, Ben | Ana, Ben |

## A search of every state

A **model** describes the states a system can start in and the steps that can
follow each state. It keeps what can decide your concern and leaves out the
rest. A **property** is a statement about the histories of a system that can
turn out to be false.

[Spock](docs/reference/toolchain.md) is the program that searches models for
Forma. Such a program is called a **model checker**. It begins in each first
state, takes every step whose condition is met and goes on from each state it
reaches, until no new state appears. Two histories that reach the same state
can continue in exactly the same ways. One visit to each state therefore
covers every history, the endless ones included.

If a history makes the property false, Spock returns it. That history is a
**counterexample**.

**Example.** These lines are the main part of a model of the sale, in the
language of Spock. `require` is the condition of a step, and the line below it
gives the state that follows. `..self` keeps the values that the line does not
name, and `|` adds to a set.

```spock
action look(self, who: Person) -> Sale {
    require self.sold_to == {};
    Self { ..self, sees_free: self.sees_free | {who} }
}

action book(self, who: Person) -> Sale {
    require who in self.sees_free;
    Self { ..self, sold_to: self.sold_to | {who} }
}

fn one_buyer(self) -> Bool { self.sold_to.len() <= 1 }
```

`one_buyer` is the property. Spock finds it false and prints the history in
the table above.

## A result that could have been different

A complete search without a counterexample establishes that no history of the
model breaks the property. The same result comes from a property that nothing
could break and from a model in which the danger never comes up. Two more
searches rule these cases out.

A **fault** is the same design without one protection. The property has to be
false there. If it is not, the property cannot show that mistake.

A **witness** is a history in which the dangerous case happens. If the model
has none, the search has not tested the case.

**Example.** The repaired sale tests the seat again inside the booking. This
is a part of what `forma read` prints about the result.

```text
Checked
  invariant · Sale::one_buyer · forma/last-seat/designs/sale.spock:31
    property:one-buyer · The last seat is never sold to a second person.
      fn one_buyer(self) -> Bool {
          self.sold_to.len() <= 1
      }
…
Witness · both-looked · reaches Sale::both_saw_it at step 4
Fault · no-second-test · breaks Sale::one_buyer at step 5
```

An **invariant** is a property that has to be true in every state the model
can reach. Its exact text stands below the author's sentence, so a reader can
compare the two. Spock visited all eight states of the repaired design. The
witness shows that both visitors saw the free seat. The fault leaves the
second test out, and there the seat is sold twice.

## The conditions of a result

A favourable result speaks about the model. The software can still fail for
three reasons, and [Forma prints what bears on
each](docs/explanation/favourable-results.md).

**A part of the model was not searched.** A line of the model can tell the
search where to stop. Such a line is a **restriction**, and nobody has looked
at the states behind it.

**The surroundings are different.** An **assumption** is a statement about the
surroundings of the software that a property rests on. The software cannot make
it true by itself. If the surroundings keep the assumption, the software keeps
the property. Formal methods call this [assume-guarantee
reasoning](docs/explanation/properties-and-assumptions.md#the-established-idea).

**The model leaves out a step.** Its author writes down what was left out. No
search can find what is missing, so a person has to judge it.

**Example.** The same result names the condition of the repaired design.

```text
Assumes · one-piece · The database tests the seat and writes the buyer in one piece.
    Fails when · The test and the write become two calls, or a second database starts to take bookings.
Limit · No payment, refund or booking that expires.
```

The model treats the test and the write as one step, so no search of it can
find the assumption false. The second line names the event that would end it.
The last line says what the model leaves out.

Some models have more states than a search can visit. A
[proof](docs/how-to/prove.md) then shows that every first state has the
property, and that no step leads from a state that has it to one that lacks
it.

## The record of an investigation

A [theory](docs/explanation/what-a-theory-keeps.md) keeps an investigation in
four kinds of file. The **model** is one. An **experiment** tests one
statement with a search, a proof or a comparison. A **run** saves the answers
under a name, together with the exact files behind them. A **finding** is a
conclusion that a person drew. It gives the reasons, cites the answers and
names the event that would reopen it.

```text
forma/theories/last-seat/
├── designs/sale.spock               a model
├── analysis/one-buyer.json          an experiment
├── runs/test-in-the-booking.json    a run
└── findings/second-test.json        a finding
```

## The record of a component

The property matters longer than the design that was tested. Forma therefore
keeps it with the **component**, a part of your software that you give a name.
The [record of a component](docs/how-to/describe-a-component.md) has three
kinds of entry.

| Entry | It states |
| --- | --- |
| **Behaviour** | One response of the component that somebody outside it can observe |
| **Property** | What has to be true of its histories, as a requirement or as a guess |
| **Assumption** | What a property takes for granted about the surroundings |

A theory names the entries it uses, and a component names no theory. One
theory can span several components. Several theories can test one property
against competing designs, and several properties can rest on one assumption.

| Event | Effect |
| --- | --- |
| An entry is edited | Every experiment that uses it asks for a review. |
| An entry is deleted | Those experiments are blocked until the reference is right again. |
| A theory is edited or deleted | The entries stay as they are. |
| A result arrives | The entries stay as they are. A person writes the finding that supports or challenges a property, and a person edits the entry. |
| An assumption turns out false | The properties that rest on it are in doubt, and the others stand. Forma cannot notice the event. Somebody edits the entry, and the experiments that use it ask for a review. |

**Example.** The booking keeps the property that one seat has one buyer. If a
queue replaces the booking next year, the new design has to meet the same
property, and the old finding still says why the second test was needed.

## Two models of one system

Models of one system can stand at three levels of detail. You can start at
any of them, and each can be searched by itself.

| Model | It describes |
| --- | --- |
| **Abstract specification** | The effects that somebody outside may see, without a mechanism |
| **Design model** | The parts, the steps each can take and what can fail between them |
| **Implementation model** | The steps of a program, closely enough to compare the two |

**[Refinement](docs/how-to/refine.md)** compares a detailed model with a
simpler one. You write a **mapping**, a function that turns each state of the
detailed model into a state of the simpler one. Spock then checks that every
step of the detailed model, seen through the mapping, is a step the simpler
one allows or changes nothing there.

**Example.** An abstract specification of the sale has one step, from no
buyer to one buyer. The mapping keeps the buyers and drops who has looked. The
design with the second test passes. Without that test the comparison fails at
the step from one buyer to two.

## The model and the program

A model says nothing about a program until the two are compared.
**[Conformance](base/flows/conformance.md)** is that comparison, and there are
two ways to make it.

- **From a recording.** A **recorder** is a script that runs your program and
  writes one line for each event. Spock looks for a history of the model that
  [fits the recording](docs/how-to/observe.md#write-a-trace-experiment).
- **By calls.** A **driver** is a script that passes a call to your program and
  returns the reply. The model [chooses the
  calls](docs/how-to/test-a-program.md), and each reply is compared with what
  the model allows.

A match covers the executions and the values that were observed.

## From a commitment to the program and back

A team can record what people expect from its software in
[Intent](docs/how-to/intent.md), a separate tool that Forma works with and
does not need. Such a commitment holds one or more **Checks**. A Check is a
single statement about the software that an observation can refute.

**[Formalisation](base/flows/formalisation.md)** turns part of a Check into a
property that a model can be tested against.
**[Discovery](base/flows/discovery.md)** goes the other way. A finding shows a
case that no commitment covers, and whoever made the commitment decides about
it.

This picture holds everything up to here. An arrow at *Refinement* points from
the model that is checked to the one it has to stay within.

```text
              INTENT
     Commitments and their Checks
       ↑                  │
   Discovery        Formalisation
       │                  ↓
┌─────────────────────────────────┐
│              FORMA              │
│                                 │
│     Abstract specifications     │
│                ↑                │
│           Refinement            │
│                │                │
│          Design models          │
│                ↑                │
│           Refinement            │
│                │                │
│      Implementation models      │
└─────────────────────────────────┘
                 ↕
            Conformance
                 ↕
             SOFTWARE
```

## A change to the software

A saved answer speaks about the files it was made from. When you [change the
software](docs/how-to/review.md), Forma compares those files with today's. An
experiment can also name the source files that its model describes, and Forma
watches them.

| Changed since the run | Forma reports |
| --- | --- |
| The model, or anything else that was executed | The answer is **stale**. The experiment has to run again. |
| The words of a property, an assumption or a statement | The answer needs a **review**. A person decides whether it still applies. |
| A source file that the experiment watches | The same |
| An answer that a finding cites | The finding is **open again**. A person decides whether the conclusion survives. |

Before an edit, `forma impact FILE` lists what depends on the file. After it,
`forma review` lists what needs another look. Both follow the names that
somebody wrote down. A dependency that nobody named stays invisible.

## The place of Forma in a project

Forma adds a folder named `forma/` with small text files, models and saved
results. Your application code stays as it is, and nothing of Forma runs in
your product. A recorder or a driver runs your program only when you allow it.

The cost is the work on the models and on the conclusions that a later change
reopens. An agent can do most of the writing. A person still has to judge
whether the model keeps the step where things go wrong.

| The answer depends on | Use |
| --- | --- |
| One input with one right result | An ordinary test |
| Many inputs to one function | Generated tests |
| Speed or memory | A measurement |
| An order of events, a stop between two steps, or a condition somebody else controls | A theory |

Spock does all the searching, so Forma finds no failure that Spock would miss.
With Spock alone, the answer stands in the terminal. A search that was cut
short ends in `ok` like a complete one, assumptions stand in comments, and
nothing tells you after an edit that an old answer no longer counts. Forma
keeps the answer with its property, its assumptions and its files, and reports
when one of them has changed. For a question you ask once, Spock alone is
enough.

## Beginning

[Set up Forma](docs/how-to/set-up.md) with Node.js 24 or later. After that,
`forma guide first` prints the first tutorial in your terminal. You can read a
project’s saved evidence without installing Spock.

| To | Begin with |
| --- | --- |
| Run a small design and break it on purpose | [A first theory](docs/tutorials/first-theory.md) |
| Write the model of the seat yourself | [A first model](docs/tutorials/first-model.md) |
| Follow a conclusion somebody else saved | [A first reading](docs/tutorials/first-reading.md) |
| Settle a decision in your own project | [Start a theory](docs/how-to/start-a-theory.md) |
| See the work from a first design to a later change | [The course of the work](docs/README.md#the-course-of-the-work) |
| Learn to judge a model and its results | [The Base](base/README.md), a set of pages on modelling and evidence |
| Give a coding agent one bounded task | [The flows](base/flows.md), six assignments with a clear end |

The [command line](docs/reference/commands.md) and the
[Explorer](docs/how-to/explore-a-project.md), which shows a project in the
browser, read the same files. The [word list](docs/reference/words.md) defines
every term in one place and explains what they print.

[Documentation](docs/README.md) · [Specification](spec/SPEC.md) ·
[Examples](examples/README.md) · [Library](library/README.md) ·
[Changelog](CHANGELOG.md) · [Security](SECURITY.md) ·
[Licence](LICENSE) · [Third-party notices](THIRD_PARTY.md)
