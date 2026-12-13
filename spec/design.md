# The design folder

A [design argument](SPEC.md#the-record) starts with the brief and the
developer's [intake](decisions.md#intake). Agents restate the brief in
[fixed forms](forms.md). Forma checks the pages, resolves their references
and runs the [lifecycle tool](lifecycle-tool.md). The developer reviews
the [restatement](SPEC.md#the-restatement) against the passages it cites.

Neither a [named examination](SPEC.md#examinations) nor an
[Intent Check](SPEC.md#intent) is required. An [examination subject](checks.md#subjects)
may cite a Markdown file under `design/`. The citation records the SHA-256
of the file's bytes. It confers no design standing.

<a id="paths"></a>

## The paths this contract owns

All paths are relative to the project folder. The [project contract](project.md)
names the owners of the remaining paths. Agents can read the brief and
the pages. The developer can review them in the project, in decision
showings and in the account.

| Path | Form | Supplied by | Use |
| --- | --- | --- | --- |
| `design/brief/**` | [Brief](design.md#brief) | The developer or an agent writing directly for the developer to review | [Passages](design.md#passages), [coverage](design.md#coverage) and [pins](design.md#units-and-pins) |
| `design/README.md` | [Part list](forms.md#part-list) | An agent in a [Restate answer](design.md#restate) | Part list, checks and starting point for the reading order |
| `design/parts/<part>/README.md`, `design/spans/<span>/README.md` | [Part](forms.md#part-readme) or [span](forms.md#spans) front page | An agent in a Restate answer | Checks and reading order |
| `design/parts/<part>/actions.md`, `boundary.md`, `omissions.md` | [Part tables](forms.md#part-tables) | An agent in a Restate answer | Checks, lifecycle analysis, pins, models, evidence, decision showings and the account |
| `design/parts/<part>/<kind>/<key>/README.md`, `design/spans/<span>/<kind>/<key>/README.md` | [Thing pages](forms.md#thing-pages) | An agent in a Restate answer or Forma on a [redirect](decisions.md#redirect) | The same uses as the part tables |

In a part, `<kind>` is `lifecycles`, `journeys`, `claims`, `premises` or
`choices`. In a span it is `journeys` or `claims`. Each of these entries
with its own folder is a **thing**.

Forma writes a page only when it accepts an answer or records a redirect.
A redirect can replace an existing claim's sentence or add a journey.
Forma writes a [receipt line](door.md#receipts) for each page it writes.
A [direct edit](door.md#change), even by the developer, counts for nothing.

Each [model](SPEC.md#models-and-slots) uses the same relative path for a
thing as the design does. For example, `design/parts/billing/claims/invoice-terms/`
corresponds to `models/<model>/parts/billing/claims/invoice-terms/`.
A [journey Forma adds](design.md#code-journeys) has the model folder its
page would have, but no folder under `design/`.

<a id="brief"></a>

## The brief

Read every `.md` file under `design/brief/` as UTF-8. Match the extension
in any letter case and ignore other files. Treat each such file under
`design/brief/sources/` as a supplied source and the rest as developer
documents. Forma writes nothing here and requires no receipts.

Read a symbolic link to a file outside `design/brief/` at the link's
path. Use that path to check the extension and classify the file.
Ignore a link to a file inside the brief and read the file at its own
path.

[Agents](SPEC.md#agents) may write the brief directly. Forma records no
passage authorship. The developer can review the result through
[coverage](design.md#coverage), [citations](design.md#passages), changes
to [pins](design.md#units-and-pins) and the [showing](presentation.md#showings)
of each confirmation beside its cited passages.

Read the text as CommonMark without extensions. A table is a paragraph.
Exclude front matter, a YAML block between `---` lines at the start of
the file. A source's front matter must be a mapping that includes the
following four provenance fields. Each value must be a string containing
at least one non-whitespace character.

| Field | Value |
| --- | --- |
| `title` | The source's title |
| `author` | The source's author |
| `date` | An existing calendar date in `YYYY-MM-DD` form, `YYYY-MM` or `YYYY` when only the month or year is known, or `unknown` |
| `origin` | Where the source came from and who saved it |

A source without valid provenance remains part of the brief. Until all
four fields are valid, its passages cannot be cited and must be
[covered by omissions](design.md#coverage).

<a id="passages"></a>

## Passages

Forma [tracks](SPEC.md#tracking) each passage by its address and the
hash of its text. A heading of any level starts a passage unless it is
inside a block quote or list item. The passage includes the heading and
all subsequent blocks up to the next qualifying heading or the end of
the file. A heading inside a block quote or list item belongs to that
block. Blocks before the first qualifying heading form an opening passage.

**Address.** Use the file's project-relative path, beginning
`design/brief/`. The opening passage has that path alone as its address.
A headed passage has the address `<path>#<slug>`. Use these rules to
construct its GitHub-style heading anchor.

1. Read the heading's text without inline markup. Keep inline code as text,
   use the alt text of each image and read line breaks as spaces.
2. Convert the text to lower case. Keep only Unicode letters (category
   `L`), decimal digits (category `Nd`), spaces, hyphens and underscores.
3. Replace each space with one hyphen.
4. Assign slugs in file order. If the slug is already in use in this file,
   append `-<n>`, choosing the smallest integer `n` from 1 upwards that
   gives an unused slug.

**Hash.** Use SHA-256 on the UTF-8 bytes of the passage's canonical text.
A line ends at a line feed, a carriage return or a carriage return followed
by a line feed. Construct the text as follows.

1. Take the source of each top-level CommonMark block in order, including
   the heading and link reference definitions.
2. Outside fenced code, collapse every run of Unicode `White_Space`
   characters to one space and trim both ends. For a block containing
   fenced code at any depth, apply this rule separately to the text
   before, between and after the fences.
3. Keep each line of fenced code, including the fences, as written except
   for trailing whitespace. Join the code lines and the non-empty collapsed
   pieces of the block in source order with one line feed between them.
4. Join the canonical blocks with one blank line between them.

Rewrapping a paragraph preserves its hash. Changing only the case of a
heading changes the passage hash but preserves its address. If a rename
changes the slug, citations to an address that disappears no longer
[resolve](design.md#at-read). An uncited new address needs
[coverage](design.md#coverage). When two headings share a slug before
numbering, check which passage each address identifies after the change.

<a id="coverage"></a>

## Coverage and additions

Every entry must cite the passages it restates. Every passage of every
document and source must be covered. A page contributes to coverage
only if its [form](design.md#at-read) and [receipt](door.md#read-checks)
pass their checks. Either of the following covers a passage.

- The passage is citable and the part list, an entry on a page or a
  [journey Forma adds](design.md#code-journeys) cites it.
- An omission names the passage. This also covers a passage of a source
  without valid provenance.

After intake, the [account](account.md#items) groups `passage:` items
by address. A `passage:<address>` item requires a Restate answer. Its
reason is `uncovered` for a passage without coverage or `unresolved`
for a citation that identifies no citable passage. An item can have
both reasons. The agent chooses the part in which to restate the passage.

An entry is an addition if its `Origin` is `added` or if all its citations
are to supplied sources. A source-only entry counts as `added` even when
its page says `stated`. A citation to a developer document alongside a
source allows an entry to remain `stated`.

<a id="what-a-things-parts-are-and-where-it-is-filed"></a>
<a id="filing"></a>

## Parts and filing

A claim concerns the parts listed in `Parts`. A journey concerns the parts
whose actions its steps name. Take each distinct part once, in code-point
order. A claim or journey concerning several parts belongs to their span.

A claim or journey may be filed in a part or a span, regardless of the
number or identity of its parts. Re-filing with equivalent references
preserves the parts used to judge it and its pin. Filing has four effects.

- Resolve [bare references](forms.md#page-rules) within the filing part.
- Include a stated claim in the folder's [stated unit](design.md#units).
- File new [decisions](decisions.md#filing) and the corresponding
  [model folders](design.md#paths) under that part or span.
- Use that folder's [reading order](forms.md#reading-order).

<a id="journeys-code-adds"></a>
<a id="code-journeys"></a>

## Generated journeys

Forma adds journeys from picks, lifecycle analysis and rulings. None is
a page. An answer cannot edit or remove one directly, and a page must
never use a reserved key. Each generated journey has the
[journey form](forms.md#journeys) without a heading. A pick's journeys
also omit `Origin`.

The [lifecycle tool](lifecycle-tool.md#stepping) steps each of these
journeys. Each is a [unit](design.md#units) and counts under the same
[design rules](SPEC.md#the-ceremony) as a written journey. Each model
uses the [path](design.md#paths) `journeys/<key>/` under the appropriate
part or span. Forma files decisions on the journey in that part's or
span's [`decisions/` folder](decisions.md#filing).

| Journey | Key | Filed under | Read from | Removed with |
| --- | --- | --- | --- | --- |
| Picked alternative | `<choice>-<pick>` | The choice's part | The choice page while the [pick](decisions.md#pick) is in force | The choice |
| Other alternative when the two differ at one step | `<choice>-not-<other>` | The choice's part | The same choice page and pick | The choice |
| Offered journey | `reach-<lifecycle>--<phase>` | The lifecycle's part | The [shortest journey](lifecycle-tool.md#shortest) or the journey recorded in the confirmation | The lifecycle while generated afresh, the part when read from a confirmation |
| Kept journey | `kept-<twelve hexadecimal digits>` | The part or span named in the ruling's `Journey` reference | The ruling's [`## Kept` section](decisions.md#kept-journeys) | That part or span |

**Picks.** A pick confirms `<choice>-<pick>` with the chosen alternative's
fields, start rows and steps as written. If the alternatives
[differ at one step](forms.md#choices), the pick also confirms
`<choice>-not-<other>`. Use the other alternative's start rows and steps.
Set `Polarity` to `must not`, `Expected end` to `-` and `Refused step` to
the number of the differing step. Both journeys cite the choice's passages.

**Offered journeys.** The key `reach-<lifecycle>--<phase>` identifies the
lifecycle and phase independently of other confirmations. Neither
[key](forms.md#page-rules) can contain two consecutive hyphens, so the
separator is unambiguous. No page or other offer in the part can take
that key.

Find the [latest decision](decisions.md#in-force) whose `On` names the
offer. If it is a confirmation, read the journey from its
[`## Journey` section](decisions.md#confirm) while the part exists, even
if the confirmation has lapsed. Keep that key and those steps even if
the lifecycles now give a different shortest path. Generate no other
journey under the same key.

A lifecycle change that breaks the saved journey produces a
[conflict](lifecycle-tool.md#findings). Repair the lifecycle, pose a
choice or record a later developer decline. A decline releases the key
for a fresh offer and identifies the declined journey by pin as well as
by key.

At each read, generate the remaining offers afresh. For each confirmed
lifecycle the tool can check, consider every phase except the initial one.
Offer a journey to the phase when its key is free and both conditions
hold.

- The tool can find a [shortest journey](lifecycle-tool.md#shortest)
  to that phase through the part's lifecycles.
- No confirmed journey other than an offered one
  [reaches the phase](lifecycle-tool.md#stepping), wherever that journey
  is filed.

If a written journey reaches the phase and awaits confirmation, the offer
[waits for it](account.md#items). Use the shortest journey the tool
admitted, with no start table, and the following values.

| Field | Value |
| --- | --- |
| `Polarity` | `should happen` |
| `Expected end` | `<the entity's Names> reaches <phase>.` |
| `Refused step` | `-` |
| `Origin` | `added` |
| `Cites` | The lifecycle's citations |
| `Step` | The step number, starting at `1` |
| `Actor` | The `Names` of the action's actor |
| `Action` | The key of the action in the shortest journey |
| `Arguments`, `Entity` | `-` |
| `Case` | The step's case or `-` |

**Kept journeys.** A `model wrong` ruling keeps each
[eligible trace](decisions.md#kept-journeys) as a must-not journey in
the claim's part or span, with the last step as the refused step. The
ruling records the journey, its name and its pin in `## Kept`, or the
reason the trace is ineligible. Use the first twelve hexadecimal digits
of the surprise's basis digest in the key. Read the journey from the
ruling in force for that surprise while its part or span exists. A later
ruling replaces the earlier one as the source of the journey. Both
decisions remain on record.

A journey read from a decision retains its recorded references and
citations. If one no longer resolves, its [canonical value](design.md#pins)
includes `missing`. When the pin changes, the earlier confirmation lapses.
The journey returns to the developer if no other decision applies.

<a id="units-and-pins"></a>

## Units and pins

The [developer](SPEC.md#the-developer) confirms a **unit**. A **pin**
identifies the content of a unit or entry by the hash of its canonical
text. One confirmation can cover several entries, each with its own pin.

<a id="units"></a>

### Units

| Unit | Name | Contents |
| --- | --- | --- |
| Part list | `parts` | The table in `design/README.md` |
| Stated entries of a part or span | `<part or span>/stated` | All stated actions, claims, premises, boundary rows and surface rows together. A span has only stated claims in this unit. Omit the unit if empty. |
| Added action, claim, premise or boundary row | `<part or span>/<kind>/<key>` | One entry of kind `actions`, `claims`, `premises` or `boundary` |
| Added surface row | `<part>/surface/<direction>/<name>` | One row |
| Lifecycle | `<part>/lifecycles/<key>` | One lifecycle, stated or added |
| Journey | `<part or span>/journeys/<key>` | One journey, stated or added, written or generated |
| Omission | `<part>/omissions/<address>` | One omission |

The developer picks a choice. The choice itself has no confirmation unit.
A pick can confirm its journeys and a ruling can confirm a kept journey
at its recorded pin. Apply the [decision rules](decisions.md#in-force)
to these decisions and any separate confirmations or declines.

<a id="pins"></a>

### Canonical text, pins and entry names

Hash the UTF-8 bytes of the canonical text with SHA-256. Write the hash
as 64 lowercase hexadecimal digits. All sorting below is in Unicode
code-point order. Join lines with one line feed between consecutive lines
and none after the last.

**Fields.** Use one line `<Field>: <value>` per field, in the order given
by its [form](forms.md), regardless of the order on the page. Omit the
entry's key, `Origin` and the page heading. Keep phase and case names.
Collapse each run of Unicode `White_Space` in a value to one space and
trim the ends as for [passages](design.md#passages).

Replace each citation with its passage hash. Replace each reference
with the following text, including references in lists, cells and steps.

| Reference | Canonical value |
| --- | --- |
| Action | Its `Sentence`. Append ` (cases <its cases>)` if it has cases, then ` (guard <its Guard>)` if it has a guard. |
| Boundary row | Its `Names` followed by ` (<Kind>, <Side>, <Seam>, <Isolation>)`, including `-` for an inapplicable field |
| Premise page | Its `Statement` |
| Choice | Its `Question` |
| Lifecycle | Its entity's `Names` |
| Part, including a promise's `Provider` | Its `Purpose` from the part list |
| `store:` item in `Rests on` | `store <the row's Names>` |
| `choice:` item in `Rests on` | `choice <the choice's Question>` |
| Event emitted by this part | Its key |
| Event emitted by another part | `<event> (<that part's Purpose>)` |

On a [read](design.md#at-read), use `missing <as written>` for a
reference whose target is absent or counts for nothing, and for a citation
without a citable passage. Apply the replacement to the missing reference
within a compound value. For example, if the row in `store:records` is
missing, the value is `store missing records`. For an omission, use the
hash of any existing passage, even one that cannot be cited. Use
`missing <as written>` if the passage no longer exists.

Sort the items of each list **after** replacement and join them with
`, `. A list written `none` gives the empty string. Keep the space after
the field's colon even when its value is empty. A `Guard` of `none` is
a literal value.

**Additional lines and special fields**

- For a lifecycle, write `Initial` as `<phase>` or
  `<phase>, entered by <action>`. After the fields append one
  `Cell: <phase> | <action> | <outcome>` line per cell. Sort these lines.
  An outcome is a phase, `None.`, `choice <the choice's Question>` or
  `(empty)`. For a cell with cases, sort the `<case>: <outcome>` strings
  and join them with `; `. An unspecified case outcome is `(empty)`.
- For a journey, append one `Start: <lifecycle> | <entity> | <phase>`
  line per start row, sorted. Then append
  `Step <n>: <actor> | <action> | <arguments> | <entity> | <case>` for
  each step in step order.
- For a choice, take `a` then `b`. Write `Alternative a` or `Alternative b`
  on its own line, followed by that alternative's journey lines without
  `Origin` or `Cites`. Append one
  `Effect: <lifecycle> | <phase> | <action> | <outcome>` line per effects
  row, sorted within the alternative. Use the same outcome forms as for
  cells.
- An omission has exactly two lines, `Passage: <its passage's hash>`
  and `Reason: <its reason>`, in that order.

**Unit text.** Use the entry's own text for an individual unit. Construct
the two collective forms as follows.

- For `<part or span>/stated`, prefix each entry's text with a line
  giving its kind, `actions`, `claims`, `premises`, `boundary` or `surface`.
  Sort the complete prefixed texts and join them with one line feed.
- For `parts`, write `Purpose: <purpose>` and `Cites: <hashes>` on
  consecutive lines for each row. Sort the complete two-line texts and
  join them with one line feed.

**Effect of a change.** A unit's pin hashes its unit text. An entry's
pin hashes only its own text, whichever unit contains it. Changing the
canonical rules requires a change to this contract. It can change pins
and cause decisions to lapse just as a change to the text can.

Renaming an entry key or a page heading, re-filing with equivalent
references, reordering lists or unordered table rows and rewrapping a
paragraph preserve the entry pin. A change to a field, a referenced value
or a cited passage changes the pin when it changes the canonical text.
For example, a change to an action's guard changes the text of references
to the action. A new `Origin` can change which unit holds an entry even
though `Origin` contributes no line to its text.

A slot's receipt records the pin of each entry the slot was written for.
Design evidence records the pin of each entry the question read or its
trace names. A pick pins the choice, a risk acceptance pins the claim
and a carry of a premise page pins that premise.

**Entry names.** Records name entries as `<part or span>/<kind>/<key>`.
The kinds are `actions`, `boundary`, `lifecycles`, `journeys`, `claims`,
`premises` and `choices`. Use `<part>/surface/<direction>/<name>` for a
surface row and `<part>/omissions/<address>` for an omission. An added
entry with its own [unit](design.md#units) has the same name as the unit.

<a id="confirmation-pins"></a>

### What a confirmation pins

The [decision file](decisions.md#decision-file) records the unit's pin
as shown to the developer. A confirmation applies by subject type and
pin. A new unit name, key or file layout alone cannot invalidate it.
The receipt's hash of the file checks its bytes and never serves as the
confirmation pin.

An accepted answer can change a claim or another confirmed entry. If
the unit's pin changes, the earlier confirmation no longer covers it.
The unit counts as confirmed only if a developer decision confirms its
current pin. The [decision rules](decisions.md#in-force) also govern
supersession and the effect of an `abstraction too coarse` ruling.

<a id="restate"></a>

## The Restate answer

A [Restate packet](door.md#gives) contains the regular files of the
brief and the current restatement pages. It omits symbolic links, even
when the [brief reader](design.md#brief) follows them. A Restate answer
supplies pages and names any removals. It may cover several parts or
spans so that references between them can resolve in the same answer.
Forma checks the complete proposed restatement before accepting any
change.

<a id="restate-holds"></a>

### What it holds

The [answer folder](door.md#answer-holds) may contain only the following
UTF-8 files. Supply each page at its project-relative path.

- `design/README.md`
- A part's `README.md`, `actions.md`, `boundary.md` and `omissions.md`
- A span's `README.md`
- [Thing pages](forms.md#thing-pages) for parts or spans
- `removed.md` at the top of the answer folder

The answer must supply at least one page or name at least one path in
`removed.md`. Refuse any brief file, decision, receipt, evidence or model
file, and any page under a [reserved journey key](design.md#code-journeys).

In `removed.md`, give one existing path per line, once only, with no
blank lines, surrounding whitespace or final `/`. Use one of these forms.

| Path | Pages removed |
| --- | --- |
| `design/parts/<part>/<kind>/<key>` | The thing's `README.md` |
| `design/spans/<span>/<kind>/<key>` | The thing's `README.md` |
| `design/parts/<part>` | The part's `README.md`, its tables and every thing page in it |
| `design/spans/<span>` | The span's `README.md` and every thing page in it |

Each named folder must contain a `README.md`. An empty `removed.md`
removes nothing. A missing or empty page in the answer never requests
removal.

<a id="restate-applied"></a>

### How it is applied

1. Start with the pages that count under the [file checks](door.md#read-checks)
   and [design checks](design.md#at-read) on the current project.
2. Drop the pages named for removal, then insert or replace every page
   the answer supplies. A page may therefore be removed and supplied
   again in one answer.
3. Apply the [checks below](design.md#restate-checks) to the result with
   the brief as it stands. The answer can repair references to pages that
   no longer count and citations to headings that have changed.

For checks 2 and 3, refuse every failure in a supplied page, including
a failure already present there. Elsewhere, refuse only failures the
answer introduces. Compare failures by file, entry, field and reason.
An existing failure in an untouched page remains with its own item.

Refusal changes no tracked file. Forma reports each failed check with
its file, entry and field where applicable. If the item was missing and
listed an agent as a supplier, it stays missing and Forma keeps the
reasons in [local scratch space](door.md#scratch).

<a id="restate-checks"></a>

### Its checks

1. **Form.** Each supplied page must parse under the
   [shared rules](forms.md#page-rules) and its own form, including the
   [thing page rules](forms.md#thing-pages). The answer and `removed.md`
   must meet the [content rules](design.md#restate-holds).
2. **Resolution.** Check the restatement after applying the answer.
   - Each [key](forms.md#page-rules) must have the required form and be
     unique where required. A part and a span must never share a key.
   - The [part list](forms.md#part-list) must have exactly one row per
     part and no other rows. Each part or span containing a page must
     have its own `README.md`.
   - Each reference must resolve to the kind of entry its field names.
     Check the phases, cases and choices in lifecycles, journeys,
     alternatives, cells and effects rows against the relevant lifecycle,
     action or part.
   - Each citation must name a passage of a developer document or of a
     [source with valid provenance](design.md#brief). Each omission must
     name an existing passage.
   - Every part named in a claim's `Parts` or a promise's `Provider`
     must exist. The provider of a promise must be another part.
   - Each liveness claim must rest on a premise of class `fairness`.
   - No journey page may use a [key Forma reserves](design.md#code-journeys).
   - Every [reading order](forms.md#reading-order) must name only pages
     that exist.
3. **Placement.** In each lifecycle of the part, each action must occur
   either as a column or in `Unaffected`, never both. Every action column,
   `Unaffected` item and `entered by` action must name an action of that
   part. Each cell must meet the [rules for its action](forms.md#lifecycles).
   Both [alternatives of a choice](forms.md#choices) must give effects
   for exactly the cells and cases that choice poses.
4. **Lifecycle analysis.** If checks 1 to 3 give grounds for refusal,
   skip this check. Otherwise the [lifecycle tool](lifecycle-tool.md)
   must run to completion over every lifecycle and journey. Refuse the
   answer if the tool fails to finish. Its [findings](lifecycle-tool.md#findings)
   never cause refusal. Exceeding the [shortest journey limit](lifecycle-tool.md#shortest)
   gives an `unchecked` finding.
5. **Freeze.** Refuse an answer that supplies or removes a
   [frozen page](models.md#freeze), even if its bytes are unchanged.
   Also refuse [removal or re-filing](design.md#removal) of anything an
   unruled surprise rests on.

<a id="what-is-removed-what-is-re-filed-and-what-follows"></a>
<a id="removal"></a>

### Removal and re-filing

Compare the entries before and after one answer. An entry can be a thing
or a table row.

1. **Same entry.** Match entries by kind and key in the same part or
   span. For a surface row use its direction and name, and for an omission
   its passage address. If `removed.md` removed the page and the answer
   supplies it again, the pins must also match. An ordinary edit in place
   needs no pin match.
2. **Re-filed thing.** Among the unmatched things, pair an old thing with
   a new one only if their kind, key and pin agree and exactly one thing
   on each side has that combination.
3. **Removed or new entry.** Treat unmatched entries from the old
   restatement as removals and unmatched entries in the result as new.
   Changing a key creates a new entry.

**Open surprises.** Before accepting the answer, check each unruled
surprise. Refuse removal or re-filing of any of the following.

- The entry its [question](evidence.md#questions) serves
- Each entry its basis names
- For any [generated journey](design.md#code-journeys) among those entries,
  the choice, lifecycle, part or span it goes with
- The part or span holding any of them

Re-filing would rename the questions and therefore the surprise. The
developer must rule first. A [Model answer](models.md#parts-change)
cannot drop a part if doing so would remove what an open surprise rests on.

**On acceptance.** Forma moves model folders first, then applies removals,
then writes the supplied pages. It updates the [receipt lines](door.md#receipts)
accordingly. Remove each page named for removal unless the answer supplies
it again. For a removed thing, part or span, remove the rest of its folder
except for its `decisions/` and any nested decision folders. Decisions
never move.

Apply the following changes under each model.

| Change | Effect |
| --- | --- |
| Same entry | Keep the slots and evidence. Check [slot currency](models.md#slot-currency) and [evidence currency](evidence.md#currency) separately. |
| Re-filed thing | Move its complete folder to the new path. Update receipt entries and evidence paths. For a choice, also move any folders of its pick's journeys to the new part's `journeys/`. |
| Removed thing | Remove its model folder. |
| Removed action | Remove its evidence with the stem `actions/<part>/<action>`. |
| Removed world row | Remove `world/<part>/<row>/`. |
| Removed choice, lifecycle, part or span | Also remove the model folders of the [generated journeys](design.md#code-journeys) that go with it. |

The [model](models.md#parts-change) and [evidence](evidence.md#written-moved)
contracts specify the changes to moved and removed records. Removing and
restoring a thing with the same key and pin in one answer preserves its
slots and evidence. Restoring it in a later answer creates a new thing.
Its slots must be filled again and its questions run again against the
allowance.

Earlier decisions can still [apply by subject type and pin](decisions.md#in-force),
even after a key change. Re-filing a stated claim changes the
[stated units](design.md#units) of both folders. Their earlier confirmations
no longer cover the changed units.

If a carry names a claim in `Basis`, its [independent support](account.md#standing)
depends on the claim at that name. If re-filing leaves no claim there,
the carry loses support even if the claim keeps its pin.

<a id="at-read"></a>

### When the project is read

At each [project read](door.md#read-checks), apply checks 1 to 3 once to
the pages as they stand. A failure of a page's own form and a failure
to resolve a reference have different effects.

**Check 1.** Check the [shared rules](forms.md#page-rules) and the form
of each page, including [thing pages](forms.md#thing-pages).

- Check the blocks and their order, the columns, the number of cells in
  each row and the presence of each field exactly once.
- Check empty cells, list separators, closed sets of values and the use
  of `-` and `none` against the [cell rules](forms.md#page-rules) and the
  individual form.
- Check that journey steps are numbered consecutively from 1. A must-not
  journey must identify one of them as its refused step. A should-happen
  journey must give `-` for that field.
- Check that the [alternatives of a choice](forms.md#choices) differ.

A failure makes the page [`change:<path>`](door.md#change), with the failed
checks. It counts for nothing. Rules about names belong to checks 2 and 3,
even when one page suffices to check them. These include a key's form and
uniqueness and the existence of anything a cell names.

**Checks 2 and 3.** Read the page as it stands. These failures do not
make it a change. After intake, assign the corresponding
[item of missing work](account.md#items) as follows.

| Failure | Where to report it |
| --- | --- |
| A citation names no citable passage, as after a heading rename | `passage:<address>` |
| A part list disagrees with the part folders, or another failure belongs to `design/README.md` | `restate:parts` |
| A part and a span share a key | Both `README.md` files, under `restate:<part or span>` |
| A page lies in a part or span with no `README.md` | `restate:<that folder's key>` |
| Any other failure | `restate:<part or span>` for the page containing the reference, key, cell, effects row or reading-order item |

When a page counts for nothing, a reference into it or a dependency on
one of its phases, cases or cells passes checks 2 and 3 provisionally.
The dependency waits for the page to count again. It creates no further
change or Restate item by itself.

In [pins](design.md#pins), a reference or citation that cannot resolve
or whose target counts for nothing contributes `missing` with the
unresolved text. Earlier confirmations at a different pin lapse. The
lifecycle tool reports [`unchecked`](lifecycle-tool.md#findings) on each
lifecycle or journey it cannot check. A citation failure alone does not
prevent stepping. Refusal under check 4 and the restrictions on an answer
under check 5 apply only to submissions.

<a id="repairs-redirects"></a>

### Repairs and redirects

A Repair answer targeting the restatement supplies the same pages and
removals as a Restate answer, with `repair.md` at the top of the answer
folder. Apply the same checks and effects to the pages and removals.
The [Repair rules](door.md#repair-answer) specify the mechanism and
routing. The Restate rules also apply to each lifecycle page in a
[lifecycle model repair](models.md#model-repair).

For a [redirect](decisions.md#redirect), apply checks 1 to 4 to the
proposed page as if an answer supplied it. A redirect may change the
sentence of an existing claim or add a new journey. Refuse the redirect
if a lifecycle finding blocks confirmation of the resulting unit or the
write would overwrite an unaccepted change. An accepted redirect confirms
the resulting unit and leaves an ordinary page with a receipt.
