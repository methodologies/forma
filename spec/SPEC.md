# Forma

Forma keeps the engineering argument behind a software promise
executable. You can change a premise, replay the history that ruled
out a design and decide whether the objection still holds.

## The account of the software

An app sends a reminder and stops before it records the send. The
notifier receives a second request. A snooze can produce exactly the
same two requests. Whether the notifier should suppress the second one
depends on something it cannot see.

The scheduler owns the account of its response. A team can test different explanations of that response over the lifetime of the app.

| Knowledge | In this decision | Where it lives |
| --- | --- | --- |
| [Structure](system.md) | The scheduler sends a request to the notifier. | Participants and interactions in `system.json` |
| [Behaviour](accounts.md) | The scheduler retries an unmarked send at restart. | The scheduler’s `behaviours/` |
| [Claim](accounts.md#claims-worth-keeping) | The scheduler makes at most one request per occurrence. | A hypothesis in the scheduler’s `claims/` |
| [Investigation](checks.md) | A model counts calls while the first occurrence is due. A stop followed by a restart gives two. | A theory, its executable models and their vocabulary |
| [Evidence](evidence.md) | A drive test sees the second call that the proposed suppression rule excludes. | Selected runs and the findings that use them |

A finding can challenge the claim. The claim stays useful when a new
design tries to uphold it. A second finding reports that the retry and
the snooze look identical at the notifier. It can stand on its own.
A new request field could reopen that decision.

Intent owns the commitments and architectural decisions. The software
produces observations. Forma owns the argument relating the two, including
the interpretation of each boundary and the parts that remain open.

## The relationships

```text
                         INTENT
                Behaviors · Assurances
                 Blueprints · Checks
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
                     MBT · Traces
                          ↕
                       SOFTWARE
```

Read up from a surprising execution or down from a commitment.
A team can begin at any point. The [project map](map.md) shows
the connections the team actually made. A missing step stays open.

Five activities follow these relationships. Each has a different outcome.

| Activity | Direction | Outcome |
| --- | --- | --- |
| Discovery | From a finding towards Intent | A distinction or limitation the owner can turn into a commitment |
| Formalisation | From an Intent Check into Forma | A precise claim, the part of the Check it represents and the part left open |
| Analysis | Within any model | A reachable example, a counterexample, a bounded result or a proof under stated conditions |
| Refinement | From a more detailed model to a simpler one | An examination of the effects preserved by a particular mapping |
| Conformance | Between software and a model | Agreement or disagreement on the observations obtained from a recording or a test |

Analysis is possible at every level of the drawing. A designer can work
downwards through several implementations of a promise. The refinement
obligation points upwards. Discovery and formalisation can occur again
after an implementation has changed.

A claim can lead to several experiments. A safety property forbids a bad
history. A liveness property requires eventual progress, possibly
under an assumption about scheduling. An observation can refute the
model meant to explain it. The discovery can in turn change what
the team asks of the software.

## A theory

A theory investigates a decision. It may span several behaviours or
participants. Two theories about the same interaction can reach
different conclusions under different assumptions.

A theory can start with a title alone. Its [editable sources](checks.md)
can include several Spock specifications, competing designs, traces
from tests and a vocabulary shared with other theories. A model of an
implementation describes selected steps in the software. Running the software requires a separate observation.
The team decides where to keep each theory in the [project](project.md#tree).

A **model** describes the distinctions and possible steps that matter
to an enquiry. Models can import one another. A **subject** describes
what a term means in this theory. A premise can state what would show
it to be false. A property belongs in the executable source.

An **experiment** states a prediction and selects a Spock
operation, its inputs, scope, assumptions and limits. A **trial**
lets an author test a variation without saving a result. A **run**
has a name and holds selected results with the exact experiments that
produced them. A **result** records what Spock reported.
The statement remains the same when Spock refutes it.

**Analysis** can explore possible histories or test a property.
A **finding** records a person's or agent's conclusion, the reason
for it, the evidence used and the condition that would reopen it.
Preserve discoveries that narrow future choices, including evidence
against a proposed design. A later author can challenge the same
conclusion with a different model or observation.

## Scope of a result

A [named run](evidence.md#selection) saves results that help a reader
understand a decision. It can cover several experiments. A witness
shows a possible history. A counterexample
can refute a proposal or demonstrate that a property catches a
planted defect. A completed search covers its stated model. A proof
concerns its reported obligations. A sampled test concerns the
executions and observations it made. No count of favourable results
establishes a whole system.

Validation establishes how well the model and property represent the intended
situation. Seek a witness that reaches it. Introduce a plausible mistake
and check which property detects it. Inspect the observations themselves.
A report about requests sent by an app cannot establish which alerts a
person saw.

## Connections within the theory

A [refinement](evidence.md#refinement) checks that a detailed model’s
behaviour, seen through a specified mapping, stays within a simpler
specification. State what that mapping preserves and what it
hides. A match between two names supplies no such evidence.

An [implementation observation](evidence.md#implementation) can come
from an existing test or from driving software with a model. Keep
the observation distinct from the states Spock infers. A model can
permit an execution even when the observer omitted the decisive field.
A disagreement calls for investigation of the observer, the model and
the implementation.

## Decisions and Intent

The person responsible for the software decides what to require.
A developer or agent may propose a change to [Intent](checks.md#intent)
from a finding. A Check already in Intent can supply the reason to
investigate one or several properties. Record which part each
connection explains and what remains outside its scope.

Intent owns its records, test ties and reports. A formal result never
applies a Check, changes a commitment or accepts a proposal. Forma
also works in projects with no Intent collection.

## Change over time

Reconsider a conclusion when an input, premise, observation or relevant
commitment changes. Keep three judgements separate in every reading.

1. **Execution.** Identify the recorded results that still match the
   current executable inputs.
2. **Interpretation.** Check that the model and its premises still
   describe the design and the software.
3. **Decision.** Compare the conclusion and its cited evidence with
   the changes since the finding was recorded.

The [review rules](evidence.md#review) follow declared dependencies.
The author must identify omissions, validate mappings and disclose
outside conditions that Forma cannot observe. The CLI, agent handoff
and [Explorer](project.md#explore) use the same reading. Opening it
never starts Spock, project code or a test driver.
