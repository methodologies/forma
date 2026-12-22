# Compare a design with a simpler specification

A design does many things that its specification never mentions. It retries,
waits, restarts and keeps notes for itself. A **refinement** checks whether
everything the design can do, seen from outside, is something the
specification allows.

The **mapping** is a function from each state of the design to a state of the
specification. It decides what the comparison can see. A mapping that hides
too much hides the mistakes as well. A failed comparison can therefore come
from the design or from the mapping.

A refinement speaks in one direction. It shows that the design does nothing
the specification forbids. It does not show that the design can do everything
the specification permits.

## Say what stays visible

List what somebody outside has to see in order to judge the design. Write that
down as a short model with a `spec` block, which says where to begin and which
steps are allowed. Then go through each action of the design
and write down what that reader would notice.

Many actions change nothing visible. A lost reply, a retry and a restart
can all look like no step at all. A step that leaves the visible state
alone is called a **stuttering** step. The comparison always allows it, so the
specification need not mention it.

Test the mapping before you use it. Take away each protection of the design
in turn and follow the visible steps. If one of the resulting mistakes
cannot be seen, the mapping hides something the specification is about.

## Attack it from both sides

A design can leave its specification by doing something too often and by doing
it too rarely. Prepare a fault for each. They break the comparison for opposite
reasons, and a mapping that catches only one of them is half blind.

Read which property was violated. A search can stop at an ordinary property
of the design before it has judged the mapping at all. The comparison then
stays open.

## Join two comparisons

Two comparisons can stand in a row. A detailed model stays within a middle
one, and the middle one stays within the specification at the top. It is
tempting to conclude that the detailed model stays within the top one.

That follows only if the two results are about the same thing in the
middle. The first ends at a specification. The second starts from a model
that takes steps. Compare their initial states, their actions and their
constants. If the specification allows a step that the model rules out, both
results are right and the conclusion is wrong.

When the top specification matters, compare the most detailed model with it
directly too. A mistake that this model shares with its nearest specification passes
the lower comparison, and the direct one catches it.

## Progress by itself

A design that sends, stops and sends again forever can take only allowed
steps. It never breaks a rule, and it never finishes. A comparison notices
that only when the specification states a **fairness**, which is a turn that an
action must get.

Whether it finishes depends on what the scheduler is assumed to do. An
action can become possible again and again and lose its chance each time.

| Assumption | The action must eventually run if it |
| --- | --- |
| **Weak fairness** | Stays possible without interruption |
| **Strong fairness** | Becomes possible again and again |

The stronger assumption makes the property pass, and somebody has to earn
it. Ask what in the real system gives the action its turn. A separate
recovery process or an interval long enough to finish may be a better model
than a stronger word.

## Example of a receipt and a snooze

Each time a reminder is due is one **occurrence**. The specification tracks
three things. It knows the current occurrence, how many times the provider has
accepted and whether the occurrence is finished. The provider may accept
once for each, and finishing requires it.

The design adds attempts, interruptions, a receipt and a queue mark.

| Action of the design | Visible through the mapping |
| --- | --- |
| Send with a new key | One acceptance |
| Send again with a remembered key | Nothing |
| Stop, and lose the reply | Nothing |
| Mark the entry | The occurrence finished |
| Snooze after finishing | The next occurrence |

If an interruption erases the receipt, the retry is accepted a second time.
That is too often. If a snooze keeps the old key, the next occurrence can be
marked as finished without an acceptance of its own. That is too rarely.
The mapping has to show the count and the mark, or one of these would pass.

A worker in front of the provider prepares a request in memory. A restart
can throw the preparation away, and the provider never notices. A restart
that also threw away the provider's receipt would show a step that the
provider does not offer. That is where the lower comparison stops being
about preparation.

## Test to apply elsewhere

Name one mistake that would matter to someone outside the component.
Follow it through the mapping. If the visible steps look the same with the
mistake and without it, change the mapping before you trust the result.

`forma guide flows refinement` gives this work as a bounded task. A
comparison of models says nothing about the program. That step is in
`forma guide implementation`.
