# From a design claim to formal evidence

A tool can settle a precise property of a model. A design claim usually
concerns something people experience. The value of the result depends on
the correspondence between the two. Forma makes that relationship part of
the project, so another reader can inspect it as closely as the result.

A useful review goes in both directions. Start with the behaviour that
matters and trace it to the parts of the model that represent it. Then
start with a result and state what someone using the software could
observe if the system behaved that way. A gap in either direction matters.
The model may leave out a failure the design must prevent, or permit an
action the real system rules out.

## The interpretation belongs in the record

In an [examination](../how-to/start-a-project.md), you state the concern
in your own terms. The examination keeps the history of that investigation.
Saving a new formulation adds a revision. Forma records each answer as a run
on the current revision. You can repeat a run without revising the
model, or revise the model before any run takes place.

You or an agent identify the entities, states, actions and assumptions
that matter. Naming a definition in the formal source lets
another reader inspect exactly how the model represents a subject. The
same words can denote different events at different levels of abstraction.

A declared transition describes the author's understanding of a change
of state. A tool's trace records an execution or a sequence of states it
actually found. A declared transition can be unreachable. A path the
author left out of the diagram can still appear in a trace. Keep both
accounts available when deciding how to interpret a result.

## The operation determines the evidence

A [native question](../reference/native-questions.md) specifies the tool,
operation and target. A witness shows that a case can arise. A
counterexample shows a way a property fails. A completed search covers
its defined space. A simulation samples behaviour. A proof discharges
obligations under the model's assumptions. The same model can yield useful
evidence of several kinds.

The [Explorer](../how-to/explore-a-project.md) makes those distinctions
visible. It can show a sequence of states, a set of relations or the
remaining obligations of a proof attempt. A failed induction step deserves
particular care. Its starting state may satisfy the induction hypothesis
and still be unreachable from any initial state.

## The system emerges from shared subjects

An examination can make sense on its own. To connect examinations, give
a subject the same full identifier in each one. The identifier combines
the subject’s kind and name. The **Subjects** index brings the definitions
together, including those with no formal operation attached.

Forma builds the Subjects index from the current revision of each
examination. If a later revision drops a subject, its earlier definition
and evidence remain in the examination’s history. Other examinations
can still refer to the subject.

A subject has one identity across the project. Each examination defines
what it means in a particular revision. A binding points to the terms
that represent that meaning in a model. You can follow the subject’s
declared dependencies and inspect the operations attached to each
representation.

### Why Forma preserves different meanings

Models deliberately leave out detail. One examination may treat a change
as a single event. Another may need to distinguish when the change takes
effect from when someone can observe it. Requiring both to adopt one
definition could hide the very distinction the second examination needs
to explore.

Forma keeps both interpretations and flags differences in wording. The
authors judge whether the meanings agree. Two models can express the
same meaning in different ways, and identical words can refer to different
events. Comparing the definitions can reveal an unstated assumption or an
ambiguity in the design.

**When you combine findings, the relationship between the models is itself
a claim to justify.** Identify the events and observations that correspond.
If one model assumes what another proves, show that the proof covers the
cases where you rely on that assumption. Check when the guarantee takes
effect and whether the proof’s own assumptions hold in those cases.
[One claim across two models](claim-meanings.md) shows how this reasoning
can uncover a gap.

### Reading apparently conflicting results

A proof in one model and a counterexample in another can both be correct.
Start with the behaviour the counterexample describes. Locate the initial
state and each subsequent action in the model used for the proof. Identify
the first step that model cannot represent or would forbid.

If the proof relies on a restriction that the design guarantees, document
how the design enforces it. If the restriction is an assumption, the
counterexample may show exactly what happens when the assumption fails.
If both models admit the history, compare the properties themselves.
They may measure different effects, or measure the same effect at
different times. Check the bounds of each operation as well.

**Compare findings** in the Subjects index draws attention to results
worth reading together. The label leaves this judgement to you. A
[worked comparison](../../base/interpretation.md#when-two-models-describe-one-subject)
shows how two different formal tools can contribute to one argument.

### Knowing what remains open

A claim with no bound question still has a meaning a reader can review.
A question marked `not run` specifies the operation but has no matching
answer. An inconclusive run records an attempt and its limits. These gaps call for different work.
None of them disappears because a different examination reports a proof.

Keep the examination when the immediate investigation ends. The Subjects
index draws its definitions from the examinations in the project. Removing
the only examination that describes a subject removes the subject from
the index along with the route to its evidence. The separate design
argument determines whether a design claim is *established*.

## The reasons for review differ

A [revision](the-record.md) preserves the wording, formal inputs and results
at a particular point in the work. When you change the wording alone,
Forma can reuse a result for an identical operation. The source revision
tells you which interpretation accompanied the original run. Decide whether
the new wording asks more of the evidence.

A changed formal input can require another run. A changed design page
can instead call a definition into question. A changed
[Intent Check](../how-to/review-a-check.md) can affect one connection to
an examination while others still hold. Keeping these judgements separate
lets you keep a valid calculation even when you reject its application.

## A claim can need more than a correct calculation

A property can hold because the model excludes every behaviour that would
put it to the test. A [design argument](../how-to/build-a-design-argument.md)
adds controls on that risk. You confirm the intended journeys. The model
must represent them faithfully enough to meet the journey rules. A witness
must reach the relevant case. A planted fault must make the property fail.

Forma uses [seven conditions](evidence-and-standing.md#standing) to determine
which claims are established on a model. The resulting [box](the-box.md)
records what an implementation would have to preserve. Assessing the
implementation requires separate evidence. If you use Intent, apply the
whole Check using its effective method.
