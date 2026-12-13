# How the contracts fit together

The [specification](../../spec/SPEC.md) defines the meaning of Forma’s
records and the conclusions a reader can draw. Each contract owns the
precise rules for one part of the system. A contract defines what Forma
can check. The [Base](../../base/README.md) develops the judgement needed
to use those rules well.

## What each holds

Start with the record you are reading or preparing.

| Subject | Contract |
| --- | --- |
| The project directory, CLI conventions, Explorer service and offline export | [Project](../../spec/project.md) |
| An examination, a revision, a subject definition, a native operation or an Intent link | [Examinations](../../spec/checks.md) |
| A brief, its passages, the restatement and what survives an edit | [Design](../../spec/design.md) |
| The contents of a design page, a store premise or the misbehaviour menu | [Forms](../../spec/forms.md) |
| Lifecycle transitions, conflicts and shortest journeys | [Lifecycle analysis](../../spec/lifecycle-tool.md) |
| Design models, slots, freezes and repairs | [Models](../../spec/models.md) |
| The inputs and traces for generated design questions | [Engines](../../spec/engines.md) |
| Runs, evidence, currency, surprises and replay | [Evidence](../../spec/evidence.md) |
| Authority, decisions, verdicts and their effects | [Decisions](../../spec/decisions.md) |
| Agent packets, submissions, receipts and the writer lock | [Work interface](../../spec/door.md) |
| Standing, missing items, the box, differences and the Explorer graph | [Account](../../spec/account.md) |
| Display of results and decisions | [Presentation](../../spec/presentation.md) |

For a design item, `forma give` includes the relevant contracts under
`forma/`. An agent working on a named examination can use the
[examination contract](../../spec/checks.md) directly.

## Where your own judgement comes in

A source binding can locate the expression that represents a claim.
A search can find a violating execution. Neither establishes that the
expression covers every way the intended behaviour could fail.

Compare the design concern with the state the model records and the
effects a person could observe. Keep differences explicit. If a model
combines two operations that the real design can interrupt, it excludes
the interval between them. An operation over that model can only answer
for the behaviours that remain. The [guide to interpretation](../../base/interpretation.md)
shows how to test this correspondence.
