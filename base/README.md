# Reasoning about a design

Forma brings a design and the evidence about it into the same account.
Its usefulness depends on a judgement each reader must be able to make.
The behaviour that matters to someone must still be recognisable in the
model, in the property and in the result.

This collection develops that judgement. The [principles](principles.md)
explain where a credible argument can go wrong. [Interpreting
evidence](interpretation.md) follows a design through two revisions and
shows how to reason across models without losing their individual limits.

## Formal examinations

Start with a design concern. Give it a stable name. An examination can
contain several models and several operations. The same subject can
appear in other examinations. Agree on its meaning before relying on a
result outside the model that produced it.

[Examining a design](examine.md) covers the work from choosing an
observation to handing on the result. [Choosing a tool](engines.md)
explains the evidence available from each operation. When the project
uses Intent, a Check supplies the expectation in prose. Explain how the
examination bears on it and which parts still need evidence.

## The design argument

For a judgement about a whole design, begin with a brief. The argument
has its own record of confirmed behaviour, models, evidence and decisions.
Forma computes which claims are established on each model. This work can
begin independently of any examination or Intent project.

| Work | Reading |
| --- | --- |
| Identify losses, choices, actions and journeys | [Restating the brief](restate.md) |
| Describe external behaviour and the guarantees of a store | [The world](world.md) and [Stores](stores.md) |
| Find interactions that can defeat the design | [Failure patterns](shapes.md) |
| Represent the design and set the bounds | [Modelling](model.md), [TLC](tlc.md) and [Alloy](alloy.md) |
| Write properties, witnesses, faults and schedules | [Filling a slot](slot.md) |
| Explain an unexpected result and locate the first discrepancy | [Explaining a surprise](explain.md) |
| Evaluate a repair and its costs | [Mechanisms](mechanisms.md) |
| Confirm, choose, carry a premise or rule on a finding | [The developer’s role](developer.md) |

## Working with agents

Use [Running sessions](running.md) to divide the work and
[Session instructions](session.md) to set its scope. Read the relevant
argument here before preparing an answer. State which conclusions rest on
a source, which on a model and which still need a decision.

The specification governs acceptance and standing. These pages teach
judgement. They cite contracts by file and section. A `forma give` packet
includes Base and the contracts its assignment needs under `forma/`.
The examination contract is `checks.md`. The design contracts divide the
work between `design.md`, `forms.md`, `models.md`, `engines.md`,
`lifecycle-tool.md`, `evidence.md`, `decisions.md`, `door.md`, `account.md`
and `presentation.md`.
