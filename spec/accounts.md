# Component accounts

A scheduler can send the same request twice after a restart. Keep the
account of that response with the scheduler. Several investigations
can challenge different statements about it. Replacing one investigation
leaves the subject of the disagreement in place.

## The smallest account

Declare the scheduler as a component in [system.json](system.md).
In the same area, add `components/scheduler/behaviours/retry.json`.

```json
{
  "title": "A retry after a stop",
  "description": "The scheduler asks the notifier to send a reminder. If the app stops before the queue records the send, the scheduler can ask again on restart."
}
```

Its address is `scheduler/retry`. Each file under `behaviours/` or
`claims/` uses its filename stem as its ID. Use the same
[ID rules](checks.md) as for experiments. A component has one owner
in the project. Refer to it from any shared area. A behaviour, a claim
and a `refersTo` address resolve within that project. Only a participant
of kind `component` can own an account. For an external service,
describe the local component’s reliance on it. An independent project
keeps its own premises about its host.

An account can start with just this file. A structural declaration
alone is also valid. The remaining files are optional. Use one UTF-8
JSON object per file, up to 1 MiB each. Keep titles on one line.
The [index](project.md#navigation-index) is derived.

```text
forma/
  system.json
  components/scheduler/
    component.json           Responsibility
    behaviours/retry.json    Response to a stop
    claims/once.json         Assertion about that response
    vocabulary.json          Shared meanings used in this component
    intent.json              Last reviewed Intent context, written by Forma
  theories/
    recovery/                One investigation, possibly of several components
```

## Claims worth keeping

The same claim can apply to several responses. Give it one home beside
the behaviours of the smallest component responsible for it. A promise
about an interaction can concern several participants. In that case use
the component that owns the outcome and name the participants on the
behaviour. If only the combination can deliver that outcome, use the
smallest enclosing component responsible for the combination.

Keep a claim here if someone would still rely on it or dispute it after
replacing the model. A one-off prediction can stay in an experiment.
A finding can report what happened without creating a claim. An
experiment can name just the behaviour it investigates.

A team can use an Intent Check directly when its words suffice. Add a
local claim when the component needs a precise interpretation, or when
it has a claim of its own. A change of origin takes a new judgement by
the author. A successful run cannot make a hypothesis a requirement.

## A precise assertion

A claim needs a `title`, a `statement` and a nonempty list of
local `behaviours`. State the conditions that would make the assertion
false. A short title can stay useful after a finding overturns it.

```json
{
  "title": "One request per occurrence",
  "statement": "The scheduler makes at most one request for a due occurrence, even across a restart.",
  "behaviours": ["retry"],
  "origin": "hypothesis",
  "rationale": "A second request could notify the person twice."
}
```

`origin` records the authority behind the statement. Choose
`requirement` for a commitment supplied by an owner, `constraint`
for an adopted design rule, `observation` for an inference about the
software or `hypothesis` for an assertion under investigation. Omission
means `hypothesis`. No operation changes that judgement automatically.
`rationale` and an array of `assumptions` in plain language are optional.

## Participants and vocabulary

These fields belong in `components/ID/`. Here `title` gives a short
name for a state or action a reader follows through a response. In a
theory’s separate `vocabulary.json` write the subject’s `meaning` and
omit `title`. Use `forma guide checks` for [theory subjects](checks.md#subjects-and-transitions).

- `component.json` can give a `responsibility` in plain language.
- A behaviour needs a `title` and a `description`. It can name
  `participants` and `interactions` as lists of system IDs.
- `vocabulary.json` contains a `subjects` array. Each entry has a
  local typed `id` starting with `entity:`, `state:`, `action:` or
  `premise:` and a `meaning`. It can have a short `title`, `failsWhen`
  and `dependsOn` listing other local terms. Dependencies must be acyclic.
- A behaviour can include `transitions`. Give each step a `from` state,
  an `action` and a `to` state using those typed IDs. Optional `when`
  and `effect` describe its condition and observable result. These
  steps describe the author's account. A model has its own transitions.
- Both kinds of entry can name local terms in `uses` and
  [application files](checks.md#experiments) in `files`. File links
  guide maintenance. Use a theory's `watch` for a dependency on the
  contents. Omit empty lists.

A damaged entry needs review. Retain independently readable entries.
A missing behaviour invalidates claims that require it. A missing
term blocks experiments depending on that meaning.

## Investigation and evidence

A theory can declare `behaviours` and `claims` as arrays of
addresses such as `["scheduler/once"]`. This places the investigation
in the account. An experiment can declare its own lists in the same
form. Only the experiment's own dependencies determine its evidence.

A [theory subject](checks.md#subjects-and-transitions) can give
`refersTo`. Use `scheduler/state:pending` for a term of the same kind
or `scheduler/once` for a local `claim:` or `property:` subject. Use a
subject when the model needs its own definition or a source binding.
For example, one model might count requests up to the first restart
while the component claim covers every restart. An experiment using
that local subject, including through a binding, addresses the component
claim. A model import alone cannot attach a claim to the importing
experiment. A direct `claims` reference suffices when no translation is
needed.

The experiment's interpretation includes the selected claims,
their behaviours, directly selected behaviours, referenced terms and
their dependencies, and the relevant participants and interactions.
Keep this meaning in the answer. An edit to that meaning calls for
[review](evidence.md#review). Source paths, linked files and Intent
context are separate. Repeating a native operation requires a change
to its execution inputs or an explicit decision to run it again.

`forma find` accepts `--supports` and `--challenges` with comma-separated
claim addresses. Each must belong to at least one selected
experiment. Give one direction per claim in a finding. The two
options together replace the previous list on `--replace`. Omit both
to keep it or use `--clear-judgements` to remove it. Confirmation
preserves these judgements. State the limits in the argument. A proof
applies to a model, a recording to the events it contains and a drive
test to the program interactions it sampled.

## Following evidence

Use `forma component scheduler`, then `forma behaviour scheduler/retry`.
The same behaviour is reachable from everyone it names. For example,
`forma component notifier` lists the scheduler’s retry under **Related
behaviours** because the notifier receives the request. An interaction
also leads to the behaviours that declare it. A participant keeps its
own claims separate from these routes.

If an experiment addresses that response directly, a finding citing it
can appear there before anyone writes a claim. For a judgement on
`scheduler/once`, use `forma claim scheduler/once`. Related findings
can cite the same experiment without taking a position on that claim.

The `evidence` list in both JSON readings groups experiments and
findings by theory. For each finding the supported or challenged
addresses come from the author. Each available citation gives its
operation and, if named, the program from the saved answer. A missing
citation stays unavailable. The experiment list uses the current
declarations and the [selected answers](evidence.md#selection).
Open the finding for the exact run it cited.

## Intent context

`component.json`, a behaviour or a claim can include `intent`.
Each reference has a `record` and a `relationship`. The collection
`root` defaults to `.` at the project boundary. Give a project-relative
directory for a different collection. `check` is the local Check name.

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

Use `described-by` for a record providing context. Use `realises` on a
behaviour contributing to a commitment and `formalises` on a claim
giving a precise interpretation. The latter two can name a Check.
A reference can cover only part of the commitment. Use a separate
[Check link](evidence.md) to interpret specific experiments against it.

`forma context COMPONENT` shows the current and saved words. After
checking each relationship, `forma context COMPONENT --save` replaces
the component's sealed `intent.json` with all its current references
(up to 4 MiB). Commit that file. Forma reads the named collection
without updating its index. It never edits Intent on this route.

The selected area must contain the account. A blocked issue in the
component folder prevents saving, even if the Check is readable.
Use `forma review` to locate a missing file, invalid vocabulary,
damaged snapshot or unavailable reference. Restore a damaged snapshot
from version control. A blocked issue in another account alone does
not prevent this save.

An unsaved reference, a change to the local declaration or to the
referenced wording needs review. For a Check, retain the claim,
conditions, limits and Check hash alongside the owning record's title,
summary, path and meaning hash. Changing one Check alone leaves a
record-level reference current when the record's own meaning is intact.
A missing target leaves the local account and last saved context
available. Restore the reference or deliberately revise it before
saving. Removing all references and saving clears the saved wording.
Independent evidence and the claim's origin survive either change.
Moving a collection changes the reference address. Read the saved
wording before changing `root`. Then review and save the new context.
[Check links](evidence.md) keep their own addresses.
