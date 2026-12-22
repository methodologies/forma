# Component accounts

A component account says what one part of the software does, what must be
true of it and what it takes for granted. It lives with the component. A
new design, a new model or a new [theory](SPEC.md#a-theory) leaves it in
place.

[The smallest account](#the-smallest-account) · [Behaviours](#behaviours) ·
[Properties](#properties-worth-keeping) · [Assumptions](#assumptions) ·
[Names](#names-and-addresses) · [Shared words](#shared-words) ·
[In an experiment](#investigation-and-evidence) ·
[Following evidence](#following-evidence) · [Intent](#intent-context) ·
[Damaged entries](#damaged-entries)

## The smallest account

One sentence about one behaviour is a complete account. Declare the
component in [`system.json`](system.md#structure), then add a file for the
behaviour in the same area.

```text
forma/
  system.json
  components/scheduler/
    behaviours/retry.json      the only file it needs
```

The rest of the folder fills in when the team has something to say.

```text
components/ID/
  component.json      what the component is responsible for
  behaviours/         what it does
  properties/         what must be true of that
  assumptions/        what it takes for granted
  vocabulary.json     words these files share
  intent.json         the Intent wording last reviewed, written by Forma
```

Every file is one UTF-8 JSON object, without a byte-order mark. The sealed
`intent.json` can hold up to 4 MiB and every other file up to 1 MiB. Omit a
list that would be empty. An unknown field is an error. The optional
`component.json` holds a `responsibility` in plain language and an
[`intent`](#intent-context) list.

One question sorts a sentence into its folder.

| The sentence says | It is |
| --- | --- |
| What happens, when and to whom | A behaviour |
| What has to hold, whatever happens | A property |
| What somebody else has to provide, or how the world has to be | An assumption |

## Behaviours

A **behaviour** describes a response that someone outside the component
can observe. It can be written before any model exists.

| Field | | Contents |
| --- | --- | --- |
| `title` | required | A short name, on one line |
| `description` | required | The event, the condition that matters and what can be observed |
| `participants`, `interactions` | optional | [System IDs](system.md) of those who take part |
| `transitions` | optional | Steps, each with `from`, `action` and `to`, and optional `when` and `effect`. The first three name `state:` and `action:` words of this component's [vocabulary](#shared-words). |
| `uses` | optional | Words from this component's vocabulary |
| `files` | optional | [Application files](checks.md#application-paths) that carry it out |
| `intent` | optional | [References to Intent](#intent-context) |

Transitions record the author's account of the behaviour. A model has its
own transitions, and a [recorded history](evidence.md#implementation) shows
the ones that happened.

**Example.** A scheduler that can send twice.

```json
{
  "title": "A retry after a stop",
  "description": "The scheduler asks the notifier to send a reminder. If the app stops before the queue records the send, the scheduler can ask again on restart."
}
```

## Properties worth keeping

A **property** states what must be true of one or more behaviours. It can
turn out to be false. Write it so that a reader can picture the history
that would break it.

| Field | | Contents |
| --- | --- | --- |
| `title` | required | A short name that survives a finding against it |
| `statement` | required | What must hold, with the conditions that belong to it |
| `behaviours` | required | IDs of the behaviours of this component it is about, at least one |
| `assumes` | optional | The assumptions and properties it rests on |
| `origin` | optional | Who stands behind the statement. The default is `hypothesis`. |
| `rationale` | optional | Why it matters |
| `uses`, `files`, `intent` | optional | As for a behaviour |

Keep a property here if someone would still rely on it, or dispute it,
after the model that tests it is gone. A prediction about one experiment
belongs in that experiment's statement.

Give a property one home, on the smallest component responsible for the
outcome. Where only a combination of components can deliver it, use the
component that encloses them.

**Origin.** The word says whose statement it is, never how well it has
done. No result changes it. A passing experiment cannot turn a hypothesis
into a requirement.

| Origin | The statement is |
| --- | --- |
| `requirement` | Something an owner has committed to |
| `constraint` | A rule the design has adopted |
| `observation` | An inference drawn from the software |
| `hypothesis` | Under investigation |

**Reasons.** The entries in `assumes` are the conditions the property rests
on, whatever the design. They come along with every experiment that examines
it, except a [deliberate fault](#investigation-and-evidence). What only one
design takes for granted belongs to the experiments on that design or to its
model. Name an assumption, or another property that has to hold first. A
bare name belongs to this component and `COMPONENT/ID` to a different one. A
behaviour describes and cannot be assumed. A property cannot assume itself.

**Example.** The scheduler has a property about its own requests.

```json
{
  "title": "One request per occurrence",
  "statement": "The scheduler makes at most one request for a due occurrence, even across a restart.",
  "behaviours": ["retry"],
  "assumes": ["saved-entries-remain"],
  "origin": "hypothesis",
  "rationale": "A second request could notify the person twice."
}
```

## Assumptions

An **assumption** states what the component takes for granted and cannot
bring about itself. It is about the environment of the component, which is
everything the component interacts with and does not control. Formal methods
call it an environment assumption, and the property that rests on it a
guarantee. Several properties can rest on the same one. Every favourable result of an experiment that assumes it depends
on it, so it has to be visible beside the result.

| Field | | Contents |
| --- | --- | --- |
| `title` | required | A short name for what is relied on |
| `statement` | required | What is taken to be true |
| `failsWhen` | required | The event that would make it false |
| `participants`, `interactions` | optional | System IDs of those who have to keep it true |
| `properties` | optional | Properties of other components that would make it true |
| `rationale` | optional | Why the component relies on it |
| `uses`, `files`, `intent` | optional | As for a behaviour |

`failsWhen` is required because nobody can recognise the day an assumption
stops being true without it. Name an event someone could notice. A
restatement of the assumption with *not* in it gives nobody anything to
look for.

**Support.** `properties` leads a reader to the component that answers for
the assumption. Each entry has the form `COMPONENT/ID`. A component cannot
vouch for its own assumption, so a property of the same component is
refused. The route guides a reader and has no part in what an experiment
means.

**Example.** The scheduler relies on the queue, and the queue has a
property that would settle it.

```json
{
  "title": "The queue remembers what it saved",
  "statement": "When the app starts again, the queue still holds every entry it reported as saved.",
  "failsWhen": "An entry the queue reported as saved is missing or damaged after a stop.",
  "participants": ["queue"],
  "properties": ["queue/saved-entries-survive"]
}
```

## Names and addresses

The name of a file without `.json` is the ID of its entry, under the same
[ID rules](checks.md#names) as an experiment. `COMPONENT/ID` is its
address everywhere in the project.

Use an ID once across the three folders of a component. When two files
share one, Forma refuses both, because an address with two entries behind
it has no winner.

A component has one owner and one account. The account belongs in the area
whose `system.json` declares the component, and only a participant of kind
`component` can have one. A service outside the project appears as a
participant in the assumptions of the components that rely on it.

Inside `components/`, Forma reports every folder and every `.json` file it
does not know. A misspelled or misplaced one would otherwise lose its
entries without a word. Notes in another format can stay where they are.

## Shared words

`vocabulary.json` holds a `subjects` list for the words that several
entries need. Each has an `id` that starts with `entity:`, `state:` or
`action:` and a `meaning`. It can have a short `title` for a state or an
action a reader follows, and `dependsOn` naming other words here. These
dependencies cannot form a cycle.

Properties and assumptions have folders of their own and never appear
here. A [theory](checks.md#subjects-and-transitions) keeps a separate
vocabulary for its models.

## Investigation and evidence

An experiment gives an entry its part by naming it. Nothing else does.

| List | The entry is | The result |
| --- | --- | --- |
| `examines` | Under test | Can support it or count against it |
| `assumes` | Taken for granted | Says nothing about it |

Either list can name any property or assumption of a component, so an
assumption can be put to the test and a property can be relied on. A
behaviour can only be examined. A term that only a theory states has one
part. Its `property:` is examined and its `assumption:` is assumed.

**What comes with an entry.** An examined property brings its behaviours
and everything in its own `assumes`. An assumed property brings nothing,
because its reasons belong to the experiments that examine it. Whatever
only comes along is taken for granted. An entry that is named in `examines`
stays under test, even if another one brings it in as an assumption.

**A deliberate fault** brings in none of the assumptions of the property
it examines, because it may break one of them on purpose. What its model
has built in still counts.

**A closed circle is refused.** A `check`, a `prove` or a `refine` cannot
examine an entry that its own model takes for granted. The answer would be
true by construction. A `trace` or a `test` can, because the software may
still disagree.

**A narrower reading.** A model often checks less than the property says.
Declare a term of the theory for the version it checks, with
[`refersTo`](checks.md#subjects-and-transitions) leading to the property
here. The experiment then addresses the property and keeps the difference
visible. A model imported from another theory brings its terms and
assumptions with it. It cannot make the importing experiment examine a
property that the experiment never named.

Forma saves these meanings with each answer. An edit to any field of such an
entry calls for [review](evidence.md#review) and leaves the execution
standing. File locations, `files`, Intent references and the support of an
assumption stay outside the saved meaning.

**Findings.** Only an author decides that a finding `supports` or
`challenges` a property or an assumption of a component, and only one that
a cited experiment examined. An experiment that took it for granted would have
found it true whatever the software does. See [the rules for a
finding](evidence.md#findings).

## Following evidence

Begin with the component and follow one entry at a time.

| Command | Shows |
| --- | --- |
| `forma component ID` | The responsibility and the entries of all three kinds |
| `forma behaviours [ID]`, `forma properties [ID]`, `forma assumptions [ID]` | One kind of entry, for a component or for the project |
| `forma behaviour COMPONENT/ID` | The behaviour, the properties about it and related findings |
| `forma property COMPONENT/ID` | The statement, the exact text each experiment checked, the experiments that show it false, what it assumes and the findings that take a position |
| `forma assumption COMPONENT/ID` | The statement, what would make it false, who depends on it, what would support it and whether anything here examined it |

Add `--details` to one of the last three for the experiments, their scope
and their limits. JSON always contains the whole reading.

A list gives each entry its standing in words. It counts the findings that
support it, the ones that challenge it and the ones that need another
look, and never adds them together. Two findings can disagree.

An entry leads both ways. The other participants of a behaviour find it
under **Related behaviours**. The participants of an assumption find it
under **Expected by others**. Neither route gives them a say over the
entry. It belongs to the component that declares it.

`--area` narrows who uses an entry. What the entry rests on is shown all the
same, even when its owner lies in another area.

A finding can reach a behaviour before anyone has written a property for
it. A finding can also cite the same experiment and take no position at
all. Open the finding for the exact answer it relied on.

## Intent context

An entry can refer to a record in Intent. The `intent` list holds a
`record`, a `relationship` and, where it applies, the name of a `check`
inside that record. `root` is the project directory that contains the
collection, and defaults to `.` at the project boundary.

| Relationship | Used on | It says |
| --- | --- | --- |
| `described-by` | Any entry, and `component.json` | The record gives context. It cannot name a Check. |
| `realises` | A behaviour | The behaviour contributes to the commitment. |
| `formalises` | A property | The property makes the commitment precise. |

A property can formalise a Check in any of Intent's layers. A reference
can cover part of a commitment and leave the rest open. To relate
particular experiments to a Check, use a [Check link](checks.md#intent)
as well.

**Example.** A property that makes one Check precise.

```json
{
  "intent": [
    {
      "record": "behavior:reminder-fires-time-once-even",
      "check": "fires-once-after-restart",
      "relationship": "formalises"
    }
  ]
}
```

**Saving the words.** `forma context COMPONENT` shows the current and the
saved wording side by side. After reading every reference, add `--save` to
replace the component's sealed `intent.json`, up to 4 MiB. Commit that
file. This route never edits Intent and never updates its index. Removing
every reference and saving clears the saved words.

**What needs review.** A reference without saved words, a change in the
Intent wording and a change in the entry itself each do. For a Check,
Forma saves the claim, the conditions, the limits and a hash together with
the title, summary, path and hash of its record. A record whose file gets
another name therefore needs review as well. A change to one Check leaves a
reference to the whole record current while the record's own meaning is
intact.

**What blocks saving.** The selected area has to contain the account. A
blocked problem in the same component folder stops the save even when the
Check is readable. A problem in another account does not. `forma review`
locates it.

A missing record leaves the entry and its last saved words readable.
Restore the reference or revise it before saving. The evidence and the
origin of a property survive either change. Moving a collection changes
the address of its records, so read the saved wording before editing
`root`. [Check links](checks.md#intent) keep addresses of their own.

## Damaged entries

A damaged file never takes its neighbours with it. Each entry that can be
read independently stays available, and the damage appears in review.

| Damage | Effect |
| --- | --- |
| The `system.json` of the area cannot be read | Every component of that area is unavailable. One bad participant in it costs only the entries that name it. |
| `vocabulary.json` cannot be read | The entries that use its words are unavailable. |
| An entry names a participant, an interaction or a word that is missing | That entry is unavailable. |
| An entry names a file that is missing, a link or a path into another project | The entry stays usable, and the file is reported. A name that can [never be a path](checks.md#application-paths) makes the entry unavailable. |
| A behaviour is missing or invalid | The properties that name it are unavailable. |
| A property names something it cannot assume | That property is unavailable, and so is any property that rests on it. A reader could not tell what it depends on. |
| An assumption names support that cannot be found | The assumption stays usable. The lost route is reported. |
| A sealed `intent.json` is damaged | The entries stay usable and show today's words from Intent. Restore the file to compare them with the saved ones. |
| An entry is unavailable | Every experiment that examines or assumes it is [blocked](evidence.md#states-of-an-experiment). It still counts as an experiment about that entry and about every other one it names. |
