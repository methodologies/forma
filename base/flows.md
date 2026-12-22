# Choose one bounded task

A flow is one piece of work with a clear end. Each says what to read, what
may be written with permission and where to stop. Begin with the decision
somebody is about to make, and pick the flow whose result would change it.

**First, leave if you can.** One input and one expected value need a test.
A pure function over many inputs needs generated tests. A doubt about speed
needs a measurement. Come here when the answer depends on an order of
events, a stop between two steps, what somebody can tell apart or a
condition another team controls.

| Print with `forma guide flows NAME` | Choose it when | You return |
| --- | --- | --- |
| [discovery](flows/discovery.md) | Two explanations fit what the software does | A history that separates them, or a choice for the owner |
| [formalisation](flows/formalisation.md) | A commitment has to become exact | A property, what it covers and what it leaves open |
| [analysis](flows/analysis.md) | A design has to keep a property | A history that breaks it, or a search with its bounds and the fault that could have broken it |
| [refinement](flows/refinement.md) | A design has more steps than its specification | The visible effect that is kept, or the step that breaks it |
| [conformance](flows/conformance.md) | The decision is about a running program | What was observed, and where it agrees |
| [change](flows/change.md) | An edit could overturn a conclusion | What has to be repeated, and what to reconsider |

**Start where evidence is missing.** A model can expose a choice nobody
made. A program that disagrees can expose a bad model. Settle that before
you open another investigation.

**Keep the return small and complete.** Give the decision, the decisive
step, the property as it was checked, what was assumed and what would
change the answer. Keep what the program reported apart from what the model
supplied. [Working as an agent](agent.md) has the full list and the limits
of your authority.

## Example project

Each flow ends with commands to run in `examples/reminders` of the [Forma
source](https://github.com/methodologies/forma). They read saved evidence
and need no other tool and no permission. Set `FORMA_INDEX=off` to avoid
even a refresh of the local index. In your own project, `forma system`,
`forma areas` and `forma impact FILE` lead to the matching names.