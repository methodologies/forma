# Forma

Forma lets you build an executable theory of your software.

Before you write the code, you can search a formal model for a
sequence of events that would break the design. With running
software, you can turn the test around and look for behaviour
the model says is impossible.

You and your coding agents keep these investigations in `forma/`,
alongside the code. A colleague can return to the experiment that
ruled out a design, change one assumption and find out whether the
objection still holds.

## A claim can outlive a design

You can replace every line of a component and still need it to keep
the same promise.

In Forma, you describe [how the component behaves](docs/how-to/describe-a-component.md)
and who can observe the result. The description can start with a few
sentences and grow to include the states the component passes through
and the actions that take it from one state to the next.

A **claim** about that behaviour might express a guarantee you need
or a hypothesis about how the software works today. The claim stays
with the component responsible for the outcome.

A [theory](docs/explanation/what-a-theory-keeps.md) gives you a way
to challenge the claim. You decide which details matter, state your
assumptions and model the steps the system can take. One theory can
span several components. Different theories can test the same claim
against competing designs.

## From a promise to a program and back

A specification sets out which behaviours the system must allow or
exclude. A design explains how to meet those obligations. An
implementation model captures the steps in the code that matter
to the claim.

```text
              INTENT
    Commitments about behaviour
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

You can start at any level. Forma works on its own or alongside
[Intent](docs/how-to/intent.md), where a team records its commitments.
[Formalisation](base/flows/formalisation.md) turns part of a commitment
into a precise property of a model. [Discovery](base/flows/discovery.md)
works in the other direction. What you learn from the software can
change what you decide to promise.

At each level you can [analyse the model](base/flows/analysis.md)
with [Spock](docs/reference/toolchain.md). Within the search limits,
Spock can explore every reachable state of a finite model, including
states nobody thought to write a test for. It can also prove a
property under the model’s assumptions.

[Refinement](docs/how-to/refine.md) checks whether a detailed design
stays within the behaviour a simpler specification allows. You define
how the steps of one model correspond to those of the other and
which details the comparison can ignore.

The step from a model to running code needs its own evidence.
[Conformance](docs/how-to/observe.md) lets you check a recorded
execution against a model or use the model to drive the program.
A match covers only the executions and observations you checked.

## Revisiting a decision

A proof can remain valid for a model long after the software has
changed in ways the model rules out.

A named [run](spec/evidence.md#runs) preserves the models, inputs and
results of the experiments you chose to keep. In a [finding](spec/evidence.md#findings)
you explain what those results mean for the software, cite the
evidence and name the change that would make you reconsider.

When you [change the software](docs/how-to/review.md), Forma follows
the dependencies you recorded. It shows which experiments need to run
again and which conclusions need another look. You can compare the
behaviour that led to a decision with what the software does today.

## Working with Forma

[Set up Forma](docs/how-to/set-up.md) with Node.js 24 or later.
You can read a project’s saved evidence without installing Spock.

- [Explorer](docs/how-to/explore-a-project.md) takes you from a
  component through its behaviour and claims to the evidence behind them.
- The [command line](docs/reference/commands.md) gives you and your
  agents the same view of the project. You can run experiments,
  compare results and record findings.
- The [modelling guide](base/README.md) shows how to develop a theory
  and design experiments that could prove you wrong.
- The [agent workflows](base/flows.md) describe what to read, what
  to write and when to bring a decision back to you.

[Documentation](docs/README.md) · [Specification](spec/SPEC.md) ·
[Library](library/README.md) · [Changelog](CHANGELOG.md) ·
[Licence](LICENSE) · [Third-party notices](THIRD_PARTY.md)
