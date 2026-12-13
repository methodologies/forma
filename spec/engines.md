# The engines

For a [design argument](SPEC.md#the-record), Forma generates questions
from the restatement, the model and its slots. Each design run puts one
question to TLC, Alloy or the lifecycle engine. The command `forma run`
can run several questions.

This contract defines the input forms, the operations each engine performs
and the traces Forma retains. The [model contract](models.md) defines
which slots exist and when they are owed. The [evidence contract](evidence.md)
defines which questions Forma asks, the records it writes and when they
are current.

A [named examination](SPEC.md#examinations) has its own
[native operations](checks.md#tools). `forma examine` runs the operations
the author specified. Their answers confer no design standing.

<a id="engine-text"></a>

## Engine text

Forma reads native source only through the parsers in the
[pinned toolchain](evidence.md#toolchain). It uses SANY for TLA+ and
Alloy's own parser for Alloy. When a check requires an expression absent
from the files, Forma generates a module and submits it to the parser.
For example, a module can apply each operator to the parameters in its row.

Alloy provides two views of a file.

- On the command line, `commands` parses and type-checks the file and
  every module it opens. It reports errors by line and column.
- The language server lists each signature, field, predicate, function,
  assertion and command the file defines, with its source range. It omits
  facts and `open` declarations. Ranges count lines and characters from
  zero. Wherever Forma uses a range, it counts a line feed, a carriage
  return or a carriage return followed by a line feed as one line ending.

Forma may cache a parser result in the operating system's temporary
directory, outside the project. The SHA-256 key identifies the parser
request, every input file, the pinned tool and the code that reads the
output. Forma may reuse the result only for that key. Removing the cache
has no effect on the result.

<a id="model-md"></a>

## `model.md`

A [model](SPEC.md#models-and-slots) covers a set of parts. For TLC and
Alloy, `model.md` gives the action table, state projection and bounds for
the model's engine files. A [lifecycle model](models.md#lifecycle-model)
uses the confirmed lifecycles of one part directly. It has no `model.md`
or engine files.

`model.md` begins with the model's name as a level-1 heading, followed by
the field table. Each of `## Bounds`, `## Actions`, `## Misbehaviours` and
`## Phases` must occur once, in any order. Each section contains only its
table. The file admits no other material. The
[table and cell rules](forms.md#page-rules) apply. Each reference to an
entry must have the form `<part>/<key>`.

```markdown
# Tenant documents, whole system

| Field | Value |
| --- | --- |
| Engine | tlc |
| Parts | directory, documents |
| Entry | Tenant.tla |
| Type invariant | TypeOK |

## Bounds

| Bound | Value | Meaning |
| --- | --- | --- |
| constant People | {p1, p2} | two people |
| constant Docs | {d1} | one document |
| choose PickOwner | - | the first owner in order is taken; other owners are not explored |

## Actions

| Action | Operator | Parameters |
| --- | --- | --- |
| documents/share | Share | p \in People, d \in Docs |

## Misbehaviours

| Row | Item | Operator | Parameters |
| --- | --- | --- | --- |
| directory/mailer | drop | DropMail | p \in People |

## Phases

| Lifecycle | Over | Expression |
| --- | --- | --- |
| documents/document | d \in Docs | DocPhase(d) |
```

<a id="fields-m94101"></a>
<a id="model-fields"></a>

### Fields

| Field | Value |
| --- | --- |
| Engine | `tlc` or `alloy` |
| Parts | The parts the model covers. Give one or more keys from the part list, each once, separated by `, `. |
| Entry | The name of the root engine file, including its extension |
| Type invariant | For `tlc`, the name of a state predicate defined in the model's files. For `alloy`, `-` |

The model includes every file with its engine's extension at the top
of its folder. The entry must be one of these files. Modules open or
extend one another by name alone.

- For `tlc` the extension is `.tla`. The entry must define the state
  predicate `Init` and `vars`, a tuple containing every declared variable
  once, in any order. Forma checks the type invariant on every question.
  It [composes the next-state relation](engines.md#composition) from the
  Actions and Misbehaviours tables. The entry may define `Next`. Forma
  ignores it when composing that relation.
- For `alloy` the extension is `.als`. The facts of the root module give
  the initial state and the transitions.

Forma reserves the prefixes `Forma` and `forma` for generated files and
definitions. The prefix check ignores case. No engine file name, definition
name, row parameter or parameter in **Over** may begin with either prefix.
The following names also belong to [slots](models.md#slots).

- On TLC the model must define none of `Invariant`, `Property`, `Fairness`,
  `Target`, `Fault` or `End`.
- On Alloy no definition the [language server](engines.md#engine-text)
  lists may be named `Claim`, `Target`, `Fault` or `End`.

<a id="bounds-m101"></a>
<a id="bounds"></a>

### Bounds

The table is `| Bound | Value | Meaning |`. An agent writes the bounds.
The developer [carries them](decisions.md#carry). **Meaning** describes
the limit in the developer's terms, for example
"two people, two tenants, one document". It appears on the
[basis line](account.md#basis-line).
A changed bound gives [new questions](evidence.md#names). The old
questions retain their evidence.

Each claim takes all the model's bounds except that a TLC liveness claim
omits `constraint`. Forma writes configuration values and command bounds
from the forms below. It refuses a value outside its form, including any
additional configuration or command text.

#### TLC bounds

| Bound | Occurrences | Value |
| --- | --- | --- |
| `constant <Name>` | Once for each constant declared by the entry and the modules it uses. No other constant may have a row. | A constant value in the form below |
| `constraint` | At most once | A native state predicate written in the cell. It may use definitions from the model's files. |
| `choose <Operator>` | Once for each operator in the model's files whose definition uses `CHOOSE` | `-` |

A constant value is an integer, a string in double quotes, `TRUE`, `FALSE`,
an integer range `m..n` or a set `{…}`. Integers may be negative. A set
may be empty or contain comma-separated values in these forms, including
sets, and model-value names. A model-value name consists of ASCII letters,
digits and underscores and may occur only within a set. Forma reads the
values itself and uses their structure to
[reduce a surprise](evidence.md#surprises).

Every question on the model except a liveness claim's questions records
and applies the constraint when present. Changing the predicate in the
cell changes the bound.

In `Init`, `\E` explores every choice and `CHOOSE` selects one. The
**Meaning** of a `choose` row must describe which choices remain
unexplored. Forma [checks that the operator exists](models.md#model-answer)
in the model's files. It does not check whether the agent has recorded
every use of `CHOOSE`. Both completeness and fidelity to the design remain
[matters for judgement](account.md#cannot-know).

#### Alloy bounds

| Bound | Occurrences | Value |
| --- | --- | --- |
| `scope` | Once | The scope following `for` in an Alloy command, for example `3 but exactly 1 Doc` |
| `steps` | At most once | A number of steps or a range `m..n`, for example `5` or `1..10` |
| `int` | At most once | The integer bitwidth, a decimal integer of at least 1 with no leading zero |

Forma accepts three forms of scope.

- A default number alone.
- A default number followed by ` but ` and one or more signature bounds.
- One or more signature bounds alone.

Separate signature bounds with `, `. Each bound has an optional `exactly `,
a number, a space and a signature name, as in `exactly 1 Doc`. Names
consist of letters, digits and underscores. Each qualifying module name
ends in `/`. Steps and bitwidth must appear only in their own rows.

<a id="actions-m9698"></a>
<a id="model-actions"></a>

### Actions

The table is `| Action | Operator | Parameters |`. It must contain exactly
one row for each action of each covered part and no other rows.

- **Action** names the action as `<part>/<action>`.
- **Operator** names the TLC action operator or Alloy predicate that
  performs the action. The model's files must define it. An operator may
  appear in only one row across Actions and Misbehaviours. This identifies
  the single action a fault replaces.
- **Parameters** lists the parameters in order, each with its native
  domain, as in `p \in People` for TLC or `p: Person` for Alloy. For an
  operator with no parameters the cell must contain `none`. An empty cell
  is invalid.

Each parameter name consists of letters, digits and underscores and must
occur only once as a binding in its row. A domain may refer to earlier
parameters. Commas separate parameters only outside parentheses, square
brackets, braces and double-quoted strings. A domain such as
`eligible[A, B]` remains intact.

On Alloy, **Operator** gives the unqualified predicate name. The model's
files must define exactly one predicate with that name. Each parameter
ranges over atoms. Its domain must be a single native expression for a set
of atoms, without an arrow or a multiplicity such as `set` or `lone`.
Forma observes bindings as tuples of atoms over the domains the row gives.
Acceptance by the parser does not establish equality with the domains in
the predicate declaration.

<a id="misbehaviours-m9698"></a>
<a id="model-misbehaviours"></a>

### Misbehaviours

The table is `| Row | Item | Operator | Parameters |`. For every world row
with a seam in a covered part, the table must contain exactly one row for
each unstruck [menu item](forms.md#menu). It may contain one row for each
struck item. No other rows are permitted.

**Row** names the world row as `<part>/<row>`. **Item** gives the
[menu key](forms.md#menu) used in paths. **Operator** and **Parameters**
follow the rules for Actions.

Forma selects strikes before checking independent support for a carry.
Loss of that support leaves the exclusion in force. A struck item has
neither an `enabled` nor a `misbehaviour` question. TLC omits its row.
Alloy observes the row if present and excludes a matching step unless an
Actions row also matches. Strikes have no effect on the lifecycle model.

<a id="phases-m99100"></a>
<a id="model-phases"></a>

### Phases

The table is `| Lifecycle | Over | Expression |`. It must contain exactly
one row for each lifecycle of each covered part and no other rows.
**Lifecycle** names the lifecycle as `<part>/<lifecycle>`. **Over** binds
one parameter with its native domain, in the form used in **Parameters**.
**Expression** gives the phase of the entity that parameter identifies.

- On TLC the expression is a state function returning the phase as a
  string, exactly as the lifecycle names it.
- On Alloy the domain in **Over** and the value in **Expression** must
  each be one native expression for a set of atoms. For each phase the
  model's files must define exactly one signature of the same name,
  with each hyphen replaced by an underscore. The projection must
  give exactly one atom belonging to exactly one of the lifecycle's phase
  signatures. An atom in two signatures fails this test.

Forma also uses the tables for
[questions without slots](evidence.md#questions). These test whether a
row's operator is enabled, whether each projection returns a phase of
its lifecycle and, on Alloy, whether the facts admit an instance.

<a id="slot-forms"></a>

## What each slot holds

A slot must contain exactly the material specified for its kind and
engine. Each Markdown form follows the
[table and cell rules](forms.md#page-rules). A field table has the columns
`| Field | Value |` and exactly one row for each specified field. A
native block is one fenced code block with the info string `tla` or
`alloy`. Native text must define only the names required for the slot.
It must introduce no variables, constants or modules. Only a fault's
definition may take parameters.

### Encoding

The encoding states the native property or gives a reason why the engine
cannot express the claim.

| Engine | File | Required content |
| --- | --- | --- |
| TLC, safety or structure | `encoding.tla` | Either the state predicate `Invariant` or the temporal formula `Property`, never both |
| TLC, liveness | `encoding.tla` | Both `Property` and `Fairness` |
| Alloy | `encoding.als` | Exactly one assertion, `assert Claim` |
| Lifecycle, safety or structure | `encoding.md` | One forbidden form |
| Any engine | `encoding.md` | A field table with the single row `Cannot express` giving the reason |

A lifecycle model requires the reason for every liveness claim. A
forbidden form can exclude a combination or transition but cannot express
liveness.

On TLC, `Fairness` is a conjunction of terms. Each term applies `WF_vars`
or `SF_vars` to one operator from Actions. The application must use the
row's parameter names in row order. It may conjoin constant-level
conditions on those parameters with the action.

Bind each parameter once over its domain as written in the row. Only
whitespace outside strings may differ. A parameter can be bound in either
of two places.

- One `\A` outside the term requires fairness separately for each
  binding. Its domains must be constant-level.
- One `\E` at the head of the action inside `WF_vars` or `SF_vars`
  requires fairness for the action over those bindings collectively.
  A parameter with a state-dependent domain must be bound here.

A term for an operator with no parameters stands alone, without a
quantifier.

### Witness

`witness-<key>.md` begins with a field table. Its only row, `Meaning`,
describes the target in the developer's terms. The target follows the
table.

| Engine | Target |
| --- | --- |
| TLC | One `tla` block defining exactly `Target`, a state predicate |
| Alloy | One `alloy` block defining exactly `pred Target` with no parameters |
| Lifecycle | One combination of phases or one transition to reach |

### Misbehaviour witness

A misbehaviour witness contains only native text. The target describes
a state reached once the misbehaviour has occurred. On TLC, `<item>.tla`
defines exactly one state predicate, `Target`. On Alloy, `<item>.als`
defines exactly one predicate, `pred Target`, with no parameters.

### Fault

`fault-<key>.md` begins with this field table.

| Field | Value |
| --- | --- |
| Action | On TLC and Alloy, an action exactly as named in the model's Actions table. On a lifecycle model, `-`. |
| Mechanism | The mechanism removed, in the developer's terms |

The replacement follows the field table.

- On TLC one `tla` block defines `Fault`, an action taking the parameters
  of the action's operator.
- On Alloy one `alloy` block defines `pred Fault` with the parameters of
  the action's predicate.
- On a lifecycle model an overlay table
  `| Lifecycle | Phase | Action | Outcome |` replaces one or more cells.
  **Lifecycle** names a lifecycle of the part by key. **Phase** names one
  of its phases and **Action** one of its action columns. Each cell may
  appear at most once. **Outcome** follows the
  [lifecycle cell rules](forms.md#lifecycles) and may be empty.

During [composition](engines.md#composition) Forma changes only the
selected action row on TLC, the predicate used throughout the model on
Alloy, or the listed cells on a lifecycle model. The claim's encoding and
the TLC type invariant remain byte for byte unchanged. The expected
outcome `caught` matches a recorded `violation` only when the claim's
own property fails. A type violation cannot satisfy that expectation.

### Schedule

`schedule.md` supplies the native values and bindings for a journey on
TLC or Alloy. Forma identifies the tables by their columns. Each required
table must occur once.

1. The entity table `| Entity | Value |` must give a constant-level native
   expression for every entity the journey names and every entity a step
   with a case moves. [Journey stepping](lifecycle-tool.md#stepping)
   determines which entity each step acts on. Each entity may occur only
   once. The table is required even when it has no rows. On Alloy the
   expression must give one atom. Its value in the first state identifies
   the entity throughout the journey.
2. The start table `| Start |` is required exactly when the journey has
   start rows. Its single row gives a native state predicate for the
   state in which the journey begins.
3. The steps table `| Step | Bindings |` has one row per journey step,
   with the same numbering and order. **Bindings** must bind exactly the
   parameters of the operator in the step's Actions row, each
   once. Write each binding as `<parameter> = <native expression>`.
   Separate bindings with `; ` outside parentheses, square brackets,
   braces and double-quoted strings. Use `none` for a parameterless
   operator.
4. A journey that should happen requires an end. A field table with the
   single row `Meaning` explains in the developer's terms how `End`
   represents the journey's `Expected end`. One native block must follow
   that table immediately. On TLC a `tla` block defines exactly `End`, a
   state predicate over the model's variables and constants. On Alloy an
   `alloy` block defines exactly `pred End`, a predicate with no parameters.
   The [path question](evidence.md#questions) tests the predicate in the
   state after the last step. A must-not journey has no end in its
   schedule and must define no `End`.

### Lifecycle forms

A forbidden form and a lifecycle witness each use one of two tables.
**Lifecycle** names a lifecycle of the model's part by key. Forma asks
the question only when every lifecycle named in the form or in a
fault overlay for that question is confirmed.

- A combination `| Lifecycle | Phase |` has at least one row and at most
  one per lifecycle. Each phase must belong to the named lifecycle. All
  rows must hold together to violate the prohibition or reach the target.
- A transition `| Lifecycle | From | Action | To |` has exactly one row.
  **From** and **To** name phases of the lifecycle. **Action** names one
  of its action columns. Taking that action from the first phase to the
  second violates the prohibition or reaches the target.

<a id="composition"></a>

## Composing a question

For the [design ceremony](SPEC.md#the-ceremony), Forma uses the same model
bytes and bounds for the questions on a model. A [TLC](engines.md#tlc)
liveness claim omits the model's constraint from all its questions. A
[reduction](evidence.md#reductions) substitutes smaller bounds for the
question it repeats. A [weaker form](evidence.md#weaker) replaces the
encoding in a base question.

An ordinary design question requires current slots. A slot due again
must be accepted again before it can supply that question. For
[reductions and weaker forms](evidence.md#questions), Forma reconstructs
the original question from filled slots. The same rule applies when
[replaying a run for an explanation](evidence.md#rerun). These operations
can use a filled slot that is [owed again or kept](models.md#slot-currency)
if the question still composes. Replay changes no tracked file.

Forma reads the files for the [slots](engines.md#slot-forms) used in the
question. It copies their native text, whether a whole file or a fenced
block, into the generated files as written. For TLC and Alloy it also
reads `model.md` and every engine file of the model. The same inputs
produce the same bytes. Forma recomposes the question to
[check currency](evidence.md#currency).

| Engine | Generated files |
| --- | --- |
| TLC | `FormaExam.tla` and `FormaExam.cfg` |
| Alloy | `FormaExam.als` and, for a fault, a modified copy of the model file under its original name |
| Lifecycle | `lifecycles.json` for the model data and `question.json` for the question |

If Forma cannot compose a question, `forma run` skips it and reports the
reason. The attempt supplies no result and leaves existing evidence for
that question unchanged. An engine that starts but fails to answer gives
`unanswered`, subject to the [run limits](evidence.md#limits).

### Starting conditions

On TLC and Alloy, Forma checks the [journey's start](forms.md#journeys)
for each entity in the schedule and each lifecycle to which that entity
belongs. It uses the [Phases table](engines.md#model-phases) to test the
following conditions, even for the empty path before a refusal at step
one.

| Lifecycle | Start row for this entity and lifecycle | Required state |
| --- | --- | --- |
| Initially present | Present | The projection gives the listed phase. |
| Initially present | Absent | The projection gives the initial phase. |
| `entered by` an action | Present | The entity belongs to **Over** and the projection gives the listed phase. |
| `entered by` an action | Absent | The entity lies outside **Over**. Forma asks for no phase while it is absent. |

A journey with start rows also has a separate `start` question. It asks
whether the schedule's start predicate and all the starting conditions
hold together in a reachable state. A `path` or `refusal` question must
satisfy the starting conditions in its own search.

### Scheduled steps and cases

Each scheduled step applies its Actions operator to its bindings. For a
step with a case, Forma also checks every lifecycle of the action's part
that has that action as a column. For each such lifecycle it reads the
scheduled entity's phase before and after the step. The corresponding
cell in the source phase must give the resulting phase for that case.
A refusal in any such cell precludes the move.

If a step names a case but no lifecycle of the part has the action as
a column, Forma tests the operator alone. For `path` and `refusal`,
`cases` lists the numbers of all such steps tested by that question.

For a must-not journey whose refused step is n, `path` asks whether steps
1 through n − 1 can occur in order. The separate `refusal` question tests
whether step n is enabled after that prefix, with its bindings and case.
A result of `not enabled` alone cannot show that the prefix is reachable.

<a id="tlc"></a>

### TLC

The wrapper `FormaExam.tla` extends the entry module. It contains the
slots' native text and the definitions Forma generates for the question.
`FormaExam.cfg` assigns the constants and names the initial predicate and
next-state relation or the specification. It lists the type invariant
first, then the question's invariant or temporal property.

Forma writes constant values in the configuration. If a value contains
a range, a negative integer or a string with an escape at any depth, the
wrapper defines the value and the configuration substitutes that
definition for the constant. A value containing a model-value name
always stays in the configuration, even when it also contains one of
those forms. Only the configuration can introduce a model value.

Where a constraint applies, the wrapper defines `FormaConstraint` with
the predicate as written in the Bounds row. The configuration names it
as the constraint. TLC drops behaviours that cross a constraint. This
can exclude a behaviour that violates a temporal property. A liveness
claim therefore omits the constraint from its base, faults, witnesses,
reductions and weaker forms. A search that exceeds its limits without
the constraint is `unanswered`.

#### Transitions and faults

Forma numbers the Actions rows from one in table order, followed by
the Misbehaviours rows in table order after omitting
[struck items](forms.md#menu). Each `FormaRow<n>` applies the row's
operator with its parameters existentially bound over their domains in
order. `FormaNext` is the disjunction of those definitions, or `FALSE`
when there are no rows. This lets TLC identify the row for a step.
Forma does not use the entry's `Next` as the next-state relation.

For a fault, only the selected `FormaRow<n>` applies `Fault` in place of
its operator. No definition in the model files is overridden. A
misbehaviour or other definition that calls the original operator
continues to use it.

#### Journey search

The `start` question uses `Init` and `FormaNext` without a step variable.
It tests the invariant `FormaNoStart` that the start predicate and the
[starting conditions](engines.md#composition) do not hold together.
A violation gives `reached`. This search takes no scheduled steps.

Only `path` and `refusal` add the variable `formaStep`. Both use
`FormaInit` as the initial predicate and `FormaPath` as the next-state
relation. For a journey that should happen, the path includes all its
steps. For a must-not journey, both searches include only the steps
before the refused one in their next-state relation.

- **Without a start table**, the initial state must satisfy `Init` and
  the starting conditions. `formaStep` starts at 1. Only scheduled steps
  can follow.
- **With a start table**, the initial state must satisfy `Init` and
  `formaStep` starts at 0. While it is 0, the search may take any number
  of free steps through `FormaNext`. Each `FormaRow<n>` includes
  `FormaFree`, which requires `formaStep = 0` and `UNCHANGED formaStep`.
  TLC can therefore still name the row. `FormaReady` holds when
  `formaStep = 0` and the start predicate and starting conditions hold
  in the same state. The first scheduled step can begin in any such state.

`FormaPath` is the disjunction of the required `FormaStep<k>`
definitions and, with a start table, `FormaNext`. Scheduled step k
requires `formaStep = k`, except that step one with a start table
requires `FormaReady`. The step applies the operator with its bindings,
checks any case and sets `formaStep' = k + 1`. No free step can follow
a scheduled step.

After the prefix, TLC tests `ENABLED` on the refused step's operator
applied to its bindings and conjoined with any case condition. TLC
does not take the refused step. For a refusal at step one the prefix
is empty.

- Without a start table, `FormaPath` never holds. TLC tests the empty
  path and the refusal in the initial state.
- With a start table, reaching `FormaReady` completes the empty path.
  The refusal test applies in each state satisfying `FormaReady`.

On a should-happen path the wrapper includes `End` exactly as supplied.
The path reaches its target only if `End` holds in the state after the
last step. Without a start table the initial state has depth 1 and
step k leads to depth k + 1. If a completed search of an n-step path
reports `not reached` at [depth](evidence.md#measures) n + 1, some
behaviour took every step and none satisfied `End` after the last.
The [outcome](evidence.md#outcomes) includes the reason
`the expected end does not hold after step <n>`. With a start table,
free steps contribute to the depth, so this inference is unavailable.

#### Questions and outcomes

| Question | Test | If violated | If the search completes without a violation |
| --- | --- | --- | --- |
| `base`, `weaker` or reduction of a base | Check `Invariant` as an invariant or `Property` as a temporal property. A liveness claim uses `Fairness`. | `violation` of the property | `no violation` |
| `fault` or reduction of a fault | Apply the same test with `Fault` in the selected row. | `violation` of the property | `no violation` |
| `witness` or `misbehaviour` | `Target` never holds. | `reached` | `not reached` |
| `enabled` | No binding over the row's domains enables its operator. | `reached` | `not reached` |
| `path` | No behaviour completes the requested steps with `End` satisfied where required. | `reached` | `not reached` |
| `start` | No reachable state satisfies both the start predicate and the starting conditions. | `reached` | `not reached` |
| `refusal` | After the prefix the refused step is never enabled with its bindings and case. | `enabled` | `not enabled` |
| `phases` | In every reachable state each expression gives a phase of its lifecycle for every entity in **Over**. | `violation` of `phases` | `no violation` |

For liveness the specification is
`Init /\ [][FormaNext]_vars /\ Fairness`. A constant-level `Invariant`
or negated `Target` is conjoined with `vars = vars` in the wrapper so
that TLC checks it as a state predicate, including in the initial state.

On every question the [type invariant](engines.md#model-fields)
takes precedence. A state that violates it ends the search with
`violation` of that invariant, even when the question's own test fails
in the same state. When TLC identifies a violated conjunct by source
position, Forma attributes a position in the wrapper to the question's
invariant and a position in a model file to the type invariant.

TLC uses breadth-first model checking with one worker. An invariant
violation yields a shortest trace. A temporal violation yields the
behaviour TLC finds, which need not be shortest. Forma uses no simulation,
symmetry reduction or deadlock checking for these design runs.

<a id="alloy"></a>

### Alloy

The wrapper `FormaExam` opens the entry module and contains the slots'
native text, the observers and one command, `FormaQuestion`. The model's
facts specify its behaviour. Each run uses Alloy's default solver on the
pinned Java runtime in a temporary directory of its own.

The command's bounds begin with `for <scope>`. Where the Bounds specify them,
Forma appends `<steps> steps` and `<int> Int` in that order. It uses
` but ` after a default number alone and `, ` after signature bounds or
between additional bounds. The scope names signatures as seen from the
entry. In the wrapper, Forma replaces a leading `this/` with the entry
module's name and `/`. It prefixes other qualified names with the entry
module and `/` unless they already begin with that module. Unqualified
names stay unchanged.

#### Commands and outcomes

A `check` searches for a counterexample. An instance gives `violation`
of the property checked. A completed check without one gives
`no violation`.

- For `base`, `weaker`, `fault` and a reduction, the command is
  `check Claim`. A weaker form supplies its own assertion. A fault and
  a reduction of a fault use the modified copy of the model.
- The `phases` command checks the conjunction of the tests for all Phases
  rows. Each test has the form
  `check { always (all <Over> | one <expression> and <expression> in <exactly one of the lifecycle's phase signatures>) }`.
  The expression fails the test if it gives no atom, several atoms or
  one atom that belongs to none or several of the phase signatures.

A `run` searches for an instance. An instance gives `reached` and a
completed search without one gives `not reached`. For `refusal` alone
the two outcomes are `enabled` and `not enabled`.

- For `witness` and `misbehaviour` the command is
  `run { eventually Target }`.
- For `enabled` the command is
  `run { eventually (some <parameters> | <predicate>[<parameters>]) }`.
  For a parameterless row, the predicate alone replaces the quantified
  application.
- For `facts` the command is `run {}`.
- For `start` the search is
  `run { eventually (<start> and <starting conditions>) }`.
- For `path` the search joins the requested steps with Alloy's sequence
  operator `;`. For a journey that should happen it appends `; End`,
  requiring `End` in the state after the last step. For a must-not
  journey the sequence stops before the refused step.
- For `refusal` the sequence includes the refused step. An instance
  therefore shows that step in the trace.

The [outcome rules](evidence.md#outcomes) require a readable command
summary for the requested command and operation. An instance must
supply its states and a loop that closes on one of them. Failure to
meet these requirements gives `unanswered` with the reason.

#### Scheduled journeys

For `path` and `refusal` without a start table, the
[starting conditions](engines.md#composition) must hold in the first
state and the sequence must begin there. Reaching those conditions
later is insufficient. With a start table the search asks
`eventually (<start> and <starting conditions> and …)`. The sequence
begins in a state satisfying both. An empty prefix still requires a
valid starting state.

In all three searches, `start`, `path` and `refusal`, every scheduled
entity must denote exactly one atom in the first state. That atom
identifies the entity even before it enters **Over**. A value giving no
atom or several prevents a matching instance. No case or start phase
can hold merely because the entity is missing.

The start predicate, each entity value and each binding form the whole
body of separate [checked definitions](models.md#slot-answer). The
start is a predicate. Values and bindings are functions. Each step
applies the action's predicate to its binding functions and requires
any case conditions. The wrapper includes `pred End` as supplied where
the path requires it.

#### Observers and strikes

The observers belong to one signature, `FormaSteps`, a subset of
Alloy's integers containing exactly one integer. It adds no atom to the
model's universe. Only the scheduled entity fields are fixed. All other
fields vary with the state. Forma generates the phase observers from
the phase keys in the lifecycles named by the Phases rows.

| Field for | Value |
| --- | --- |
| Each Actions and Misbehaviours row, including a struck item's row | In each state, the bindings for which the predicate holds from that state to the next. A parameterless row records whether the predicate holds. |
| Each Phases row | In each state, the entities in the domain of **Over**, including those with no phase |
| Each phase of that lifecycle | In each state, the entities in **Over** whose expression includes an atom of the phase signature |
| Each scheduled entity | A fixed field equal to its value in the first state, even if the expression later gives a different value |

One fact in the wrapper applies to all struck items with rows. If a
struck row matches a step, at least one Actions row must also match
that step. A match with another misbehaviour alone cannot satisfy this
requirement. The fact applies to every command. If the model's facts
require an excluded step, the command can have no instance.

Observers form part of the state that Alloy searches. A state and its
outgoing step need not determine the value of a row's predicate or a
Phases expression. For example, a past-time operator can distinguish
otherwise identical states. A behaviour may therefore require more
steps with observers than it would on its own. Alloy misses the
behaviour if that number exceeds the step bound. Forma does not detect
this difference.

For a row with k parameters, the observer uses a k-column relation
over the universe. If the size of the universe raised to the power k
exceeds the solver's capacity to count tuples, every run on that
model is `unanswered` with the engine's reason.

#### Faults

Forma copies the file defining the action's predicate, whether it is
the entry or a module the entry opens. It replaces the source range
reported by Alloy's language server with the slot's `pred Fault` and a
predicate with the action's original name and the parameters from its
row. That predicate applies `Fault` to the parameters. Every use of the
action's predicate in the model now calls the replacement. The model
files in the project remain unchanged.

<a id="lifecycle-engine"></a>

### The lifecycle engine

The [lifecycle model](models.md#lifecycle-model) covers one part.
`lifecycles.json` contains the part's actions with their guards and
cases, and all its lifecycles whose confirmations are in force, in
lifecycle key order. Each lifecycle gives its entity, phases, initial
phase, entering action if any, end phases, action columns, unaffected
actions and [cells with the picks in force](lifecycle-tool.md#as-read).
A fault's overlay then replaces the cells it lists. An empty outcome
leaves the transition unspecified.

`question.json` determines which operation the engine performs. The
bound for each result is `phase level`.

| Question | Operation | Outcomes |
| --- | --- | --- |
| `base` | Search for the forbidden combination or transition. | `violation` of `forbidden form` if found, otherwise `no violation` on completion |
| `witness` | Search for the target combination or transition. | `reached` if found, otherwise `not reached` on completion |
| `fault` | Repeat the base question with the overlay in place. | A `violation` counts as `caught`. Completion without one gives `no violation`. |
| `lifecycle-path` | Step the [confirmed journey](evidence.md#lifecycle-journeys) or its requested prefix without a schedule. | `admitted` or `refused` at a stated step |

#### Exploring combinations

For `base`, `witness` and `fault` the engine explores reachable
combinations of phases breadth first. It holds one entity per lifecycle,
considers every case of every action and leaves guards unevaluated.

1. An entity begins in its initial phase unless its lifecycle is
   `entered by` an action. In that case it begins absent. The entering
   action makes it present in the initial phase and is refused while
   it is present. Other actions of that lifecycle are refused while it
   is absent.
2. Every lifecycle with a column for the action takes the step
   simultaneously. Each uses the outcome for the current phase and the
   selected case, or the cell itself for an action without cases. A
   refusal in any participating lifecycle prevents the whole step.
   An unaffected lifecycle stays as it was.
3. After any overlay, an empty cell or case outcome and a choice with
   no pick in force each admit every phase of that lifecycle as a
   successor. The search includes every combination of the permitted
   successors. A completed base search with no violation
   [flags](evidence.md#flags) each such cell or case it encounters.

A combination matches when all its rows hold in the same reachable
state, including the initial state. A transition matches when the
specified action moves the named lifecycle from **From** to **To** in
a step from a reachable state. The trace is a shortest journey to the
match. Exploration runs inside Forma with its own time limit and
Forma's memory. Exhausting the time limit gives `unanswered`.

#### Stepping a journey

A `lifecycle-path` uses the journey's entities and steps. It checks no
`End` predicate. A start the model cannot hold gives `refused` at step
0. Meeting an unspecified cell that leaves the next move unchecked
prevents Forma from asking the journey question. Any earlier evidence
remains available but ceases to be current.

<a id="replay"></a>

### The replay

The engine evaluates the values that Forma shows for a trace. TLC
prints state values but does not print the result of every expression
in those states. When the model has Phases rows, Forma replays each
[trace](engines.md#trace) that the evidence or a
[surprise](evidence.md#surprise-file) retains.

The replay is a second TLC execution within the original run. It uses
the run's bounds and remaining time and answers no further question.
The initial state and successive states come from the values TLC
printed. For a loop the replay includes the step back to its target.
Added variables let TLC print the following values.

- Each entity's phase in each state, from the Phases expressions.
- The parameter bindings for each step, from the row's operator or
  the scheduled arguments.
- The schedule's entity values.

Every added name starts with `Forma`. The replay assigns model values
through constants of its own so that it need not redeclare names the
model defines or binds.

Forma skips replay if there are no Phases rows or the run has no time
left. A replay can also fail if TLC refuses it, reports an error or
runs out of time, or if Forma cannot read the original or replayed
state values. In each case Forma keeps the trace without phases or
bindings and records the reason in `replay`. The original outcome stands.

Alloy's observers supply the rows, bindings and phases during the run.
The lifecycle engine records phases directly. Neither needs a replay.

<a id="trace"></a>

## The trace

When a design run supplies a trace, the [tracking rules](SPEC.md#tracking)
limit which records retain it. The record includes both `trace` and
`rendered` or neither.

| Record | Condition |
| --- | --- |
| [Surprise](evidence.md#surprise-file) | The run gives a trace for the unexpected result. |
| `start` or a claim's `witness` evidence | The outcome is `reached`. |
| Reduction or weaker form evidence | The outcome is `violation`. |

The [explanation packet](door.md#gives) for a path surprise includes
the journey's start trace when available. Forma may
[regenerate engine output](evidence.md#rerun) for that packet. The
[basis line](account.md#basis-line) identifies each reached claim
witness by the journey that reached it. A retained trace contains no
raw state values. Those remain in `runs/` only.

### Trace fields

- `states` lists the states in order, numbered from 0. Each state after
  the first has `rows` for the step into it. The initial state omits
  `rows`. In each state, `phases` maps each lifecycle to the phases of
  its entities.
- `loop` is `{ "to", "rows" }` for an Alloy trace or a TLC temporal trace
  that loops back. The number `to` identifies the state to which the
  final step returns. Its `rows` have the same form as the rows of a
  step into a state. A TLC trace ending in stuttering has
  `"stutter"` as its `loop`.
- `replay` gives the reason a TLC trace has no phases or bindings
  [after replay or when replay was skipped](engines.md#replay).
  In that case every state omits `phases` and every row omits `bindings`,
  including the rows of a loop.

### Rows and entity names

A row identifies the step by one of three forms.

- `{ "action": <part>/<action> }` identifies an action.
- `{ "misbehaviour": <part>/<row>/<item> }` identifies a world row and
  menu item.
- `{ "operator": <name> }` identifies a step the engine names outside
  the tables.

On TLC and Alloy the row also has `bindings` mapping parameter names to
their engine values, subject to the replay exception above. A TLC step
has one row. Where replay gives several binding tuples, Forma uses the
first one TLC prints. An Alloy step includes every matching row, once
per binding, and has an empty list when no predicate holds. On the
lifecycle engine an action row has `case` in place of `bindings`. Its
value is the case taken, or `-` for an action without cases.

For each Alloy entity in **Over**, the trace gives the first matching
phase in lifecycle order, or `null` if no phase matches. This projection
can show a phase even when the separate `phases` question detects an
ambiguous result.

Forma omits an Alloy atom's module and, for a signature declared `one`,
its number. If this would give two atoms in the trace the same name,
both keep their original labels. A scheduled entity takes the name the
schedule gives its value. If several names denote one value, Forma
shows all those names. On the lifecycle engine an entity takes the name
the journey gives it or its lifecycle's key.

### Rendering

`rendered` records the entries named in the trace, including its loop.
It lists each distinct action and world row and, for a `refusal`, the
journey whose refused step the [rendering](presentation.md#rendering)
shows. The entries appear in byte order of `entry`. Each gives `entry`,
`pin` and `content`, the [canonical content](design.md#pins) at the time
of the run. For a fault, Forma appends a record with `fault`, the slot's
path, and `mechanism`, the mechanism removed.
