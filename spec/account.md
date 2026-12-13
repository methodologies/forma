# The account

[The account](SPEC.md#the-account) gives each design claim's standing on
each model, the evidence and decisions that support it, and the work still
missing. It also gives the [box](account.md#box) of claims and premises
and the [diff](account.md#diff) between two copies of a project.

This contract defines `forma missing`, `forma account`, `forma box`,
`forma diff` and the graph that `forma explore --json` prints. The
[presentation contract](presentation.md#outputs) specifies how the
commands present these results.

<a id="what-it-is"></a>

## What the account is

Forma computes the account from the [design record](SPEC.md#the-record)
on every read. This contract owns no path. No project file stores the
account, a claim's standing or label, or an item of missing work.
Decisions affect the result through
the [standing conditions](account.md#standing) and the rules for
[items](account.md#items). A decision cannot set a claim's standing
directly.

**Files.** Forma [checks each file](door.md#read-checks) in `design/` and
`models/`, including the checks for the freeze and the session rule. For
each [file that counts for nothing](door.md#change), Forma reports
`change:<path>` and computes the account as if the file were absent. Work
that depends on it waits for restoration or a new answer. For any other
failed check, Forma reads the file as it stands and reports the item
specified by the contract for that check.

**Local information.** The account is independent of `runs/` and `work/`.
Deleting either leaves the account unchanged. Beside the account,
`forma missing` and the [reading](presentation.md#reading) identify the
allowance spent on this machine and its
[reasons for refusing answers](door.md#scratch). They also show the local
`allow` item when due. No other item waits for `allow`. Neither the box
nor the diff includes this local information.

**Evidence.** Forma checks [currency](evidence.md#currency) against this
machine's versions of the engine, its runtime, any applicable library and
Forma. The [diff](account.md#diff) and the
[graph's recorded mode](account.md#explorer-graph) use the versions
recorded in the evidence.

**Lifecycle facts.** On each read, before any design run, the
[lifecycle tool](lifecycle-tool.md) considers every journey, including
unconfirmed journeys and those Forma adds. Its findings can
[block confirmation](decisions.md#confirm) and appear in the
[reading](presentation.md#reading). Forma stores no separate record of
these facts. They confer no standing.

**Examinations.** A [named examination](SPEC.md#examinations) can exist
independently of the design argument. A native answer from `forma examine`
satisfies no design question, opens no design surprise and confers no
standing. The graph includes the [shared examination reading](checks.md#reading)
whether or not the project uses Intent.

<a id="standing"></a>

## Standing

Assess a claim separately on every
[model covering all its parts](models.md#slots). The claim is
**established on a model** at that model's bounds if and only if all
seven conditions hold there. Report each failed condition by the name
in the table.

| Condition | Holds when |
| --- | --- |
| `confirmed` | A [confirmation is in force](decisions.md#in-force) at the current pin of the [unit holding the claim](design.md#units). |
| `examined` | The encoding is a property and the current evidence for its base question records `no violation`. |
| `controlled` | Current evidence shows that the claim's own property caught at least one of its faults. |
| `witnessed` | The claim has at least one witness on this model and current evidence records `reached` for every witness it declares there. |
| `conforming` | The model meets all its [journey rules](account.md#journey-rules). |
| `carried` | Every premise the claim rests on here counts as carried under the rules below. |
| `no open surprise` | No [surprise](evidence.md#surprises) is open on any question on this model, including questions about other claims. |

A fault or witness counts only on the same model bytes and at the same
bounds as the [base evidence](evidence.md#basis). Meeting `controlled`
and `witnessed` clears the base [flags](evidence.md#flags) `instant-pass`,
`tiny-state-space`, `tiny-scope` and `tiny-trace`. On an established line
the [basis](account.md#basis-line) names the faults and witnesses that
cleared them. Nothing clears a lifecycle flag on current base evidence.
It affects the whole model under [`explored`](account.md#journey-rules).

### Premises on a model

Use the following three sources of premises.

1. Include each premise named in the claim's [`Rests on` field](forms.md#claims).
   A pick in force carries a `choice:<part>/<choice>` premise unless a
   ruling has revoked that effect of the pick. Premise pages and `store:`
   premises require a [carry](decisions.md#carry). A plain reference to
   a boundary row affects the claim's pin but adds no carry.
2. Where the encoding is a property, include the bounds premise
   `bound:<model>/<part or span>/<claim>` of the part or span holding the
   claim. On a lifecycle model the bound is `phase level`.
3. For TLC and Alloy, include every [strike](forms.md#menu) that excludes
   a misbehaviour on a world row of any part the model covers. Include
   the strike even if its basis lacks independent support. A lifecycle
   model operates on phases and actions. Its claims retain their named
   premises and phase-level bounds. Strikes have no effect on them.

### Independent support

Select strikes **before** checking support. A menu item is struck when
the latest decision at its current premise pin says `carry` and remains
unrevoked. A withdrawal, revocation or loss of a matching decision
restores the item. While it is struck, TLC and Alloy omit its `enabled`
and `misbehaviour` questions. Keep the resulting questions and premise
lists fixed throughout the calculation.

A carry may name a claim in `Basis` if the claim's parts are disjoint
from the premise's parts. Match the premise by its pin under the
[decision rules](decisions.md#in-force). On each read, look up the
supporting claim by the exact entry name recorded in `Basis`,
`<part or span>/claims/<claim>`. If [re-filing](design.md#removal)
leaves no claim at that name, the carry loses support even if the claim
keeps its pin. The developer may make a new carry naming the re-filed
claim if it qualifies.

1. Count each current, unrevoked carry with no basis, including the
   carry supplied by a pick.
2. Compute which claims are established on at least one model using
   the carries already counted and the other standing conditions.
3. Count every remaining current, unrevoked carry whose basis is one
   of those claims. Repeat from step 2 until no carry is added.

A cycle without independent support counts for nothing. Accepting a
claim's risk supplies no support. A carry whose basis lacks support
[reads `lapsed`](decisions.md#in-force). If it is a strike, the exclusion
remains and every claim that depends on it fails `carried` on that model.
For example, a claim on one part cannot justify a strike on another
through a shared model that relies on the strike. Establishing the
basis claim on a model independent of that strike can restore the carry
without a new decision.

### Labels

On each covering model report `established` or `not established`.
For the latter, give every failed condition and the [items](account.md#items)
that supply it, or the [reason](account.md#basis-line) where none does.
A claim with no covering model names its `cover:` item.

Use the first applicable label for the claim as a whole.

| Label | Condition |
| --- | --- |
| `established` | At least one model establishes the claim. |
| `accepted` | No model establishes the claim and an [acceptance of its risk](decisions.md#accept) is in force. |
| `not established` | Neither condition holds. |

<a id="journey-rules"></a>

## The journey and span rules

Under the [rules for design runs](SPEC.md#the-ceremony), a model must meet
all its journey rules before any claim can be established on it.
Each required question must have current evidence matching the expected
outcome. Include confirmed journeys that Forma adds.

### TLC and Alloy

The `rows` rule requires a usable model. Its `model.md` and engine files
must count and no [Model answer](models.md#parts-change) may be due.
If a Model answer is due, report `model:<model>`. In that case the
model meets none of the rules until Forma accepts a Model answer. A file
that counts for nothing gives `change:<path>`.

| Rule | Applies to | Required questions |
| --- | --- | --- |
| `journeys` | Each confirmed journey whose parts all lie within the model's parts | Its `path`, also `refusal` for a must-not journey and `start` for a journey with a start. Both additions can apply. |
| `progress` | Each part the model covers | The `path` of at least one such should-happen journey whose parts include this part. |
| `enabled` | Every Actions row except an action taken only by alternatives rejected by a pick in force, and every unstruck Misbehaviours row | The row's [`enabled` question](evidence.md#questions). An action taken nowhere still needs this question. |
| `misbehaviours` | Every unstruck menu item of every world row with a seam in a covered part | The item's `misbehaviour` question. |
| `phases` | A state projection with at least one row | The model's `phases` question. |
| `facts` | Each Alloy model | The model's `facts` question. |

### Lifecycle models

Apply `journeys` and `progress` to the confirmed journeys whose only
part is the model's part. Use each journey's
[`lifecycle-path` question](evidence.md#lifecycle-journeys). An open
cell that prevents a question leaves the journey rule unmet.

The model must also meet `explored`. No current base evidence on the
model may carry a [lifecycle flag](evidence.md#flags) for an unreachable
phase, an untaken action or an open pair. A flag on one claim blocks
standing for every claim on the model. Forma can ask claim questions
once `journeys` and `progress` hold, even if `explored` fails.

### Reporting failures

Report each failure once against its model and the affected journey,
part, row, misbehaviour, question or flag. Give the rule, what Forma
found and the [items that supply it](account.md#items) in the
[reading](presentation.md#reading). For `rows` give the
[reasons](models.md#parts-change) or the files that count for nothing.
For `explored` give each flag. Otherwise give the outcome of the current
evidence. Give `none` if evidence is absent and `none, its evidence not current`
if it is stale.

### Spans

A [span of two parts](forms.md#surface) needs a carry that counts
unless the design runs examine a claim or journey involving both parts
on one model covering both. Use the following evidence on that model.

- A claim needs current, answered evidence for its base question.
- A journey needs current, answered evidence for its path and, for a
  must-not journey, its refusal as well.

A contrary answer counts towards this requirement. An `unanswered`
outcome does not. An unmet obligation gives a [`span:` item](account.md#items).
It adds no condition to the standing of an individual claim.

<a id="items"></a>

## Items

An **item** names one piece of missing work, its subject, who can supply
it and any items it waits for. [Agents](SPEC.md#agents) choose work from
this list and submit every answer against an item. Developer items wait
at their [checkpoints](account.md#waits). A run in this list is a design
run under [`forma run`](evidence.md#forma-run).

Before [intake](decisions.md#intake) the only items are `intake` and any
`change:` items. No answer or design run is allowed until the intake sets
the allowance.

### Names

- Use a part's or span's key. For several parts join their keys in key
  order with `+`.
- Use the names defined for [entries, units and things](design.md#units-and-pins),
  [questions and surprises](evidence.md#names) and
  [decisions](decisions.md#decision-file). Use a file's project-relative
  path.
- Use a slot's path relative to `models/`, without its extension, as in
  `slot:<model>/parts/<part>/claims/<claim>/encoding`. For a witness or
  fault the claim does not yet have on that model, append `/witness` or
  `/fault` to its claim folder's path. The answer supplies the key.

### When an item is missing

The table fixes the order of item kinds, the cases for `why` and the
order of suppliers. Within a row, order items by name in UTF-8 byte
order. [`forma missing`](account.md#commands) groups items by supplier
and puts prerequisites first.

| Item | Missing when (`why`) | Supplied by |
| --- | --- | --- |
| `intake` | No [intake](decisions.md#intake) is in force. | `developer: intake` |
| `passage:<address>` | A passage lacks [coverage](design.md#coverage) (`uncovered`) or a cited address [resolves to no citable passage](design.md#at-read), for example after a heading changes (`unresolved`). | `agent: restate` |
| `restate:<part or span>` | A page fails [Restate check 2 or 3](design.md#restate-checks) on reading for a reason other than an unresolved citation (`unresolved`). A part also needs this item for a [lifecycle engine flag](account.md#journey-rules) (`flagged`), except that a posed cell's flag requires its choice's `pick:`. | `agent: restate` |
| `restate:parts` | `design/README.md` fails one of the same [checks on reading](design.md#at-read), for example if a merge leaves the part list inconsistent with the part folders (`unresolved`). | `agent: restate` |
| `findings:<part or span>` | A [lifecycle tool finding](lifecycle-tool.md#findings) blocks confirmation of a unit of this part or span that is still unconfirmed. | `agent: restate` |
| `confirm:<unit>` | The unit has neither a [confirmation nor a decline](decisions.md#confirm) in force at its current pin. Use `unconfirmed` unless the [unit reads `lapsed`](decisions.md#in-force). | `developer: confirm` |
| `repair:<decision>` | A decline or ruling in force has an [unmet repair](decisions.md#expects). Use `repair:<decision>/<model>` for each model to which a ruling sends a Repair answer, even for one model. | `agent: repair` |
| `pick:<part>/choices/<choice>` | The choice has no [pick](decisions.md#pick) in force (`unpicked`) or a ruling revoked the pick's carry (`revoked`). | `developer: pick` |
| `cover:<parts>` | No model covers a part or no single model covers all parts of a claim or confirmed journey. While there is no TLC or Alloy model, give [one item naming all parts](models.md#owed) if there are any. | `agent: model` |
| `model:<model>` | The model [needs a Model answer](models.md#parts-change). | `agent: model` |
| `journey:<part>` | A model covers this part but no confirmed [should-happen journey](account.md#journey-rules) includes it. | `agent: restate` |
| `slot:<path>` | A required [slot](models.md#slot-currency) is empty (`unfilled`) or needs another answer (`owed-again`). | `agent: slot` |
| `express:<part or span>/claims/<claim>` | At least one model covers the claim, every covering model's encoding says why the engine cannot express it and no acceptance of its risk is in force. | `agent: model` or `developer: accept` |
| `run:<question>` | For a [question asked now](evidence.md#forma-run) with no open surprise, report a run only if one of these cases applies. Use the first match. No evidence counts (`none`). The evidence is stale (`not-current`). Current evidence is unanswered and the engine now has [larger limits](evidence.md#limits) (`larger-limits`). A current answer differs from the expectation and neither a surprise file nor a ruling accounts for that surprise (`lost-surprise`). | `run` |
| `run:<surprise>/reduction` | An open surprise has another [reduction](evidence.md#reductions) to run. | `run` |
| `run:<surprise>/weaker-<key>` | A [weaker form](evidence.md#weaker) in an open surprise's accepted explanation has yet to run. | `run` |
| `unanswered:<question>` | A question asked now has no open surprise and its current evidence is `unanswered` without larger engine limits available. | `developer: allow` or `agent: model` |
| `explain:<surprise>` | An open surprise has no accepted explanation. | `agent: explain` |
| `rule:<decision>` | A [waiting decision](decisions.md#rulings) groups one or more open surprises. Use that decision's name. | `developer: rule` |
| `brief:<ruling>/<model>` | A ruling in force sent a real finding to this model, the [repair is met](decisions.md#expects) and no [`brief` decision](decisions.md#rulings) is in force. Use `unstated` if there is no decision and `lapsed` if the latest one lapsed. Before repair there is no mechanism to name and no item. Once due, the item waits for nothing. | `developer: brief` |
| `carry:<premise>` | A claim [rests on the premise](account.md#standing) and no carry counts. Use `uncarried` unless the carry lapsed or was revoked (`lapsed`). Use the [carry subject's name](decisions.md#carry). A choice premise requires `pick:` instead, with `revoked` if a ruling revoked the pick's carry. | `developer: carry` |
| `span:<part>+<part>` | No carry counts and no [design evidence satisfies the span](account.md#journey-rules). Use the first applicable reason. No claim or journey involves both parts (`no-entry`). No model covers both (`no-model`). None of their claims or journeys has the required answers (`unexamined`). | `agent: restate`, `agent: model` or `developer: carry` |
| `allow` | This machine's [allowance](door.md#spent) cannot pay for missing work. No answers remain and an agent can supply an item (`answers`). No runs remain and a missing run would spend one (`runs`). A missing run's engine lacks time or required memory (`engine`). | `developer: allow` |
| `change:<path>` | A [file counts for nothing](door.md#change). | An agent may submit an answer of the kind that holds the file. Anyone may restore the file from project history or remove a file no answer can hold. |

An initial strike is optional. A strike whose carry has lapsed for lack
of support gives `carry:` only if a claim depends on the exclusion.
A premise named on a claim page can require a carry even before a model
covers the claim.

The [local `allow` item](account.md#what-it-is) appears with this machine's
allowance. It never enters the box or diff. A run due solely to a change
of versions [spends no run](evidence.md#versions). Beside each item
`forma missing` shows any [reasons kept on this machine](door.md#scratch)
for refusing answers to it.

### Waiting

List each prerequisite once, in the order of the rules below. Within
one rule use table order, then item name, except that a `rule:` item
lists explanations before reductions. Include only items that are due.
No item waits for `allow`.

1. While the part list lacks confirmation, every `confirm:` other than
   the one for `parts` waits for `confirm:parts`, or for the part list's
   `repair:` if the developer declined it.
2. A `confirm:` blocked by a finding waits for its `findings:`.
3. If a written journey awaiting confirmation reaches the phase of an
   offered journey, the offered journey's `confirm:` waits for the
   written journey's `confirm:`.
4. For each unconfirmed written should-happen journey that includes the
   part, `journey:<part>` waits for its `confirm:` or, after a decline,
   its `repair:`.
5. A claim's `slot:` waits for every `rule:` that holds an open surprise
   on one of that claim's questions on the same model. A `model:` waits
   for every `rule:` holding an open surprise on the model. A `repair:`
   waits for every `rule:` holding a surprise that freezes its files.
   Until all such surprises are ruled, Forma [refuses](models.md#freeze)
   an answer that supplies or removes a frozen file, even with identical
   bytes, or adds a file within the freeze.
6. A `rule:` waits for the `explain:` of each surprise still needing an
   explanation and the `run:<surprise>/reduction` of each with a
   reduction still due. An outstanding weaker form does not delay a
   [ruling](decisions.md#rulings).

<a id="waits"></a>

## What waits for the developer

Every item the [developer](SPEC.md#the-developer) may supply waits at
its checkpoint, even if an agent may also supply it. Each developer
item calls for one decision. Only these items interrupt the developer.

| Checkpoint | Items |
| --- | --- |
| `intake`, once | `intake` |
| `confirm` | `confirm:` |
| `decide` | `pick:`, `rule:` |
| `carry or allow` | `carry:`, `brief:`, `span:`, `express:`, `unanswered:`, `allow` |

The developer may [redirect](decisions.md#redirect) at any time in
their own words. A redirect never appears as an item.

The [settings in force](decisions.md#intake) affect only how
`forma missing` and the reading group and display developer items.
They leave standing and the full list of items unchanged.

| `Cadence` | Grouping within each checkpoint |
| --- | --- |
| `span` (default) | Group by the part, span or model under which the item [appears](presentation.md#reading). Put project items first, then the other groups in name order. |
| `question` | List items individually in [command order](account.md#commands). |
| `session` | Use the `session` of the latest receipt line with a session, by `at`, among the files the subject rests on. Order groups by session and put items with no such session last under `none`. |

An `Inbox cap` of `n` shows the first `n` items in full at each checkpoint
in cadence order. Show the remaining items by name and count only.
The default is `7`. At `0` every item still waits and none appears in full.

<a id="basis-line"></a>

## The basis line

For every claim, give the bounds and premises on each covering model
regardless of standing. Name each premise and mark it as carried or
not carried. In a part or span's [reading](presentation.md#reading),
give the statement, class, falsifier, provider and carry once under
**Assumed**. Include the pick for a choice premise and the basis claim
for a carry that names one. For a single claim, give these details once
per premise in the claim's own reading.

### Established claims

Give a **basis line** in the developer's terms for each model on which
the claim is established. On each read, derive the line from the evidence
as it stands and identify each evidence file by its question.

| Component | Content |
| --- | --- |
| Bounds | Each applicable [bounds row](engines.md#bounds) at which the base question ran, with its meaning and the trade recorded for each `choose` row. Omit a TLC `constraint` for a liveness claim. For a lifecycle model give `phase level`. |
| Faults | Each fault that current evidence shows the claim's property caught, named by the mechanism it removes. |
| Witnesses | Each witness by its meaning and the journey that reached it. [Render the trace](presentation.md#rendering) kept in its evidence. |
| Premises in force | Each [premise the claim rests on](account.md#standing) here, by its [carry subject name](decisions.md#carry) or `choice:<part>/<choice>`. |
| Mechanisms | Every mechanism that a completed repair of a real finding added to the model, with the ruling and whether the brief states the mechanism, as in [the box](account.md#box). |

Beneath the line give the following details from the evidence for the
base question and each fault and witness named above.

- Give the question name, the engine and its version, the runtime and
  its version, any library version in the basis, and Forma's version.
- Give the kind of search, the constants, depth or steps and scope as
  applicable, the limits and the measures, including states and duration
  where recorded. Symmetry is always `none`. No question uses
  [symmetry reduction](engines.md#tlc).
- Give each flag with the faults and witnesses that cleared it.

For a liveness claim give the fairness its encoding states. A recorded
TLC result can stand when Forma cannot extract the terms. In that case
give `["unavailable"]` in JSON. For Alloy liveness give `["none stated"]`.

### Failed conditions and accepted risk

For each [failed condition](account.md#standing) give its supplying items.
For `conforming` give the number of failed rules and list the rules and
their items under **Models**. Where no item supplies a condition, give
the applicable reason.

| Case | Condition | Reason |
| --- | --- | --- |
| A current encoding explains why the engine cannot express the claim. No fault or witness is due there. | `examined`, `controlled` and `witnessed` | `its encoding says why the engine cannot express it: <the reason>` |
| Current base evidence found a violation and a ruling in force names its surprise. | `examined` | `its base surprise is ruled: <the ruling's name>` |

Mark an accepted claim as `accepted and not examined`. Give the words
of the acceptance, who made it and when, and each premise named on the
claim page, marked carried or not carried.

<a id="box"></a>

## The box

`forma box` reports the claims the project can present with their
qualifications and the premises the developer carries. Include only the
following, in [the specified output form](presentation.md#box-output).

- **Established claims.** Give each claim with every model on which it
  is established and the [bounds and premises](account.md#basis-line)
  that apply there. Include the mechanisms below for each such model.
- **Accepted claims.** Include a claim labelled `accepted` only while
  every premise its page names is carried. Mark it as
  `accepted and not examined` and include its acceptance and premises
  as on the [basis line](account.md#basis-line).
- **Carried premises.** Include every premise whose carry counts,
  including bounds, strikes, store premises and spans. Give the
  statement and falsifier, who carried the premise and when. For a
  choice premise give the pick.

Order claims by entry name, their models by key and the list of carried
premises by premise name.
[No run discharges a premise](SPEC.md#what-forma-does-not-do).
An uncarried premise prevents [establishment](account.md#standing) on
each model that depends on it. If the claim page names that premise,
even acceptance cannot admit the claim to the box.

### Mechanisms and the brief

Under each established claim on a model, list every mechanism added to
that model by a completed repair of a [real finding](decisions.md#rulings)
whose ruling remains in force. Order by ruling name, then by mechanism
in UTF-8 byte order. For each mechanism give the ruling's name and the
wording for the `brief` decision on that repair.

| Decision in force | Wording |
| --- | --- |
| `stated` | `the brief states it (<addresses>)` with the addresses separated by `, ` |
| `accepted` | `not in the brief, accepted (<why>)` with the developer's words |
| None | `not in the brief` |

The Markdown opens with the level-1 heading
`What the software may be said to guarantee`. Forma reserves the word
`guarantee` in its own output for this heading. Preserve the developer's
names and sentences as written. End with the
[nine limits](account.md#cannot-know).

<a id="diff"></a>

## The diff

`forma diff [<commit or folder>]` [compares](SPEC.md#tracking) the
design account now with the account of an earlier copy. The comparison
covers only the two copies. It cannot establish when differences arose
or in what order.

### Choosing the earlier copy

- **Existing folder.** Read the folder as a project. Resolve the path
  from the caller's working directory. A folder takes precedence over
  a commit of the same name and requires no repository.
- **Any other argument.** Resolve it as a commit in the Git repository
  containing the project folder.
- **No argument.** Take the latest decision now in the project. Order
  decisions by time and then by [decision name](decisions.md#decision-file).
  In the history of the checked-out commit, use the most recent commit
  that added that decision's file.

For a commit use the files as Git stores them at the project folder's
path in that commit's tree. If the path is absent, use an empty project.
Only the diff reads an earlier tree. [Explorer](account.md#explorer-graph)
also reads revision identifiers when computing the graph generation.

Refuse a commit comparison if the project is outside a Git repository
or Git cannot resolve the commit. Refuse the default comparison if
there is no decision or no commit in the checked-out history added the
latest decision's file. An existing folder remains a valid alternative.

### Computing both accounts

The running version of Forma applies the [same checks](account.md#what-it-is)
and [item rules](account.md#items) to each copy, using that copy's own
files. Apply these exceptions on both sides.

- For each question asked in that copy, use the engine, runtime,
  library and Forma versions in its evidence. Apply only
  [currency checks 1 and 2](evidence.md#currency). Each project file in
  the basis must still count and have the recorded SHA-256. Each entry
  must still exist at its recorded pin. Do not compose generated files
  again. A version or composition change alone can invalidate evidence
  in `forma account` while leaving the diff unchanged.
- Read nothing from `work/`. Exclude local refusals, spending and the
  `allow` item. Treat current unanswered evidence as `unanswered`
  without comparing local engine limits.

### Lists

Give these five lists in order, using the
[diff output format](presentation.md#diff-output).

1. **Went stale** reports each of the following changes.
   - A decision in force in the earlier copy has ceased to apply.
     Give its state now or `absent`.
   - A previously current slot is no longer current. Also report each
     previously current slot or model file whose bytes differ
     (`rewritten`) or which is `gone`. A rewritten property appears
     even when the outcome stays the same.
   - Previously current evidence is now `not current`, `not asked`
     or `absent`.
   - A claim has lost standing on a model where it was established,
     even if established elsewhere.
2. **Changed outcome** compares questions asked in both copies with
   evidence in both. Give both outcomes where they differ, even if
   the evidence is stale. Include the property for a violation, the
   step for a refusal and the reason for an unanswered result.
3. **Opened** gives each item and surprise present only now.
4. **Closed** gives each item and surprise present only then.
5. **Waits for the developer** gives every current item the developer
   may supply, at its [checkpoint](account.md#waits). This list stands
   on its own, without grouping by change.

### Grouping by change

Within each of the first four lists, group lines by the changes they
depend on. Use the following kinds of change in order, then order by
reference within each kind.

| Change | Compare by | Include when |
| --- | --- | --- |
| `passage` | Address | The passage hash differs or one copy lacks the passage. |
| `entry` | Entry name, including journeys Forma adds | The pin differs or one copy lacks the entry. |
| `file` | Path of a model file or slot | The bytes differ or one copy lacks the file. |
| `decision` | Decision name | Only one copy has the decision. |
| `surprise` | Surprise name | Only one copy has the surprise. |

Use the dependencies in **either** copy. Put a line under every matching
change, once per group. Omit empty groups. Put any lines with no
matching change together in a final group headed `Under no change`
with `change` set to `null` in JSON.

| Line | Dependencies used for grouping |
| --- | --- |
| Decision | What its pin covers, including the unit's entries and their citations, and decisions that override it. A `brief` decision also depends on its ruling and the passages it names. |
| Slot or model file | The file's own bytes and, for a slot, the entries pinned by its receipt. |
| Evidence or changed outcome | The files and entries in the basis. If a question is no longer asked, also consider the items for the model's failed journey rules. |
| Claim on a model | The claim's entry, the bases of its questions on that model, the items supplying failed conditions and surprises opened on the model. |
| Item opened or closed | The subject and references behind its `why`, including decisions on that subject that opened or closed the item. |
| Surprise opened or closed | The surprise itself and the files and entries in its basis. |

For example, a changed passage can change the pin of an entry that
cites it. A decision on the entry's unit can appear under both changes.
Evidence that pins the entry appears under the entry change. That pin
alone does not put the evidence line under the passage.

The Markdown states the limit of the comparison and ends with the
[nine limits](account.md#cannot-know).

<a id="cannot-know"></a>

## What the account cannot know

The reading, the box and the diff always end with these nine sentences
in this order.

1. "An engine checks the encoding, not its fidelity to the design; fidelity rests
   only on the journeys a model passes."
2. "A result holds within its stated bounds only, and a lifecycle engine result at
   phase level only."
3. "A `CHOOSE` in a model that its bounds do not record as a trade is not seen."
4. "Staleness follows citations, so a dependence nobody cited is not tracked."
5. "An interaction nobody wrote down is not found."
6. "Who wrote a brief passage is not recorded."
7. "Who made a decision is as declared, and is not checked; so is the session an
   agent declares with an answer."
8. "What one machine spent or refused is not known to another, and a session known
   only by answers refused is known only where it submitted."
9. "What an agent spends inside its own work is not seen: only the answers it
   submits count against the allowance."

<a id="commands"></a>

## Commands

Each command reads the [selected project](project.md#commands) and
[writes nothing in it](door.md#lock). With `--json` it returns one JSON
object. Each uses the [account inputs](account.md#what-it-is) subject
to the qualifications below.

| Command | Reading |
| --- | --- |
| `forma missing` | This machine's allowance and the [items](account.md#items), including local refusal reasons. |
| `forma account [<part, span or thing>]` | The [reading](presentation.md#reading) for the project or the selected scope, with local allowance and refusals. Name a part or span by its key and a thing by `<part or span>/<kind>/<key>`. |
| `forma box` | The [box](account.md#box), independent of local spending and refusals. |
| `forma diff [<commit or folder>]` | The [diff](account.md#diff) between the earlier copy and the project now. |
| `forma explore --json` | The [graph](account.md#explorer-graph) with the shared examination reading, both design readings and local information. JSON is required. |

### Order of missing work

`forma missing` gives each item once, in the group of its first supplier.
Start with the allowance and any local `allow` item. Then give agents'
answers, design runs, developer items and finally `change:` items whose
only supplier is `anyone`. Apply the
[checkpoint order and display settings](account.md#waits) to developer
items, including `brief:` at `carry or allow`.

Within a group take items in name order. Before placing each item,
place its prerequisites from the same group in name order, applying
the same rule to each. Skip items already placed. For example,
`confirm:parts` precedes every confirmation in its group that waits for
it. The [JSON output](presentation.md#missing-output) gives `here` and
the full `items` list in display order, including the items beyond the
inbox cap.

### Items in JSON

Use the following fields wherever the account gives an item in JSON.

| Field | Value |
| --- | --- |
| `item` | The item's name. |
| `supply` | The list of permitted suppliers in [table order](account.md#items), using the forms below. |
| `on` | Use `intake` and `allow` for those two items and the surprise name alone for reduction and weaker-form runs. Otherwise use the text after the item's first colon, keeping the decision and model together for `repair:<decision>/<model>` and `brief:<ruling>/<model>`. |
| `why` | The case where the [item table](account.md#items) gives one. If several apply together, give each once in table order, separated by `, `. Otherwise omit the field. |
| `found` | For `model:`, `restate:`, `findings:` and `change:`, the finding in the words of the owning contract. For `explain:` of a [surprise sent back first](evidence.md#sent-back), the reason. For `allow` with `engine`, the engines short of time or memory. Omit when absent. |
| `waits` | The prerequisite item names in [waiting order](account.md#items). Omit when empty. |
| `refused` | [This machine's reasons](door.md#scratch) for refusing answers to the item. Omit when absent. |

Each supplier has one of four forms.

- `{"by": "agent", "answer": <kind>}`
- `{"by": "run"}`
- `{"by": "developer", "decision": <kind>, "checkpoint": <checkpoint>}`
- `{"by": "anyone"}`

For the developer use a [decision kind](decisions.md#kinds), including
`brief`, and the corresponding [checkpoint](account.md#waits). For a
`change:` item, give the agent first where an answer can hold the file.
Use `restate` for a page, `model` for `model.md` or an engine file,
`slot` for a slot and `explain` for an explanation or weaker form.
Always include `anyone` last for a `change:` item.

### Refusals

Apply the [common refusal rules](project.md#commands) and the
[diff refusals](account.md#diff). Refuse `forma account` if the argument
names no part, span or thing. A folder under `design/` can still identify
a removed thing through its retained decisions. A
[journey Forma adds](design.md#code-journeys) can be selected as
`<part or span>/journeys/<key>` without a folder. Refuse `forma explore`
without `--json` or if the graph cannot be computed.

On refusal, write nothing, exit with status 1 and give each reason.
With `--json` return `{"refused": [<reason>, ...]}`.

<a id="explorer-graph"></a>

## The explorer graph

`forma explore --json` prints one JSON object for [Explorer](project.md#explore)
and exits. The graph exposes the account and the record from which Forma
computed it. Under the [shared computation rule](SPEC.md#responsibility),
standing, journey rules, currency reasons, causes and repair routes come
from that computation. Neither the graph nor its reader adds a reference,
finding or judgement.

### Object and modes

| Field | Value |
| --- | --- |
| `format` | `1` |
| `generation` | The digest identifying the project name, inputs and versions used for the computation |
| `computedAt` | The UTC time of the completed computation |
| `project` | The project folder's name |
| `formal` | The [project reading](checks.md#reading) returned by `forma read --json`, shared by both modes |
| `versions` | The versions and digests used to identify the generation |
| `inputs` | The inventory under `design/` and `models/`, each entry with a project-relative `path` and `sha256` |
| `local` | The `here` field of this machine's [reading](presentation.md#reading), including its allowance and any `allow` item |
| `modes` | The two design readings, `here` and `recorded` |
| `cannotKnow` | The [nine limits](account.md#cannot-know) in order |

The single `formal` object contains `examinations`, `subjects` and `intent`.
It includes the revisions, native questions and results of each named
examination, the shared subjects and any Intent connections. The two
design modes use the same checked project at the time of reading.

- `here` judges design evidence against the versions on this machine.
  It includes this machine's refusal reasons on the corresponding items.
- `recorded` applies the [diff's currency rules](account.md#diff) to the
  same project as it stands. It uses the files, pins and versions in each
  basis, composes no generated files again and reads nothing from `work/`.
  No decision may rely on this mode. `forma box` always uses `here`.

Each mode contains exactly `reading`, `box`, `nodes`, `edges`, `causes`
and `diagrams`. Use the forms of `forma account --json` and
`forma box --json` for `reading` and `box`, with standing computed in
that mode. Local spending and refusals remain information about this
machine beside the two readings.

### Generation

Use the project folder's name, `inputs` and `versions` to identify a
generation. The inventory includes file contents by SHA-256 and records
directories, links and other entries so that changes of path or kind
can change the generation. A directory path ends in `/`. For a symbolic
link include the link target in the digest and, for a document or source
read through a brief link, account for its contents.

The `versions` object gives `forma` with its version and source digest,
`engines` with the engine versions, `node` with the Node.js version and
`graph` with the graph format version. It also includes these digests.

| Field | Inputs to the digest |
| --- | --- |
| `formal` | The shared examination reading, including bindings, design citations and optional Intent links |
| `work` | Local spending and refusal reasons as read by the account |
| `environment` | The toolchain inventory |
| `manifests` | Forma's package manifest and the installed versions of its declared dependencies |
| `git` | The trimmed results of `git rev-parse HEAD` and `git rev-parse --all` from the project folder, using `null` for each failed lookup |

The [Git digest](door.md#copies) can change the generation without
changing standing. The graph requires no Git repository. Examination
records contribute through `versions.formal` and have no separate rows
in `inputs`.

Check the generation before and after computing both modes. Retry if
it changes, if the examination reading or local spending and refusals
disagree with their initial digests, or if a project file read for the
account disagrees with the inventory. After three inconsistent attempts,
refuse the request without returning a partial graph.

### Nodes

Each node has `id`, `kind`, `key`, `name`, `scope` and `data`. Use the
key defined for the subject by its contract, such as a passage address,
a file's relative path or `<ruling>/<model>` for a mechanism. The `id`
is the kind, a colon and the key percent-encoded with `encodeURIComponent`.
Use the same ID for the same kind and key in either mode. The `scope`
is the associated part or span, or `null`. The `data` object contains
only fields of that kind.

| Kind | Content of `data` |
| --- | --- |
| `passage` | Text as written, canonical text and hash, references from entries and part-list rows that cite it, and each omission with the portion omitted, reason and confirmation. Use canonical text if the written text cannot be read. |
| `unit` | The unit's entries, pin and confirmations. |
| `entry`, `boundary` | Fields, citations, origin, references, pin and confirmation. Include standing for a claim and the walk for a journey. Identify the source of a journey Forma adds. |
| `part`, `span` | Key, purpose, citations and applicable actions, boundary, surface and omissions. |
| `model` | Engine, parts, files, Actions and Misbehaviours tables, bounds, state projection and the journey rules met or failed. |
| `slot` | Form, receipt pins, currency and reasons for loss of currency. |
| `file` | Relative path, hash, text for a text file, receipt line, whether the file counts and reasons for failure. |
| `question` | Kind, inputs, slots, expected outcome where applicable and whether Forma asks it now. |
| `evidence` | Basis, bounds, limits, result, measures, flags, currency and reasons, any retained trace and its rendering. Evidence for a question no longer asked keeps its result with `asked` and `current` both false. It supplies no current outcome. |
| `surprise` | The question, model, recorded surprise, whether it is open, any ruling, explanation, reductions and weaker forms. |
| `decision` | Kind, rows, words, showing, state, repairs and the repair route for a ruling or decline. |
| `item` | The [item fields](account.md#commands), including suppliers, `on` and applicable `why`, `found` and `waits`, with its place in the reading and any developer group. |
| `premise` | The premise, including those Forma adds, its falsifier, carry or pick and whether it counts after the basis check. |
| `mechanism` | The ruling, model, mechanisms, files whose receipt lines record them and the `brief` decision in force, if any. |

### Edges

An edge has `id`, `source`, `target`, `relation` and `data`. Both ends
must be nodes in the same mode. Each edge follows a field or pin of
the record or the account computed from it. The `data` identifies that
field or pin. Keep an unresolved reference in its source's data with
the reason. Do not infer an edge.

The `relation` must be one of the following values.

- `cites`, `names-action`, `steps-through`, `rests-on`
- `slot-of`, `written-for`, `reads`, `examines`
- `surprise-of`, `held-by`, `repairs`, `names-mechanism`
- `written-by`, `decides`, `pins`, `overrides`, `waits-for`, `carried-on`

Identify an edge by the SHA-256 of the JSON array
`[source, relation, target, data]` using compact JSON. Include each
edge once per mode.

### Diagrams

Each record in `diagrams` has `id`, `lifecycle`, `variant`, `basis`,
`picture`, `journeys` and `traces`. The [picture basis](lifecycle-tool.md#as-read)
holds the pins of the lifecycle and its actions, the picks applied,
source file hashes and the versions used to make the picture.

| `variant.kind` | Picture and associated fields |
| --- | --- |
| `as-read` | The lifecycle as read, with `name` on the diagram. |
| `fault` | Apply only the cells of one fault slot on its lifecycle model. The variant names `model` and `slot`. The diagram gives the `overlay` and its basis includes the slot path and hash. |
| `kept` | Use the picture and basis retained in the ruling's showing. The variant names the `ruling` and preserves the picture's `source`, identifying the journey or question. Include the original `showing` and the journeys kept by the ruling. |

Keep the source, basis, result and marks of each journey and trace
separate. A journey gives its walk and confirmation. A trace gives
its outcome, currency and reasons. Its evidence retains its own basis
even when displayed on a picture of the current lifecycle.

If a ruling's showing keeps no structured picture, give one `kept`
record with `lifecycle`, `basis` and `picture` set to `null`, the
`reason` and the original `showing`. Never reconstruct a missing
historical picture from the current lifecycle.

### Causes

Each cause in `causes` has `id`, `says`, `items` and `lines`. Give one
line per failed condition of a claim on a model and per failed journey
rule. If a claim's own `cover:` item is in the list of missing work,
include a `coverage` line with `model` set to `null`.

1. Follow each supplying item's `waits` to items that wait for nothing.
   Show a missing dependency or a cycle explicitly.
2. For a ready item give its `why` and any `found` information. Use its
   name when it has no reason. For a run due because its evidence is
   stale, include each currency reason.
3. Where no item supplies the condition, keep the account's reason.
4. Give each line all its cause IDs. Include the line once under each
   cause, even if several paths lead there. Sort causes by decreasing
   number of distinct lines, breaking ties by ID.
