# Choose the work that will settle a decision

Start with a decision someone is about to make. A developer wants
to discard repeated notification requests. A retry and a snooze can
look alike. The first useful step is to compare what the notifier
receives. A proof about a different delivery protocol can wait.

Open one task with `forma guide flows NAME`. Each stands on its own.

| Name | Reason to use it | Return |
| --- | --- | --- |
| [discovery](flows/discovery.md) | Two explanations fit the software | A distinguishing history or an unresolved choice for the owner |
| [formalisation](flows/formalisation.md) | A commitment needs a precise interpretation | The event, observer and property, with any part left open |
| [analysis](flows/analysis.md) | A claim depends on a model | A witness, counterexample, bounded result or proof and its assumptions |
| [refinement](flows/refinement.md) | A design introduces more steps | The visible behaviour it preserves or the step that breaks the mapping |
| [conformance](flows/conformance.md) | The decision depends on a program | The observations that match or contradict the model |
| [change](flows/change.md) | An edit could overturn an earlier conclusion | The evidence to refresh and the decisions to revisit |

**Start where the evidence is missing.** A model can expose a product
choice. An implementation mismatch can expose a bad model. A change to
the wording of a Check can leave the native result intact. Resolve
that discrepancy before opening another investigation.

The examples follow one reminder from the scheduler to a proposed
receipt protocol. Run the short command blocks from `examples/reminders`
in the Forma source. They read saved evidence and need neither Spock
nor permission to run the example. Set `FORMA_INDEX=off` to avoid even
an index refresh. In another project use `forma areas`, `forma system`
and `forma impact FILE` to find the corresponding names.

**Keep the handoff small.** Give the decision, the decisive event and
the limit that could change the answer. Cite the component and claim
when present, then the finding, experiment and named run. Separate
what the program reported from what the model supplied. Follow
[the agent guide](agent.md) for authority to edit or execute code.
