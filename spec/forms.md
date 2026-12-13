# The page forms

Agents write the [restatement](SPEC.md#the-restatement) under `design/`.
These forms define the front pages, each part's tables and the pages for
lifecycles, journeys, claims, premises and choices. Forma also
[generates premises](forms.md#code-premises) from the entries and models.

The [design contract](design.md) defines filing, checks, pins and changes.
Under the [division of responsibility](SPEC.md#responsibility), Forma
checks the forms and references. The developer judges whether the entries
capture the brief.

<a id="page-rules"></a>

## Shared rules of the pages

Each page must be a UTF-8 Markdown file in CommonMark with tables enabled.
It must have exactly one level-1 heading, starting on the first line,
and no front matter. After the heading, supply only the blocks specified
for that page, in the order given.

**Keys.** A key must match `[a-z][a-z0-9]*(-[a-z0-9]+)*`. Use lowercase
ASCII letters, digits and hyphens. Start with a letter and never end
with a hyphen or use two hyphens together. A thing's folder name gives
its key. A keyed row gives its key in the designated cell.

- Entry keys must be unique within their kind in a part or span.
  Premises and boundary rows share one set of keys because
  [`Rests on`](forms.md#claims) can name either.
- Parts and spans must have distinct keys.
- No action may use `phase` as its key. The lifecycle matrix reserves
  that name for its `Phase` column.

**References.** An entry reference must identify an entry of the kind
the field requires. Within a part, use the bare key for an entry of that
part and `<part>/<key>` only for an entry of another part. In a span,
always use `<part>/<key>`. A span contains no entry these references can
name. Records that give an entry's full name use the
[entry naming rules](design.md#pins).

**Cells.** Trim each cell. If the entire cell is one code span, read
its contents without the backticks.

- Each cell must contain text unless it is in an action column of a
  [lifecycle matrix](forms.md#lifecycles). Use `-` where the form marks
  a field as inapplicable.
- Separate list items with exactly `, `. An item must be non-empty and
  contain no comma or surrounding whitespace. Use `none` for an empty
  list where permitted. A free-text cell may contain commas.
- Write a literal `|` as `\|`, even in a code span. Forma reads it as
  `|`. A row with more or fewer cells than columns is a form error.
  Forma identifies the row in the error.

**Tables.** Supply exactly the columns specified, in any order. Match
column names case-insensitively after trimming. A missing, extra or
repeated column is a form error. A field table has the form
`| Field | Value |` with one row per specified field, each exactly once.
Match field names in the same way as column names.

In a lifecycle matrix, match the `Phase` column by the ordinary rule and
the action columns exactly by key. A repeated action column or phase
name fails [resolution](design.md#at-read) under check 2. A repeated
`Phase` column is a form error.

**Citations and origin.** Each entry must give one or more
[passage addresses](design.md#passages) in `Cites`, except an omission,
which gives its address in `Passage`. Where the form includes `Origin`,
use `stated` for a direct restatement of the cited documents and `added`
for an entry that goes beyond them. An entry citing only supplied
sources always counts as [an addition](design.md#coverage).

<a id="front-pages"></a>

## The part list and the front pages

A part is one component of the system. The agent proposes the parts and
the [developer](SPEC.md#the-developer) confirms them. The front pages are
`design/README.md` and the `README.md` of each part and span. Agents
supply all front pages. Forma never generates one. The reading order
may omit entries.

<a id="part-list"></a>

### `design/README.md`

After the level-1 heading, give the part list `| Part | Purpose | Cites |`
and then the [reading order](forms.md#reading-order) of the parts and
spans. Forma ignores the heading text.

```markdown
# Export ticket

| Part | Purpose | Cites |
| --- | --- | --- |
| export-ticket | Examines how a ticket grants one durable receipt while keeping expiry, overlapping request keys and receipt retrieval distinct. | design/brief/overview.md#purpose, design/brief/overview.md#claim-design |

1. [Export ticket](parts/export-ticket/)
```

Give one row per part with its key, one sentence describing its purpose
in the developer's terms and its citations. Only this table defines
the part's purpose. Each row must correspond to a folder
`design/parts/<part>/` containing a `README.md`, and each such folder
must have a row. The table alone forms the [unit `parts`](design.md#units).
The reading order contributes nothing to its pin.

<a id="part-readme"></a>

### A part's `README.md`

Use the part's name in the developer's terms as the level-1 heading.
Follow it with the [reading order](forms.md#reading-order) of the part's
things. The folder may contain only its `README.md`, [part tables](forms.md#part-tables),
[thing folders](forms.md#thing-pages), [receipt](door.md#receipts)
and [`decisions/`](decisions.md#filing).

<a id="spans"></a>

### Spans and a span's `README.md`

The folder `design/spans/<span>/` can group claims and journeys about
several parts. The [declared surfaces](forms.md#surface) determine which
parts form a span. The [parts of a claim or journey](design.md#filing)
depend on its contents. A claim or journey about one part may be filed
in a span. One about several parts may be filed in a part. The span
folder contributes nothing to `parts`. The developer does not confirm
its purpose.

Use the span's name as the level-1 heading, then one paragraph stating
its purpose in one sentence, then the [reading order](forms.md#reading-order).
The folder may contain only `README.md`, [`journeys/` and `claims/`](forms.md#thing-pages),
its receipt and `decisions/`.

<a id="reading-order"></a>

### The reading order

Use an ordered list with exactly one link and no other content per item.
Omit the list if it would be empty. Each destination must name an
existing folder with a page, relative to the front page and ending in
`/`.

| Front page | Permitted destinations |
| --- | --- |
| `design/README.md` | `parts/<part>/` or `spans/<span>/` |
| A part's or span's `README.md` | `<kind>/<key>/` for one of its things |

Only the sequence of destinations determines the order. Ignore link
text and list numbers. A page may list all eligible destinations or
any subset. A [generated journey](design.md#code-journeys) has no page
and cannot be listed.

Read listed destinations first, in order of first appearance. Then read
the remaining parts and spans by key, or the remaining things, including
generated journeys, by key. Compare keys in Unicode code-point order.
For things with the same key, use the order lifecycles, journeys,
claims, premises, choices. A redirect that adds a journey leaves the
front page unchanged. The journey follows the listed things until an
answer lists it.

<a id="part-tables"></a>

## A part's tables

Each table file begins with a level-1 heading whose text Forma ignores.
The table follows the heading, except in [`boundary.md`](forms.md#boundary),
where each table has its own section. A table may have no rows. A missing
table file contributes no rows.

<a id="actionsmd-m69"></a>
<a id="actions"></a>

### `actions.md`

`| Action | Actor | Sentence | Cases | Guard | Origin | Cites |`

| Column | Value |
| --- | --- |
| Action | The action's key |
| Actor | A reference to a boundary row of kind `actor`, `service`, `queue` or `clock` in any part |
| Sentence | One sentence stating what the action does in the developer's terms |
| Cases | `none`, or at least two distinct case names when different inputs lead to different phases. Each name must be a key. |
| Guard | `none`, or the condition on data that the action requires in addition to the entity's phase, in the developer's terms |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

A [move](forms.md#lifecycles) for an action with a guard is a guarded
transition. Each [lifecycle](forms.md#lifecycles) of the part must place
each action in its matrix or list it in `Unaffected`. Forma checks
[placement](design.md#restate-checks) across the whole part.

<a id="boundarymd-m74"></a>
<a id="boundary"></a>

### `boundary.md`

After the level-1 heading, give `## Boundary` with the boundary table
and then `## Surface` with the [surface table](forms.md#surface). Each
section is optional. A missing section contributes no rows.

`| Row | Names | Kind | Side | Seam | Isolation | Reads | Writes | Origin | Cites |`

| Column | Value |
| --- | --- |
| Row | The row's key |
| Names | What the row represents, in the developer's terms |
| Kind | `actor`, `service`, `store`, `queue`, `clock` or `entity` |
| Side | `machine` or `world` |
| Seam | For a `world` row of kind `actor`, `service`, `queue` or `clock`, one of `request-response`, `webhook`, `queue`, `clock` or `person`. Otherwise `-`. |
| Isolation | For a `store`, one of the [isolation names](forms.md#store-premises) below. For all other kinds, `-`. |
| Reads | For a `store` or `entity`, a list of references to its readers or `none`. For all other kinds, `-`. |
| Writes | For a `store` or `entity`, a list of references to its writers or `none`. For all other kinds, `-`. |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

A reader or writer must be a boundary row of kind `actor`, `service`,
`queue` or `clock` in any part. Give the isolation level by the name the
store uses. Use `unknown` until the developer names the level in the brief.

Each world row with a seam has the [full misbehaviour menu](forms.md#menu).
Keep the key when revising a row. Forma [tracks dependencies](SPEC.md#tracking)
through [pins](design.md#pins). A change to the row can invalidate the
records that depend on it.

<a id="surface-and-the-span-of-two-parts-m75-m178180"></a>
<a id="surface"></a>

### Surface and the span of two parts

`| Direction | Name | Cites |`

| Direction | Name |
| --- | --- |
| `emits` | The key of a new event of this part |
| `consumes` | An emitted event's key if this part emits it, otherwise `<part>/<event>` |
| `reads`, `writes` | A reference to a boundary row of kind `store` or `entity` |
| `calls` | A reference to a world row of kind `actor` or `service` |

A surface row has no key or `Origin`. Its direction and name together
identify it and must occur at most once per part. It counts as stated
unless it [cites only supplied sources](design.md#coverage).

Two distinct parts form the span `<part>+<part>`, with the part keys in
Unicode code-point order, if any of the following holds.

- One emits an event the other consumes.
- Each reads or writes the same store or entity row.
- Both call the same world row.

Only declared surfaces form spans. Matching words and span folders
have no effect. The [span rule](account.md#journey-rules) determines
what the span requires.

<a id="omissionsmd-m77"></a>
<a id="omissions"></a>

### `omissions.md`

`| Passage | Reason |`

Give one row per passage deliberately left out of the restatement.
`Passage` is its address, which may name a source without valid provenance.
`Reason` explains why the part omits the passage or which portion it
omits. A part may list each passage at most once.

Use a [choice](forms.md#choices) for a question the brief leaves open
that changes what the software does. Use a [premise](forms.md#premises)
of class `omission` for the assumption that something the brief leaves
unsaid does not matter.

<a id="thing-pages"></a>

## Thing pages

A **thing** is a lifecycle, journey, claim, premise or choice with its
own page. Use `<kind>/<key>/README.md` under the part or span. In a part,
`<kind>` is `lifecycles`, `journeys`, `claims`, `premises` or `choices`.
A span permits only `journeys/` and `claims/`.

The folder name supplies the key. Use the thing's name in the developer's
terms as its level-1 heading. The folder may contain only the page,
its receipt and `decisions/`. A folder without a page defines no thing.
A [removed thing](design.md#removal) retains its `decisions/`.

<a id="lifecycles-m70"></a>
<a id="lifecycles"></a>

### Lifecycle page

The field table follows the heading. The matrix follows the field table.

```markdown
# Ticket state

| Field | Value |
| --- | --- |
| Entity | ticket |
| Initial | active-unclaimed |
| Ends | none |
| Unaffected | none |
| Origin | stated |
| Cites | design/brief/overview.md#claim-design |

| Phase | check | complete | return-receipt | fetch-receipt | expire |
| --- | --- | --- | --- | --- | --- |
| active-unclaimed | active-unclaimed | active-claimed | None. | None. | expired-unclaimed |
| active-claimed | None. | active-claimed | active-claimed | active-claimed | expired-claimed |
| expired-unclaimed | None. | expired-claimed | None. | None. | None. |
| expired-claimed | None. | expired-claimed | expired-claimed | choice:fetch-after-expiry | None. |
```

| Field | Value |
| --- | --- |
| Entity | A reference to a boundary row of kind `entity` in any part |
| Initial | A phase, or `<phase>, entered by <action>` where the action creates the entity. Give the action's key in this part. |
| Ends | A list of phases or `none` |
| Unaffected | A list of this part's action keys for actions that neither depend on nor change the phase, or `none` |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

The matrix has the form `| Phase | <action> | … |`. Include one `Phase`
column and one column for each action of the part except those in
`Unaffected`. Columns may appear in [any order](forms.md#page-rules).
Give exactly one row per phase. Each phase name must be a key. `Initial`
and `Ends` must name phases in the matrix.

| Cell or case outcome | Meaning |
| --- | --- |
| A phase of this lifecycle | The action is admitted and leads to that phase. |
| `None.` | The action is refused. |
| `choice:<key>` | A choice of this part poses the outcome. Use no space after the colon. |
| Empty | The transition is unspecified. |

For an action without cases, give one outcome or leave the cell empty.
For an action with cases, leave the whole cell empty or give exactly one
`<case>: <outcome>` per case, separated by `<br>`. An individual case
may have an empty outcome.

A **move** gives a starting phase, an admitted action, its case if it has
cases, and the resulting phase. A lifecycle can name only its own part's
actions. Represent another part's effect by the local action that receives it.

<a id="journeys-m71"></a>
<a id="journeys"></a>

### Journey page

After the heading give the field table, the start table when needed and
the steps table, in that order.

| Field | Value |
| --- | --- |
| Polarity | `should happen` or `must not` |
| Expected end | For `should happen`, describe the end in the developer's terms. A dash alone is invalid. For `must not`, give `-`. |
| Refused step | For `must not`, give the number of the step that must be refused, as written in `Step`. For `should happen`, give `-`. |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

**Start table.** Use `| Lifecycle | Entity | Phase |` to specify where
entities start, including any start away from an initial phase. Each
row gives a lifecycle reference from any part, the name of an entity in
the journey and its phase in that lifecycle. List each entity at most
once per lifecycle.

Apply the [stepping rule](lifecycle-tool.md#stepping) separately to each
entity without a start row in a lifecycle. It starts in the initial phase
unless the lifecycle is `entered by` an action. In that case the entity
is absent until entry, even if another entity has a start row.

**Steps table.** Give one or more steps in the form
`| Step | Actor | Action | Arguments | Entity | Case |`.

| Column | Value |
| --- | --- |
| Step | `1`, `2` and so on in order, without gaps or leading zeroes |
| Actor | Who acts, in the developer's terms |
| Action | A reference to an action of any part |
| Arguments | The arguments in the developer's terms |
| Entity | If any lifecycle the step [moves](lifecycle-tool.md#stepping) has more than one named entity, the name of the entity the step acts on. Otherwise `-`. |
| Case | One of the action's cases if it has cases. Otherwise `-`. |

**Reserved keys.** A journey page's key must never begin with `reach-`
or `kept-`. For each choice of the same part, the keys `<choice>-a`,
`<choice>-b`, `<choice>-not-a` and `<choice>-not-b` are also reserved
for [generated journeys](design.md#code-journeys).

<a id="claims-m72"></a>
<a id="claims"></a>

### Claim page

A claim gives the property and what is at stake. Only the field table
follows the heading.

```markdown
# At most one receipt

| Field | Value |
| --- | --- |
| Sentence | At most one distinct receipt is ever created for a ticket across all request keys, including overlapping checks and lost replies. |
| Kind | safety |
| Stake | A ticket intended for one successful claim could grant multiple durable receipts. |
| Rests on | atomic-completion, stable-identities, store:records |
| Parts | export-ticket |
| Origin | stated |
| Cites | design/brief/overview.md#purpose, design/brief/overview.md#required-behavior |
```

| Field | Value |
| --- | --- |
| Sentence | The property in the developer's terms |
| Kind | `safety`, `liveness` or `structure` |
| Stake | What someone outside the machine loses if the property fails |
| Rests on | A list of the references below, or `none` |
| Parts | One or more part keys naming every part the claim concerns, wherever it is filed |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

A `Rests on` item can name a premise page or a boundary row in any part.
Name each row the claim relies on so that changes to the referenced
content affect the claim's pin. For a [generated premise](forms.md#code-premises)
about what a store permits, prefix the store row reference with `store:`.
For a decision between alternatives, prefix the choice reference with
`choice:`. Each claim must name the dependencies it has. Forma infers
none from the wording.

A liveness claim must rest on at least one premise of class `fairness`.

<a id="premises-m73"></a>
<a id="premises"></a>

### Premise page

Use one page per premise, however many claims rest on it. Only the
field table follows the heading.

| Field | Value |
| --- | --- |
| Statement | The assumption in the developer's terms |
| Class | `world`, `promise` (a promise of another part), `fairness`, `atomicity`, `bound` or `omission` |
| Why not examined | `impossible`, `not worth the cost` or `not verifiable here`, alone or followed by `: ` and a reason |
| Falsifier | The observation that would break the assumption |
| Provider | For `promise`, the key of the other part that makes the promise. Otherwise identify who outside the machine the design relies on. |
| Origin | `stated` or `added` |
| Cites | Passage addresses |

Only Forma [generates premises](forms.md#code-premises) of class
`store phenomena`, `choice` or `span`. A premise page of class `bound`
explains in the developer's terms why the bounds suffice for the claims
that rely on it. The developer [carries](decisions.md#carry) each claim's
bounds on each model separately as a `bound:` premise.

<a id="choices-m76"></a>
<a id="choices"></a>

### Choice page

An agent poses a choice when the brief leaves an interpretation open,
including when a story, a source and a rule disagree. The agent describes
both readings as alternatives and recommends one. Only the developer's
pick settles the choice. The agent must leave both readings out of the
restatement as independent entries.

Give the following field table after the heading.

| Field | Value |
| --- | --- |
| Question | The question in the developer's terms |
| Recommendation | `a` or `b`, then `: ` and the reason |
| Cites | Passage addresses |

Follow it with `## a` and `## b`, in that order. Give each alternative
the [tables of a journey](forms.md#journeys), omitting `Origin` and
`Cites` from its field table. Include its start table if needed, then
its steps.

**Effects.** If the choice poses any cell or case, append an effects
table to each alternative after its steps. Use
`| Lifecycle | Phase | Action | Outcome |`. Give one row for each
affected cell. `Lifecycle` is the key of a lifecycle of this part.
`Phase` and `Action` identify a cell of its matrix.

- Where the choice poses the whole cell, give a single
  [outcome](forms.md#lifecycles) in `Outcome`. Use `None.` for refusal
  or a phase for admission.
- Where the choice poses individual cases, give `<case>: <outcome>` once
  for each posed case in that cell, separated by `<br>`. All other cases
  retain their outcomes.

Both alternatives must supply outcomes for exactly the cells and cases
marked `choice:<this key>`. An effect must never supply a further `choice:`
outcome.

**Differences.** The alternatives must differ. Compare fields by name
and compare start rows, steps and effects in row order. Ignore source
line numbers. For example, an operation represented as a single step in
one alternative and as a start and a completion in the other poses a
choice of atomicity.

The alternatives **differ at one step** only when all these conditions
hold for their journeys.

1. Both have polarity `should happen` and the same expected end.
2. They have the same start rows in any order and the same number of steps.
3. Corresponding steps have the same actor, arguments and entity.
4. Exactly one step differs in action, case or both. All other actions
   and cases agree.

In that case the pick also adds the other alternative as a
[must-not journey](design.md#code-journeys) refused at the differing
step. The comparison uses the journey tables alone. A choice's key must
never end in `-not`, to keep the [generated keys](design.md#code-journeys)
distinct.

<a id="premises-code-adds"></a>
<a id="code-premises"></a>

## Generated premises

Forma generates premises for store rows, choices, menu items, spans and
claims' bounds. A generated premise has no premise page. The
[carry rules](decisions.md#carry) and [pick rules](decisions.md#pick)
define what each decision pins and how the developer carries the premise.

<a id="store-premises-m74"></a>
<a id="store-premises"></a>

### Store premises

Each store row gives the premise `store:<part>/<row>` of class
`store phenomena`. It states that the store permits exactly the anomalies
listed for its isolation level and prevents the rest. Treat an anomaly
as permitted when the store's behaviour leaves it in doubt.

| Isolation | Permits |
| --- | --- |
| `read uncommitted` | dirty read, read skew, lost update, write skew, phantom |
| `read committed`, `postgres read committed`, `oracle read committed`, `sql server read committed` | read skew, lost update, write skew, phantom |
| `snapshot isolation`, `postgres repeatable read`, `oracle serializable`, `sql server snapshot` | write skew, phantom |
| `mysql repeatable read` | read skew, lost update, write skew, phantom |
| `sql server repeatable read` | read skew, phantom |
| `serializable`, `postgres serializable`, `sql server serializable`, `mysql serializable`, `cockroachdb serializable` | none |
| `unknown` | every anomaly above |

The table treats snapshot isolation as aborting lost updates. MySQL
repeatable read permits them. Its premise also permits read skew because
a transaction can combine a snapshot read with a locking read of newer
data. SQL Server repeatable read prevents write
skew on items, permits phantoms on predicates and can permit read skew.
Duplicate writes fall outside these isolation anomalies. No isolation
level prevents them. That requires an idempotency mechanism.

Construct the statement, falsifier and provider as follows.

| Field | Value |
| --- | --- |
| Statement | `<the row's Names> permits exactly <the anomalies> and prevents the rest.` |
| Falsifier | `an observed prevented anomaly` |
| Provider | `the store's documented and measured isolation` |

For `<the anomalies>`, list only the permitted anomalies, in the order
dirty read, read skew, lost update, write skew, phantom. Separate them
with `, `. If none is permitted, use `no anomaly`.

A claim relying on what the store permits must include
`store:<reference to the row>` in `Rests on`. A reference to the boundary
row alone does not name this premise. The [carry](decisions.md#carry)
pins the statement, falsifier and provider.

<a id="choice-premises-m201"></a>
<a id="choice-premises"></a>

### Choice premises

Each choice gives one premise `choice:<part>/<choice>` of class `choice`.
The [pick in force](decisions.md#pick) carries it unless a ruling revokes
that carry. Revocation leaves the pick in force for the journeys and
cells. A claim that depends on the choice must include
`choice:<reference to the choice>` in `Rests on`. The premise binds every
such claim.

<a id="struck"></a>

### Struck misbehaviours

Each item on a world row's [menu](forms.md#menu) has a premise of class
`world`. The premise states that the row never performs the item.
The developer may [carry the premise](decisions.md#carry) to strike the
item. Listing a premise in the reading does not itself strike the item.

<a id="what-each-premise-code-adds-says"></a>
<a id="premise-says"></a>

### Statements, falsifiers and providers

The [reading](presentation.md#reading) gives each premise's class,
statement, falsifier and provider, including those of menu items the
developer has never struck. The [box](account.md#box) includes a premise
only while its carry counts. The Markdown box gives all four fields.
The JSON box gives the statement and falsifier with the decision details.

Forma also generates one premise for each [span](forms.md#surface) and
one for each claim's [bounds](engines.md#bounds) on each model covering
its parts. The claim rests on those bounds where its encoding is a
property. For a TLC liveness claim, omit the `constraint` row.

| Premise | Class | Statement | Falsifier | Provider |
| --- | --- | --- | --- | --- |
| `store:<part>/<row>` | `store phenomena` | [Store statement](forms.md#store-premises) | [Store falsifier](forms.md#store-premises) | [Store provider](forms.md#store-premises) |
| `choice:<part>/<choice>` | `choice` | `<the choice's Question> Picked <a or b>.` followed by ` <its Expected end>` if the picked alternative has one. With no pick in force, use `<the choice's Question> Not yet picked.` | `a pick of the other alternative` | `the developer's pick` |
| `strike:<part>/<row>/<item>` | `world` | `<the row's Names> never does <the item as the menu names it>.` | The developer's words or `an observed <item> at <the row's names>` before a carry | `the developer's strike` |
| `span:<part>+<part>` | `span` | `<each part's Purpose, in key order, joined by " and "> hold together over what they share: <each surface row naming it, as <direction> <name>, separated by ", ">.` | The developer's words or `-` before a carry | `the developer's carry` |
| `bound:<model>/<part or span>/<claim>` | `bound` | `Beyond its bounds on <model> (<each bound as <bound> = <value>, in the model's order, separated by ", ">): <the claim's Sentence>` or, for a lifecycle model, `Beyond phase level on <model>: <the claim's Sentence>` | The developer's words or `-` before a carry | `the developer's carry` |

In the [default strike falsifier](decisions.md#carry), use the item's
menu name. For a span, take both parts in key order and the relevant
surface rows of each part in its table order, with their names as written.
Use `missing <key>` for an unavailable purpose.

For strikes, spans and bounds, use the words of the latest matching
carry as the falsifier. A revoked carry keeps its words. Withdrawal
restores the falsifier that applied before any carry.

<a id="menu"></a>

## The misbehaviour menu and strikes

Every [world row with a seam](forms.md#boundary) has the entire menu.
This applies to each world actor, service, queue and clock, regardless
of the kind of seam. At each point where the row acts, the world may
perform any of these misbehaviours.

| Name in falsifiers, showings and readings | Key in `model.md` and slot paths |
| --- | --- |
| **drop** | `drop` |
| **duplicate** | `duplicate` |
| **delay** | `delay` |
| **reorder** | `reorder` |
| **fail forever** | `fail-forever` |
| **fail then succeed** | `fail-then-succeed` |
| **crash** | `crash` |
| **go silent mid-step** | `go-silent` |

**Selection.** Use the menu key in `strike:<part>/<row>/<item>` and
in its [pin](decisions.md#carry). Find the latest decision at the
current pin. The strike is in force if `Choice` is `carry` and no ruling
revokes that carry. Withdrawal, revocation or the absence of a matching
decision restores the item.

Select exclusions before checking independent support for `Basis`.
Keep those exclusions fixed throughout the [standing calculation](account.md#standing).
On a TLC or Alloy [model](SPEC.md#models-and-slots), every claim depends
on every strike for a world row of any part the model covers. If a carry
loses independent support, it reads `lapsed` and each dependent claim
fails `carried` on that model. The item remains excluded. Independent
support restores the carry without a new decision.

Strikes impose no exclusions or dependencies on a
[lifecycle model](models.md#lifecycle-model). Its claims retain their
named premises and phase-level bounds.

**TLC and Alloy.** The [Misbehaviours table](engines.md#model-misbehaviours)
must have exactly one row for each unstruck item of every world row with
a seam in a covered part. It may also have one row per struck item.
No design question requires a struck item to occur. The item has no
[misbehaviour witness slot](models.md#slots) and no `enabled` or
`misbehaviour` question. Forma keeps any existing witness file, which
[ceases to be current](models.md#slot-currency).

The engines [compose design questions](engines.md#composition)
differently when the table includes a struck row.

- TLC omits that row from the next-state relation.
- Alloy observes the row and excludes every step it matches unless an
  Actions row also matches that step. A match with another misbehaviour
  alone is insufficient. If the model's facts require an excluded step,
  the command can have no instance.

**Changes after model acceptance.** The [receipt line](door.md#receipts)
for `model.md` records the strikes in force over the covered parts when
Forma accepts the answer. A later strike permits the row to remain and
requires no Model answer or new witness for that item.

| Engine | [Operator check](models.md#model-answer) at acceptance | When a recorded strike ends |
| --- | --- | --- |
| TLC | Skip the struck row's operator. | Require a [Model answer](models.md#parts-change) even if the table already contains the row. |
| Alloy | Check the struck row's operator like any other present row. | Apply the ordinary [row requirements](engines.md#model-misbehaviours). A complete table needs no Model answer for this change alone. |
