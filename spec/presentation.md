# What Forma shows

The CLI and Explorer present the same [project records](SPEC.md). A reader
can inspect a [named examination](SPEC.md#examinations) without a brief
or an Intent project. The [design argument](SPEC.md#the-record) has its own
questions, evidence and decisions. Only the [design account](account.md)
determines standing, the basis for each established claim and what enters
the box.

This contract defines decision showings, the account reading, the rendering
of design traces, command output and the views in Explorer. Each command's
contract defines its inputs, effects and refusals. The
[formal reading](checks.md#reading) is common to `forma read --json` and
the Explorer graph.

<a id="showings"></a>

## Showings

Before recording a [developer decision](SPEC.md#the-developer), Forma shows
its subject. The developer supplies each choice explicitly or answers a
prompt. Forma labels the agent's recommendation and preselects nothing.

Each [decision file](decisions.md#decision-file) preserves the showing in
`## Shown`. The [kind of decision](decisions.md#kinds) determines its `Pin`.
For `intake`, `allow` and `rule`, the pin is the SHA-256 of the UTF-8 content
inside the showing's fence, including the final line feed. Both `confirm`
and `decline` use the [unit pin](design.md#pins). A `pick` pins the
choice, a `carry` the premise and an `accept` the claim. A `redirect`
pins the unit after the change. A `brief` decision pins the mechanisms
and, for `stated`, the passages named in the decision.

### Form and order

The showing is plain text. The first line names the kind of decision and
its subject. Each block starts with its name at the left margin. Indent
each subsequent line of the block by two spaces. The rules from
[intake and allowances](decisions.md#intake) through
[redirect](decisions.md#redirect) specify the content for each kind.
Intake and allowance show only their own choices.

**Actions.** If the entries refer to actions without blocks of their own,
start with `Actions:`. Give each such action once, in entry name order,
using the values from its row in `actions.md`. The line has the form
`<part>/<action> | <Sentence> | <Cases> | <Guard>`.

**Premises.** If an entry's `Rests on` names a premise without a block of
its own, include `Premises:` immediately after the actions block or first
if there is none. Give each such premise once, in name order, as
`<name> | <statement>`. Use the [canonical references](design.md#pins)
for generated premises.

| Premise | Name | Statement |
| --- | --- | --- |
| Premise page | `<part>/premises/<key>` | The page's `Statement` |
| Store | `store:<part>/<row>` | `store <the row's Names>` |
| Choice | `choice:<part>/<choice>` | `choice <the choice's Question>` |

**Entries.** Start each entry block with its kind and name. Give each
field on one line as `<Field>: <value>` in the order of the form. Give
each table row on one line with ` | ` between cells. Expand references
as for [pins](design.md#pins), with these exceptions.

- A field, cell or step gives an action's key, or `<part>/<action>` for
  another part's action. Its own block or the actions block gives its
  sentence and guard.
- `Rests on` gives each premise's name. Its own block or the premises
  block gives its statement.
- Give citations by address and show the passages separately.

Follow a lifecycle entry with its table and its
[picture](lifecycle-tool.md#as-read). In the table, show a cell filled
by a pick in force as `choice <key>, picked <a or b>: <outcome>`. This
preserves both the choice as posed in the pin and the effect of the pick.

**Slots.** A [ruling](decisions.md#rulings) gives each required slot in a
separate block headed `Slot <path>:`, followed by the file's text. Append
` (changed since the run)` to the heading if the hash differs from the
one in the surprise's basis. For a missing file append ` (gone)` and
give no text.

**Passages.** After the other blocks, give each cited passage once. Use
`Cites <address>:` followed by the passage text. A repeated citation
gives only the address.

### Change since a lapsed decision

End the showing with a comparison if a [decision on this subject
lapsed](decisions.md#in-force) through a change of pin or a ruling of
`abstraction too coarse`. Use the latest decision that lapsed for either
reason. Compare the blocks with its `## Shown`, using each block's first
line to identify it. Preserve the earlier showing in full in its file.

1. Give the earlier decision's name, `At` and file path.
2. Show each changed premise once. For a line of the premises block,
   write `<name>: <as it read> → <as it reads now>`. For a premise with
   its own block, give the lines lost and gained. Beneath each change,
   list by first line the blocks whose `Rests on` names that premise.
   Those blocks refer to the premise by name alone.
3. For each other changed block, give the lines lost and gained. In the
   premises block include only premises added or removed.
4. Give each new block's first line and each removed block in full.
5. Give the count of unchanged blocks without repeating them.

### Token

Except for `intake` and `allow`, [`forma show`](decisions.md#forma-show)
prints a token for [`forma decide`](decisions.md#forma-decide). Hash the
showing, one line feed and the prospective decision pins with SHA-256.
Separate the pins with one line feed and put no line feed after the last
pin. A [batch of carries](decisions.md#carry) has one token for the
combined showing and one pin per premise in name order. Each decision
keeps the showing for its own premise.

<a id="reading"></a>

## The reading

`forma account` presents [the design account](SPEC.md#the-account) for the
project, one part or span, or one thing with its decisions wherever they
are filed. Read the project part by part, with open work first. Give both
the developer's name for each entry and its entry name. Mark additions.
Omit empty headings.

### Project

Show the following sections in order.

1. **On this machine** gives the number of answers and design runs left,
   allowed and spent here. Give the time limit for one run of each engine,
   the memory limits for TLC and Alloy, and the local `allow` item if due.
2. **Models** gives each model, its engine and its parts. List each
   [journey rule](account.md#journey-rules) it fails, its `model:` item
   if present, the items for its phases and facts questions and each
   [open surprise](presentation.md#rendering) on those questions.
3. **The project** gives coverage as the count of passages covered out
   of the total, the decisions on the project as a whole and the items
   assigned to the project. Identify the decisions in force and mark
   each decision that a later one overrides as superseded.
4. Give each **part and span** in the
   [reading order](forms.md#reading-order) in `design/README.md`, using
   the headings below.
5. End with [**What it cannot know**](account.md#cannot-know).

### Part or span

Within each heading follow the reading order in the part's or span's
`README.md`. For every claim, give its [standing](account.md#standing)
on each model that covers its parts. Name each model's bounds and the
premises on which the claim rests there, marking each as carried or
not carried. If no model covers the claim, name its `cover:` item.

For each failed condition give the items that supply it, or the
[reason](account.md#basis-line) where none does. For `conforming` give
the number of rules the model fails. **Models** lists those rules.

Use these seven headings in order.

1. **Open** lists claims neither established nor accepted. Include each
   confirmed journey that lacks a covering model or fails to conform on
   one, identifying the questions that fail. For an unconfirmed journey,
   give its confirmation or repair item. Show each open surprise on
   a question read here as a [journey](presentation.md#rendering), with
   what it waits for. Include every other item read here. Apply the
   [grouping and display settings](account.md#waits) to developer items.
   For an item opened by a lapse, show the
   [change since the decision](presentation.md#showings). If a carry
   lapsed solely for lack of independent support, give the reason and
   name its basis under **Assumed** instead.
2. **Accepted** gives each accepted claim, the acceptance in force, its
   words, who made it and when. Mark the premises named on its page as
   carried or not carried and give the failures on each covering model.
3. **Established** gives each established claim with a
   [basis line](account.md#basis-line) for each model on which it stands.
   Under that basis list the mechanisms that repairs of real findings
   added to the model, as in [the box](account.md#box). Give the failures
   on each other covering model. Include a confirmed journey if at least
   one model covers its parts and it conforms on every such model.
4. **Assumed** gives each premise once. Include premise pages, store
   premises, every strike premise for a world row, choice premises and
   each claim's bounds on each model. Include strike premises even for
   menu items that remain available. Show a span premise under both
   parts. Give each premise's statement, class, falsifier, provider
   and the claims that rest on it. Give the counted carry or the pick in
   force, who made it and when, or say that there is none. The claims
   refer to the premise by name.
5. **Decided** lists decisions on the part's or span's contents wherever
   filed. Give the kind, choice where applicable and state. For each
   superseded decision identify the decision that replaced it.
6. **Left out** gives each omission, its reason and whether it is confirmed.
7. **Lifecycles** gives each lifecycle's table,
   [picture](lifecycle-tool.md#as-read) and
   [findings](lifecycle-tool.md#findings). Show the part's journeys
   stepped through its lifecycles, highlighting the moves they take.

For a [strike](decisions.md#carry), distinguish the exclusion from the
carry. Select exclusions on TLC and Alloy before checking independent
support. If the carry lapses solely for lack of that support, the
exclusion remains. Show the premise as `not carried` in that case.
Strikes have no effect on the lifecycle model.

Assign each phase the first applicable class in the following table.
Separately mark it as reached when a witness on the part's lifecycle model
names the phase and the witness's current evidence records that it reached
its target.

| Class | Condition |
| --- | --- |
| `in conflict` | A [lifecycle conflict](lifecycle-tool.md#findings) concerns the phase. |
| `initial` | This is the initial phase. It needs no journey to reach it. |
| `covered by a confirmed journey` | [Stepping a confirmed journey](lifecycle-tool.md#stepping) reaches the phase. |
| `open` | None of the preceding conditions holds. |

### Where an item appears

| Subject of the item | Location in the reading |
| --- | --- |
| A thing, unit, premise, row or action | Its part or span |
| A slot, question or surprise | The part or span of the entry it serves |
| A decision or another file | The part or span whose folder under `design/` or a model holds it |
| `model:` or an item for a model's own phases or facts question | The model |
| `span:` or a carry for the span premise | The project and each of the two parts |
| Any remaining item | The project |

### Narrower readings

`forma account <part or span>` gives this machine's allowance, the models
covering the selected part or span and the rules they fail, then the
part or span with its items under the headings above. It ends with
[What it cannot know](account.md#cannot-know).

For a part, include each model that covers that part. For a
[span folder](forms.md#spans), include each model that covers all the
parts of at least one claim or journey filed there. List a model once
even if it covers several entries. An empty folder supplies no models.
The folder key has no bearing on the
[span between two declared surfaces](forms.md#surface).

`forma account <part or span>/<kind>/<key>` selects one thing. The `<kind>`
is `lifecycles`, `journeys`, `claims`, `premises` or `choices`. A
[generated journey](design.md#code-journeys) uses its reserved key. Show
the page as the design reads it, or the journey form for a generated
journey. Include the following details for the selected kind.

| Thing | Details |
| --- | --- |
| Claim | Standing on each model, its basis line or what fails, and every carry that names the claim as its basis. In place of **Assumed**, give each premise of the page or any model once, with its statement, class, falsifier, provider and carry or pick. |
| Journey | Conformance on each model |
| Lifecycle | Table, picture and facts |
| Premise | Claims that rest on it |
| Choice | The question, any pick in force and the claims that rest on its premise |

Include the evidence of each of the thing's questions on each model,
with its outcome and whether it is current. Retained evidence for a
question no longer asked is not current. Include every item about the
thing and [every decision on it](decisions.md#in-force), wherever filed,
with its state. A removed thing has no page. Its folder keeps its
decisions and the reading lists them.

### Markdown

Use a level-1 heading for the project or the selected part, span or thing.
Use a level-2 heading for each project section and each part and span.
Use a level-3 heading for each of the seven headings within a part or span.
Give one list item per entry.

For one thing, use level-2 headings in this order, omitting empty sections.
Start with **On this machine** and **Page**. Follow with **Standing** or
**Conformance**, **What rests on it**, **Evidence**, **Items** and
**Decisions**. End with **What it cannot know**.

### JSON

`forma account --json` returns one object. Every scope includes `scope`,
`here` and `cannotKnow`. Include the other fields according to the selection.

| Selection | `scope` | Additional fields |
| --- | --- | --- |
| Project | `project` | `models`, `project`, `parts` |
| Part or span | The part's or span's key | `models` covering the selection and `parts` containing that part or span |
| Thing | `<part or span>/<kind>/<key>` | `thing` |

- `here` holds `answers` and `runs`, each with `allowed`, `spent` and `left`.
  In `engines`, `tlc` and `alloy` give `seconds` and `megabytes` per run.
  `lifecycle` gives `seconds`. Include `allow` when due. In the
  [Explorer graph](account.md#explorer-graph), use `local` for this
  machine's allowance in either mode. The `recorded` mode reads no local
  spending.
- Each entry in `models` gives `model`, `engine`, `parts`, `conforms`
  (`true` or `false`), `fails`, `items` and `surprises`. Each failure gives
  `rule`, `on`, `found` and `items` as defined by the
  [journey rules](account.md#journey-rules).
- `project` holds `coverage` with `passages` and `covered`, plus `decided`
  and `items`.
- `parts` lists parts and spans in reading order. Each gives `ref`, `name`,
  `span` (`true` or `false`) and the seven lists `open`, `accepted`,
  `established`, `assumed`, `decided`, `leftOut` and `lifecycles`.
- `thing` gives `page`, the fields of the selected entry, `evidence`,
  `items` and `decisions`. A page gives `path` and `text`. A generated
  journey gives `thing.page.path` as `null` and its origin in
  `thing.page.added`. Omit `page` for a removed thing. Each evidence
  entry gives `question`, `model`, `outcome` and `current`.
- `cannotKnow` holds the [limits of the account](account.md#cannot-know).

For a claim read on its own, `thing.premises` replaces the short list of
premises with a full entry for each premise named on its page or required
on any of its models, once in name order. `thing.carries` lists the carries
that name the claim as their basis, each with `premise`, `decision` and
`counted`.

#### Claims and their bases

A claim gives `ref`, `name`, `sentence`, `kind`, `stake`, `standing` and
`models`. When no model covers it, `cover` names the missing item. With
an acceptance in force, include `acceptance` (`decision`, `words`, `by`,
`at`) and `premises` for the premises its page names. Each short premise
entry gives `premise` by name and `carried` (`true` or `false`).

Each claim's model entry gives `model`, `standing`, `fails`, `bounds` and
`premises` in the short form. Each failure gives `condition` and `items`.
Include `reason` when no item supplies the condition and the
[basis line](account.md#basis-line) gives a reason. For `conforming`,
replace `items` with `rules`, the number of failed rules.

An established model entry also gives `basis` with the following fields.

| Field | Content |
| --- | --- |
| `bounds` | Rows with `bound`, `value` and `meaning`, or `phase level` |
| `faults` | Each caught fault's `question` and `mechanism` |
| `witnesses` | Each witness's `question`, `meaning` and `journey` |
| `premises` | Each `premise` by name |
| `mechanisms` | Mechanisms in [box form](account.md#box) |
| `evidence` | Evidence for the base question and the listed faults and witnesses |
| `fairness` | Terms or the value specified below |

Each `evidence` entry gives `question`, `engine`, `runtime`, `library` when
present, `forma`, `search`, `bounds`, `limits`, `measures`, `symmetry` and
`flags`. The value of `symmetry` is `none`. Each flag gives `flag` and
the questions that cleared it in `clearedBy`.

For safety and structure, `fairness` is `null`. For TLC liveness, give
each term of [`Fairness`](engines.md#slot-forms) as one string, in source
order, with its quantifier, domains and conditions. If the terms cannot
be read, give `["unavailable"]`. For Alloy liveness give `["none stated"]`.
The encoding has no separate `Fairness` definition.

#### Other entries

| Entry | Fields |
| --- | --- |
| Journey | `ref`, `name`, `added` for a generated journey and `models`, each with `model`, `conforms` and `fails` |
| Surprise | `surprise`, `question`, [`journey`](presentation.md#rendering) and `waits` |
| Item | The [account's item fields](account.md#commands) |
| Premise | `premise`, `statement`, `class`, `falsifier`, `provider` and `claims` listing the claims that rest on it |
| Decision | `decision`, `path`, the [decision fields](decisions.md#decision-file) and `state` |
| Choice | `ref`, `name`, `question`, `recommendation` and `alternatives`. Each of `a` and `b` gives the journey's `polarity`, `expectedEnd`, `refusedStep`, `start`, `steps` and `effects`. |
| Omission | `passage`, `reason` and `confirmed` |
| Lifecycle | `ref`, `name`, `table`, `picture`, `facts` for the tool's findings, `phases` and `journeys`. Each phase gives `phase`, `class` and `reached`. Each journey gives its `ref`, the `moves` it highlights and its `findings`. |

A counted carry adds `carry` to the premise, with `decision`, `by`, `at` and,
if it names a supporting claim, `basis`. A choice and its premise give
`pick` (`decision`, `choice`, `by`, `at`) while a pick is in force. A choice
read on its own also gives the corresponding `premise`.

Decision states are `in force`, `lapsed`, `superseded` and `revoked`.
Identify the replacing decision in `supersededBy` or the revoking ruling
in `revokedBy`. A [revoked carry from a pick](decisions.md#in-force)
leaves the pick `in force` for its journeys and cells. Keep the pick
visible on the premise. A decision whose subject is absent can appear
as `decides nothing` in a single thing's history.

<a id="rendering"></a>

## Rendering a trace as a journey

The [account](presentation.md#reading) and
[decision showings](presentation.md#showings) render a design trace as
a journey in the developer's terms. Use the [trace](engines.md#trace)
and `rendered` content retained in the evidence or surprise for the
meaning at the time of the run. Use the lifecycles confirmed at the time
of showing for the pictures. Evidence stores no picture.

### Steps and misbehaviours

Show every entity's phase in the initial state. For each subsequent state
show the step that led to it and each entity whose phase changed. Say
when no phase changed. If [replay](engines.md#replay) omitted phases or
bindings, give the reason.

Give an action's sentence and a world row's names and menu item. Include
the recorded case or bindings where present. For a fault that replaces
an action, give both that action's sentence and the mechanism the fault
removes. For a step outside the tables give the operator's name.

The following rules determine whether a step takes a misbehaviour,
including a step back around a loop. They govern both
[returning a surprise to an agent](evidence.md#sent-back) and
[grouping surprises for a ruling](decisions.md#rulings).

- TLC identifies one row. Its next-state relation lists actions first.
  A step takes a misbehaviour when TLC names that row, which can happen
  only if no action takes the step.
- Alloy reports every matching row. Show all of them, or state that
  no row takes the step. Count every matching Misbehaviours row if no
  Actions row matches. If any Actions row matches, count no misbehaviour
  for that step.

Show a return to an earlier state with its step. For stuttering, say
that no further step occurs.

### Refusal

For a `refusal` surprise, distinguish the expected refusal from the
reported outcome. Show the forbidden step as enabled only when the
outcome is `enabled`.

- TLC stops in the state that enables the step. Append it after that
  state using the journey in `rendered` and the action's sentence.
- Alloy takes the step. Show it in place like any other step.

If a [type invariant fails](engines.md#tlc), identify the violation and
show the trace only through the recorded states. The trace establishes
no answer about enablement. Keep any explanation of missing replay data.

### Lifecycle pictures

For each confirmed lifecycle whose entity occurs in the trace, give
its [picture](lifecycle-tool.md#as-read). Mark each phase the trace
visits as `visited`. Follow each move with its step numbers and identify
the step that closes a loop.

If one of the lifecycle's actions leaves the phase unchanged, mark the
move in place given by the cell only when the trace holds one entity
of that lifecycle. With several entities the trace does not identify
which one the action affected. Mark no move in place for that step.

### Results, surprises and witnesses

Use the [result wording](evidence.md#result-says), the bounds of the run
and the [kind of search](evidence.md#search). For a surprise, give the
original trace and those of the retained reductions in order of increasing
step count. For ties put later reductions before earlier ones and the
original last. Give the outcomes of the [weaker forms](evidence.md#weaker)
and the weakest that fails. Show any accepted explanation alongside as
an aid to interpretation.

A claim's witness question retains its [trace](engines.md#trace) when
it reaches its target. The [basis line](account.md#basis-line) identifies
that witness by the journey rendered from the trace.

<a id="outputs"></a>

## What each command prints

The [common command rules](project.md#commands) define options, exit status
and refusals. Output defaults to text. With `--json`, Forma prints one
object. `forma explore` requires `--json`. For `forma intent …`, the
bundled Intent command controls its own output and exit status.

### Examination commands

The [examination commands](checks.md#project) identify an examination by
name and each operation by its question ID within that examination.
A recorded native answer, including a counterexample or an inconclusive
answer, is a successful request. A refused batch adds no run. An earlier
answer remains attributable only to the run that produced it.

| Command | Successful text | JSON fields |
| --- | --- | --- |
| `forma init` or `forma save` | `Saved <name> · revision <n>. Run forma read <name>.` On an identical `forma save` replace `Saved` with `Unchanged`. | `name`, `revision`, `changed` and the question IDs in `questions` |
| `forma unpack` | `Copied <name> revision <n> into <folder>.` | `name`, `revision` and `files` with `examination.json` first |
| `forma examine` | The name, then the detailed questions and answers from this invocation in question order | `name`, `revision` and `questions` with the operations and new results |
| `forma link` | `Linked <name> to <check>.` | `name`, `check`, `revision`, `because` and `relies` in ID order |
| `forma unlink` | `Removed the link between <name> and <check>.` | `name` and `check` |

### Formal reading

`forma read --json` gives the [project reading](checks.md#reading).
The `formal` field of `forma explore --json` holds that same object,
shared by both design modes. Reading runs no model and creates no project
files. The three fields cover the whole project unless the command
selects a subset.

- `examinations` lists examinations in name order. Give an empty list
  when there are none. Each examination has `name`, the fields of the
  selected revision, earlier revisions in ascending order in `history`
  and `links`. Only the current revision has live links. Include those
  needing review.
- `subjects` groups [declarations](checks.md#subjects) in typed ID order.
  Give `id`, `meanings` by examination `name`, `varies`, `dependsOn`,
  `usedBy` and bound `questions` by examination `name` and question `id`.
- `intent` gives `status` (`available`, `absent` or `unavailable`),
  `problem` and `checks`. Each link on an examination gives `check`,
  `claim`, `because`, `relies`, `revision`, `status` (`current`, `review`,
  `missing` or `unavailable`) and `review` reasons.

Each revision gives `revision`, `at`, `question`, `files`, `subjects`,
`transitions` and `questions`. Preserve all supplied native files. Give
matching `lines` on each binding and each declaration's `review` reasons
and `designHash` where applicable.

For each question select the latest answer up to and including the
requested revision that matches its ID and
[executable inputs](checks.md#results-and-currency). With no match,
`result` is `null` and `current` is `false`. With a match, give the result,
`basis`, `forma`, `at` and `fromRevision`. A result holds `version`, `outcome`,
`detail`, `steps` with `label` and `values`, and the `native` report. Keep
earlier runs of that revision in `previous`.

Give `current` as `true` for a matching answer from the same Forma build.
A change of build leaves the answer readable with `current` set to `false`.
A change of prose alone can leave it current.
[Interpreting the evidence](SPEC.md#interpreting-evidence) also requires
the original wording, assumptions and limits.

| Command | Text | JSON selection |
| --- | --- | --- |
| `forma read` | Name, revision and concern of each examination, links, review warnings, question IDs and outcomes, followed by the subject index | Whole project |
| `forma read NAME [--revision N]` | The concern, links, definitions, transitions and detailed questions and answers | One examination at the requested revision, current by default, with its history up to there, subjects and linked Checks. Earlier revisions have no live links. |
| `forma subject ID` | Direct dependencies and uses, each local meaning, source lines, related transitions and bound questions | One entry in `subjects` and the complete examinations declaring it, including other questions and linked Checks. `subjects[0].questions` identifies the bound operations. |
| `forma checks` | Available Check IDs and claims, linked examination names and examinations with links that need attention | Whole project |
| `forma checks CHECK` | The Check's details and linked examinations with their questions and answers | Only the selected Check, its links and the examinations that name it. A saved link can identify a missing Check. |
| `forma handoff NAME` or `forma handoff CHECK` | The named examination with available linked Checks, or the selected Check across examinations, followed by outstanding work and limits | The corresponding named reading with `next` and `limit` |

**Summaries.** For an unrun question print `no run`. Prefix an answer from
a different build with `earlier build · `. For a reused answer append
` · from revision <n>`. Identify subjects with `different wording` or
`no bound operation`. With no examinations, `forma read` gives
`No examinations yet. Start with forma init NAME "Design concern" or forma save DIR.`
For an examination without operations print `No native questions yet.`
In a subject reading, print `No operation bound in this examination.`
whenever the selected subject has no bound operation there.

**Details.** Give the question ID and wording, engine, operation, target,
file and any configuration. Give `Scope:`, each `Assumes:` line and each
`Outside:` line in author order. With no answer, end with `No run yet.`
Otherwise give the tool version, outcome and detail, time, Forma build
and origin revision if different. Give each recorded step's label and
values. For Spock, distinguish the trace from each named witness and
its kind. List earlier outcomes in this revision under
`Earlier runs in this revision:` when present.

**Checks and handoff.** A Check's details include its source, declared
and effective methods, supplied conditions, evidence, limits and active
tests. Give each link's status and reason, the claim at the time of
linking, additional dependencies and any review reasons in detailed
readings. Report an unavailable Intent project without suppressing the
examinations. A handoff retains opposing answers and identifies missing
operations, unbound subjects, differences of meaning, reused answers,
questions due to run, counterexamples to explain, inconclusive results
and dependencies to review. It leaves the judgement of fidelity open.
Apply each Check separately using its effective [Intent method](SPEC.md#intent).
The reading gives no combined verdict.

<a id="give-output"></a>

### `forma give`

For an [agent's packet](SPEC.md#agents), print `gave <item> into <folder>`
with the absolute folder path. List the files in that folder, one path per
line in byte order. Then list each path that [`item.json`](door.md#gives)
names in `differ`. If the run needed for an Explain item cannot be made,
append `no run of <surprise> could be made on this machine: <why>`.

The JSON form is
`{"item", "folder", "files": [{"path", "sha256"}], "differ": [<path>]}`.
Use the absolute `folder` and order `files` by path in byte order. Include
`cannot` with the reason if the run cannot be made.

<a id="answer-output"></a>

### `forma answer`

For a counted answer, print `accepted <item>` or `refused <item>`.

- On acceptance, print `wrote <path>` for each file written, then
  `removed <path>` for each file removed. Use project paths in byte
  order within each list, as in JSON. The removal form is the same as
  for [`forma decide`](decisions.md#forma-decide) and
  [`forma run`](evidence.md#forma-run).
- On refusal, print each reason as `<file> <entry> <field>: <says> (<check>)`.
  Omit each `null` field and omit the location separator if no location
  remains.

End with `answers: <spent> spent of <allowed>`. The JSON form is
`{"item", "kind", "accepted", "written": [{"path", "sha256"}],
"removed": [<path>], "reasons": [<reason>], "answers": {"spent", "allowed"}}`.

A refusal before the answer counts, because of an argument, the clock
rule or the allowance, uses `{"refused": [<reason>, ...]}`. In text
give the refusal and its reasons. Include the spending line for an
exhausted allowance.

<a id="show-output"></a>

### `forma show`

Print the [showing](presentation.md#showings), a blank line,
`This decision takes:` and one line per [option](decisions.md#forma-decide)
with the values it allows, indented by two spaces. Follow with a blank
line and `shown: <token>`. For intake and allowance, end after the options.

The JSON object gives `kind`, `on` (one string or a list for several
subjects), `shown` (the text), `takes` (the option lines), `pins` (one
pin per prospective decision) and `token`. For intake and allowance,
`pins` is empty and `token` is absent. Their recorded pins depend on
the choices supplied to `forma decide`.

<a id="decide-output"></a>

### `forma decide`

Print the path of each decision recorded, then the path of each page
written, then `removed <path>` for each file removed, as for
[`forma run`](evidence.md#forma-run). The JSON form is
`{"recorded": [...], "written": [...], "removed": [...]}`.

<a id="run-output"></a>

### `forma run`

This command runs the design questions due under the
[design ceremony](SPEC.md#the-ceremony). `forma examine` runs the native
questions of a named examination.

In text, print each event as it happens.

- As each design run ends, print `<name>: <found>, <match>,
  <duration> ms, <written>` on one line. Give the [outcome](evidence.md#keys)
  in `<found>`, including its property, step or reason where applicable.
  Use `as expected`, `not as expected` or `no expected outcome` for
  `<match>`. Use `wrote` or `wrote nothing` for `<written>`. Append
  `, spent nothing` when the run spent nothing.
- Print `surprise <surprise name>` as each new surprise is written.
- Print `removed <path>` as each file is removed.
- For each run due but skipped, print `not run <name>: <reason>` when
  Forma decides it cannot run. List these in name order. The reason is
  `no run left`, `in progress here`, `written by Forma <version>`,
  `<engine> toolchain: <why>`, `no limit for <engine>` or
  `it cannot be composed: <why>`.
- When nothing remains to run, end with `runs: <n> spent here, <n> left`.

With `--json`, print one object when the command ends.

| Field | Content |
| --- | --- |
| `ran` | A list of `{ "name", "found", "matches", "duration", "wrote", "spent" }` |
| `opened` | Names of the surprises opened |
| `removed` | Paths of the files removed |
| `skipped` | A list of `{ "name", "reason" }` |
| `runs` | `{ "spent", "left" }` |

<a id="missing-output"></a>

### `forma missing`

Use a level-2 heading for this machine's allowance and each group in
[account order](account.md#commands). Give one list item per item in
full, naming it, who supplies it and what it waits for. Give this
machine's refusal reasons beneath it. Apply the
[developer's settings](account.md#waits) for grouping and the inbox cap.
With no items, print `Nothing is missing.` after the allowance.

The JSON object gives [`here`](presentation.md#reading) and `items`.
Include every item in full.

<a id="account-output"></a>

### `forma account`

Print the [design reading](presentation.md#reading) as Markdown or,
with `--json`, as one object.

<a id="box-output"></a>

### `forma box`

Print [the box](account.md#box) as Markdown under
`# What the software may be said to guarantee`. Give the claims, then
`## Premises carried` and `## What it cannot know`. Include each carried
premise's class and provider in the Markdown. The JSON object gives
`claims`, `premises` and `cannotKnow`.

Each claim gives `ref`, `name`, `sentence` and `standing`.

- An established claim gives `models` for the models on which it stands.
  Each gives `model`, `bounds`, `premises` and `mechanisms`. List mechanisms
  in ruling name order. Each gives `mechanism`, `ruling` and `brief`. For
  `stated` include the addresses in `passages`. For `accepted` include the
  reason in `words`. For `not stated` include neither.
- An accepted claim that is not established enters the box only when
  every premise named on its page is carried. Give `acceptance` and
  `premises` for that claim.

List claims by entry name and all counted premises by premise name.
Each entry in the top-level `premises` list gives `premise`, `statement`
and `falsifier`, with `decision`, `by` and `at` for a carry or `pick`
(`decision`, `choice`, `by`, `at`) for a choice.

<a id="diff-output"></a>

### `forma diff`

Print the five lists in [diff order](account.md#diff) under level-2
headings. For each of the first four lists, give each group a level-3
heading naming its change. Give the final group with no corresponding
change the heading `Under no change`. Group the fifth list by developer
checkpoint. End with the limits of the account.

The JSON object gives `from` (`commit` with the full commit name, or
`folder`), `stale`, `changedOutcome`, `opened`, `closed`, `waiting` and
`cannotKnow`. Each of the first four lists contains groups with `change`
and `lines`. A change and each line give `kind`, `ref`, `then` and `now`.
An item or surprise uses its name as `ref`. Use `null` for `change` in
the group with no corresponding change. The `waiting` list holds items.

<a id="explore-output"></a>

### `forma explore`

`forma explore --json` prints the [Explorer graph](account.md#explorer-graph)
as one object and exits. It includes the shared [formal reading](checks.md#reading)
alongside the two design modes. Without `--json`, refuse the request and
give the required command form.

<a id="explorer"></a>

## The Explorer

Explorer presents one project on one page from the
[Explorer graph](account.md#explorer-graph), [served or exported](project.md#explore).
The page reads no project files and runs no model. Derive every link,
count and summary from the graph. The page adds no
[judgement](SPEC.md#responsibility) about standing, causes, dependencies
or the sufficiency of evidence.

### Navigation and readings

Show the project name, available readings, computation time and the
Forma build that produced the reading. Give the design engine versions
in **Brief**. Each examination records which tool ran and its version.

All views use the same generation. A served page offers `new reading`
in the computed cell when a later generation is ready. Keep the current
reading until the reader requests the new one. An offline export includes
both design modes, the examination histories, all supplied native files,
reports and the Check details in the reading. A closed fold or a filter
does not remove data from the export.

| View | When to offer it |
| --- | --- |
| **Examinations** | Always. Count named examinations only. |
| **Subjects** | Always. Count distinct typed IDs in current revisions. |
| **Compare** | At least two questions across all saved revisions, counting the same question in two revisions twice, or a comparison address is open. |
| **Brief** | The reading has brief documents. |
| **Intent Checks** | Intent is available or unavailable, a saved link exists, or a Check address is open. Show the available Check count or the Intent status. |

With no explicit destination, open **Brief** if there are brief documents
and no saved examinations. Otherwise open **Examinations**. With no
examinations, say so and give `forma init NAME "Design concern"`. A
project with no brief can still show examinations, subjects and Checks.

The examination, subject and Check indexes select the first item by
default. Offer a case-insensitive text filter when an index has more
than one item. Examination search includes the name, concern, subject
IDs and meanings, bound terms, filenames, question IDs and wording,
tools, operations, targets and linked Check IDs of the current revision.
Filtering the index leaves the selected reading open.
An explicit selection identifies its destination in the page address.
Restore it on reload. If a named resource is missing, identify the missing
selection. Never silently substitute a different examination, revision,
question, subject, Check or passage.

### Examinations

Open the selected examination at its current revision unless the address
names another revision. Show the name, revision number, design concern
and save time. Offer the current revision first, then earlier revisions
in descending order. Use the selected revision's own declarations,
transitions, questions, files and answers. Show any design references
needing review. Show shared subjects and live Intent links, including
review warnings, only on the current revision.

**Findings** lists every question in author order. Each entry links to
the question and gives the examination name, question ID, tool, version
when known, operation, target and finding. With no questions, say so.
Keep the concern, any declarations and any sources readable even before
the first operation. **All native files** gives the full text of every
supplied native file in this revision, including unused files.

Place the finding and its explanation directly below the question.
Give the tool, operation, target, file and any configuration alongside
**Scope**, **Assumptions** and **Limits**. Link the filename to the
[native inputs](checks.md#tools) and any source bindings for the question.
TLC uses the module and configuration, Alloy and Quint the named file,
and Spock every supplied `.spock` file in that revision.

Use the [formal reading](#formal-reading) to distinguish three cases.

| Answer | Finding |
| --- | --- |
| No matching run | `not run` |
| Matching run from an earlier Forma build | `run due again · recorded ` followed by the saved outcome and an explanation of the build change in the question |
| Current answer | The native outcome, including `inconclusive` when the operation left the question open |

Give the recorded detail, time, tool version, Forma build and run basis
for each answer. **Run from revision** links to the question as it read
when the answer was produced. If an answer comes from another revision,
identify both the selected revision and the execution revision beside
the finding, including in short lists on subjects and Checks. Give the
link beside the finding in the detailed question.

**native result** gives the saved native report. **Earlier runs** lists
previous executions in this revision with their own results and
provenance. Only the latest matching answer has a
currency judgement. A design citation or Intent link needing review leaves
the native result and its currency unchanged.

#### Native evidence

Show reported measures separately from the author's scope. Preserve
the distinctions between operations and the limits of each result.

- **TLC.** Give the reported state counts, search depth and time. Identify
  the recorded states and source locations where supplied. Show any
  return to a prior state or stuttering at the end.
- **Alloy.** Give the command, solver, scope, bitwidth, step bounds,
  signatures and fields where reported. Distinguish a default scope from
  zero, an empty relation from unreported tuples and a static instance
  from a temporal one. Give the atoms and tuples by owner and field.
  Show successive states and loop information for a temporal instance.
  A satisfying instance is a witness for `run` and a counterexample for
  `check`.
- **Spock search.** Give the reported state counts, depth, time and
  unchecked subjects. Keep the search trace and each named witness
  separate, with its kind, any qualification and any return step or
  stuttering. A branching prefix alone cannot establish a violation.
- **Spock proof.** Give the supplied totals for **Obligations**, **Proved**,
  **Failed** and **Unknown**. List unchecked requirements and the reported
  failed and unknown obligations. For each give its label, kind, reason,
  target, action and before and after states where supplied. A failed
  induction step alone establishes no path from an initial state. Give
  any reported depth of unreachability or number of steps to reach the
  state. Show a reachability witness only when supplied.
- **Quint.** Identify a sampled trace. Give the sample and step limits
  and distinguish the requested simulation seed from the trace seed.
  Preserve the exact digits of large integers. A clean simulation remains
  `inconclusive`.

Open a recorded path at its last state. For a path with several states
allow stepping, playback, pause, return to the start and direct selection
of a step. Keep both ends accessible on long paths. Show the initial
values and, for subsequent steps, the values before and after the move.
Distinguish absent values from recorded ones. Give no playback controls
for a single state or a static instance.

### Subjects and transitions

**Subjects** groups current declarations by [exact typed ID](checks.md#subjects).
Group subjects by kind, in the order claims, premises, entities, states,
actions and models. Within each group, order subjects by decreasing
number of declaring examinations, retaining ID order for ties. Offer a
filter by kind when several kinds occur. When several examinations
declare subjects, allow selection by examination. Offer **Shared subjects**
when at least one ID occurs in two or more examinations. Combine the
filters with the text search. They narrow the index alone.

For a claim, list the distinct outcomes of current answers to its bound
questions. Mark questions with no matching run or a run due again.
Identify a claim with no bound questions and any gap where only some
definitions have a bound question. Keep prior runs out of this summary.
Show **Compare findings** when the current outcomes include both a
counterexample and either a proof or a search without a counterexample,
or include both a witness and a search without a witness. This is a
navigation cue. Each operation retains its own target and scope.

Show a common meaning once or flag differing wording and give
each examination's meaning. **Depends on** and **Used by** link to direct
neighbours only. List distinct bound questions by examination and ID.
Keep declarations with no bound question in the index. Questions with
no binding remain available in **Examinations**. A dependency or a
shared file, term or ID transfers no result.

For each declaring examination, link to its local definition and show its
concern, revision, dependencies, citations, relevant transitions and
bindings. Give each bound question's wording, operation, scope and finding.
Inside an examination, resolve the definition and its dependencies within
the selected revision.

**Source bindings.** Identify the file, the literal term and the matching
line numbers, counted from one. Highlight case-sensitive matches and show
their context. Allow navigation between matching lines and between excerpts
of a long line, with access to the full source. **Bound to** links only to
the questions the binding names, in that revision. Say when a binding
identifies source alone. A match locates text. Its interpretation remains
the author's.

**Design citations.** Give the cited path, **Hash at save** and review
reasons for a changed or unreadable page. When available, link to the
cited brief document or show the **Current design page** and link its
entries to the first passages they cite. The page available now can differ
from the page at the time of saving. From a document or entry, link back
to current subject declarations citing its page, marking citations that
need review. A citation gives no standing to an entry.

**Declared transitions** gives a diagram and a list of the selected
revision's moves. Keep parallel moves, reverse moves and self-loops
distinct. Give each state, action, successor and any `when` condition.
Selecting a state or action highlights and lists the moves involving it.
Link to the local definitions. If the diagram cannot be drawn, retain
the list. A declaration implies no initial state, order of execution,
reachability or completeness.

### Compare

A comparison presents two native questions independently. They can belong
to different examinations or to different revisions of one examination.
Neither a common subject nor a recorded answer is required.

- **All questions** offers each examination's current questions, then
  those of its earlier revisions, newest revision first. Include questions
  since removed or renamed. Preserve question order within each revision.
- **Compare this question** places the selected question on the left.
  Prefer the most recent other revision of the same examination containing
  that exact question ID on the right. A rename establishes no match.
- **Compare bound questions** is available for a subject with at least
  two bound questions. Offer only questions explicitly bound to that
  subject in current revisions. **All questions** removes the restriction.

If neither side has a selection, choose the left question from the
whole list. When one side has a selection, exclude that question from
the default choices for the other side. Prefer questions in other
examinations if available, then questions in current revisions, then
any remaining questions. Within each candidate list, use the first
question with more than one recorded step, or the first question if
none has several steps.

Each explicit selection records the examination name, revision and
question ID as `<name>/<revision>/<id>`. Keep both selections on reload.
A later save must not silently advance an explicit selection. Report a
missing selection or too few questions. Offer **Choose again** when at
least two questions remain, otherwise link to **Examinations**. Use
the latest matching answer up to each chosen revision. A comparison
has no selector for individual runs.

Give each side's concern, operation, target, input names, finding,
scope, assumptions and limits. Link to the selected question and, for
an answer, its originating revision. Show applicable Intent link statuses
and review reasons for current revisions only. **Source bindings** aligns
the two sets of bound subjects by exact ID. Give each side's own meaning,
source, bindings and design review warnings from that revision. Identify
a missing binding and say when the questions have no bound subject in
common.

**Recorded states** gives each side its own history. Allow independent
selection of path, step and value. Offer a path selector for multiple
paths and direct access to both ends of each path. Keep each history's
revision and any different execution revision beside the steps. Say
when the two readings show the same execution. Two answers share a run
if the examination, question ID and originating revision match. These
readings both use the latest run of that question in that revision.

Start at the last state with **All values**. Keep a selected value
visible as `absent` if a step omits it. Identify any loop, stutter or
qualification. Show `No recorded states.` where there is no path or
the operation is a proof.
The question itself gives the proof obligations. Equal names and step
numbers do not establish that two events or values have the same meaning.

Link each history to the selected question in its revision. Following
that link and going back restores focus to the link and restores each
side's path, step and selected value. Keep these positions in memory
for that visit within the current reading. A reload keeps the addressed
questions and starts both histories afresh.

### Intent Checks

Index each available [Check](checks.md#intent) by its full ID, including
Checks without links. Include IDs known only from saved links. Distinguish
an absent Intent project, unavailable Intent and a missing Check. Give the
problem when supplied. For an available Check, give its claim, source
record and section, file and line, title and summary, conditions for
holding and failing, evidence and limits where present. Include declared
and effective methods, active tests and the Check hash.

Make every link readable from both ends. Give **Claim at link**, **Reason**,
any **Relies on** IDs and **Linked at** with a link to the saved revision.
Use `Link current`, `Link needs review`, `Check missing` or
`Intent unavailable` and show the review reasons. Preserve each link's
own claim and reason even when the live Check cannot be read. **Linked
examinations** also links to the current examinations and their questions,
with the operation, finding and scope of each. No native answer applies
the Check, opens a design surprise or records a developer decision.

### Brief

**Brief** presents the developer's documents alongside the
[restatement](SPEC.md#the-restatement), model evidence and decisions.
A *scenario* here is a design journey. A *check* is a design question
with its evidence. The **Examination** list at the end of the brief
summarises the design models and rulings. The separate **Examinations**
view lists the project's named examinations.

#### Title and standing

Start with the project name, numbered general notes, links to each
document and list, and the title block. Give each general note once.

- Give the number of claims established out of the total, adding
  `within bounds` when any are established. With no claims give
  `No claim yet.`
- Group claims that wait on the same things. Give each group's count and
  what it waits on.
- Give the count of accepted claims when any are accepted.
- Give the count of design revisions when there are any, including how
  many mechanisms their repairs added that the document does not state.
- Give the count of assumptions taken on, marked `unchecked`.
- Identify the decision makers, marked `declared`.

Give the title block a cell for each of the project, standing, computation
time, build, sheets and any design revisions. The build gives Forma's
version and source and each engine's version. The sheets cell counts
documents, parts, spans, actions, lifecycles and scenarios.

The standing cell switches the entire design reading between
[the two modes](account.md#explorer-graph). Default to `as recorded`,
which uses the recorded versions with the project's files and pins.
Use `here` for this machine's versions, as in `forma account` and
`forma box`. In an export, `here` refers to the exporting machine at
computation time. Retain the selection when navigating between views.
Show the switch only in **Brief**. When a keyboard user changes the
standing, keep focus on the chosen option as the new reading replaces
the previous one. Both modes share the same formal reading, including
the currency of native answers.

When the claim standings or causes differ, show the difference in a
cell. In `as recorded`, give the cause that accounts for the most lines
in `here` when there is one.

#### Documents and notes

Show the brief's documents as written, each under a title with its
number and path. Omit supplied sources and front matter. Begin with
the first document by path named `overview`, `readme` or `index`,
ignoring case and the `.md` suffix. If none matches, use the first by
path. Follow with the other documents it links to, in link order, then
the remaining documents in path order. Show each once. A link between
documents moves to the named passage or, failing that, the destination
document's first passage.

Place notes beside each passage. An entry or boundary row first appears
beside the first passage it cites in reading order. A ruling first appears
beside the earliest passage cited by an entry or boundary row served by
one of its surprises' questions. Use the following note order.

| Note | Content |
| --- | --- |
| `found` | Each *real finding* first met here. Give its revision mark, the entry concerned and each mechanism its repair added. Use `the document states it`, `not in the document, accepted` or `not in the document` according to the brief decision. |
| `corrected` | Each ruling of *property wrong* or *abstraction too coarse* first met here |
| `left open` | Each choice first met here, with the pick in force and the selected alternative's expected end, or `unsettled` |
| `left out` | Each omission of this passage, with the reason and, unless confirmed, its confirmation status |
| `must hold` | Each claim first met here with its standing mark |
| `assumes` | Each premise page first met here. Mark it `not taken on` while no carry is in force. |
| `restated` | Counts of the actions, lifecycles, scenarios, and actors and records first met here. Give the count with `Origin` set to `added` as `beyond the text`. If all were met earlier, give the count restated above. Open the passage's restatement. |
| `also above` | Counts of claims, assumptions and open questions citing the passage but first met earlier. Open their names. |

List a ruling of *model wrong* only under **Examination** in the lists
and omit it from the passage notes.

#### Design revisions

Each ruling of *real finding* marks a revision of the design. These
numbers are independent of examination revision numbers. Number the
rulings from 1 in order of first appearance by passage, then by time.
Place rulings without a passage last. Mark each revision with a triangle
containing its number wherever the ruling is named. In the title block,
list each revision with its date and a link to its passage when present.

#### Opening a name

A name opens its subject in place. From a passage's notes or a list at
the end, open one subject at a time under that passage or list. Within an
open subject, open a further name under the line that names it. Give each
open subject its kind, name, links to the passages it cites and its own
close control.

Use a dashed line on the left for a claim with standing `not established`.
Use a solid line for other open subjects, red for a design revision.

**Passage restatement.** Give each action that cites the passage by its
sentence. Draw each lifecycle with its table behind a fold. List the
scenarios that should happen and those that must not, with the mark of
any revision on each. Include the actors and records. Use grey for an
entry first met earlier. Mark each entry whose `Origin` is `added` as
`beyond the text`.

**Claim.** Give the sentence, kind and stake. Use one standing line.
Show `Established on <models>, within bounds`, `Accepted, unexamined`
or `Not established · waits on` followed by the distinct requirements
of the failing conditions. When there is an acceptance, give its words,
maker and time.

For each covering model give the bounds as its rows state them, or
`phases only`. If the engine cannot express the claim, give
`cannot express` with the encoding's reason and end that model's entry.
Otherwise do the following.

1. Give `seven conditions hold` when all hold. Otherwise show what is
   in place, what is missing and any waits that differ from the claim's
   standing line. Group failures with the same waits or reason.
2. Give the encoding behind a fold and list the model's checks.
3. Give the premises on that model behind a fold. Mark each premise
   `not taken on` while it is not carried.

Follow the models with the rulings and decisions on the claim.

**Scenario.** Say whether it should happen or must not. Give the steps,
mark the refused step and show the expected end. Label the lifecycle
tool's walk `lifecycle, phases only, no standing`. Draw each lifecycle
it moves with the path highlighted. Give the checks on each model,
then the rulings and decisions on the scenario.

**Action.** Give the sentence, actor, guard and cases, then the operator
and checks on each model. Identify each fault naming the action by its
mechanism and claim. Give the scenarios that use the action and the
decisions on it.

**Lifecycle.** Draw the lifecycle with its table behind a fold. Give
each model's phase expression, the scenarios that walk the lifecycle and
the decisions on it.

**Open question.** Give the question, its two alternatives as scenarios,
the recommendation and the decisions. Mark the chosen alternative when
a pick is in force.

**Assumption.** Give the statement, class and reason it is not examined.
Use `falsified by` for the falsifier and `answered by` for the provider.
Under `taken on` give who carried it and when, with the carry's words
if they differ from its falsifier and earlier decisions behind a fold.
Otherwise say `not taken on`. List the claims that rest on it.

**Actor or record.** Give the names, kind, side, seam and isolation.
For each model that includes misbehaviours of this row, give their
checks. Show the decisions on the row.

**Ruling.** Give any revision mark, the verdict, its level and what it
means. Give the expected and actual outcomes for each surprise. Show
the ruling's words directly for a real finding and behind a fold for any
other verdict. Give the repair target and each mechanism added with its
brief status and the words of any acceptance. Put the original showing
behind a fold.

**Model.** Give the parts, name and engine. Give the bounds with their
meanings or `phases only; guards unevaluated`. Include each world row's
misbehaviours, counts of checks by outcome, each failed journey rule
with what it waits for and the revisions that changed the model.

#### Design checks

Show the mark and question kind. Give the `Mechanism` for a fault and
the `Meaning` for a witness or misbehaviour. Include the outcome, engine
measures, kind of search, time of the run and flags. Put a retained
trace behind a `path` fold as its rendered lines.

| Evidence | Outcome to show |
| --- | --- |
| None | `not run` |
| Unanswered | `did not finish` with the reason |
| A fault found as expected | `caught` |
| Other result | The actual outcome, with the expected outcome when they differ |

List questions asked now first. Where their evidence is not current,
give the [currency reasons](SPEC.md#tracking). List a question no longer
asked that has run under `earlier model`. Use `·` for it and never `✓`.

#### Lists after the documents

Show these four lists in order, with one entry per subject in each list.

1. **Claims** groups claims by part or span. Give each claim's standing
   mark, `established on <models>`, `accepted, unexamined` or what it waits
   on, and the passage where it first appears. When a part or span has
   several claims with the same standing line for all of them, give
   that line once on the group row.
2. **Assumptions** lists every carried or counted premise. Give its statement,
   who answers for it and how many claims rest on it, most first. Mark
   the premises that are not carried as `not taken on`. Group bound
   premises by model under a row giving the bounds and how many of those
   premises are taken on.
3. **Examination** gives each design model, its engine and parts and the
   number of claims established on it. List each ruling other than a real
   finding by what it corrected. Count decisions by declared maker,
   most first.
4. **Limits** always gives the [limits of the account](account.md#cannot-know).

#### Words

Use the following labels for the entries, conditions, questions and
decisions of the design argument.

| Entry kind | Label |
| --- | --- |
| `claims` | `claim` |
| `premises` | `assumption` |
| `journeys` | `scenario` |
| `actions` | `action` |
| `lifecycles` | `lifecycle` |
| `choices` | `open question` |
| `omissions` | `left out` |
| `boundary` | `actor or record` |

| Condition | Label |
| --- | --- |
| `confirmed` | `confirmation` |
| `examined` | `check` |
| `controlled` | `planted defect caught` |
| `witnessed` | `cases reachable` |
| `conforming` | `model passes its scenarios` |
| `carried` | `assumptions taken on` |
| `no open surprise` | `no open surprise` |

List each subject's checks in the question order below.

| Question kind | Label |
| --- | --- |
| `base` | `check` |
| `fault` | `planted defect` |
| `witness` | `reachable case` |
| `path` | `scenario runs` |
| `refusal` | `step refused` |
| `start` | `start reachable` |
| `lifecycle-path` | `lifecycle walk` |
| `enabled` | `can happen` |
| `misbehaviour` | `world can do this` |
| `phases` | `phases fit the model` |
| `facts` | `facts admit an instance` |
| `weaker` | `weaker form` |
| `reduction` | `smaller rerun` |

After `waits on`, use the label for the item kind. For `a run`, give the
reasons why any existing evidence is no longer current. For
`an unfinished check`, give the reason in the evidence.

| Item kind | Label |
| --- | --- |
| `run` | `a run` |
| `unanswered` | `an unfinished check` |
| `slot` | `an unwritten piece of the model` |
| `confirm` | `the developer's confirmation` |
| `carry` | `an assumption not taken on` |
| `pick` | `an unsettled question` |
| `rule` | `an unruled surprise` |
| `explain` | `an unexplained surprise` |
| `repair` | `an unmade repair` |
| `express` | `an engine that can express it` |
| `cover` | `a model that covers it` |
| `model` | `a model answer` |
| `journey` | `a confirmed scenario for a part` |
| `brief` | `a mechanism unplaced against the document` |
| `span` | `two parts examined together` |
| `restate` | `a restatement` |
| `findings` | `a lifecycle finding` |
| `passage` | `an unrestated section` |
| `change` | `a file that counts for nothing` |
| `intake` | `the intake` |
| `allow` | `an allowance` |

| Decision kind | Label |
| --- | --- |
| `confirm` | `confirmed` |
| `decline` | `declined` |
| `pick` | `picked` |
| `rule` | `ruled` |
| `carry` | `taken on` |
| `accept` | `accepted without examination` |
| `brief` | `placed against the document` |
| `allow` | `allowed` |
| `intake` | `intake` |
| `redirect` | `redirected` |

For decisions other than those in force, use these state labels.

| State | Label |
| --- | --- |
| `lapsed` | `lapsed` |
| `superseded` | `replaced` |
| `revoked` | `revoked` |

| Verdict | Meaning | Ruling kind |
| --- | --- | --- |
| `real finding` | `design at fault` | `fault in the design` |
| `model wrong` | `model at fault` | `model corrected` |
| `property wrong` | `claim misstated` | `claim corrected` |
| `abstraction too coarse` | `restatement too coarse` | `restatement corrected` |

| Journey rule | Label |
| --- | --- |
| `journeys` | `a confirmed scenario does not run as written` |
| `progress` | `a part has no scenario that happens` |
| `enabled` | `an action or misbehaviour never happens` |
| `misbehaviours` | `a misbehaviour not produced` |
| `phases` | `phases-fit check` |
| `facts` | `facts admit no instance` |
| `explored` | `an unreached phase, action or cell` |
| `rows` | `tables do not match the restatement` |

| Engine | Label |
| --- | --- |
| `tlc` | `TLC · every order of events, within bounds` |
| `alloy` | `Alloy · every instance, within bounds` |
| `lifecycle` | `lifecycle engine · phases only` |

#### Marks

Give standing by mark and word. Colour alone must never convey standing.
Use `✓` only for a check. Name each condition in place and say when an
assumption is taken on. Never put a tick beside a claim, condition or
assumption.

| Mark | Meaning |
| --- | --- |
| `●` | Established |
| `◐` | Accepted |
| `○` | Not established or not yet in place. For a check, no run or an unanswered question. |
| Numbered triangle | Design revision |
| `✓` | A check with the expected outcome |
| `✗` | A check with an unexpected outcome |
| `·` | A check on an earlier model |
| `×` | The engine cannot express the claim |

#### Lifecycle drawing

Arrange the phases in columns by distance in moves from the initial
phase. Mark the initial and end phases. For each pair of distinct phases
joined by a move in a given direction, draw one arrow labelled with the
actions that make that move. Under each phase, list actions that leave
it unchanged as `stays` and cells still posing a choice as `left open`.

Highlight a scenario's moves in red, number them by step and highlight
the phases reached. Draw the step the scenario requires to be refused
with a dashed line and label the refusal. Offer `previous`, `next`,
`play`, `pause` and `back to the start`. Highlight the moves up to the
selected step. Draw from the lifecycle as read and the walk supplied by
the lifecycle tool. The page executes no project machine.

#### Appearance

Present the brief on a white drawing sheet. Set the developer's documents
and their words quoted in decisions in black proportional sans serif.
Set Forma's text in a fixed-width face. Use blue for notes, names, marks,
lines and pictures. Reserve red for a revision, a missing assumption
that should be taken on and a scenario's highlighted walk.

Use line weight to show structure. Give the sheet a border and rule the
title block into its corner. Extend a rule from each document title.
Separate the document and its notes with a margin rule ticked at the
start of each passage. Mark the left edge of each open subject, use
hairlines within it and rule the lists as schedules. Use no pattern,
texture or ornament. The page loads no external font, image or script.

### Help and keyboard use

Keep the brief to names, facts and short labels. Explain its marks,
lines, vocabulary and how to read it in a single help dialog. Open it
with the `?` button or the `?` key.

Make names, selectors, the standing switch, help button, folds and playback
controls operable by keyboard. Show keyboard focus. `Escape` closes the
help dialog first, otherwise the subject opened last. Page shortcuts
leave input fields and selectors to handle their own keys. A local link
to a section moves to its target without changing the address. Links
that select a reading update the address. Respect the reader's reduced
motion preference.
