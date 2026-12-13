# Decisions

Each decision in the [design argument](SPEC.md#the-record) records who
made it, what Forma showed and what the developer chose. Its **pin** is
the SHA-256 digest of the content specified for its [kind](decisions.md#kinds).

[`forma show`](decisions.md#forma-show) displays the proposed subject and
the available options. [`forma decide`](decisions.md#forma-decide) records
the decision. [Presentation](presentation.md) defines the showing and
the output of both commands.

Forma keeps each decision in a separate file. At every read it determines
[which decisions apply](decisions.md#in-force) and
[which repairs remain](decisions.md#expects).
A native answer from [`forma examine`](SPEC.md#examinations) neither opens
a design surprise nor records a decision.

<a id="who-decides"></a>

## Who decides

The [developer](SPEC.md#the-developer) answers for the project's owner.
A person or an agent may hold that role. Only the developer may confirm,
decline, pick, rule, carry, accept, allow or redirect. The developer makes
decisions through [`forma decide`](decisions.md#forma-decide) from any
shell. An agent's answer cannot contain a decision.

Every decision records the name the developer gives in `By`. An agent
acting as developer must declare its session with every decision. A
session declaration gives `Provider`, `Model` and `Session` together.
Forma requires all three if either standard input or standard output is
not a terminal. At a terminal it permits omission of all three. Forma
records the declarations as supplied. It cannot verify the identity,
session or authority of the person or agent making the decision.

### Separation of sessions

No session may both submit answers and make decisions. The
[session rules](door.md#sessions) compare all three fields for equality.

- `forma decide` refuses a session named in `session` or `authors` on any
  valid receipt line in the project. It also refuses any session that
  submitted an answer on this machine, including a refused answer.
- Every [decision file](decisions.md#decision-file) that declares a session
  bars that session from submitting answers. If the two records meet,
  the decision stands. A file counts for nothing if its current receipt
  entry names the deciding session in `session`. An earlier author in
  `authors` alone does not invalidate another session's current answer.
- Across clones the rule applies once the records meet. A session known
  only through refused answers is known only on the machine that refused
  them.

Forma never gives the decision file to an agent. A [packet](door.md#gives)
may include its contents, with every row and section except `Provider`,
`Model`, `Session` and `By`.

<a id="decision-file"></a>

## The decision file

Forma writes one UTF-8 Markdown file per decision. Use line feeds,
including a final line feed. A decision cannot contain a null character.
Forma creates the [folder](decisions.md#filing) on the first
write. Forma never edits, moves or removes a decision file. After
[removal](design.md#removal) of a thing, part or span, its folder remains
to hold only `decisions/`. Removing and restoring the subject cannot erase
its decisions.

### Name and time

The file name is `<YYYYMMDDTHHMMSSZ>-<kind>-<hex>.md`. The timestamp is
`At` in UTC to the second, `<kind>` is `Kind` and `<hex>` is the first
twelve lowercase hexadecimal digits of the SHA-256 of the entire file's
bytes. The **decision name** is the file name without `.md`.

`At` records UTC to the millisecond as `YYYY-MM-DDTHH:MM:SS.sssZ`.
Refuse the decision if any tracked time is more than one minute ahead
of the machine's [clock](door.md#clock). Use the clock if it is later
than every tracked time in the project. Otherwise use one millisecond
after the latest tracked time. All decisions in one command share that
time.

Order decisions by `At`, breaking ties by full decision name. The last
decision in this order is the developer's latest decision. Its commit
is the default starting point for the [diff](SPEC.md#tracking). Use UTF-8
byte order for names and sorted pin lines.

### Form

```markdown
# <kind> <on>

| Field | Value |
| --- | --- |
| Kind | <kind> |
| On | <what it is on> |
| Pin | <64 lowercase hexadecimal digits> |
| <each row its kind takes, §kinds> | <value> |
| Provider | <provider, or -> |
| Model | <model name, or -> |
| Session | <session, or -> |
| By | <name> |
| At | <time> |

## Words

## Surprises

## Shown

## Journey

## Kept
```

The first line must agree with `Kind` and `On`. The field table contains
exactly the rows shown, with the [kind's rows](decisions.md#kinds) between
`Pin` and `Provider`, in the prescribed order. The [table rules](forms.md#page-rules)
apply. Cells hold trimmed text on one line. Write a literal `|` as `\|`.
Use `-` for an inapplicable value, including all three session fields
when the session is omitted. `By` must give a name and cannot be `-`.

Include only the sections required for the kind, in the order shown.
Every decision has `## Shown`. Each of `## Words` and `## Shown`, when
present, contains one fenced block with the info string `text`. Use a run
of backticks one longer than the longest run in the content, with a minimum
of three. Write the exact content followed by one line feed, even when the
content already ends in a line feed.

Forma reads every decision folder. A file that fails the form or whose
name does not match its contents counts for nothing. Forma reports it as
[`change:<path>`](door.md#change). The same applies to a folder inside
`decisions/`. A valid file can still have [no current effect](decisions.md#in-force).

<a id="kinds"></a>

## The kinds

The table gives the subject, additional rows in file order, required words
and pin for each kind. “None” under `## Words` means the section must be
absent. The [units and pins](design.md#units-and-pins) of the restatement
determine the pins of units, choices, claims and premise pages.

| Kind | On | Its rows | `## Words` | Pin |
| --- | --- | --- | --- | --- |
| `intake` | `intake` | `Situation`, then the [allowance and settings](decisions.md#intake) | What is out of scope and why | Showing hash |
| `allow` | `allow` | [Allowance](decisions.md#intake), then any settings supplied | None | Showing hash |
| `confirm` | One [unit](decisions.md#confirm) | None | None | Unit pin |
| `decline` | One [unit](decisions.md#confirm) | None | Reason | Unit pin |
| `pick` | `<part>/choices/<choice>` | `Choice` of `a` or `b` | None | Choice pin |
| `rule` | [Waiting decisions](decisions.md#rulings) in name order, separated by `, ` | `Verdict`, `Level`, `Target`, `Target pin`, `Basis` | Direction for the repairs | Showing hash |
| `carry` | One [premise](decisions.md#carry) | `Choice` of `carry` or `withdraw`, then `Basis` | Falsifier for `carry`. None for `withdraw`. | Premise pin |
| `accept` | `<part or span>/claims/<claim>` | `Choice` of `accept` or `withdraw` | Reason for accepting the risk without examination. None for `withdraw`. | Claim pin |
| `redirect` | An existing claim, `<part or span>/claims/<claim>`, or a new journey, `<part or span>/journeys/<key>` | None | New claim sentence or complete journey page | [Unit pin after the change](decisions.md#redirect) |
| `brief` | `<ruling>/<model>` for a completed repair of a real finding on a model | `Choice` of `stated` or `accepted` | Passage addresses for `stated`. Reason for accepting the difference for `accepted`. | [Brief decision pin](decisions.md#rulings) |

The **showing hash** is the SHA-256 of the UTF-8 content inside the
`## Shown` fence, including the final line feed. An `intake`, `allow` or
`rule` file with any other `Pin` fails the [decision form](decisions.md#decision-file),
even if its file name matches its bytes.

A [ruling](decisions.md#rulings) also contains `## Surprises`. Only a
`model wrong` ruling contains [`## Kept`](decisions.md#kept-journeys).
Only the confirmation of an [offered journey](decisions.md#confirm)
contains `## Journey`.

<a id="filing"></a>

## Where each decision is filed

File the decision in the subject's `decisions/` folder. If the subject has
no folder of its own, use its part or span. If neither applies, use the
project.

| Folder | Subjects |
| --- | --- |
| `design/parts/<part>/<kind>/<key>/decisions/` | A page under `lifecycles`, `journeys`, `claims`, `premises` or `choices` |
| `design/spans/<span>/<kind>/<key>/decisions/` | A page under `journeys` or `claims` |
| `design/parts/<part>/decisions/` | The part's stated entries as a unit, an individual action, boundary row, surface row or omission, a store premise, a strike or a journey Forma adds to the part |
| `design/spans/<span>/decisions/` | The span's stated entries as a unit or a journey Forma adds to the span |
| `design/decisions/` | The part list, intake, allowances and `span:` carries on pairs of parts |

File a `bound:` decision with the claim. File a redirect that adds a
journey with its new page. [Journeys Forma adds](design.md#code-journeys)
have no page. Their decisions belong to the part or span that holds the
picked, offered or kept journey.

File a [ruling](decisions.md#rulings) once, with no copy or link elsewhere.
Use the subject of the first surprise in surprise name order across the
whole ruling. Its [question](evidence.md#questions) determines the subject.

| Question | File the ruling with |
| --- | --- |
| A claim's or journey's question | That claim or journey, using the rules above |
| An action's enabled question | The action's part |
| A world row's misbehaviour or enabled question | The row's part |
| A phases or facts question | The project |

File a [`brief` decision](decisions.md#rulings) in the same folder as its ruling.

<a id="intake"></a>

## The intake and allowances

The developer makes the intake once, before any other decision.
`## Words` records what falls outside the scope and why. `Situation`
must be one of the following values.

- `document a known system`
- `showcase a fixed bug`
- `localize a live bug`
- `understand an unfamiliar system`
- `change against a new requirement`
- `design new`

The intake gives the initial allowance. Each `allow` decision adds to it.
The allowance is zero before intake. Afterwards, add the values from the
intake in force and every allowance, row by row. The seven rows must occur
in this order. Each takes a non-negative whole number, written in decimal
digits. Forma writes `0` for an omitted value.

| Row | Limit |
| --- | --- |
| `Answers` | Agent answers |
| `Runs` | Design runs |
| `TLC seconds` | Time per TLC run |
| `TLC megabytes` | Memory per TLC run |
| `Alloy seconds` | Time per Alloy run |
| `Alloy megabytes` | Memory per Alloy run |
| `Lifecycle seconds` | Time per lifecycle run. The lifecycle engine uses Forma's memory and has no separate memory allowance. |

Each machine [counts its own expenditure](door.md#spent). When the
allowance runs out, the affected items [wait for the developer](account.md#waits).

Two settings follow the allowance rows. `Cadence` takes `span`, `question`
or `session` and defaults to `span`. `Inbox cap` takes a non-negative whole
number and defaults to `7`. The intake records both. An allowance may set
either or both, in that order. For each setting use the latest intake or
allowance that gives it. The settings affect only [how the reading groups
and displays waiting items](account.md#waits).

<a id="confirm"></a>

## Confirm and decline

A confirmation or decline applies to one [unit](design.md#units) of the
[restatement](SPEC.md#the-restatement). Forma shows the entries in that
unit with the brief passages they cite. It shows each lifecycle as one
table and a diagram.

- The part list is one unit, `parts`. The developer must confirm it before
  confirming any other unit.
- `<part or span>/stated` groups a part's stated actions, boundary rows,
  surface rows, claims and premises, or a span's stated claims. Omit
  an empty unit. Each added entry of these kinds is a separate unit
  with the entry's name.
- Each lifecycle, journey and omission is a unit with the entry's name.
  This includes written journeys and the [journeys Forma adds](design.md#code-journeys).

Choices have no unit. The developer [picks](decisions.md#pick) an
alternative for each choice.

A [lifecycle finding](lifecycle-tool.md#findings) blocks confirmation of
each unit it bears on. A `posed-cell` finding bears on no unit. A developer
may decline a unit despite a finding or before the part list is confirmed.
The decline must give a reason, which directs the [repair](decisions.md#expects).

The [freeze](models.md#freeze) takes precedence. While a surprise is open
on a lifecycle model, Forma refuses both confirmation and decline of any
lifecycle of that part. It also refuses a pick for any choice whose cells
those lifecycles pose, including cells already filled by a pick.

### Offered journeys

For each confirmed lifecycle it can check, the lifecycle tool offers a
[shortest journey](lifecycle-tool.md#shortest) to each reachable phase
except the initial phase. An offer has polarity `should happen`. Omit
the offer if a confirmed journey other than an offered one already
reaches the phase, wherever that journey is filed. Forma judges an
[offered journey](design.md#code-journeys) like any other journey.

`On` is `<part>/journeys/<key>`. The key, `reach-<lifecycle>--<phase>`,
is independent of other confirmations. Both confirmation and decline
record the journey's pin. A confirmation also records `## Journey`, with
the heading `### <part>/journeys/<key>` followed by the [tables of a
journey page](forms.md#journeys).

If the part still exists and the latest decision naming the offer in
`On` is a confirmation, Forma reads the journey from that decision even
if it [has lapsed](decisions.md#in-force). A lifecycle edit can therefore
leave a conflict with the saved journey. A later decline releases the
key for a fresh offer under the current lifecycles.

<a id="pick"></a>

## Pick

The developer picks `a` or `b` for one [choice](forms.md#choices).
Forma shows the question, its cited passages, the two alternatives as
journeys, the lifecycle cells each fills and the agent's recommendation.
It never preselects a recommendation.

For each alternative, Forma shows every [journey the pick would add](design.md#code-journeys)
as a separate block under its name.

- `<choice>-<pick>` is the selected journey as written.
- `<choice>-not-<other>` is the other journey with `Polarity` set to
  `must not`, `Expected end` set to `-` and `Refused step` set to the
  one step where the alternatives differ. Add this journey only if both
  alternatives have polarity `should happen`, the same expected end,
  the same start rows in any order and the same number of steps. The
  only differences must be in `Action`, `Case` or both at that step.

Both journeys belong to the choice's part, cite the choice's passages
and omit `Origin`. A pick in force confirms the journeys it adds and
[fills the cells](lifecycle-tool.md#as-read) that the choice poses.
It carries `choice:<part>/<choice>` for every claim that rests on that
premise, unless a [real finding revokes that carry](decisions.md#in-force).

Test each alternative against the [lifecycle findings](lifecycle-tool.md#findings)
before and after applying the proposed pick. Refuse the alternative if it
introduces a blocking finding on a journey it adds or a lifecycle whose
cells it fills. Compare findings by the subject and the reported text.
A finding already present does not disqualify the alternative. Offer only
the permitted options. If neither is permitted, refuse the showing. The
[lifecycle freeze](decisions.md#confirm) also applies.

<a id="rulings"></a>

## Waiting decisions and rulings

A [design run](SPEC.md#the-ceremony) can open a [surprise](evidence.md#surprises)
when a question fails on a particular basis. Forma groups open surprises
into **waiting decisions**. The developer rules on one whole group or
combines several groups they judge to be one matter. A ruling applies
one verdict, level and direction to all the selected surprises.

### Grouping and readiness

1. Start with one group per open surprise. Join groups whenever two
   surprises meet either of these conditions.
   - Their claims' [`Rests on` fields](forms.md#claims) resolve to a
     common premise page, store premise or choice premise.
   - Their traces take misbehaviours of the same world row, identified by
     part and row. The menu items may differ. Count a step back around a
     loop. For a step that matches an action, ignore matching misbehaviours
     as the [trace rules](presentation.md#rendering) require.
2. Repeat until neither condition joins any more groups. A chain may
   contain both kinds of link.
3. Within each group, compare questions first and full basis digests
   second. Use the [surprise name](evidence.md#stems) of the first member
   as the waiting decision's name. Form that name by appending
   `.surprise-` and the first twelve hexadecimal digits of the basis
   digest to the question's name. The [account item](account.md#items)
   is `rule:<decision>`.
4. Offer a group only when every member has an accepted explanation and
   no [reduction](evidence.md#reductions) left to run. This includes any
   surprise [sent back to the agent first](evidence.md#sent-back).
   A weaker form still to run does not delay the offer.

### What the developer sees

Show the selected surprises in name order. For each, give its question,
expected outcome and actual result. [Render the traces](presentation.md#rendering)
as journeys in the developer's terms, with their bounds and kinds of
search. Highlight the steps on the lifecycles confirmed at the time of
showing. Include the original trace and the retained reductions, shortest
first. Count only the steps between consecutive recorded states. A
missing trace counts as zero steps. For equal lengths, show later
reductions before earlier ones and the original last.

Include the full accepted explanation, its recommended verdict and level,
the outcomes of the weaker forms and the weakest that fails. Identify
any reason for sending the surprise back first. The developer must choose
the verdict and level. Neither recommendation is preselected.

For the following questions include a [slot block](presentation.md#showings)
even if there is no trace. The block contains the current text of the
[slot](engines.md#slot-forms).

| Question | Material shown |
| --- | --- |
| `witness` | The claim's witness, including `Meaning` and `Target` |
| `misbehaviour` | The witness `Target` under the world row's names and the item's menu name |
| `path` | The journey's schedule on that model, including `End` and its `Meaning` where applicable |

Append ` (changed since the run)` to the block's first line if the file's
SHA-256 differs from the hash in the surprise's basis. If there is no file,
append ` (gone)` instead and omit the text.

After the surprises, show each verdict and its consequences. For every
surprise, show the [journey](decisions.md#kept-journeys) that `model wrong`
would keep and confirm, or the reason it would keep none.

### Ruling fields

`On` lists the distinct waiting decision names in name order, separated
by `, `. `## Words` must give the direction for the repairs. The five
additional rows occur in the following order.

| Row | Value |
| --- | --- |
| `Verdict` | `model wrong`, `property wrong`, `abstraction too coarse` or `real finding` |
| `Level` | `implementation`, `specification` or `requirement` |
| `Target` | For `real finding`, use `brief`, an existing model's key, `premise:` followed by a [carry subject](decisions.md#carry), or `choice:<part>/<choice>`. Otherwise use `-`. |
| `Target pin` | For a premise target, its pin when the ruling is made. For a choice premise, use the choice's pin. Otherwise use `-`. |
| `Basis` | A pointer to what the ruling relies on outside Forma and one line stating the premise, or `-` if there is no external basis |

A real finding at level `requirement` must target `brief`. A premise or
choice must exist for the ruling to target it. A choice takes the
`choice:` form directly. Refuse `property wrong` unless at least one
selected surprise concerns a claim.

### What the ruling records and closes

Write [one ruling file](decisions.md#filing) for the selection.
`## Surprises` contains three tables, in this order.

1. `| Surprise | Question | Basis | Parts | Expected | Found |` contains one
   row per surprise in name order. Give its name, question, full basis
   digest, parts, expected outcome and actual result from the evidence.
   Use the parts of the claim or journey, the part of the action or world
   row, or the model's parts for a phases or facts question. Separate
   parts with `, `.
2. `| Surprise | Entry | Pin |` contains one row per entry in each
   surprise's basis, in surprise order and then basis entry order. Record
   the surprise name, entry name and pin from that basis.
3. `| Surprise | Path | SHA-256 |` records each project file in each
   surprise's [basis](evidence.md#basis). Give its surprise name, path
   from the project folder and SHA-256 at the time of the run. List
   project files once per surprise, in byte order by surprise and then
   path. Omit generated files. Each row names a surprise in the first
   table and a file under `design/` or `models/`.

The file table preserves the inputs of the [model repair](models.md#model-repair)
when a later run replaces the evidence or the question ceases to exist.
Forma also reads rulings containing only the first two tables. In that
case a result can supply the paths only if its full basis digest matches
the one in the ruling.

The ruling closes exactly the surprises it records. Each releases its
[freeze](models.md#freeze). Other open surprises retain theirs. After
writing the ruling, Forma [removes the surprise files](evidence.md#at-ruling),
their reductions, weaker forms, related evidence and explanations, with
the corresponding receipt lines. The questions' own evidence remains.
Restoring a closed surprise file in a merge does not reopen the surprise.

### Effects by verdict

The [repair rules](decisions.md#expects) determine when each obligation
is met.

| Verdict and target | Effect |
| --- | --- |
| `model wrong` | Require a Repair answer for each model on which the ruled surprises ran. The answer names the mechanism it adds. Keep each eligible trace as a [journey](decisions.md#kept-journeys). |
| `property wrong` | Send the repair to the claims concerned. Restate the claims or repair their encodings on the models on which the surprises ran. |
| `abstraction too coarse` | Require a repair of the restatement over the parts recorded in `## Surprises`. [Propose the affected claims again](decisions.md#in-force). |
| `real finding` on `brief` | The developer edits the brief. [Coverage](design.md#coverage) and currency follow the edits. No agent repair is due. |
| `real finding` on a model | Require a Repair answer for that model naming the mechanism it adds. Once the repair is met, the developer must make a `brief` decision. |
| `real finding` on a premise | [Revoke the carry](decisions.md#in-force) at `Target pin`. A choice loses only the carry supplied by its pick. A fresh carry or pick is needed to carry the premise again. |

### The brief decision

A `brief` decision applies to `<ruling>/<model>`. Use the ruling's name
and the key of the model it targets. The decision becomes due only when
a real finding's [model repair is met](decisions.md#expects) and the ruling
is still in force for at least one surprise. Before that repair there is
no mechanism to name. Use the mechanisms recorded for the ruling in
`mechanisms` on the [receipt lines](door.md#receipts) that meet the repair.

The developer makes one of two choices.

- `stated` records that the brief states the mechanism. `## Words` must
  give one or more distinct [citable passage addresses](design.md#passages),
  one per line in the supplied order, with no blank lines or surrounding
  whitespace.
- `accepted` records that the developer accepts the difference between
  the brief and the repaired design. `## Words` must give the reason.

Show the ruling's name, verdict, level and target, and each surprise's
name, question, expected outcome and actual result from `## Surprises`.
Show the mechanisms and the passages currently cited by the entries
named in that section. For `stated`, include the addresses in `## Words`
and the passages they name. Use a [passage block](presentation.md#showings)
for each passage. The developer judges whether the passages describe the
mechanism.

Compute `Pin` from the following lines, joined and hashed as for a
[carry](decisions.md#carry).

1. Write `Mechanism: <the mechanism>` for each distinct mechanism in
   UTF-8 byte order.
2. For `stated` only, append `Passage: <address> <hash>` for every address
   in `## Words`, in that order. Use the [passage hash](design.md#passages).
   When checking the pin later, use `missing` for an address that no
   longer identifies a citable passage.

A `stated` decision [lapses](decisions.md#in-force) if a named passage
changes hash or ceases to be citable. An `accepted` decision pins only
the mechanisms. While no `brief` decision is in force on the repair, the
[box](account.md#box) reports the mechanism as `not in the brief`. File
the decision [with its ruling](decisions.md#filing).

<a id="kept-journeys"></a>

## Kept journeys

For each surprise in a `model wrong` ruling, Forma tests whether the
surprise's own trace can supply a must-not journey. The order in which
the developer sees reductions does not change the trace used here.

### Eligibility

The surprise must concern a `base` question for a claim that still
exists. On any design engine the result must be a violation of the
claim's property or the type invariant. Exclude liveness claims. A
violation of liveness concerns an infinite behaviour, which a refusal
at one step cannot express.

Use the transitions between consecutive recorded states. Omit the
transition back around a loop. At least one step must remain, so a
violation in the initial state alone cannot supply a journey. Each step
must identify exactly one row and that row must name an action in the
model's action table. On a [lifecycle model](models.md#lifecycle-model)
the trace must instead identify exactly one action of its part.

Apply the following tests to the lifecycles of the model's parts. If
there are none, the action steps suffice.

1. The trace must record phases for every state. Each entity present in a
   state must have exactly one phase there.
2. An entity absent from any state must have a lifecycle `entered by` an
   action. It must be absent before the step that enters it and present
   in every state from that step onwards. It must enter in the lifecycle's
   initial phase.
3. For each step, consider every lifecycle with that action as a column
   and every lifecycle the action enters. The step may move at most one
   entity per lifecycle. If it moves none in a lifecycle, the trace must
   hold exactly one entity of that lifecycle so that the step's subject
   is unambiguous.
4. For a cell with cases, when the entity was already present, exactly
   one case must take the entity from its previous phase to its resulting
   phase under the [stepping rules](lifecycle-tool.md#stepping). The
   cases identified for one step must agree across lifecycles and with
   any case recorded on the step. An action without cases need not
   satisfy its cell for the trace to qualify.
5. Where the steps act on several entities of one lifecycle, every one
   of those entities must be present in the first state.

### Journey fields

The journey belongs to the claim's part or span. It has no page.
Use the reserved key
`kept-<the first twelve hexadecimal digits of the surprise's basis digest>`
under the [generated journey rules](design.md#code-journeys). Set
`Polarity` to `must not`, `Refused step` to the last step's number,
`Expected end` to `-`, `Origin` to `added` and `Cites` to the claim's
citations.

Consider the entities the steps act on, in lifecycle entry name order.
For each lifecycle, list entities by name in the start table, giving the
phase in the first state. Include an entity in its initial phase only
if the steps act on several entities of that lifecycle. Omit an entity
absent from the first state. Its lifecycle determines when it enters.
Omit the table if it has no rows.

Number the steps from one in trace order. Use the [journey form](forms.md#journeys)
for the start and step tables.

| Field | Value |
| --- | --- |
| `Actor` | The `Names` of the action's actor |
| `Action` | The action reference from the journey's part or span |
| `Arguments` | `-` |
| `Entity` | `-` if the steps act on at most one entity in each lifecycle with this action as a column. Otherwise use the trace name of the entity the step acts on in the first applicable lifecycle. |
| `Case` | The case identified for the step, or `-` |

For `Entity`, consider lifecycles in entry name order. A lifecycle
applies if it has this action as a column or the action enters it.

### Record and confirmation

`## Kept` contains a heading `### <surprise name>` for each surprise in
name order. Under each heading write one of the following.

- For a kept journey, give a field table with `Journey` and `Pin`, in that
  order, followed by the journey page's tables. Record the journey's full
  name and its pin at the ruling.
- Otherwise give a field table with only `Not kept`. State why the
  question or result is ineligible or which trace condition failed.

Forma reads the journey only from the [ruling in force](decisions.md#in-force)
for its own surprise, while the named part or span exists. The ruling
confirms the journey only at the pin recorded in `## Kept`. A change of
pin can therefore leave the journey awaiting confirmation while the
ruling still applies. Forma judges a kept journey like any other journey.
A later ruling on the same surprise replaces the earlier ruling as its
source. If the new ruling keeps no journey, the journey disappears.
The earlier ruling retains its record.

<a id="carry"></a>

## Carry and strike

A `carry` decision applies to one premise. `Choice` is `carry` or
`withdraw`. A carry records a falsifier in `## Words` and may name a
supporting claim in `Basis`. A withdrawal takes no words. A choice
premise can be carried only by a [pick](decisions.md#pick). No run
discharges a premise.

### Subjects and pins

For each form of `On`, construct the pin as specified below. Use
[canonical references and whitespace](design.md#pins) for restatement
values. Where the pin is given as lines, join them with one line feed
between consecutive lines and none after the last. Hash the UTF-8 bytes
with SHA-256.

**Premise page.** `<part>/premises/<premise>` names a premise page.
Use the [page's pin](design.md#pins). Show the premise in the developer's
terms with the passages it cites.

**Store.** `store:<part>/<row>` names the [store premise](forms.md#store-premises)
Forma generates for the row. Show it with the row. Hash the following
lines in order.

1. `Statement: <statement>`
2. `Falsifier: <falsifier>`
3. `Provider: <provider>`

**Bounds.** `bound:<model>/<part or span>/<claim>` names a claim's
[bounds](engines.md#bounds) on a model covering all its parts. The
developer may carry these bounds before the claim has a property on
that model. The claim rests on them there only when its encoding is
a property. Hash the following lines in order.

1. `Model: <model>`
2. `Claim: <the claim's pin>`
3. `Bound: <bound> | <value> | <meaning>` for each applicable row in
   model order, or `Bound: phase level` for a lifecycle model.

Show the claim and the meaning of each applicable bound, including what
a `choose` row leaves unexplored. For a TLC liveness claim, omit the
`constraint` row from both the pin and the list of bounds. Identify the
omission in the showing.

**Strike.** `strike:<part>/<row>/<item>` states that a world row never
performs one item of its [misbehaviour menu](forms.md#menu). Hash the
single line `Strike: <item> at <the row's names>`. Use the item's path
key, such as `go-silent`, in both `On` and the pin.

Show the row, the item's menu name and the [current falsifier](forms.md#premise-says).
The default is `an observed <item> at <the row's names>`, using the menu
name, such as `go silent mid-step`. The developer may supply a different
falsifier. If the words are missing or blank, Forma records the default
in `## Words` for a carry. A revoked carry retains its falsifier. A
withdrawal restores the default.

**Span.** `span:<part>+<part>` names two distinct parts that
[share a surface](forms.md#surface), in key order. The developer carries
the premise that the parts are not examined together. Show both parts
and what they share. For each part in key order, hash the following
lines as part of one sequence.

1. `Part: <its purpose>`, using `missing <key>` if the purpose is unavailable.
2. `Surface: <direction> <name>` for every surface row of that part naming
   what the two share. Use the canonical value of `Name` and sort the
   resulting lines within that part.

### Basis and independent support

`Basis` is `-` or an existing claim named `<part or span>/claims/<claim>`.
The claim's parts must be disjoint from the premise's parts. Compare
against the part of a premise page, the row's part for a store or strike,
all the bounded claim's parts for bounds, and both parts for a span.
Apply this test to every premise in the command, including when the
developer supplies a basis on withdrawal.

Forma can record a carry before its basis claim is established. The
carry counts only while the claim is established on at least one model
without relying on that carry. The [standing calculation](account.md#standing)
starts with current, unrevoked carries that have no basis. It adds
carries supported by claims established with those already counted
until no further carry qualifies. A cycle without independent support
cannot qualify. Accepting a claim's risk supplies no support.

### Exclusions

Select strikes under the [menu rule](forms.md#menu) **before** testing
`Basis`. The latest decision at the current premise pin excludes the
item if its `Choice` is `carry` and the carry is unrevoked. A withdrawal,
revocation or absence of a matching decision restores the item. Keep
these exclusions fixed throughout the support calculation.

- TLC omits the struck row from the next-state relation. Alloy excludes
  steps matching the struck row unless an action also matches. Neither
  model asks the item's `enabled` or `misbehaviour` question.
- Every claim on a TLC or Alloy model depends on every such strike for
  any part that model covers. A lifecycle model uses phases and actions.
  Its claims retain their named premises and phase-level bounds, with
  no dependency on strikes.

If only the basis loses independent support, the [carry lapses](decisions.md#in-force).
The exclusion remains and dependent claims fail `carried`. Restoring
support can make the same decision count again. An initial strike is
optional. A lapsed strike creates a `carry:` item only when a claim
depends on it.

### Several premises in one command

Separate premise names with commas. `bound:<model>` expands to the
bounds of exactly the claims [waiting for a carry](account.md#items)
on that model. Refuse the command if that expansion is empty.
After expansion, use each distinct premise once in name order.

One falsifier must apply to the whole batch of carries, unless every
premise is a strike and each keeps its own default. Use the same choice
and basis throughout. Forma shows all the premises under one token,
with each cited passage and claim once. Show a separate block of
applicable bounds for each combination of model and claim. Record one
decision per premise. Each file contains the complete showing that the
premise would have had alone. Include comparisons with lapsed decisions
in the individual showings only. If Forma refuses any member, it
records none.

<a id="accept"></a>

## Accept

An `accept` decision applies to one claim. Show the claim with its
cited passages. `Choice` is `accept` or `withdraw`. Acceptance requires
the developer's reason for accepting the risk without examination.
Withdrawal takes no words and leaves the earlier decision on record.

Acceptance supplies no evidence. While it is in force, the
[account](SPEC.md#the-account) labels the claim `accepted` unless the
claim is established on at least one model. The [box](account.md#box)
includes a claim under `accepted` only while every premise named on
its page counts as carried. The entry gives the reason, developer and
time of acceptance.

<a id="redirect"></a>

## Redirect

The developer may change the [brief](design.md#brief) directly at any
time. This creates no decision. A `redirect` decision changes the
restatement in one of two ways.

- **Existing claim.** `On` is `<part or span>/claims/<claim>`. Supply
  the new sentence in `--words`. After trimming it must be one nonblank
  line. Forma records the supplied words in `## Words`, dropping one
  final line feed if present. It writes the trimmed sentence in the
  claim page with all other fields unchanged. A new claim enters through
  the brief and a Restate answer.
- **New journey.** `On` is `<part or span>/journeys/<key>`. The part or
  span must exist. The key must be valid, unused there and unreserved.
  Supply the complete [journey page](forms.md#journeys), including
  citations, through `--from`. Forma records the page in `## Words` and
  writes it as supplied in the new folder, retaining its final line feed.

Show and pin the whole unit as it would read after the change. The
redirect confirms that unit, including the other stated entries when
the sentence belongs to a stated claim. Forma writes the page and a
[receipt line](door.md#receipts) naming the decision. The page counts
as accepted and is then an ordinary page.

Refuse the redirect if the proposed change fails the
[Restate checks](design.md#repairs-redirects), a
[lifecycle finding](lifecycle-tool.md#findings) blocks confirmation of
the resulting unit or writing the page would overwrite an
[unaccepted change](door.md#change).

<a id="in-force"></a>

## Which decision is in force

Read all valid decisions in [time and name order](decisions.md#decision-file),
wherever they are filed. For a unit, choice, premise or risk, match the
subject type and current pin. Names and paths can change. A unit and the
risk of a claim in it are distinct subjects even when both have the same
name and pin.

| Subject | Decisions to consider |
| --- | --- |
| Unit | Its confirmations and declines, and any [redirect](decisions.md#redirect) that confirms it |
| Picked journey as a unit | The unit decisions and the pick in force on its choice. The pick applies at the journey's current pin. |
| Kept journey as a unit | The unit decisions and the ruling in force for its surprise, provided the journey's pin matches `## Kept` |
| Choice | Picks at the choice pin |
| Premise other than a choice premise | Carries and withdrawals at the premise pin |
| Claim's risk | Acceptances and withdrawals at the claim pin |

The last eligible decision in this order is in force. A unit is
`confirmed` by a confirmation, redirect, pick or ruling in force on it
and `declined` by a decline in force. A later decline of a generated
journey can override its confirmation while the pick or ruling still
applies to its own subject.

An [acceptance](decisions.md#accept) in force covers the claim's risk.
A carry in force counts if it is unrevoked and has
[independent support](decisions.md#carry) for any basis it names.
A withdrawal ends a carry or acceptance.

### Intakes, allowances, rulings and brief decisions

The intake, allowances and rulings pin what they showed and never lapse.

- If copies contain different intakes, the latest applies. Every
  [allowance](decisions.md#intake) counts.
- For each surprise, identified by question and basis digest, use the
  latest ruling whose `## Surprises` names it. A later ruling supersedes
  the earlier one only for the surprises they have in common. A ruling
  stays in force while it still governs any of its surprises. Its
  revocations and its effects on confirmations continue for that whole
  period. A [kept journey](decisions.md#kept-journeys) depends only on the
  ruling for its own surprise.
- For each [`brief` decision](decisions.md#rulings), match the repair by
  ruling name and model. Only the latest decision on that repair can be
  in force. Recompute its pin from the current mechanisms and, for
  `stated`, the passages its own words name. It applies if the pin
  matches and lapses otherwise. Every earlier decision on the repair
  remains superseded even if its pin would match. A decision with no
  corresponding completed repair in force decides nothing.

### Supersession and lapse

**Superseded.** A later applicable decision on the same subject and pin
supersedes an earlier one. The [reading](presentation.md#reading) shows
every override, including those brought in by a merge. Forma cannot
identify the copy that made a decision. Both records remain readable.

**Changed pin.** A decision lapses for a subject of the same type that
still has the name in `On` but a different pin. For a redirect, use the
name of the unit that now contains the entry named in `On`. The next
[showing](presentation.md#showings) compares the subject with the latest
such lapsed decision. When no decision applies to a unit, the unit reads
`lapsed` if the latest lapsed decision confirmed it, otherwise
`unconfirmed`. A kept journey that loses its ruling's confirmation through
a changed pin also reads `lapsed` in the absence of a current unit decision.

**Loss of support.** A current, unrevoked [carry](decisions.md#carry)
with a basis also reads `lapsed` while the basis claim lacks independent
support. The [standing calculation](account.md#standing) stops counting
the carry. A strike continues to exclude its item. If independent support
returns, the carry can count again without a new decision. The
[item rules](account.md#items) determine which subjects require a decision.

**Absent subject.** If a subject exists neither at the decision's pin
nor under its name, the decision decides nothing. It stays in its
original folder. When a subject of the same type and pin returns, the
decision applies again under the same ordering and eligibility rules.

### Effects of a ruling on earlier decisions

For both effects below, “earlier” means strictly earlier by `At`. A
decision with the same `At` as the ruling is unaffected, regardless of
name order.

**Revoked.** A `real finding` in force on a premise revokes every earlier
`carry` decision at `Target pin`. A reused name at another pin is
unaffected. For `choice:<part>/<choice>`, revoke only the carry supplied
by earlier picks at that pin. The pick still fills the cells and confirms
its journeys. A new carry or pick can restore the premise. Forma derives
revocation from the rulings and identifies the revoking ruling in the
account. It writes nothing beside the revoked decision.

**Proposed again.** A ruling of `abstraction too coarse` in force causes
an earlier `confirm` decision to lapse if the unit contains a claim whose
`Parts` include any part in the `Parts` column of the ruling's
`## Surprises`. Exclude those confirmations before selecting the latest
applicable unit decision. Each affected unit without a confirmation
returns to the developer. If the restatement changes the unit's pin,
confirmation is due at the new pin.

### Decisions on a thing

[`forma account <thing>`](presentation.md#reading) lists decisions wherever
they are filed. Include decisions on the thing's unit, choice, premise,
risk or bounds by type and pin, decisions that name it in `On`, rulings
on its surprises and rulings that revoke its carry. Include a pick or
ruling that confirms the journey under review. Show any override on
that journey separately from the decision's effect on its choice or
surprise.

<a id="expects"></a>

## What a ruling or decline expects

An unmet repair is due while the decision that requires it is in force.
For a ruling, determine the work from the surprises it still governs.
The [account](account.md#items) names a repair `repair:<decision>`.
A repair on a model has a separate item `repair:<decision>/<model>`
for each model, even when there is only one.

### Evidence of repair

A [Repair answer](door.md#repair-answer) must change a file or remove
one, meet the decision's requirements and respect every remaining
[freeze](models.md#freeze). A receipt mark alone cannot meet a repair.

- The [receipt line](door.md#receipts) for each file changed to meet a
  repair names the decision in `answers`. It records the previous hash
  in `before`, or `null` for a new file, and the new hash in `sha256`. A
  Repair answer also records its decision and mechanism in `mechanisms`.
- A line counts only if `before` differs from `sha256` or the line records
  files in `removed`. For a removal use the [surviving receipt line](door.md#repair-answer)
  that records each removed file and its previous hash.
- An answer for another item can meet a repair where the rules below
  allow it. Credit only changes that address work due immediately
  before that answer. Its receipt names the decision but supplies no
  mechanism for that repair. A later version of a file retains the `answers` and
  `mechanisms` of the line it replaces. Once a repair is met, a later
  version does not undo it.

### Declines

Use the reason for the decline as the direction for a Repair answer
on the restatement.

| Subject declined | When the repair is met |
| --- | --- |
| Ordinary unit | The decline ceases to apply when an answer rewrites the unit at a different pin or removes it. A remaining unit needs [confirmation](decisions.md#in-force). A receipt under `design/` that met the repair still counts if the old pin returns. |
| Picked or kept journey | Immediately. No agent writes these journeys. A picked journey follows its pick. Declining a kept journey removes its confirmation and preserves the ruling. |
| Offered journey | Require a repair of the lifecycle's part. Change the lifecycle's pin if the journey remains at its declined pin. The repair is met when the lifecycle page's receipt names the decline for the change, or the decline ceases to apply. A decline can release a broken confirmed journey for a [fresh offer](design.md#code-journeys). |

The [journey and progress rules](account.md#journey-rules) use only
confirmed journeys. The [lifecycle tool](lifecycle-tool.md#stepping)
still walks a declined kept journey. Its steps before the designated
refusal still count when deciding which actions need an
[`enabled` question](evidence.md#questions).

### Rulings

Apply the [model repair checks](models.md#model-repair) to every Repair
answer on a model. If a ruled surprise ran there, the answer must change
at least one file that a ruled question on that model read.

**`model wrong` or `real finding` on a model.** Each Repair answer must
name the mechanism it adds.

- For `model wrong`, require an answer on each model on which the ruled
  surprises ran. Preserve the encodings of the claims concerned.
- For a real finding, require an answer on the target model, which may
  be a different model. If a ruled surprise concerns a claim, the answer
  must include a fault on the target model for one such claim. Its
  `Mechanism` must match the one in `repair.md`.

A model repair is met when a qualifying receipt line names the ruling
in `answers` and gives its mechanism in `mechanisms`. Look under
`models/<model>/`, on the part's lifecycle pages for a lifecycle model,
and on the receipt line recording any removals. An answer for another
item cannot meet this requirement. Only a real finding on a model
requires a subsequent [`brief` decision](decisions.md#rulings).

**`property wrong`.** For each surprise the ruling still governs,
identify the claim its question concerns, the model on which it ran
and the claim pin it read. Use the rows for that surprise in
`## Surprises`. A question about something other than a claim creates
no encoding repair.

1. A removed claim or one whose pin has changed needs no repair for
   that surprise. Any answer or redirect can supply the change. A
   revised unit needs confirmation, which a redirect itself supplies.
2. For each model with an affected claim still at its recorded pin,
   require one qualifying receipt line for the encoding of such a
   claim on that model. The line must name the ruling in `answers`.
   An encoding change for a different model or a claim whose pin has
   changed cannot meet this requirement. A Repair answer on the model
   must leave the model's own files unchanged.

A Repair answer on the restatement must leave no model with an unmet
property repair. A qualifying receipt on one model can meet its
requirement while the restatement resolves another model's claims.

**`abstraction too coarse`.** Require a Repair answer on the restatement
that changes a page of at least one part or span recorded in `## Surprises`.
The repair is met when a qualifying receipt line under `design/` names
the ruling in `answers`, or when none of the recorded parts or spans
remains.

**`real finding` on the brief or a premise.** The [ruling](decisions.md#rulings)
requires no agent repair. The repair is met at the time of the ruling.

<a id="forma-show"></a>

## `forma show`

`forma show <kind> [<on>] [--words <text> | --from <file>] [--json]`

The command reads the project with the [same checks as the account](door.md#read-checks)
and writes nothing. It prints the [showing and available options](presentation.md#show-output)
and exits with status 0. Except for intake and allowance it also prints a
[token](presentation.md#showings) for `forma decide`. The token is the
SHA-256 of the showing, one line feed and the prospective decision pins
joined by line feeds, with no line feed after the last pin.

### Arguments

`<kind>` selects one of the [ten kinds](decisions.md#kinds). For `intake`
and `allow`, omit `<on>` or repeat the kind. For every other kind, supply
`<on>` as one argument. Use one name unless a [carry](decisions.md#carry)
names several premises or a [ruling](decisions.md#rulings) names several
waiting decisions. Split on commas, trim each name and discard empty
elements. For a list, use distinct names in name order after any expansion.

| Decision | Additional input for the showing |
| --- | --- |
| [Redirect](decisions.md#redirect) of a claim | `--words` with the new sentence |
| Redirect adding a journey | `--from` with the file containing the new page |
| [Brief decision](decisions.md#rulings) for `stated` | `--words` with the citable passage addresses, one per line, in the order the decision will give them |
| Brief decision for `accepted` | No words. Give the reason only when recording the decision. |
| All other kinds | Neither `--words` nor `--from` |

### When `forma show` refuses

On refusal, print each reason, or `{"refused": [<reason>, ...]}` with
`--json`, and exit with status 1. Write nothing. The [common command
refusals](project.md#commands) apply. Also refuse in the following cases.

- The kind is missing or unknown.
- The command gives both `--words` and `--from`, gives either for a
  kind that does not take it, omits required input or names a file
  that cannot be read.
- Any decision other than `intake` is requested before [intake](decisions.md#intake).
  A subject is missing, does not exist, has the wrong type or is one of
  several where only one is permitted.
- A [confirmation](decisions.md#confirm) is blocked by a lifecycle finding
  or concerns a unit other than `parts` before the part list is confirmed.
  A [freeze](models.md#freeze) prevents confirmation or decline of a
  lifecycle, or a pick for a choice that its cells pose.
- Neither [pick](decisions.md#pick) is permitted.
- A [ruling](decisions.md#rulings) names a group that does not exist or
  is not yet offered.
- A [carry](decisions.md#carry) names a choice premise, an invalid premise
  or a bounds shorthand with no waiting bounds.
- A [redirect](decisions.md#redirect) fails its checks.
- A [`brief` decision](decisions.md#rulings) does not name a completed repair
  of a real finding on that model by a ruling in force, or the supplied
  addresses fail the form or do not identify citable passages.

<a id="forma-decide"></a>

## `forma decide`

`forma decide <kind> [<on>] [<option> ...]`

Use the same kind and subjects as for [`forma show`](decisions.md#forma-show).
The options apply only to the kinds indicated.

| Option | Holds |
| --- | --- |
| `--shown <token>` | Token from `forma show` for any kind except `intake` and `allow` |
| `--by <name>` | Developer's name |
| `--provider <name> --model <name> --session <id>` | Complete [session declaration](decisions.md#who-decides) |
| `--choice <choice>` | `a` or `b` for a pick, `carry` or `withdraw` for a carry, `accept` or `withdraw` for an acceptance, `stated` or `accepted` for a brief decision |
| `--words <text>` | The [kind's words](decisions.md#kinds), except for a new journey |
| `--from <file>` | Complete journey page for a redirect adding a journey |
| `--basis <basis>` | A [carry's claim](decisions.md#carry) or a [ruling's external basis](decisions.md#rulings). Defaults to `-`. |
| `--situation <situation>` | [Intake situation](decisions.md#intake) |
| `--answers <n> --runs <n> --tlc-seconds <n> --tlc-megabytes <n> --alloy-seconds <n> --alloy-megabytes <n> --lifecycle-seconds <n>` | [Allowance rows](decisions.md#intake) for `intake` or `allow`. Each option is independent. |
| `--cadence <cadence> --inbox-cap <n>` | Either or both [settings](decisions.md#intake) for `intake` or `allow` |
| `--verdict <verdict> --level <level> [--target <target>]` | [Ruling](decisions.md#rulings) verdict, level and target |
| `--json` | JSON output |

### Supplying choices or answering prompts

With `--shown`, Forma asks no questions. For `intake` or `allow`, any
allowance or settings option has the same effect, as does `--situation`
or `--words` for `intake`. Supply every required value in the command.
The name, session and `--json` alone do not select this mode.

Otherwise both standard input and standard output must be terminals.
Forma [shows the decision](presentation.md#showings) and asks for the
applicable choices, words and name still missing. Supply a redirect's
proposed change with the command so Forma can show the resulting unit.
For a `stated` brief decision, enter one passage address per line and
finish with an empty line. Forma [shows the decision again](decisions.md#forma-show)
with the named passages before asking for the developer's name.

### Recording

1. Read the project as `forma show` does. Check the [sessions known on
   this machine](door.md#sessions), the options and the [clock](door.md#clock).
2. Under the [writer lock](door.md#lock), read the project again. For a
   decision that takes a token, the showing and pins must still yield
   the supplied token or the one just shown at the terminal. Refuse a
   mismatch before recording anything.
3. Write the decision in its [assigned folder](decisions.md#filing).
   For `intake` and `allow`, record the choices as the showing. Its first
   line is `intake intake` or `allow allow`, followed by one line
   `<Field>: <value>` per additional row in order. A batch of carries
   records one decision per premise.
4. For a [redirect](decisions.md#redirect), write the page and its receipt
   line. For a [ruling](decisions.md#rulings), remove the closed surprises'
   files only after recording the ruling.

Print the [paths recorded, written and removed](presentation.md#decide-output)
and exit with status 0.

### When `forma decide` refuses

On refusal, write nothing, leave existing records intact and exit with
status 1. Print each reason, or `{"refused": [<reason>, ...]}` with
`--json`. Apply the [showing checks](decisions.md#forma-show) for the kind
and subject. Also refuse in the following cases.

- The developer requests a second [intake](decisions.md#intake), gives
  an option the kind does not take, supplies a malformed value or omits
  a required value. Required [words](decisions.md#kinds) cannot be empty
  or all whitespace. A withdrawal takes no words.
- The name is missing or blank. A [session](decisions.md#who-decides)
  is incomplete, blank, missing when required or has submitted an answer.
- A token is missing when required or differs from the current token.
  The command requires prompts but either stream is not a terminal.
  A tracked time is more than one minute ahead of the machine's clock.
- A choice, situation, cadence, verdict or level is outside its permitted
  list. An [allowance row or inbox cap](decisions.md#intake) is not a
  non-negative decimal whole number. The selected [pick](decisions.md#pick)
  is blocked.
- A [real finding](decisions.md#rulings) lacks a valid target or targets
  anything except `brief` at level `requirement`. Another verdict has a
  target other than `-`. A `property wrong` ruling concerns no claim.
- A [carry basis](decisions.md#carry) other than `-` is not a claim or
  shares a part with any premise in the command. Refusal of one member
  refuses the whole batch. An acceptance requires a claim.
- A [`stated` brief decision](decisions.md#rulings) gives no address,
  repeats an address, names a passage that is not citable or fails to
  give one address per line in the order shown.
