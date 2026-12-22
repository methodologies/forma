# A property and its assumptions

A property of a component holds only while certain conditions outside the
component hold. When one of these conditions ends, the property can become
false without any change to the component's code.

Forma keeps the properties and the assumptions of a component in folders of
their own, beside its behaviours. This page explains the difference between
the three, the idea in formal methods that they come from, the reach of one
assumption and the relation to Intent.

## Three kinds of entry

| | It says | Evidence can |
| --- | --- | --- |
| **Behaviour** | What the component does | Show that it happens |
| **Property** | What must be true of that | Support it or refute it |
| **Assumption** | What the component takes for granted | Do neither, in an experiment that relies on it |

One sentence in ordinary writing can be any of the three, and each reading
leads to different work. A description is checked against the program. A goal
is tested. A statement about somebody else is confirmed with them. Separate
folders make the author choose, and the choice is often where the first
disagreement appears.

**Example.** A design document says that a retry is safe. The sentence can
describe the code, set a goal or repeat what the provider's website claims.

## The established idea

Formal methods separate a component from its **environment**, which is
everything the component interacts with and does not control. A statement about
the component then has two parts. If the environment keeps the condition A,
the component keeps the condition G. A is called an *environment assumption*
and G a *guarantee*. Reasoning of this form is called **assume-guarantee
reasoning**.

An assumption in Forma is such an A, and a property is such a G. Three things
are different in Forma.

- **The entry is a sentence.** A model can build the assumption in. The tool
  never reads the entry itself.
- **Nothing is combined.** One component can guarantee what another assumes.
  Forma links the two entries and draws no conclusion. A person judges whether
  the property supplies the assumption.
- **Each assumption names its end.** An entry has to say which event would make
  it false, because the surroundings of a program change after the proof.

[Conjoining
Specifications](https://microsoft.com/en-us/research/uploads/prod/2016/12/Conjoining-Specifications.pdf)
by Abadi and Lamport (1995) gives the formal rule. It also covers two
components that rely on each other.

## The reach of one assumption

An assumption states one fact about the surroundings, and that fact holds or
fails for the whole running system. The dependence on it is narrower. A
property lists the assumptions it rests on, and only the properties that list
an assumption depend on it.

- **Several properties can list the same one.** They can belong to different
  components. A property of another component names it as `COMPONENT/ID`.
- **An assumption of one design stays with that design.** It belongs to the
  experiments on the design, so the property remains valid when the design is
  replaced.
- **A false assumption changes nothing by itself.** Forma cannot see that the
  event has happened. Somebody has to edit the entry. The experiments that use
  it then ask for a review, and the findings that rest on them open again. A
  finding that only challenges the assumption does not start that review.

**Example.** The booking page of a calendar relies on two facts. The calendar
checks a time and saves the booking in one step. Events from other calendars
arrive at once. Each column says what happens to a property when one fact
fails.

| The fact that fails | Two visitors never get the same time | No visitor gets a time with an event |
| --- | --- | --- |
| Check and save in one step | Can break | Can break |
| Events arrive at once | Still holds | Can break |

## The support beneath a property

A property names the assumptions it rests on, and an assumption names the
event that would make it false. Read together they say how the property could
become false without anyone touching the component.

An assumption of one component can be a property of another. The entry of the
assumption then names that property, and the link shows whose job it is. The
component that relies on something cannot vouch for it, so Forma refuses a
property of the same component. The other component can be examined, with
experiments of its own.

Such chains end somewhere, usually at a service or a machine outside the
project. The last assumption has no property to rest on. It says where the
team stopped checking.

A chain can also come back to its beginning. Each component then relies on
the next, and all of them look supported. Forma names the circle, because no
single page would show it. Such a circle can be sound when every property in
it says that something never happens. It proves nothing when they say that
something will happen, because each component can wait for the other.

## The place of a property

A property belongs to a component when someone would still rely on it, or
argue about it, after the model is gone. It outlives the design that keeps
it today. The next design has to meet it too, and its page lists every finding
for and against it. A prediction that makes sense for one model only stays in
the statement of that experiment.

`origin` records whose statement a property is.

| Origin | The statement is |
| --- | --- |
| `requirement` | Something an owner has committed to |
| `constraint` | A rule the design has adopted |
| `observation` | An inference from the software as it works today |
| `hypothesis` | A guess under investigation, and the default |

No result changes the origin. A hypothesis that survives every test remains a
hypothesis until an owner commits to it and somebody edits the entry.

## The effect of a result

A result changes no entry of a component. A person writes a finding that
supports or challenges a property or an assumption, and the page of the entry
lists it. The words of the entry stay until a person edits them.

## Properties and Intent

Intent records commitments. A **Check** is one statement of a commitment that
an observation can refute. A property can state one Check, or a part of it, as
a condition on histories that a model can be tested against.

A Check can sit in any of Intent's layers, and a property can make any of
them precise.

| Layer in Intent | It records | A property of its Check says |
| --- | --- | --- |
| Behavior | An outcome people expect | What must never happen, or must eventually happen, for the outcome to be delivered |
| Assurance | A standard for one quality | One condition the system has to meet for the standard to hold |
| Blueprint | An agreement about structure | What the structure has to preserve |
| Discipline | A practice of the team | What has to hold wherever the practice is followed |
| Description | How a unit of code works | What the code is said to do, in a form that can be refuted |

A Behavior in Intent is a commitment. A behaviour in Forma describes a
response of a component and commits nobody.

Properties are sometimes taken for Assurances, since both sound like
guarantees. They differ in kind. An Assurance is a standard the team holds
a quality to, and people judge whether it is met. A property is a statement
about histories, and evidence can show it false. One Assurance can need
several properties, and part of it may never fit in a model at all. A
property can also serve a Behavior and no Assurance.

So nothing in Forma turns one into the other. A connection names the
Check, says which part the property covers and leaves the rest open. An Intent
record can describe an assumption too. The assumption makes no part of that
record exact, because it is no commitment of the component that relies on it.

## Example of a chain in Reminders

The scheduler in [Reminders](../../examples/reminders/README.md) takes for
granted that its queue still holds every entry it reported as saved. The
queue has a property that says the same thing from the other side.

The queue rests on an assumption of its own. A finished rename stays on
disk. The store writes a new file, renames it over the old one and never calls
`fsync`. The assumption fails when the phone loses power before the file
system has written the rename.

Nobody has examined either assumption. Two short files make that visible,
and they name the event that a reviewer of the storage code should have in
mind.

## Further reading

- [Describe a component](../how-to/describe-a-component.md) gives the steps
  for writing the three kinds of entry.
- [The limits of a favourable result](favourable-results.md) shows what
  goes wrong when an assumption is hidden.
- [Component accounts](../../spec/accounts.md) defines the files.
