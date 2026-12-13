# Models and slots

A [model](SPEC.md#models-and-slots) represents one or more parts of a
[design argument](SPEC.md#the-record). The [design contract](design.md)
defines the parts and their entries. On TLC and Alloy an agent supplies
the engine files, the action table, the state projection and the bounds.
The lifecycle engine uses the confirmed lifecycles of one part directly.
A **slot** holds one input for the questions Forma generates on a model.

This contract defines the files, the checks on answers and the effect
of changes on models and slots. The [engine contract](engines.md) defines
the native text, tables and slot forms. The [evidence contract](evidence.md)
defines the questions for design runs (`forma run`), their expected
outcomes, the evidence and any surprises. A [named examination](SPEC.md#examinations)
has its own operations and revisions. A native answer from `forma examine`
confers no design standing.

<a id="paths"></a>

## Paths

All paths start at the project folder. A model key follows the
[key rule](forms.md#page-rules). The prefix `lifecycles-` is reserved
for [lifecycle models](models.md#lifecycle-model). In a path, `<p>` is
`parts/<part>` or `spans/<span>`.

Only [agents](SPEC.md#agents) supply these files. Forma checks their
[answers](door.md) and records each accepted file in a
[receipt](door.md#receipts). It creates each folder under `models/` on
the first write there. Agents receive the relevant files in
[packets](door.md#gives).

| Path | Holds | Written by | Read by |
| --- | --- | --- | --- |
| `models/<model>/model.md` | A TLC or Alloy model's [fields, bounds, action table and state projection](engines.md#model-md) | [Model answer](models.md#model-answer) or [Repair on the model](models.md#model-repair) | Forma checks the model, composes questions and computes the [account](account.md). The developer sees each bound's `Meaning` on the basis line and when carrying the bounds. |
| `models/<model>/<name>.tla`, `models/<model>/<name>.als` | The model's [engine files](engines.md#model-md) | Model answer or Repair on the model | Forma reads native text only through the [engine's parser](engines.md#engine-text) and uses the files in composition. |
| `models/<model>/<p>/claims/<claim>/encoding.<ext>`, `witness-<key>.md`, `fault-<key>.md` | The claim's [encoding, witnesses and faults](models.md#slots) on this model | [Fill-a-slot answer](models.md#slot-answer) or [Repair on the model](models.md#model-repair) | Forma checks and composes the slots. The developer sees the witness's `Meaning` and fault's `Mechanism` in the evidence, account and [decisions](decisions.md) that show them. |
| `models/<model>/<p>/journeys/<journey>/schedule.md` | The journey's [schedule](models.md#slots) on this model | Fill-a-slot answer or Repair on the model | Forma checks and composes the schedule. The developer sees the end's `Meaning` when [ruling on a surprise](decisions.md#rulings) on the path question. |
| `models/<model>/world/<part>/<row>/<item>.<ext>` | A [misbehaviour witness](models.md#slots) giving a target state after the world row performs the item | Fill-a-slot answer or Repair on the model | Forma checks and composes the witness. The developer sees it when [ruling on a surprise](decisions.md#rulings) on its question. |

For a [thing](forms.md) in `design/<p>/<kind>/<key>/`, the model
uses the matching folder `models/<model>/<p>/<kind>/<key>/`.
The claim folder `models/<model>/<p>/claims/<claim>/` holds
`encoding.<ext>` and the claim's witnesses and faults. On TLC and Alloy
the journey folder `models/<model>/<p>/journeys/<journey>/` holds
`schedule.md`.

Each folder holds its receipt and the [evidence files](evidence.md#names)
that belong there, including surprises, reductions, weaker forms and
explanations. The folders `actions/<part>/` contain only evidence.
Evidence for the model's phases and facts questions goes at the top of
the model folder. Neither question has a slot.

A [direct edit](door.md#change) counts for nothing, even if the developer
made it. Forma moves or removes model and slot files only when
[parts or entries change](models.md#parts-change), an answer replaces
a model or encoding, or a [Repair removes slots](models.md#model-repair).

<a id="slots"></a>

## Slots

Each slot occupies a separate file beside the evidence it serves.
Its path fixes the kind of slot, the model and the entry it serves.
Filling one slot never rewrites another.

A model **covers** a claim or journey if it covers all its
[parts](design.md#filing). For TLC and Alloy, `Parts` must include
every one of them. A lifecycle model covers only its own part. A
journey is **confirmed** while its [confirmation is in force](decisions.md#in-force).
A claim's encoding is a **property** on the model when the slot is
filled and gives no reason why the engine cannot express the claim.

| Slot | Path under `models/<model>/` | Exists on a model |
| --- | --- | --- |
| Encoding | `<p>/claims/<claim>/encoding.<ext>` | One per claim the model covers |
| Witness | `<p>/claims/<claim>/witness-<key>.md` | Any number per claim whose encoding on this model is a property. [At least one is due](models.md#owed). |
| Fault | `<p>/claims/<claim>/fault-<key>.md` | Any number per claim whose encoding on this model is a property. At least one is due. |
| Schedule | `<p>/journeys/<journey>/schedule.md` | One per confirmed journey on each TLC or Alloy model that covers it |
| Misbehaviour witness | `world/<part>/<row>/<item>.<ext>` | One per unstruck menu item of each world row with a seam in a part the TLC or Alloy model covers |

- `<p>/claims/<claim>` and `<p>/journeys/<journey>` match the folders
  under `design/`. A [journey Forma adds](design.md#code-journeys) has
  no page. Its schedule uses the journey's reserved key in the part or
  span to which it belongs.
- `<ext>` is `tla` for TLC and `als` for Alloy. A lifecycle encoding
  always uses `encoding.md`. On any engine an encoding that gives a
  reason uses `encoding.md`. Accepting an encoding replaces any encoding
  with a different extension for the same claim on the same model.
- The agent chooses each witness or fault `<key>` under the
  [key rule](forms.md#page-rules). It distinguishes the slot from
  others of the same kind for the same claim on the same model.
- `<part>/<row>` gives the part and key of the world row.
  `<item>` is the [menu key](forms.md#menu). Forma selects strikes
  before checking independent support for their carries. Loss of
  support alone leaves a struck item excluded. It has no witness slot
  and no `enabled` or `misbehaviour` question. In composition TLC
  omits its row. Alloy observes the row if present and excludes a
  matching step unless an Actions row also matches.

Forma [composes questions](evidence.md#questions) for ordinary design
runs from current slots. [Reconstructing a question](models.md#slot-currency)
for an open surprise can also use a filled slot that is owed again or kept.
Under the [design ceremony](SPEC.md#the-ceremony), the kind of slot
and, for a journey, its polarity and designated refused step determine
the expected outcomes before a run. Nobody may edit those expectations.

<a id="lifecycle-model"></a>

## The lifecycle model

The model `lifecycles-<part>` exists and is usable while at least one
lifecycle of that part has a confirmation in force. The
[lifecycle engine](engines.md#lifecycle-engine) examines all the part's
confirmed lifecycles directly. The model has no configurable bounds.
Every result carries the bound `phase level`. Strikes have no effect
on the model.

The model has no `model.md` or engine files. Forma refuses a
[Model answer](models.md#model-answer) for any key beginning
`lifecycles-`. The folder holds only [slots](models.md#slots) and
the records the work interface and evidence contract place beside
them. Lifecycle models do not count towards the
[first model and split rules](models.md#one-model-first).

For each claim whose sole part is this part, the encoding gives a
forbidden form or a reason. A liveness claim requires a reason. For a
forbidden form, witnesses target a combination of phases or a transition,
and faults overlay cells. The engine steps journeys without schedules.
There are no misbehaviour witnesses.

A Restate answer supplies the [lifecycle pages](forms.md#lifecycles).
Three rules distinguish the pages the model uses from the entries its
slots depend on.

- The [freeze](models.md#freeze) protects the confirmed lifecycle pages
  named in the surprise's basis when it opens.
- Each [slot receipt](models.md#slot-currency) pins every lifecycle of
  the part, including unconfirmed lifecycles. A form may refer to an
  unconfirmed lifecycle. The question waits for confirmation of every
  lifecycle its form or overlay names.
- The model's [authors](door.md#receipts) are the sessions that wrote
  its confirmed lifecycle pages. No author may explain a surprise on
  that model. Writing only an unconfirmed page or a slot does not make
  a session an author.

<a id="model-answer"></a>

## Accepting a Model answer

A [Model answer](door.md#answer-holds) creates or replaces one TLC or
Alloy model. It must supply the complete `model.md` and every engine
file. Once the [common answer checks](door.md#forma-answer) pass, Forma
applies the seven checks below. On failure it reports each failed check
and leaves the tracked files unchanged.

1. **Form.** The file `model.md` must satisfy the [model form](engines.md#model-md).
   The model's [key](forms.md#page-rules) must not begin
   `lifecycles-`. Every part in `Parts` must be on the part list.
   `Entry` must name one of the supplied engine files.
2. **Rows.** Check the [tables](engines.md#model-md) against the covered
   parts as they stand and the [strikes in force](forms.md#menu).
   Actions must contain one row per action and Phases one per lifecycle.
   [Misbehaviours](engines.md#model-misbehaviours) must contain one row
   per unstruck item of each world row with a seam. It may also contain
   one row per struck item. Refuse duplicates and all other rows.
   Every `Action`, `Row`, `Item` and `Lifecycle` must resolve.
   When a [design page counts for nothing](design.md#at-read), defer
   the row checks that depend on its contents.
3. **TLC constants and choices.** Bounds must contain exactly one
   `constant` row for each constant declared by the entry or the modules
   it uses, and no other constant rows. Each `choose` row must name an
   operator defined in the model's files. Forma does not check that the
   agent recorded every use of `CHOOSE`.
4. **Parser.** The engine's parser must accept every engine file,
   including files the entry does not reach. Respect the
   [reserved names](engines.md#model-fields) for files, definitions,
   parameters and slots. Apply the engine checks below to the operators,
   predicates, constraints and expressions in `model.md`, with the
   parameters and domains the tables give.
5. **Freeze.** The answer must respect every [freeze](models.md#freeze).
6. **Coverage and splits.** Apply the [first model and split rules](models.md#one-model-first).
7. **Item.** If the [item](models.md#owed) requires coverage of specified
   parts, the model must cover them all.

### TLC parser checks

The entry must define `Init`, a state predicate, and `vars`, a tuple of
every declared variable, each once in any order. The model's files must
define the type invariant as a state predicate.

Forma checks the following in modules that extend the entry.

- SANY must accept the constraint, if present, as a state predicate
  exactly as written in the Bounds row.
- Every Actions operator and every unstruck Misbehaviours operator
  must be an action defined in the model's files. SANY must accept
  each application to its row's parameters over the stated domains.
  Forma skips this operator check for a struck item.
- SANY must accept the domain in each Phases row and read the
  expression as a state function of its `Over` parameter.

### Alloy parser checks

Across all model files the language server must list exactly one
predicate with each operator's name and exactly one signature with
each [phase's signature name](engines.md#model-phases). These checks
include any Misbehaviours row for a struck item.

Forma submits one probe module that opens the entry. The parser must
accept the module with all the following definitions and a command at
the stated Bounds.

- A function for each parameter domain and each `Over` domain, with
  that domain as its entire body. A parameter's domain function takes
  the preceding parameters of its row.
- For each Actions or Misbehaviours row with parameters, a function
  giving the set of bindings over those domains for which the operator
  holds. This is the set Forma observes. A row without parameters uses
  a predicate instead.
- For each Phases row, a function giving the expression over its
  `Over` domain and a predicate testing whether the result belongs
  to any of the lifecycle's phase signatures.
- An empty predicate for the command to run.

The language server must list exactly the expected definitions and
command, each spanning its whole line. A cell must neither end its
definition early nor add to it. The parser accepts a parameter domain
that can overlap the one in the predicate declaration. It does not
establish that the domains are equal. Forma examines the predicate
over the row's domains.

### Effect of acceptance

The model now consists of the supplied `model.md` and engine files.
Forma removes any previous engine file omitted from the answer. The
[receipt](door.md#receipts) for `model.md` records its authors and the
[strikes in force](forms.md#menu) over the covered parts at acceptance.
The model's authors are the authors of `model.md` and of all its
engine files. Writing slots alone confers no model authorship.

Changing `model.md` or any engine file makes all evidence on the model
[stale](evidence.md#currency). A change to the [applicable bounds](evidence.md#bounds)
gives new questions. The old questions retain their evidence.

On each read Forma repeats checks 1 to 4 against the
[current parts](models.md#parts-change) and applies the freeze to the
files it finds. Checks 6 and 7 apply only when checking an answer.

<a id="slot-answer"></a>

## Accepting a Fill-a-slot answer

A [Fill-a-slot answer](door.md#answer-holds) supplies one slot file.
The [packet](door.md#gives) identifies the entry, model and applicable
rules. Forma requires all six checks below. On failure it reports each
failed check and leaves the tracked files unchanged.

1. **Slot.** The [slot](models.md#slots) must exist on a
   [usable model](models.md#slot-currency). The file must have the
   specified path and extension.
2. **Form and references.** A Markdown file must satisfy its
   [slot form](engines.md#slot-forms). Every reference must resolve
   against the restatement and the model. On TLC and Alloy, the
   `Action` of a fault must name an Actions row. On a lifecycle model
   the fault's `Action` field is `-`. Each lifecycle form or overlay
   may name only lifecycles of the part, phases of those lifecycles
   and actions that occur as their columns. The schedule tables and
   end must meet check 5.
3. **Native text.** The engine's parser must accept the native file
   or fenced block with the model. It must define exactly the
   [names required for that slot](engines.md#slot-forms) and nothing
   else. It must declare no variable or constant and import no module.
4. **Fault and fairness.** `Fault` must take the same number of
   parameters as the action's operator. Parameter names may differ.
   Apply the Alloy fault and TLC fairness checks below where relevant.
5. **Schedule.** The schedule must supply the required entities, start,
   steps and end for its journey and pass the engine checks below.
6. **Freeze.** The answer must respect every [freeze](models.md#freeze).

### Native definitions

On TLC, Forma adds the text to a module that extends the entry.
SANY must read each definition at the [required level](engines.md#slot-forms).
`Invariant`, `Target` and `End` are state predicates at level 1 or
below. `Property` is a temporal formula at level 3. `Fault` is an
action at level 2 or below. Only `Fault` may take parameters.

On Alloy, Forma adds the text to a probe module that opens the entry.
The language server must give one definition whose range covers all
the text apart from surrounding whitespace. A fact, `open` declaration
or modifier such as `private` outside that range causes refusal.
`Target`, `Fault`, `Claim` and `End` must take exactly the
[parameters their forms allow](engines.md#slot-forms). The Alloy parser
cannot distinguish a state predicate from an action or a constant-level
value from a varying one. Forma makes no such level check on Alloy.

For an Alloy fault the parser must also accept a predicate in the probe
that applies `Fault` over the action row's parameter domains. Forma
checks the fault again where it will be composed. It places the fault
in a copy of the file defining the action's predicate and parses the
entry with that copy in place. A name visible to the entry can be out
of scope in the defining file.

### TLC fairness

[`Fairness`](engines.md#slot-forms) is a conjunction of terms. Each
term applies `WF_vars` or `SF_vars` to one operator from Actions.
Apply the operator to the row's parameters by name in row order.
Bind each parameter exactly once by its own name over the domain
in the row. Tuple bindings and extra bindings are forbidden. Only
whitespace outside strings may differ in the domain. Apart from
the action operator and its parameter bindings, the term may name
only `vars` and constant-level definitions. It may conjoin
constant-level conditions on the parameters with the action.

Use at most one outer `\A` and one `\E` at the head of the action
inside the fairness operator. The `\A` ranges only over constant sets.
Bind a parameter with a non-constant domain by `\E`. A term for a
parameterless operator takes no quantifier.

A fairness requirement on a step outside the row's domains would
exclude every behaviour that keeps that step enabled but never takes
it. Only the remaining behaviours would be checked against the property.

### Schedules

The [schedule](engines.md#slot-forms) must have one Steps row for each
journey step in order. Each row must bind exactly the parameters of the
operator in the step's Actions row, each once. The entity table must
give a value for each entity the journey names and each entity a step
with a case moves. Include the entity table even when empty. Include
a start table exactly when the journey has start rows.

- On TLC, SANY must accept a module extending the entry that contains
  the start as a state predicate, each entity value as a constant-level
  expression and each step's operator applied to its bindings.
- On Alloy, each cell for the start, a value or a binding must contain
  one complete native formula or expression. In a probe module opening the
  entry, give each its own definition with that cell as the whole body.
  Use a predicate for the start, a function for each value and each
  binding, and a predicate applying each step's operator to the functions
  for its bindings. The parser must accept the probe. The language
  server must list exactly these definitions, each spanning its whole
  line. A cell must not close its definition early, include a second
  formula or expression, or add a definition or fact.

Include an end exactly when the journey should happen. Check 3 applies
to its block. Like a witness's `Target`, `End` is a state predicate
over the model's variables and constants. It introduces no variables,
constants or modules. On TLC, SANY must give `End` level 1 or below.

### Receipt and later checks

On acceptance Forma records the [pins of the entries the slot serves](models.md#slot-currency)
on the file's [receipt line](door.md#receipts). On each read Forma
repeats checks 1 to 5 and applies the freeze to the files it finds.

<a id="model-repair"></a>

## A Repair on a model

A [ruling](decisions.md#rulings) can require a Repair on a particular
model. The [Repair answer](door.md#repair-answer) must name the mechanism
it adds or changes in `repair.md` at the top of the answer folder.
It must include at least one file of the target and must add, change
or remove a file. No file of another model is allowed.

| Target | Permitted files | Checks |
| --- | --- | --- |
| TLC or Alloy model | The complete model files, any of its slots, or both | Apply [Model checks](models.md#model-answer) 1 to 6 to the model files. Check 7 does not apply. |
| [Lifecycle model](models.md#lifecycle-model) | Its slots, its part's confirmed lifecycle pages, or both | Check the pages as a [Restate answer](design.md#repairs-redirects). |

Apply the [Fill-a-slot checks](models.md#slot-answer) to each supplied
slot against the model files and pages as the answer leaves them.
In check 1 the [slot must exist](models.md#slots). It need not be due
and the model need not be usable. All other slot checks still apply.
The [freeze](models.md#freeze) covers the whole answer. A Repair that
changes the model's own files must wait for a ruling on every other
open surprise on that model.

### Removing slots

A Repair on any of the three engines may include `removed.md` at the
top of the answer folder. An empty file removes nothing. Otherwise list
one slot file per line by its path from the project folder, with no
blank lines. Each path must meet all the following conditions.

- It occurs once and names a filled slot of the target model.
- A slot supplied in the answer serves the same claim, journey or world
  row as the slot to remove.
- The answer does not also supply the file. No [freeze](models.md#freeze)
  holds it.

The Repair must leave each affected claim with its encoding on this
model. While the encoding is a property, it must also leave at least
one witness and one fault. A Repair that changes the mechanism removed
by a fault may supply a new key and remove the old fault in the same
answer.

On acceptance Forma removes each listed file, its receipt line and the
[evidence for the questions it served](evidence.md#removed) at every
bounds digest.

### Requirements of the verdict

If any ruled surprise ran on the target model, the Repair must change
at least one file that a question of those surprises read on that model.
Use the project files in the [ruling](decisions.md#rulings) for the
surprises it still governs on that model. For `property wrong`, count
only surprises whose claim remains at the pin the question read.
A witness question can read a different set of files from a base
question on the same claim. A later result under the same question
name cannot change the recorded set. For a ruling without a file table,
use a surviving surprise or the question's evidence only where its full
basis digest matches the recorded digest. If no eligible path can be
identified, refuse the repair. This condition does not apply to a real
finding directed to a different model on which none of the ruled
surprises ran.

Apply the following requirements in addition. Forma refuses an answer
that fails any applicable check and leaves the tracked files unchanged.

| Verdict | Requirement on this model |
| --- | --- |
| `model wrong` | Leave unchanged every encoding of a claim whose question produced a ruled surprise on this model. |
| `property wrong` | Change the encoding of at least one claim whose question produced a ruled surprise on this model and whose pin still matches the one that surprise read. Leave the model's own files unchanged, including lifecycle pages for a lifecycle model. |
| `real finding` | If any ruled surprise concerns a claim, supply a fault on the target model for one such claim. Its `Mechanism` must match the mechanism in [`repair.md`](door.md#repair-answer). The [expectation](evidence.md#questions) is that the property catches the fault. If no ruled surprise concerns a claim, no fault is required and the original question, asked again, supplies the expectation. |

<a id="freeze"></a>

## The freeze

Each [open surprise](evidence.md#surprises) freezes its model, including
the bounds, until the developer rules. A surprise on a claim also freezes
that claim's slots on the model. Nothing the surprise rests on may be
removed.

When the surprise opens, Forma records the following files in
[`held`](evidence.md#surprise-file), each once with its SHA-256 in byte
order of path.

- For TLC or Alloy, include `model.md` and every engine file of the model.
- For a [lifecycle model](models.md#lifecycle-model), include the
  lifecycle pages named in the basis that were confirmed when the
  surprise opened.
- For a claim question on any engine, also include all that claim's
  accepted slot files on the model, even those the question did not read.

Always use the recorded list. A held file has **changed** if its bytes
differ or it is missing. An engine file of this model, or a slot of
the affected claim on this model, is **new** if `held` omits it.

**Answers.** Forma refuses any answer that supplies or removes a held
file, even if the answer supplies identical bytes. It also refuses an
answer that supplies a new file under this freeze. These rules include
Repairs. Forma refuses a [part drop](models.md#parts-change),
[removal or re-filing](design.md#removal) that would remove or move
anything an open surprise rests on.

**Reads.** On [every read](door.md#read-checks), a changed or new file
counts for nothing. Forma reports the change and the reason, including
a held file's absence. The restriction ends for that file when its
original bytes return, the new file is removed or the developer rules
on the surprise. The freeze uses no clock. It applies equally to a
change introduced by a merge, wherever and whenever it was made.

**Decisions.** The [data form](engines.md#lifecycle-engine) of a
lifecycle model is frozen with its pages. While a surprise on the
model is open, Forma [refuses confirmation or decline](decisions.md#forma-show)
of any lifecycle of that part. It also refuses a pick for a choice
whose cells or case outcomes those lifecycles pose, including ones
already filled by a pick.

A ruling releases only the freezes of the surprises it rules on.
If two surprises hold the same file, both require a ruling before the
file can change.

<a id="slot-currency"></a>

## When a slot is current, owed again or kept

A slot is **filled** when its file counts and has a matching
[receipt line](door.md#receipts). The line records the [pin](design.md#pins)
of every entry the slot was written for, in byte order of entry name.
These are the slot's [tracked dependencies](SPEC.md#tracking).

| Slot | Entries pinned |
| --- | --- |
| Encoding or witness | The claim |
| Fault | The claim and, on TLC and Alloy, the action named by `Action` |
| Schedule | The journey, every action its steps name and every lifecycle with a column for an action a step uses with a case |
| Misbehaviour witness | The world row |
| Any slot on a lifecycle model | In addition, every lifecycle of the part |

A filled slot is **current** while all four conditions hold.

1. The [slot exists](models.md#slots) for this entry on this model.
2. The model is usable. On TLC and Alloy, `model.md` and every engine
   file must count and the model must owe no [Model answer](models.md#parts-change).
   A lifecycle model is usable while the part has a confirmed lifecycle.
3. Each recorded pin matches the entry's current pin.
4. The slot passes [Fill-a-slot checks](models.md#slot-answer) 2 to 5
   against the model and restatement as they stand.

For ordinary design runs Forma composes only current slots into
questions. To reconstruct a question for an open surprise, Forma
can use a filled slot that is owed again or kept, provided the question
can still be composed from the available inputs. This applies to
[reductions and weaker forms](evidence.md#questions) and to
[recovering output for an Explain packet](evidence.md#rerun).
Reconstruction does not restore the slot's currency.

If 1 and 2 hold but 3 or 4 fails, the slot is [**owed again**](models.md#owed)
even if its bytes are unchanged. The [packet](door.md#gives) supplies
the current entries, the old file and the applicable checks. It marks
the item `owed-again` and includes the reasons for any previous refusals
kept on this machine. The agent may return the same text. On acceptance
Forma records the current pins.

If 1 or 2 fails, Forma **keeps** the filled slot. It loses currency
without becoming due again. This applies to all the following cases.

- A journey's confirmation lapses, so its schedule no longer applies.
- The claim's encoding on this model ceases to be a property, so its
  witnesses and faults no longer apply.
- A strike excludes the item a misbehaviour witness serves.
- The model no longer covers all the parts of the entry.
- The last confirmation of a lifecycle in the part ceases to be in
  force, so the lifecycle model ceases to exist.
- A model file counts for nothing or the model owes a Model answer.

When all four conditions hold again, the slot regains currency without
a new answer. A lapse alone never removes a slot. The rules for
[changes to parts and entries](models.md#parts-change) and
[removals in a Repair](models.md#model-repair) specify when Forma
removes slots.

<a id="parts-change"></a>

## A model whose parts change, and things removed or moved

### When a model needs a new answer

A TLC or Alloy model exists while its `model.md` counts. If a model file
counts for nothing, resolve the [change](door.md#change) first. While
all its files count, Forma lists the [item](account.md#items)
`model:<model>` in either of the following cases.

- The model fails any of [Model checks](models.md#model-answer) 1 to 4
  on the current restatement. For example, a required row for an action,
  lifecycle or unstruck item is missing, a row or `Parts` names an entry
  that has gone, or the parser rejects an engine file.
- On TLC, the receipt line for `model.md` records a
  [strike](forms.md#menu) no longer in force. This applies even if the
  row is present and passes now. The operator check did not apply when
  Forma accepted the model. On Alloy a supplied row was checked even
  while the item was struck.

A new strike alone requires no Model answer. Loss of independent
support for a carry leaves its exclusion in force. Withdrawal,
revocation or loss of a matching carry restores the item.

While the model owes an answer, Forma [keeps its slots](models.md#slot-currency)
and its evidence. Neither is current. The model meets no
[journey rule](account.md#journey-rules). If a tool is unavailable on
a read, the check it cannot complete does not itself make a model or
slot due. When [checking an answer](door.md#forma-answer), Forma
refuses it if a required check cannot complete.

### Dropping a part

A Model answer drops a part if `Parts` previously included it and now
omits it. Forma refuses the answer if the drop would remove anything
an open surprise on this model rests on, including the surprise file
itself.

On acceptance, remove the following from this model only.

- Every slot of every thing whose parts include the dropped part,
  wherever the thing is filed
- All misbehaviour witnesses under `world/<dropped part>/`
- The receipt lines for those slots and the
  [evidence that goes with the drop](evidence.md#written-moved),
  including evidence for the part's actions and world rows

### Removing or re-filing entries

Apply the [identity and removal rules](design.md#removal) to one
Restate answer at a time. The [freeze](models.md#freeze) applies
before any move or removal. Apply the changes below in every model,
moving folders before removing files.

| Change | Effect on slots |
| --- | --- |
| Same entry | Keep the slots and check their currency. Removing a thing and restoring it in the same answer with the same kind, key and pin preserves its slots. |
| Re-filed thing | Move its folder, slots and receipt to the new part or span. For a choice also move the folders of the journeys its pick supplies. |
| Removed thing | Remove its slots at its old path. |
| Removed world row | Remove its misbehaviour witnesses. |
| Removed part or span | Remove the slots of every thing it held. |
| Removed choice, lifecycle, part or span | Also remove the slots of every [generated journey](design.md#code-journeys) that goes with it. |
| New thing | Its slots are due afresh. This includes a thing restored in a later answer. |

A move requires a unique match by kind, key and pin among old and new
things left unmatched after identifying entries that stayed in place.
Re-filing changes neither the thing's parts nor its pin. In each moved
[receipt line](door.md#receipts), update the entry name in `pins`, keep
its pin and the file's `sha256`, and sort the pins by entry name in
byte order. The move alone makes no slot due again. Apply the
[evidence rules for moves](evidence.md#moved).

For each removal, remove the slot's receipt line and the
[evidence for the removed entries](evidence.md#written-moved).

<a id="one-model-first"></a>

## One model first, and a smaller model

These rules count only TLC and Alloy models. Ignore
[lifecycle models](models.md#lifecycle-model). Apply both rules when
checking an answer. Do not repeat them on a read.

**First model.** While no TLC or Alloy model exists, a Model answer
must cover every part on the part list.

**Split.** Compare the number of parts the proposed model covers with
the numbers before the answer. Use both rules below to identify
which models it splits from.

- If the proposed model covers fewer parts than before, it splits
  from its own previous version.
- Consider each other model that covers more parts than the proposed
  model. Include that other model if the proposed model is new or
  previously covered at least as many parts as the other model.

If neither case applies, there is no split. A model that already
covered fewer parts than another and drops nothing needs no further
grounds for a split.

Forma accepts a split only if at least one of these conditions holds
when the answer is submitted.

1. A question on at least one model it splits from has
   [current evidence](evidence.md#running) with outcome `unanswered`.
   An unrun question does not qualify. If the question has since been
   answered, the split needs other grounds.
2. The proposed engine differs from the engine of every model it
   splits from, and the proposed model covers all the parts of a claim
   [owed another engine](models.md#owed).

<a id="owed"></a>

## What is owed

The [account](account.md#items) lists each outstanding item, who
supplies it and what it waits for. Except for the additional witnesses
and faults below, Forma [refuses an answer](door.md#forma-answer) for
an item that is not owed.

### Fill-a-slot answers

A [slot](models.md#slots) on a usable model requires a Fill-a-slot
answer while unfilled or [owed again](models.md#slot-currency).
A slot held by a [freeze](models.md#freeze) stays due and waits
for the ruling.

When a claim's encoding on the model is a current property, it needs
a witness while none is filled there and a fault while none is filled
there. The agent chooses each key. A claim can have a witness for
each antecedent it needs.

The agent may supply further witnesses and faults for that property
at any time under unused keys, subject to the freeze. Use the item
`slot:<the claim's folder>/witness` or `/fault`, omitting the leading
`models/` from the folder. Forma lists the item as missing only when
no slot of that kind is filled for that claim on that model.

A [Repair](models.md#model-repair) may remove other witnesses or
faults while retaining at least one of each for a property. If the
Repair changes the mechanism a fault removes, give the new fault a
new key and remove the old one. Apply the usual rules for an unfilled
slot after a removal.

### Model answers and risk acceptance

- **Existing model.** Supply a Model answer while the model
  [owes one](models.md#parts-change).
- **Coverage.** While no TLC or Alloy model exists, supply
  [one covering every part](models.md#one-model-first), whatever the
  lifecycle models cover. Thereafter a Model answer is due for each
  uncovered part and for each claim or confirmed journey whose parts
  no single model covers together.
- **Another engine.** A claim needs another engine while at least
  one model covers it, every covering model is usable and has a filled
  encoding giving a reason why its engine cannot express the claim,
  and no [acceptance of its risk](decisions.md#accept) is in force.
  Include lifecycle models in this check. Supply a model on another
  engine or obtain the developer's acceptance of the risk.
