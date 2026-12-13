# Forma documentation

Forma helps you understand what formal evidence says about a software
design. You or a coding agent describe how the model represents the
design. Forma runs the tools you select and keeps the results with the
definitions, assumptions and limits you need to interpret them.

Read [how a design claim relates to formal evidence](explanation/what-forma-is.md)
or [open an existing project](how-to/explore-a-project.md) in Explorer.
Choose the view that fits the work you have in mind.

| Start with | Follow |
| --- | --- |
| **Examinations** | One design concern through changes to the model, the questions put to it and the results of individual runs. |
| **Subjects** | One claim, state or action across models. [Compare its meanings](explanation/claim-meanings.md), inspect the findings and see where evidence is missing. |
| **Intent Checks** | A requirement in prose and the examinations linked to it, when the project uses Intent. |
| **Brief** | The reasoning behind a design claim, including the evidence, developer decisions and remaining work, when the project has a brief. |

## Work with examinations

[Set up Forma](how-to/set-up.md). Use `forma read` in a project folder to
see its examinations. You can inspect the sources and results without
installing any formal tools.

| Guide | What you can do |
| --- | --- |
| [Start an examination](how-to/start-a-project.md) | Express a concern in prose, prepare a model and run a native question. |
| [Explore a project](how-to/explore-a-project.md) | Follow shared subjects, compare traces and inspect proof obligations. |
| [Work with a coding agent](how-to/run-agents.md) | Specify the work, decide what the agent can run and review the handoff. |
| [Connect to Intent](how-to/review-a-check.md) | Link examinations to Checks, review a change and assess the implementation separately. |

You or an agent can supply the model for an examination. Review the inputs
and run only models you trust. The [operations and outcomes](reference/native-questions.md#operations-and-outcomes)
explain what each tool can establish. Read the result with its assumptions,
bounds and omissions.

Intent is optional. If you use it, run `forma checks` at its project root.
A linked Check can change while a native answer stays current. Review the
connection before using that answer to support the revised expectation.

## Build a design argument

Start directly from a brief when you need a reviewed account of the whole
design. Agents restate the brief and supply models. You confirm the intended
behaviour, resolve surprises and decide which assumptions to carry.

Forma computes [standing](explanation/evidence-and-standing.md#standing)
from the evidence recorded by `forma run` and your decisions. A result from
`forma examine` can inform the argument. It cannot establish a design claim
on its own or settle a Check about the implementation.

| Guide | What you can do |
| --- | --- |
| [Build a design argument](how-to/build-a-design-argument.md) | Write a brief and set the allowance. |
| [Assign a design item](how-to/run-agents.md#assign-a-design-item) | Identify the work an agent can supply and set the scope of the assignment. |
| [Confirm the restatement](how-to/confirm-the-restatement.md) | Compare the entries with your brief. |
| [Rule on a surprise](how-to/rule-on-a-surprise.md) | Resolve an unexpected result from a design run. |
| [Carry premises and accept risk](how-to/carry-premises-and-accept-risk.md) | Record what the argument takes for granted and what you leave unexamined. |
| [Read the account and the box](how-to/read-the-account-and-the-box.md) | See what holds on each model and where it stops. |
| [Respond to a change in the brief](how-to/respond-to-a-brief-change.md) | Find what needs confirmation, repair or a fresh run. |
| [Recover from a `change:` item](how-to/recover-from-a-change-item.md) | Restore a file that Forma can no longer count. |

## Explanation

- [From a design claim to formal evidence](explanation/what-forma-is.md)
- [One claim across two models](explanation/claim-meanings.md)
- [The record](explanation/the-record.md)
- [The door](explanation/the-door.md)
- [Decisions](explanation/decisions.md)
- [Evidence and standing](explanation/evidence-and-standing.md)
- [The box](explanation/the-box.md)
- [The contracts](explanation/the-contracts.md)

## Reference

- [Commands](reference/commands.md)
- [Native questions](reference/native-questions.md)
- [Glossary](reference/glossary.md)
- [The project tree](reference/project-tree.md)
- [The toolchain](reference/toolchain.md)
- [Items of missing work](reference/items.md)
- [Decision kinds](reference/decisions.md)
- [Settings and allowances](reference/settings.md)

The [Base](../base/README.md) develops modelling judgement and guides agent
assignments. The [specification](../spec/SPEC.md) defines the contracts.
