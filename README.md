# Forma

Forma makes formal specifications and their evidence understandable in
the context of a software design.

It brings together models, properties, assumptions and results across
formal tools. You can follow a design claim into its formal representation,
inspect the evidence behind it and understand the limits of the conclusions
you draw.

As examinations accumulate, Forma builds a connected view of the system,
preserving the different meanings and assumptions under which each
model was constructed.

## Examine a design

**A proof can be sound and still establish less than the design requires.**
A claim describes the behaviour you expect from the software. A property
states what must hold in a model. You judge how faithfully the model and
property capture the claim.

An [examination](docs/how-to/start-a-project.md) follows one design concern
over time. Start with a few lines of prose or a specification you already
use. You or a [coding agent](docs/how-to/run-agents.md) supply the model,
write the properties and describe how they represent the design. Forma
runs the tools you choose and keeps each result with the exact inputs,
tool version, assumptions and limits.

## Understand the system across models

Independent examinations connect through
[shared subjects](docs/explanation/what-forma-is.md#the-system-emerges-from-shared-subjects).
A claim, state or action can have one identity across the project and
a distinct meaning in each examination. The author can point to the
terms in the formal source that represent that meaning.

Forma builds the **Subjects** index from the current revision of each
examination, grouping definitions by their full identifier. Open a claim
to compare its meanings and findings across models. Follow its declared
dependencies to the assumptions it rests on, or start with an assumption
to find the claims that rely on it.

Different models preserve different aspects of a system. Comparing two
interpretations of the same claim can reveal an ambiguity in the design
itself. A proof in one model and a counterexample in the other can both
be correct.

Each result applies to the model the tool examined. To [combine findings
across models](docs/explanation/claim-meanings.md), show how the events in
one model relate to those in the other and justify the assumptions that
connect them.

## Explore the evidence

In [Explorer](docs/how-to/explore-a-project.md), follow a claim into the
specification or start with a finding and trace it back to the design.
Compare two histories side by side. Advance each independently to the
event that matters and inspect the values before and after it.

| [Formal tool](docs/reference/native-questions.md#operations-and-outcomes) | What you can inspect in Explorer |
| --- | --- |
| TLC | The states that lead to a violation of a TLA+ invariant, or the extent of a completed search. |
| Alloy | The entities and relations in a satisfying instance or a counterexample to an assertion. |
| Spock | Paths found by a search, how many obligations Z3 proved and details of unresolved proof steps. |
| Quint | A sampled execution that can reveal a violation. A simulation without a violation leaves the property open. |

You can read saved evidence and share an offline copy without installing
the formal tools.

## Revisit a conclusion

A change to the model can require a fresh run. A change to the wording
of a claim can leave the formal result current even when it no longer
supports the claim. Forma keeps the original wording, models and runs
together so you can review the difference.

A [handoff](docs/reference/commands.md#read-the-evidence) gives a colleague
or coding agent the evidence, competing findings and work still open.

## Establish design claims

A [design argument](docs/how-to/build-a-design-argument.md) can start
directly from a brief, independently of any examination. Agents restate
the design and build models. You confirm the behaviours the design must
allow or refuse, review assumptions and resolve unexpected results.

Examinations can inform your decisions. Forma uses the design argument’s
own evidence and decisions to determine [which claims are established](docs/explanation/evidence-and-standing.md#standing)
on each model. Among other requirements, a witness must show that the
relevant case can arise and the property must catch a deliberately
planted fault.

The [design account](docs/how-to/read-the-account-and-the-box.md) shows
the basis and bounds of each conclusion, the premises an implementation
must uphold and what remains open.

## Connect to Intent

[Intent](https://github.com/methodologies/intent) is included with Forma
and optional in every project. An Intent Check states in prose what you
expect the software to do. Through Forma you can use model checking,
simulation and proof to examine the properties behind that expectation.

[Link a Check](docs/how-to/review-a-check.md) to several examinations or
use one examination to inform several Checks. When a Check changes, Forma
flags the affected links for review. The examinations and their evidence
remain available. Verifying the behaviour of the implementation requires
separate evidence.

## Get started

[Install Forma](docs/how-to/set-up.md) on a Mac with Apple silicon and
Node.js 24 or later. For a source checkout, you also need Git and pnpm.

| Resource | Where to begin |
| --- | --- |
| [Worked projects](examples/README.md) | Open recorded examinations and design arguments in Explorer. |
| [Developer guides](docs/README.md) | Start an examination, work with an agent or build a design argument. |
| [Base](base/README.md) | Develop modelling judgement and guide an agent’s work. |
| [Specification](spec/SPEC.md) | Look up the rules for models, operations, evidence and decisions. |
| [CLI](apps/cli/README.md) and [Explorer](apps/explorer/README.md) | Run Forma from source. |

Original material is available under [CC0 1.0 Universal or 0BSD](LICENSE).
Third-party material keeps [its own terms](THIRD_PARTY.md).
