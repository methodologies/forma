# Forma

Forma checks models of software and keeps what the checks establish. In files
beside the code it holds the behaviours, properties and assumptions of each
component, and the models, experiments, answers and findings of each theory.
This page defines these parts and their relations. [The
contracts](#the-contracts) hold the exact rules.

[States and histories](#states-steps-and-histories) ·
[The account](#the-account-of-the-software) · [A theory](#a-theory) ·
[The relationships](#the-relationships) · [Scope of a result](#scope-of-a-result) ·
[Intent](#decisions-and-intent) · [Change](#change-over-time) ·
[The contracts](#the-contracts)

## States, steps and histories

Every formal statement in Forma rests on four ideas.

| Idea | Definition |
| --- | --- |
| **State** | One value for each thing that is kept track of, all at one moment. Everything that can happen next depends on the state alone. |
| **Step** | A change from one state to the next. An **action** describes one kind of step by its condition and by the values that follow. A step happens as a whole. |
| **History** | A sequence of states from a first state, in which each follows from the one before by one step. It can end or go on for ever. Other tools call it an execution, a trace or a `behavior`. |
| **Property** | A statement about histories that can turn out to be false. |

Several steps can be possible in one state. A failure, a message and a move by
somebody else are steps like any other. A state is **reachable** when some
history leads to it.

The kind of a property says what would show it false.

| Kind | It says | It is false when |
| --- | --- | --- |
| **Invariant** | A condition holds in every reachable state | One reachable state breaks the condition |
| **Step property** | A condition holds for every step | One step breaks it |
| **Safety property** | Something never happens | A finite history shows it happen |
| **Progress property**, also called liveness | Something happens sooner or later | A history ends, or goes on for ever, without it |
| **Reachability property** | Something can happen | From some first state no history gets there |

Most progress properties need **fairness**, the assumption that an action
which stays possible gets its turn.

## The account of the software

A **component** is a part of the software under study that a project declares
under a name. Forma sets no size for it. Its account has a place for three
kinds of entry.

```text
component
├── behaviours      what it does, as someone outside can observe it
├── properties      what must be true of those behaviours
└── assumptions     what it takes for granted, and what would end that
```

They stay apart because evidence treats them differently. An experiment
**examines** a property or an assumption, and the result can then count for it
or against it. It **assumes** others, and the result says nothing about those.
A second experiment can examine what the first one assumed. A behaviour only
describes. An experiment can name it so that a reader finds the experiment
there, and no result counts for or against it.

A proof, and a complete search that finds no counterexample, both say this.

```text
a model that keeps the assumptions   has   the property
```

The sentence is about a model. It carries over to the software where the model
describes the software and the assumptions hold.

One component can take for granted what another one has to deliver. The
assumption of the first then names a property of the second, and an experiment
can examine that property. The link guides a reader. Forma joins no results,
so a person judges whether the property supplies the assumption. Formal
methods know the pattern as [assume-guarantee
reasoning](accounts.md#assumptions).

The account outlives any single design. A team can replace every line of
a component and still need the same property from it. A theory names the
entries it uses, and a component names no theory. [Component
accounts](accounts.md) define the three kinds of entry. [The
system](system.md) defines the components, people and services they
belong to and what passes between them.

## A theory

A **theory** is a folder that investigates one concern. It can cover several
components, and several theories can examine the same property against
competing designs. It begins with a title. The rest is added when it is
needed.

| Part | Its work |
| --- | --- |
| **Model** | Gives the values the system keeps, the states it can start in and the steps that change them, each with its condition. It keeps what can decide the concern and leaves out the rest. |
| **Experiment** | Puts one statement to the test with one operation. It names the model, the **target**, which is the block of the model that one check runs, the scope and the limits. The statement stays the same when the result refutes it. |
| **Control** | Tests another experiment. A **witness** searches for a history that reaches the case in question. A **fault** searches the same design without one protection, and the same property has to be false there. |
| **Run** | Keeps chosen answers under a name, with the exact inputs that produced them. |
| **Finding** | States a conclusion, the reasoning behind it, the answers it cites and what would reopen it. |

Five operations put a statement to the test.

| Operation | It |
| --- | --- |
| `check` | Searches the states a model can reach |
| `prove` | Shows by induction that every reachable state has the property |
| `refine` | Compares a detailed model with a simpler one through a mapping |
| `trace` | Checks a recording of the software against a model |
| `test` | Lets a model choose the calls to a program and compares each reply |

A trial runs an experiment and saves nothing. It suits a model that is
still changing. A named run is for a result that explains a decision.

A finding belongs to its author. It can support or challenge a property or
an assumption of a component that a cited experiment examined. Forma never
infers that judgement from a favourable result. A finding against a design
is worth as much as one for it, because it narrows what anyone needs to try
again.

[Writing a theory](checks.md) defines the files. [Evidence](evidence.md)
defines the answers, the runs and the findings.

## Example of one decision

An app sends a reminder and stops before it records the send. When it
starts again, it sends the reminder a second time. A person who snoozes
the reminder can cause exactly the same two requests. The receiver should
drop the second one in the first case and show it in the other. No field of
the request says which case it is.

| In Forma | In this decision |
| --- | --- |
| Behaviour | The scheduler sends again after a stop, because the queue still lists the reminder. |
| Property | The scheduler makes at most one request for each due occurrence of the reminder, even after a restart. |
| Assumption | The queue still holds every entry it reported as saved. |
| Experiment | A model counts requests for the first occurrence. A stop and a restart give two. |
| Finding | The property is challenged. A test drove the app itself, and it sent twice. |
| A second finding | The retry and the snooze look identical to the receiver. A new field in the request could reopen this. |

The property stays useful after the finding. It is what the next design
has to meet.

## The relationships

Forma sits between what a team commits to and what the software does.
[Intent](checks.md#intent) records the commitments, and a **Check** is one
statement of a commitment that an observation can refute. The software
produces the observations. Forma holds the argument that relates the two.

```text
                         INTENT
              Commitments and their Checks
                    ↑             │
               Discover        Formalise
                    │             ↓
             ┌──────────────────────────┐
             │          FORMA           │
             │                          │
             │  Abstract specifications │
             │            ↑             │
             │        Refinement        │
             │            │             │
             │      Design models       │
             │            ↑             │
             │        Refinement        │
             │            │             │
             │   Implementation models  │
             │                          │
             └──────────────────────────┘
                          ↕
                     Conformance
                Drive tests · Traces
                          ↕
                       SOFTWARE
```

Read down from a commitment or up from a surprising execution. A team can
begin at any level and can stop there. Five activities follow the arrows.

| Activity | Between | It gives |
| --- | --- | --- |
| **Discovery** | A finding and Intent | A distinction or a limit that an owner can turn into a commitment |
| **Formalisation** | An Intent Check and a property | A precise statement, the part of the Check it covers and the part it leaves open |
| **Analysis** | A model and its properties | A reachable history, a violation, a search within bounds or a proof under stated assumptions |
| **Refinement** | A detailed model and a simpler one | A check that every visible effect of the first is allowed by the second |
| **Conformance** | The software and a model | Agreement or disagreement on the executions that were observed |

The [map](map.md) shows the connections a team has made. A connection
nobody made stays visible as a gap.

## Scope of a result

Each kind of result establishes something different. None of them covers
the whole system, and no number of favourable ones adds up to it.

| Result | It establishes | It leaves open |
| --- | --- | --- |
| Witness | One history can happen in the model. | How often, and whether the software does it. |
| Counterexample | The property is false in the model, and a history shows where. | Whether the software follows that history. |
| Completed search | No history that the search covered breaks the property. | Anything outside the model's bounds, whatever a restriction skipped, and whether the model and its assumptions describe the software. |
| Proof | The property follows from the model and its assumptions. | Whether the model and the assumptions describe the software. |
| Observation | These executions agreed or disagreed with the model on the fields observed. | Every other execution and every unobserved field. |

A favourable result can be true and support nothing. A property can hold
whatever the design does, which formal methods call *vacuously true*. A
restriction can also have ended the search before the states in question.
Three facts expose this. A reading of one experiment or one finding prints
them beside the result. A list of results has room for less. It marks each
result whose search was cut short, and names under **Left open** the ones that
nothing has broken.

- **The property.** Its exact text, as the tool read it.
- **The restrictions.** Each
  [restriction](evidence.md#restrictions-on-the-search) that made the search
  end early or skip a case.
- **The fault.** The design in which this property is false, or a note that
  nothing here breaks it.

Two judgements stay apart. **Verification** asks whether the model has the
property. **Validation** asks whether the model, the property and the observed
values describe the situation that is being decided. No program answers the
second. Seek a history that reaches the situation the team cares about, and
inspect the observations themselves.

**Example.** A count of the requests an app sent says nothing about what a
person saw.

## Connections within the theory

A [refinement](evidence.md#refinement) looks at a detailed model through a
mapping and checks that what remains visible stays within a simpler
specification. The author states what the mapping preserves and what it
hides. A name shared by two models establishes nothing of the kind.

An [observation](evidence.md#implementation) comes from a recorded
execution or from software driven by a model. Readings keep what the
program reported apart from what the model inferred. A model can admit an
execution even when the observer missed the field that decides the
matter. When the two disagree, the observer, the model or the software is
wrong. Decide which one before you change any of them.

## Decisions and Intent

The person responsible for the software decides what it has to do. A
finding can propose a change to [Intent](checks.md#intent). A Check already
in Intent can give the reason to investigate.

A property makes a Check precise. The Check can sit in any of Intent's
layers. An Assurance is a standard the team holds a quality to, and a
property is a statement a model can be tested against. One can lead to the
other. Neither becomes the other without a decision. The link between the
experiments and the Check then records the part it leaves open.

Intent owns its records and its reports. The tests that decide a Check belong
to the project. No result in Forma
applies a Check, changes a commitment or accepts a proposal. Forma also
works in a project that has no Intent collection.

## Change over time

A result is about the inputs it was given. When something changes, three
separate judgements may need another look.

1. **Execution.** The recorded answers that still match today's inputs.
2. **Interpretation.** Whether the model and its assumptions still describe
   the design and the software.
3. **Decision.** Whether the conclusion survives what changed since.

The [review rules](evidence.md#review) follow the dependencies the team
declared. An undeclared one stays invisible, so the author has to look for
it. The command line, the agent handoff and the [Explorer](reader.md) give
the same reading. Opening a reading never starts Spock, project code or a
test driver.

## The contracts

Each rule has one home. Follow the page that owns the question.

| Contract | It decides |
| --- | --- |
| [Component accounts](accounts.md) | How behaviours, properties and assumptions are written and followed |
| [The system](system.md) | Who takes part, what passes between them and where a theory applies |
| [Writing a theory](checks.md) | The files, fields and names of models, terms, experiments and Intent links |
| [Evidence](evidence.md) | What an answer says, when it goes stale, how it is reviewed and how long it is kept |
| [Reading across theories](map.md) | The map, the focused readings, the project views and the gaps |
| [Projects and commands](project.md) | The tree, the commands, the index and the Explorer service |
| [The Explorer](reader.md) | What a reader sees and what stays in place as they move |

Two guides turn the contracts into work. [Writing a theory in a
project](OPERATING.md) covers a new investigation. [Using a theory during a
change](USING.md) covers an edit to software that already has one.
