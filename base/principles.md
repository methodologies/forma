# Principles of formal examination

A model earns our confidence in two ways. It admits the behaviour we have
reason to expect, including the failures we would prefer to avoid. Its
properties distinguish that behaviour from the losses the design must
prevent. A tool can examine either side of this argument. The connection
between them deserves just as much care.

## The job

Find the smallest credible sequence of events through which someone can
suffer the loss. Establish how the design allows or prevents it. Preserve
enough of the reasoning for another person to challenge either conclusion
without first learning a modelling language.

A named [examination](examine.md) can deal with a single aspect of a
design. Define its scope and leave the rest open. The design argument
starts from a brief and uses confirmed journeys, controls and decisions to
establish claims on particular models. Each form of work benefits from
the principles here. Only the design argument confers standing.

## 1. Three authorities

The people responsible for a design decide which behaviour they require.
Sources and observations establish what the surrounding world can do.
A formal tool answers the precise question it receives. Keep those
authorities separate, especially when one answer would make another
person’s decision easier.

Suppose a provider documents eventual delivery. The developer wants each
recipient to see one message. A model in which every request produces
exactly one delivery allows a clean search. The provider’s guarantee
leaves duplicates possible. Ask the developer to choose a mechanism,
obtain a stronger guarantee or accept a limitation. The successful search
cannot settle that choice.

An agent can choose names, arrange a representation and recommend a repair.
A choice between interpretations that changes an observable outcome needs
an explicit basis. Cite the source for a guarantee, record a premise with
its falsifier or pose the alternatives to the developer. An agent holding
the [developer’s role](developer.md) can decide only within the authority
the owner has given it.

When a Check supplies the expectation, retain its exact wording, method
and tests. A discrepancy between those materials and the design is useful
evidence. Point to it before resolving the model in favour of one reading.

## 2. Claims come from stakes

Start with who can lose what. A seat can be sold twice even when every
booking process checks availability. Two processes can observe the same
free seat. The rule about checking describes each process. The loss
concerns the pair of tickets held by two passengers.

Write a claim that a passenger could dispute. Identify the state or history
that would make the dispute justified. The property should still describe
that loss if the mechanism meant to prevent it disappears. A property
which simply repeats the assignment in one action often survives every
change to the rest of the system.

Some losses can arise through the world alone. A network can delay a
message past a deadline whatever the sender does. A promise to recover
after the delay is a different claim. Preserve the stronger promise if
the brief makes it. Show the conflict and let the developer decide whether
a weaker promise is acceptable.

See [Restating the brief](restate.md) for identifying claims and
[Filling a slot](slot.md) for representing them as properties.

## 3. Exact about the model

Read the operation and its target before reading the result. A witness
establishes possibility. A violating trace refutes a property on a model.
A completed bounded search covers the configurations it examined. A proof
covers its discharged obligations under their assumptions. A clean sample
leaves absence open. A resource limit can leave even a small question
undecided.

Inspect the actual inputs. In a standalone TLC examination the module and
configuration select the behaviour. In a design run Forma constructs the
transition relation from the action table. Two operations can read the
same module and examine different behaviours. Compare the initial
conditions, permitted steps, fairness assumptions, bounds and target.

Consult [Choosing a tool](engines.md), [TLC](tlc.md) and [Alloy](alloy.md)
for the distinctions that affect interpretation. [Interpreting
evidence](interpretation.md) follows a proof attempt and a search that
expose different aspects of the same defect.

## 4. The chain

Work backwards from a reassuring result. For each inference, identify
the observation that would show it to be unwarranted. A defect early in
the argument often leaves no diagnostic at the end.

| Inference | Evidence worth seeking | A way it can fail |
| --- | --- | --- |
| The claim protects the stake | A loss the intended user would recognise | The requirement mentions successful delivery but omits the recipient. |
| The model admits the failure | A trace through the disputed interval | One atomic action hides a stop between two writes. |
| The bounds allow the trigger | A witness at the same bounds as the property | A capacity of three is modelled with only three potential users. |
| The property detects the loss | A violation after removing a single protection | The property and the action repeat the same calculation. |
| The operation answered | A report identifying the actual target, mode and extent | A simulator sampled some paths and ended normally. |
| The trace justifies a design change | A reason the design permits each step | An actor chooses from information it cannot observe. |
| The repair removes the cause | The original failure is prevented and the intended path still works | All requests are rejected. |

Use this reading when two people disagree about a result. Locate the
earliest inference they dispute. Running the same search for longer helps
only if the dispute concerns how much the search reached.

## 5. False alarms and missed failures

A model that admits too much behaviour can produce a spurious violation.
A model that admits too little can conceal a real one. The directions
reverse when the purpose is to find a witness. An impossible step can
make an unreachable target look easy to reach. A genuine path through
the design may be the only support for a claim that useful work remains
possible.

Aim for the behaviour the sources permit. Where a material choice remains,
preserve the alternatives and show their consequences. If an approximation
is unavoidable, prefer one whose error will be visible to the reviewer.
Describe the direction of the error for the particular operation. A single
approximation can be conservative for one purpose and misleading for the
next.

The design argument makes the expected outcome explicit. These are
especially useful ways to challenge a match and to investigate a mismatch.

| Design question | An undeserved match | A discrepancy worth investigating |
| --- | --- | --- |
| Base property | An extra guard prevents a failure, or an unwarranted fairness assumption rules out delay. | A violation requires a behaviour the source excludes, or the encoding demands too much. |
| Claim witness | A weak target already holds before the event. | The target demands an extra event or an unavailable value. |
| Misbehaviour | A flag changes without the external effect it is meant to represent. | The bounds leave no room for the failure. |
| Planted fault | Removing two protections hides which one mattered. | Another protection suffices, or a TLC type violation occurs first. |
| Start or path | Convenient bindings enable an impossible history. | An unstated guard or too strong an end condition blocks the journey. |
| Refusal | Another guard disables the step for an unrelated reason. | The model omits the intended guard. |
| Enabled action | Only an input the actor cannot supply enables it. | Its guard is inconsistent with every reachable state. |
| Phases | A default maps an unexpected state to a plausible phase. | An expression gives no phase or more than one. |
| Lifecycle path | A cell admits a step whose guard would fail. | The table excludes a transition the design allows. |
| Alloy facts | One admissible instance omits all the contested objects. | A fact contradicts another fact or the chosen scope. |

Read the successful paths as carefully as the failures. Never put a
behaviour back into a model after a source rules it out or a current
decision excludes it. Record the dependency on that decision instead.

## 6. Between the steps

Read each action in relation to its neighbours. A brief usually tells
a coherent story about one participant. The following seven variations
test what happens when the participants act independently.

1. Let two participants attempt the same work concurrently.
2. Deliver one operation twice.
3. Delay a step past the point at which another participant relies on it,
   or omit it altogether.
4. Stop a participant after a partial effect and restart it from what
   survived.
5. Reverse the order of two effects that travel independently.
6. Change a fact between the observation and the action based on it.
7. Apply two locally valid rules to the same object and examine their
   combined effect.

Apply the same variations to internal services, stores and outside
parties. For each credible loss, record the claim it threatens, a journey
the design must refuse or a choice that the brief leaves open.
[Failure patterns](shapes.md) develops these variations.

## 7. The grain of a step

A model step is indivisible. Establish what makes that true of the design.
A transaction at an appropriate isolation level, a conditional write or a
single writer with authority over **all** updates can justify one step.
A read and its dependent write otherwise leave room for an intervening
change.

Separate the request, its effect at the other party and the arrival of a
reply. The caller can lose the reply after the effect. Give each actor
only the information it has received or retained. When it stops, distinguish
what a restart can read from what another participant still remembers.

The restatement fixes much of this grain because a journey step names
one action. Every model of that action can inherit the same omission.
Split at a boundary where interference, failure or observation can change
the outcome. Give the justification for combining steps in terms of the
[store](stores.md) or the [surrounding world](world.md).

## 8. Bounds that admit the interaction

Choose bounds by constructing the behaviour the property must detect.
Two competing writers need a common object. Testing a limit needs enough
capacity to approach it and enough demand to exceed it. A retry needs a
second attempt with the same identity while the first effect still matters.
Multiplying the number of unrelated objects rarely helps with any of these.

Work out which events have to coexist. A model with two events and a
queue of size one can expose reordering if the first event leaves the
queue and waits elsewhere. Without that intermediate state, a larger
queue may be essential. A witness at the chosen bounds settles this
more reliably than intuition about size.

When a model becomes too expensive, preserve the contested interaction
and separate independent cases where the [modelling rules](model.md)
permit it. Name the combinations the separation loses. Distinguish the
size of the world represented from the time, memory and depth available
to search it. A timeout cannot justify narrowing the promise.

## 9. Evidence for a successful search

A search can report no violation because the design protects the stake,
because the trigger never arises or because the property fails to detect
the loss. We need different observations to separate these explanations.

In a reservation model, seek a state where two buyers contend for the last
seat. Observe the effect of removing the conditional update. If both sales
can complete and the property still holds, review how it identifies a
passenger and a sale. If a second safeguard prevents the second sale,
record what it protects. Removing both safeguards together would tell us
less about the contribution of either.

For a named examination, record the operations that support these
inferences and explain how they relate. In a design argument Forma checks
specific conditions for standing on each covering model.

- The claim’s unit has a current confirmation.
- Current base evidence finds no violation of its property.
- At least one planted fault is caught by that property.
- There is at least one witness and every witness is reached.
- The model meets its journey rules.
- The premises the claim relies on are carried.
- No surprise remains open on the model.

The evidence must meet the currency and common basis requirements in
`account.md`, *Standing*. A witness in a more generous world cannot show
that the base search reached the same situation. Even when the conditions
hold, read the witness, fault and schedules. Their quality still depends
on the choices made by their authors.

## 10. The first wrong step

Translate a counterexample back into the vocabulary of the brief. Verify
the initial state, each actor’s knowledge, the guard on each action and
the effect it produces. Find the earliest step the design would refuse or
would perform differently. If every step is credible, check the final
observation against the claim. A property can reject a state that the
claim allows.

A liveness failure can depend on an absence. Look at the repeating part
of the trace. Identify the action that waits, when it becomes enabled and
whether the assumptions oblige anyone to take it. A scheduler that always
eventually runs a continuously enabled action can still starve a request
whose permission disappears and returns.

If a private trial reveals a modelling error, repair that error. If the
design admits a genuine failure, preserve it for review. An added guard,
a lower bound or a weakened property can turn the same defect into a clean
search. [Explaining a surprise](explain.md) shows how to discriminate
between causes and recommend a ruling. The developer decides.

## 11. The cost of a mechanism

A lock excludes a competing writer. A stopped holder can leave the writer
waiting indefinitely. Releasing the lock after a timeout allows another
writer to take over while the first still has a request in flight. The
protection has moved to the party that must recognise and reject the old
request.

Describe a repair in terms someone could implement. Identify which step
becomes impossible, what observation or guarantee makes that happen and
which previously useful behaviour could disappear. Retain a journey
through successful completion and examine progress separately wherever
the claim requires it. A successful journey shows that some execution
finishes.

A compensating action may restore a balance after a duplicate debit.
It cannot withdraw a refusal another party already issued because the
balance was too low. State the period of exposure and who can observe
it. Changing a promise of prevention to one of eventual recovery needs
the developer’s agreement. See [Mechanisms](mechanisms.md).

## 12. Say what was not examined

An omission is useful information when the reader can see its consequence.
Record the relevant assumptions, the cases just outside the bounds and
the properties that the chosen operation cannot express. For a premise,
identify an observation that would falsify it and the conclusion that
would need review.

Keep these limits with the examination. For a design argument use the
premises, bounds, explanations and decisions in its record. For a linked
Intent Check describe how far the evidence bears on the expectation.
Applying the Check to the implementation remains separate work.

When the design changes, follow these dependencies back to the evidence.
The same input can still have the same answer while the surrounding
argument has become untenable. A new retry window can exceed the retention
time assumed by a proof without changing any of its obligations.

## When two principles pull apart

**Fidelity and tractability.** Splitting a step creates more states.
Preserve a boundary across which an observable failure can occur. Combine
the other steps only after accounting for what becomes unobservable.

**Uncertainty and the developer’s attention.** Present material alternatives
with a history that separates them. Settle incidental representation
choices yourself. If no source resolves a consequential choice, record the
uncertainty even when one reading would allow the work to finish.

**Scope and cost.** A smaller result can be valuable if it still bears on
the original concern. State exactly which inference it supports. Leave
the larger question open when the available resources cannot settle it.

**The promise and the world.** Preserve both when they disagree. A source
can rule out an assumption the design needs. Showing that incompatibility
can be the most useful result of the work.
