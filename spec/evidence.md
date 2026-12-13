# Evidence

In a [design argument](SPEC.md#the-record), Forma generates questions
from the design and its models. `forma run` submits the questions due
to their engines. Each question has its own evidence file. It records
what the engine found, the bounds and limits of the run, and the inputs
and versions on which the result depends. An unexpected answer opens a
[surprise](evidence.md#surprises) unless the failure is already open or
a ruling covers it.

A [named examination](SPEC.md#examinations) has its own
[native operations](checks.md#tools). `forma examine` records their answers
separately. They confer no design standing and open no design surprise.

This contract defines design questions, runs and their cost, evidence,
surprises, explanations and the recovery of engine output. It covers all
evidence under `models/<model>/`, including `actions/`, `world/`, `phases`
and `facts`, each surprise and the files that share its stem, and everything
under `runs/`. Paths are relative to the project folder.

| Related contract | Rules |
| --- | --- |
| [Specification](SPEC.md) | Responsibilities and the relationship between examinations and the design argument |
| [Engines](engines.md) | Composition for each engine, replay and the form of a retained trace |
| [Presentation](presentation.md) | Rendering a trace as a journey and reporting `forma run` |
| [Lifecycle tool](lifecycle-tool.md) | Stepping a journey through lifecycles |
| [Design](design.md) and [Forms](forms.md) | Things, entries, references, pins, keys and page forms |
| [Models](models.md) | Model files, slots and the freeze |
| [Decisions](decisions.md) | Decisions in force, rulings and strikes |
| [Work interface](door.md) | Answers, packets, receipts, `work/`, local spending, the writer's lock, the clock and checks on every read |
| [Account](account.md) | Items, standing, the basis line and the diff |

<a id="questions"></a>

## Questions

A design question asks one engine about one model. Agents supply inputs.
Only Forma [composes the question](engines.md#composition), using the
restatement, the model's files and its [slots](SPEC.md#models-and-slots).

Under the [design ceremony](SPEC.md#the-ceremony), every question
except a reduction or weaker form has a fixed expectation. For these
ordinary questions, the kind determines the expected outcome before
the run. A journey's polarity and refused step also determine what
the engine must check. Nobody may edit the expectation.

An ordinary question is **asked now** when its model is usable and the
conditions below hold. This determines which evidence can be
[current](evidence.md#currency). The [rules for `forma run`](evidence.md#forma-run)
determine whether the question needs a run.

- A TLC or Alloy model is usable when its `model.md` and all its engine
  files count under the [checks on reading](door.md#read-checks) and it
  owes no [Model answer](models.md#parts-change). A
  [lifecycle model](models.md#lifecycle-model) is usable while its part
  has at least one confirmed lifecycle.
- Each [slot](models.md#slots) required below must be filled and
  [current](models.md#slot-currency). The model must cover all parts of
  the claim or journey. A journey or lifecycle is confirmed while its
  [confirmation is in force](decisions.md#in-force).

Forma retains evidence for a question it no longer asks and marks it
as not current.

The table gives the inputs and expected outcome for each kind. The last
column lists the entries the question reads through fixed references.
The [basis](evidence.md#basis) also includes entries named by the trace.

| Kind | Engines | Asked now on a model for | Asks | Expected | Reads |
| --- | --- | --- | --- | --- | --- |
| `base` | TLC, Alloy, lifecycle | Each claim whose encoding slot holds a property | Check the encoding within the question's bounds | `no violation` | The claim |
| `witness` | TLC, Alloy, lifecycle | Each witness slot of such a claim | Reach the witness's target | `reached` | The claim |
| `fault` | TLC, Alloy, lifecycle | Each fault slot of such a claim | Check the encoding with the fault [substituted for its action or applied as an overlay](engines.md#composition) | `caught` | The claim and, on TLC and Alloy, the fault's action |
| `misbehaviour` | TLC, Alloy | Each misbehaviour witness slot | Reach its `Target` | `reached` | The world row |
| `enabled` | TLC, Alloy | Each applicable Actions or Misbehaviours row, as defined below | Reach a state that enables the row's operator for some binding of its parameters over their domains | `reached` | The action or world row |
| `path` | TLC, Alloy | Each confirmed journey with a schedule slot | Take the scheduled steps from the start, with the end or prefix condition below | `reached` | The journey, its steps' actions, the lifecycles with a column for any step's action used with a case, and the lifecycles named in its start |
| `refusal` | TLC, Alloy | Each confirmed must-not journey with a schedule slot | After the prefix, test whether the refused step's operator is enabled with its bindings and case | `not enabled` | The same entries as `path` |
| `start` | TLC, Alloy | Each confirmed journey with a start and a schedule slot | Reach a state where the start holds and the Phases rows give the journey's start phases | `reached` | The journey and each lifecycle its start names |
| `phases` | TLC, Alloy | Each model with a Phases row | Check that every Phases expression gives one of its lifecycle's phases in every reachable state | `no violation` | Each lifecycle the Phases rows name |
| `facts` | Alloy | Each Alloy model | Find an instance of the model's facts within its bounds | `reached` | No additional entries |
| `lifecycle-path` | lifecycle | Each confirmed journey whose only part is the model's part | [Step the journey](evidence.md#lifecycle-journeys) | [Admission or refusal](evidence.md#lifecycle-journeys) | The journey |
| `reduction` | TLC, Alloy | [A qualifying surprise](evidence.md#reductions) | Repeat its question at smaller bounds | None | The same entries as the original question |
| `weaker` | TLC, Alloy | [Each weaker form](evidence.md#weaker) in an accepted explanation | Ask `base` with the weaker form in place of the encoding | None | The claim |

Every Alloy question also reads each lifecycle the model's Phases rows
name. Every lifecycle question also reads every lifecycle and action of
the model's part. Forma uses these entries in the
[observers and the data form](engines.md#composition).

**Actions and misbehaviours.** Ask `enabled` for every Actions row.
The sole exception is an action taken exclusively by alternatives
that a pick in force did not select.

To determine which actions qualify, examine every alternative and every
journey, even an unconfirmed journey or one Forma adds. Count a
[declined kept journey](decisions.md#declines) while its ruling still
supplies it. A should-happen journey takes all its steps. A must-not
journey takes only the steps
before the refused step. An action taken nowhere, or taken by an
alternative with no pick in force, still needs an `enabled` question.

Ask `enabled` for each Misbehaviours row whose item is unstruck. A
[strike](forms.md#menu) excludes both `enabled` and `misbehaviour` for
that item on TLC and Alloy. Select strikes before judging whether their
carries have independent support. An unsupported basis leaves the exclusion
in place. Strikes have no effect on the lifecycle model.

**Scheduled journeys.** A should-happen `path` must take every step in
order from the journey's start and satisfy the schedule's
[`End`](engines.md#slot-forms) in the state after the last step. For a
must-not journey refused at step n, `path` asks only for the prefix through
step n − 1. The prefix is empty when n is 1. The separate `refusal`
question tests step n after that prefix.

**Claims.** Forma asks `base`, `witness` and `fault` only while the model
meets all the [journey rules](account.md#journey-rules) except
`explored`, which depends on base evidence itself.

- Every confirmed journey the model covers must have current evidence
  matching every required expectation. A missing schedule or an
  unchecked lifecycle journey fails this condition. Each covered part
  must also feature in a confirmed should-happen journey whose path
  succeeds on that model.
- TLC and Alloy also require matching current evidence for all required
  `enabled`, `misbehaviour`, `phases` and `facts` questions.
- On a lifecycle model, the lifecycles named by the forbidden form for
  `base`, the target for `witness`, or the forbidden form and overlay
  for `fault` must be confirmed.

An encoding that explains why the engine cannot express the claim
supplies no property and generates none of these questions.

A fault is `caught` only if the encoding's own property is violated. On
TLC the type invariant must hold in every state up to and including that
state.

[Reductions](evidence.md#reductions) and [weaker forms](evidence.md#weaker)
follow an open surprise on a claim question. Forma reconstructs the
original question from its path and the files as they stand, even
when the model no longer meets the journey rules or the question is
no longer asked. The model and claim must still exist. Each required
slot must be [filled](models.md#slot-currency), even if it is due
again. A weaker form replaces the encoding when Forma composes the
new question.

<a id="lifecycle-journeys"></a>

### A journey on the lifecycle engine

The lifecycle engine steps a confirmed journey through the
[data form](engines.md#lifecycle-engine) without a schedule. It uses
the journey's names for its entities and follows the
[lifecycle tool's stepping rules](lifecycle-tool.md#stepping) with one
exception. An entering action on an entity the journey already holds
is refused, as the [data form](engines.md#lifecycle-engine) requires.
Check each start row separately. Give `refused` at step 0 if its
lifecycle is absent from the data form or its phase is unreachable in
that lifecycle. For this check, start at the initial phase and follow
every case, ignoring guards. A refusal adds no phase. An outcome that
names a phase adds that phase. Treat any other outcome, including an
empty cell, as allowing every phase of the lifecycle. Passing the
individual checks leaves joint reachability of the starting phases
unexamined.

A refusal takes precedence over an empty cell or an unresolved choice in
another lifecycle at the same step. If stepping ends as `unchecked` at an
empty cell or a cell posed by a choice with no pick in force, the journey
has no question on this model. Forma [retains the earlier evidence as
not current](evidence.md#currency). For a posed cell the
[pick is due first](account.md#items).

For a should-happen journey, `lifecycle-path` asks whether the engine
admits every step. It expects `admitted`. The lifecycle engine cannot
check `Expected end` here because there is no schedule supplying `End`.

For a must-not journey refused at step n, let m be n − 1. Select the first
applicable row after the check for `unchecked`.

| Condition | Question | Expected |
| --- | --- | --- |
| The model already holds evidence for the refusal question, or stepping now admits every step before n and refuses step n | `lifecycle-path-refused-at-<n>` asks for admission through m and refusal at n | `refused` at step n |
| Otherwise | `lifecycle-path-to-<m>` asks only for admission through m | `admitted` |

Once the model holds refusal evidence, a lifecycle edit that admits step n
therefore produces a mismatch. If the prefix came first and the lifecycle
later refuses step n after admitting the prefix, Forma asks a new refusal
question. The prefix evidence remains on file and loses currency. The
prefix alone says nothing about refusal at n. A guard or another part
may account for that refusal, which a TLC or Alloy `refusal` question
examines.

<a id="never-counts"></a>

### What never counts for standing

A reduction or weaker form has no expected outcome. Its evidence appears
with the original surprise. It never counts towards
[standing](SPEC.md#the-account) and cannot open a surprise.

<a id="names"></a>

## Names and paths

<a id="bounds"></a>

### Bounds

The [bounds](engines.md#bounds) describe the model the question examines.
The [limits](evidence.md#limits) govern how long the search can run and
how much memory it can use.

| Question | Bounds |
| --- | --- |
| TLC | Each `constant` and `choose` row of Bounds and the `constraint` row, if present. Omit the constraint for [every question of a liveness claim](engines.md#tlc), including its faults, witnesses, reductions and weaker forms. |
| Alloy | The model's `scope`, `steps` and `int` rows where supplied |
| Lifecycle | Phase level |
| [Reduction](evidence.md#reductions) | Its own reduced bounds |

Write each TLC or Alloy row as one line, `<Bound> = <Value>`. Normalise
both cells in this order, preserving everything inside double-quoted
strings.

1. Replace each run of [whitespace](design.md#passages) outside strings
   with one space.
2. Remove spaces at either end of the cell, after `{`, before `}` or `,`,
   and on either side of `..`.
3. Leave one space after each `,`.

Thus `{p1,p2}` and `{ p1, p2 }` give the same bound. Sort the lines in
UTF-8 byte order and end each with a line feed. The **bounds digest** is
the first twelve lowercase hexadecimal digits of the SHA-256 of those
bytes.

<a id="question-names"></a>
<a id="a-questions-name-and-its-evidences-path"></a>

### Question names and evidence paths

A question's **name** is the path of its evidence file under `models/`
without `.json`. For an ordinary question it identifies the model, the
subject, the kind and any part of the expectation that the kind alone
does not fix. On TLC and Alloy it also identifies the bounds. A change
of bounds or expectation creates a new question. The old evidence
remains visible and loses currency. A run at smaller bounds cannot
answer the original question.

Paths in the table start under `models/<model>/`. `<d>` is the bounds
digest. `<p>` is `parts/<part>` or `spans/<span>`, following the subject's
folder under `design/`. For a [journey Forma adds](design.md#code-journeys),
use its reserved key in its part or span even though it has no page.
Evidence for a claim or journey sits beside its [slots](models.md#paths).

| Kind | Evidence file |
| --- | --- |
| `base` | `<p>/claims/<claim>/base.<d>.json` |
| `witness`, `fault` | `<p>/claims/<claim>/witness-<key>.<d>.json` or `fault-<key>.<d>.json` in the same folder. `<key>` identifies the slot. |
| `path` | `<p>/journeys/<journey>/path.<d>.json` for a should-happen journey. For a must-not journey refused at step m + 1, use `path-to-<m>.<d>.json` in that folder. |
| `refusal` | `<p>/journeys/<journey>/refusal-at-<n>.<d>.json` for refusal at step n |
| `start` | `<p>/journeys/<journey>/start.<d>.json` |
| `enabled` | `actions/<part>/<action>.<d>.json` for an Actions row or `world/<part>/<row>/<item>.enabled.<d>.json` for a Misbehaviours row |
| `misbehaviour` | `world/<part>/<row>/<item>.<d>.json` |
| `phases`, `facts` | `phases.<d>.json`, `facts.<d>.json` |
| `base`, `witness`, `fault` on a lifecycle model | The corresponding path above without `.<d>`. The bound is always phase level. |
| `lifecycle-path` | `<p>/journeys/<journey>/lifecycle-path.json`, `lifecycle-path-to-<m>.json` or `lifecycle-path-refused-at-<n>.json` in that folder, according to the [journey question](evidence.md#lifecycle-journeys) |
| `reduction`, `weaker` | Files sharing the [surprise's stem](evidence.md#stems) |

On the TLC model `core`, take the claim `charge-once` of the part
`billing` and a bounds digest of `4c1d2e3f4a5b`. The base question is
`core/parts/billing/claims/charge-once/base.4c1d2e3f4a5b`. Its evidence is
`models/core/parts/billing/claims/charge-once/base.4c1d2e3f4a5b.json`.

<a id="stems"></a>

### A surprise and its stem

Append `.surprise-` and the first twelve hexadecimal digits of the
[basis digest](evidence.md#basis) to the question's name to form the
surprise's **name**. Its file is `models/<name>.json`, beside the
question's evidence. The **stem** is that path without `.json`. The
files below share the stem. Forma removes them together
[at the ruling](evidence.md#at-ruling).

| File | Holds | Written by |
| --- | --- | --- |
| `<stem>.json` | The [surprise](evidence.md#surprise-file) | Forma |
| `<stem>.reduction-<n>.json` | Evidence for the nth [reduction](evidence.md#reductions), counting every reduction run from 1 | Forma |
| `<stem>.weaker-<key>.<ext>` | A [weaker form](evidence.md#weaker) with the extension `<ext>` of the claim's encoding on this model | An agent through an accepted [Explain answer](evidence.md#explain) |
| `<stem>.weaker-<key>.json` | Evidence for that [weaker form](evidence.md#weaker) | Forma |
| `<stem>.explained.md` | The accepted [explanation](evidence.md#explain) | An agent through an accepted Explain answer |

Append `.reduction-<n>` or `.weaker-<key>` to the surprise's name to
name the corresponding question.

<a id="writers"></a>
<a id="who-writes-and-reads-them"></a>

### Writers and readers

Forma writes every JSON file at the [question paths](evidence.md#question-names)
and [surprise paths](evidence.md#stems). It creates a folder when it first
writes there. An agent may supply only an explanation and its weaker forms
through an Explain answer. Each of these files has a line in its folder's
[receipt](door.md#receipts). Evidence has no receipt line. Forma checks
its [digest](evidence.md#own-check). No agent answer may contain evidence.

Anyone reading the project can inspect the files directly. Forma uses
them as follows.

| Reader | Use |
| --- | --- |
| [`forma run`](evidence.md#forma-run) | Determine what still needs to run |
| [The account](account.md#what-it-is) | Compute standing, items, the basis line and the diff |
| [`forma show` and `forma decide`](decisions.md#rulings) | Show surprises and record rulings |
| [`forma give`](door.md#gives) | Supply surprises, evidence and explanations in packets for agents |

<a id="runs"></a>

### `runs/`

`runs/` holds local scratch files. Only Forma writes them. Git ignores
the folder under the [`.gitignore` rules](door.md#copies). Deleting it
has no effect on the account. The tracked evidence holds everything the
account reads about a run.

For each question, reduction or weaker form run on this machine,
`runs/<name>/` holds the latest run. A surprise uses its question's
folder, `runs/<question's name>/`. A new run replaces the folder for
that name. Forma may remove any folder under `runs/`.

| Path | Contents |
| --- | --- |
| `runs/<name>/basis.json` | `name`, the run's [`basis`](evidence.md#basis) and `finished`, the time the run ended in UTC |
| `runs/<name>/inputs/` | Every file in the [basis](evidence.md#basis). Store [generated files](engines.md#composition) by name. Store each project file read during composition or supplied to the engine at its project path. |
| `runs/<name>/output/` | The engine's unaltered output, including each state's values |
| `runs/<name>/replay/` | Generated files and output of the [TLC replay](engines.md#replay) for a retained trace, when made |
| `runs/<name>/running.json` | The [marker](evidence.md#in-progress) while the run is in progress |

`forma run` and `forma give` read these files without applying the checks
for tracked records. An unreadable run record or a folder without
`basis.json` supplies no completed run.

For a retained TLC trace on a model with Phases rows, Forma
[replays the trace](engines.md#replay) to obtain phases and bindings.
Replay uses the same bounds and only the time left in the original run.
It answers no new question and spends no additional run. If there are
no Phases rows or the replay fails, retain the trace without phases or
bindings and record why. Alloy obtains these values from observers.
The lifecycle engine already reports phases.

<a id="running"></a>

## Running

<a id="toolchain"></a>

### The toolchain and its versions

Design runs use only TLC, Alloy and the lifecycle engine. Each
[basis](evidence.md#basis) records the versions of the engine, its
runtime and Forma, and of XState for the lifecycle engine.

**TLC and Alloy.** `toolchain.json` beside Forma's code pins TLC's
`tla2tools`, Alloy and their Java runtime for one platform and
architecture. Each file has a name, version, address, byte count and
SHA-256. `forma-toolchain` fetches the files, checks their sizes and
SHA-256 values and unpacks the runtime. On another platform or
architecture it refuses and identifies both the required and the
actual platform and architecture.

`FORMA_TOOLCHAIN`, when set, must name the toolchain folder by an
absolute path. The default is `forma/toolchain` in the user's cache,
outside the checkout and the installed package. Before running either
engine, Forma checks the engine file and runtime archive against their
pinned SHA-256 values. It also checks the unpacked runtime file by file
against the archive, including missing and extra files.

**Lifecycle.** The engine runs inside Forma on Node, using XState for
stepping. Node must be in the range that Forma's `package.json` names
and XState must match its pin. The lifecycle engine and the lifecycle
tool use Forma's version. The basis records the exact Node version.

If a required file is missing, a check fails or a version is incompatible,
[`forma run`](evidence.md#forma-run) reports the reason for each affected
question. It starts no run, writes no evidence and spends no allowance
for those questions.

<a id="limits"></a>

### Limits

The [allowances in force](decisions.md#intake) set each engine's
**limits** for one run. Every engine has a time limit in seconds. TLC
and Alloy each have a Java heap limit in megabytes. The lifecycle engine
shares Forma's memory. Forma starts no run with zero seconds, or with
zero megabytes on TLC or Alloy. Limits are **larger** than a previous
run's if either applicable limit is greater.

Forma may run a batch of questions concurrently, each within its own
limits. Each TLC or Alloy run has its own process. To find the maximum
batch size, take the smaller of these two whole numbers, rounding each
down, with a minimum batch size of one.

- Half the number of available processors.
- Half the machine's memory in units of 2²⁰ bytes divided by the larger
  of the TLC and Alloy memory limits. Use a divisor of at least one.

Each search is independent. Concurrency can affect elapsed time.
Treat a run as concurrent if its batch has several runs or another
local run was in progress when the batch began.

If a concurrent run times out, Forma [writes no evidence](evidence.md#written)
for it. After the batch, Forma checks whether the question is still
due and can run. If so, it retries the question once in a batch of
its own before starting the next batch. Each attempt follows the
[spending rules](evidence.md#forma-run). If another local run is still
in progress, the retry also counts as concurrent. Only a run alone
can record `unanswered` for lack of time. This retry rule applies only
to timeouts.

<a id="outcomes"></a>

### Outcomes

Each run reports one `found` outcome. Read a reduction as the question
it reduces and a weaker form as a `base` question. Use the table when
the engine answers. The type invariant on TLC takes precedence over
every row.

| Question | When the engine finds the specified violation or behaviour | Otherwise on completion |
| --- | --- | --- |
| `base`, `fault`, `phases` | `violation` with the property violated | `no violation` |
| `witness`, `misbehaviour`, `enabled`, `path`, `start`, `facts` | `reached` | `not reached` |
| `refusal` | `enabled` | `not enabled` |
| `lifecycle-path` | `admitted` if the engine admits every step asked | `refused` with the step number |

For a violation, name the property the engine checked. Use `Invariant`
or `Property` on TLC, `Claim` on Alloy, the weaker form's own property
where applicable, `phases` for the projection and `forbidden form` on
the lifecycle engine. A TLC type violation names the type invariant.
`caught` is an expectation for a fault. Its recorded outcome must be
`violation` of the encoding's own property to match.

A run that exhausts its time or memory, stops without an answer or
fails gives `unanswered` with the reason. State which failure occurred
and include the engine's own words where available. A question that
[never starts](evidence.md#forma-run) supplies no new result.

#### Reading TLC

Read [TLC](engines.md#tlc) in tool mode. Each message starts with
`@!@!@STARTMSG <code>:<class> @!@!@` and a line break. It ends with
`@!@!@ENDMSG <code> @!@!@` with the same code. The code and class are
decimal numbers.

A timeout takes precedence over memory exhaustion. Both take precedence
over a reported violation or completion. Treat `OutOfMemoryError` in
either output stream as memory exhaustion. The same applies to an error
message with code `1001` or `1002`, one containing `Java ran out of memory`
or one beginning with `Out Of Memory`.

Read the remaining messages as follows.

1. For an invariant violation (`2107` in an initial state, `2110`
   otherwise), use the reported invariant name. If TLC identifies a
   conjunct by location, attribute a location in `FormaExam` to the
   question's invariant and one in a model file to the type invariant.
   In the absence of a named or located invariant violation, an initial,
   action or temporal property violation (`2108`, `2112` or `2116`)
   identifies the question's property.
2. A type violation gives `violation` of the type invariant even on a
   reachability or refusal question. A violation of the question's own
   invariant or property gives the outcome in the table's middle column.
   For example, violating the invariant that the target is never reached
   gives `reached`. Retain the name of any other invariant TLC reports
   as violated.
3. In the absence of a violation, require the success message (`2193`)
   with no errors for a completed search. Otherwise record `unanswered`.
   Count unrecognised messages of class `1` as errors, except for the
   behaviour and counterexample headings (`2121` and `2264`). Use the
   reported errors, falling back to parser output outside the messages,
   then standard error and finally the exit code. Limit the diagnostic
   after `the engine failed: ` to 600 UTF-16 code units.

For the [trace](engines.md#trace), read numbered states from `2217`.
An initial violation (`2107` or `2108`) includes state 1 in its own
message. Read `2122` as a return to the numbered state and `2218` as
stuttering. TLC numbers states from 1. Subtract one from a return
state number for the stored loop target.

TLC's breadth-first search begins at depth 1. For a should-happen
`path` with one or more steps and no start table, let n be the number
of steps. A `not reached` result at depth n + 1 has the reason
`the expected end does not hold after step <n>`.
Some behaviour took every step but none satisfied `End` after the last.
No other `not reached` result carries a reason. With a start table, free
steps before the start prevent this inference from depth. Alloy also
cannot distinguish failure to complete the steps from failure of `End`.
Either gives a mismatch and is subject to the
[surprise rule](evidence.md#surprise-file).

#### Reading Alloy

Read the command summary in [Alloy's](engines.md#alloy) `receipt.json`.
The wrapper supplies one command, `FormaQuestion`. Use its entry in
`commands`. Apply the following checks in order. The first failure gives
`unanswered` and determines the reason.

1. Check for a timeout.
2. On a non-zero exit or a missing command entry, use the first parser
   error if present. Retain its kind, line, column and message.
3. Check both output streams for `java.lang.OutOfMemoryError`.
4. For any other non-zero exit, report the exit code. Trim the lines of
   standard error, join the non-empty lines with one space and include
   the first 400 UTF-16 code units of that text.
5. Require a readable JSON receipt, the command entry and the requested
   `type`, either `check` or `run`.

Read the command entry and, for an instance, the XML solution as follows.

- An absent `solution` member means no instance. A `check` gives
  `no violation`. A `run` gives `not enabled` for `refusal` and
  `not reached` otherwise.
- If `solution` is present, it must be an array whose first element
  supplies a non-empty `instances` array. Each state must be an object.
  Its `values` map atoms to fields. Each field holds a list of tuples
  of strings. Missing or null `values` give an empty mapping.
- Use the first `.xml` file in sorted filename order. Its `instance`
  element must supply `tracelength` followed by `looplength`, both as
  decimal digits in double quotes. The trace length must equal the
  number of states. The loop length must be at least one and at most
  the trace length. The loop returns to the zero-based state at trace
  length minus loop length. A malformed state list, missing loop or
  inconsistent length gives `unanswered`.
- A valid instance gives `violation` for a `check`, `enabled` for a
  `run` of `refusal`, and `reached` for any other `run`.

<a id="result-says"></a>

### What a result says

`no violation` applies within the stated bounds. `reached` means at
least one behaviour reaches the target. It gives no guarantee that every
behaviour does. A journey's `path` supplies journey evidence alone and
cannot establish a safety property. The [specific reason](evidence.md#outcomes)
on a should-happen path concerns `End`, the schedule's interpretation of
`Expected end`.

For a `refusal`, `not enabled` means that every behaviour taking the
prefix refuses the specified step. There may be no such behaviour.
Showing that the prefix is reachable and the step refused requires
`reached` on `path` and `not enabled` on `refusal` on the same model
bytes and bounds.

`admitted` and `refused` apply at phase level. `unanswered` supports no
conclusion about the question.

<a id="search"></a>

### The kind of search

Every result carries the kind of search. Derive it from the engine in
the basis and store no separate field. Each design engine uses one mode.

| Engine | Search |
| --- | --- |
| TLC | Bounded exhaustive model checking within the stated constants and applicable constraint |
| Alloy | Scoped search |
| Lifecycle | Bounded exhaustive exploration at phase level |

No design question uses sampling. A sampled search establishes no design
claim.

<a id="in-progress"></a>

### A run in progress

While a run is in progress, `runs/<name>/running.json` records its `name`,
`started` and `ends`. The last is the start time plus the time limit.
Before that deadline `forma run` starts no second run of the same name
on this machine. At or after the deadline it ignores the marker. Forma
removes the marker when the run finishes.

The marker is local. Two machines can run the same question at once.
Each accounts for its own spending.

<a id="evidence-file"></a>

## The evidence file

<a id="keys"></a>
<a id="its-keys"></a>

### Evidence keys

Each ordinary question has one JSON evidence file at its
[question path](evidence.md#question-names). Write the keys in this
order. Omit conditional keys when the condition does not hold.

| Key | Value |
| --- | --- |
| `name` | The [question's name](evidence.md#question-names) |
| `kind` | The [kind of question](evidence.md#questions) |
| `expected` | An object with `outcome`, the [fixed expectation](evidence.md#questions), followed by `step` where applicable, as specified below |
| `bounds` | An object mapping each [normalised bound](evidence.md#bounds) to its normalised string value, in byte order of bound name, or `"phase level"` |
| `limits` | The [limits of this run](evidence.md#limits) in `seconds`, followed on TLC and Alloy by `megabytes` |
| `basis` | The [inputs, pins and versions](evidence.md#basis) |
| `found` | An object with `outcome` and any further field required by the [outcome](evidence.md#outcomes) |
| `matches` | `true` or `false` for an answered question, absent for `unanswered` |
| `measures` | The [measurements](evidence.md#measures) for this engine |
| `flags` | A list of distinct [flags](evidence.md#flags) in byte order, empty if none apply |
| `cases` | For `path` and `refusal` only, a list in step order of the numbers of steps asked [by operator alone](engines.md#composition), empty if none |
| `trace`, `rendered` | The [trace and its interpretation at the time of the run](engines.md#trace), together, only when retained |
| `established` | End time of the first run to record this result on this basis, in UTC to the millisecond, `YYYY-MM-DDTHH:MM:SS.sssZ` |
| `previous` | `null` or the last `found` that differed in outcome, property or step, followed within that object by `until`, the `established` time of the evidence that replaced it |
| `digest` | The file's [own digest](evidence.md#own-check) |

**Expected step.** Include `step` for a must-not `path` (last step of
the prefix), a `refusal` (refused step), `lifecycle-path-to-<m>` (m)
or `lifecycle-path-refused-at-<n>` (n). The last step of an empty prefix
is 0.

**Result.** In `found`, follow `outcome` with `property` for
`violation`, `step` for `refused`, or `reason` for `unanswered` and for
the one [`not reached` case with a reason](evidence.md#outcomes).
A property or reason must be non-empty text. A refused step must be a
non-negative integer. No other field follows `outcome`.

**Match.** `no violation`, `reached`, `not enabled` and `admitted` match
themselves. `caught` matches only a `violation` of the encoding's own
property. `refused` matches only `refused` at the expected step. Every
other answer gives `false`.

**Traces.** Ordinary evidence keeps a trace only for `start` or a claim's
`witness` that found `reached`. A [surprise](evidence.md#surprise-file)
has its own trace whenever its run supplied one. A reduction or weaker
form keeps a trace only for a violation.

**Reductions and weaker forms.** Write `name`, `kind`, `reduces`,
`bounds`, `limits`, `basis`, `found`, `measures`, then `trace` and
`rendered` when retained, then `established` and `digest`. For a weaker
form use `weakens` in place of `reduces`. Both fields name the surprise.
These files have no `expected`, `matches`, `flags`, `cases` or `previous`.

This example shows the structure of base evidence. The hashes and layout
are illustrative. The [file format](evidence.md#own-check) specifies the
exact bytes.

```json
{
  "name": "core/parts/billing/claims/charge-once/base.4c1d2e3f4a5b",
  "kind": "base",
  "expected": { "outcome": "no violation" },
  "bounds": { "constant Customers": "{c1, c2}", "constant Retries": "2" },
  "limits": { "seconds": 300, "megabytes": 2048 },
  "basis": {
    "files": [
      { "path": "models/core/Billing.tla", "sha256": "…" },
      { "path": "models/core/model.md", "sha256": "…" },
      { "path": "models/core/parts/billing/claims/charge-once/encoding.tla", "sha256": "…" },
      { "generated": "FormaExam.cfg", "sha256": "…" },
      { "generated": "FormaExam.tla", "sha256": "…" }
    ],
    "entries": [ { "entry": "billing/claims/charge-once", "pin": "…" } ],
    "engine": { "name": "tlc", "version": "2.19 of 08 August 2024" },
    "runtime": { "name": "java", "version": "21.0.13+9" },
    "forma": { "version": "0.1.0", "source": "1ca8f993c585" }
  },
  "found": { "outcome": "no violation" },
  "matches": true,
  "measures": { "duration": 4210, "states": 25987, "depth": 35 },
  "flags": [],
  "established": "2026-11-11T09:30:12.418Z",
  "previous": null,
  "digest": "…"
}
```

<a id="basis"></a>

### The basis

The [tracking rules](SPEC.md#tracking) bind evidence to the inputs of
one run. Write the following keys in order.

| Key | Contents |
| --- | --- |
| `files` | Each project file read during composition or supplied to the engine once as `{ "path", "sha256" }` in byte order of path. Use paths under `design/` or `models/` from the project folder. Separate components with `/`. No component can be empty, `.` or `..`. Then list each generated file as `{ "generated", "sha256" }` in byte order of name. Hash the exact input bytes. |
| `entries` | Each entry the [question reads](evidence.md#questions) or its [trace names](engines.md#trace), once, in byte order of `entry`, as `{ "entry", "pin" }`. Use the entry's name and [`pin`](design.md#pins) even when the trace itself is discarded. |
| `engine` | `name` (`tlc`, `alloy` or `lifecycle`), then `version` (TLC's own version string, Alloy's release or Forma's package version for the [lifecycle engine](evidence.md#toolchain)) |
| `runtime` | `name` (`java` for TLC and Alloy or `node` for lifecycle), then `version`. For Node use the exact version without the leading `v`. |
| `library` | Only for the lifecycle engine, `name` (`xstate`), then `version` |
| `forma` | `version`, the package version, then `source`, the first twelve hexadecimal digits of the source SHA-256 |

For `source`, take every file under Forma's `src/` in sorted relative path
order. For each file, hash its relative path with `/` as the separator,
a NUL, its decimal byte count, a NUL and its bytes, in sequence in one
SHA-256 calculation. Encode the paths and counts as UTF-8.

Write a full SHA-256 as 64 lowercase hexadecimal digits. The **basis
digest** is the SHA-256 of the `basis` value alone in the
[specified JSON format](evidence.md#own-check), including the final line
feed.

Evidence is **on the same model bytes and bounds** when the bases agree
on the SHA-256 of `model.md` and of each engine file of the model, and
the `bounds` values are equal. A lifecycle model has no `model.md` or
engine files. [Composition](engines.md#composition) gives a claim's base,
faults and witnesses the same model bytes and bounds whenever all are
current on that model.

The encoding file in `files` supplies fairness where applicable.
[TLC](engines.md#tlc) never uses symmetry reduction. The evidence and
the model files it pins supply the engine details on the
[basis line](account.md#basis-line) of an established claim.

<a id="measures"></a>

### Measures

Write `duration` first, then exactly the measures for the engine in
the order below. Each measure is a number except for the pair in `steps`.
Use `null` for a measure the engine does not report.

| Applies to | Keys | Meaning |
| --- | --- | --- |
| Every run | `duration` | Elapsed wall-clock milliseconds including engine start-up and excluding replay |
| TLC | `states`, `depth` | Distinct states found and depth reached. Use the level of the last progress report if TLC gives no complete search depth. |
| Alloy | `scope`, `steps`, `bitwidth` | Default scope number, step range as `[least, most]` and integer bitwidth from the command summary |
| Lifecycle | `combinations` | Number of phase combinations enumerated, `null` for journey stepping |

For TLC, read the distinct count from message `2199` and the complete
search depth from `2194`. If the depth is absent, use the last level
in a `Progress` report (`2200`). Ignore commas within the numbers.

For Alloy, read `overall`, `minprefix`, `maxprefix` and `bitwidth` as
non-negative integers. Otherwise use `null` for the corresponding value.
A scope with signature bounds alone gives `null` for `scope`. Omission
of the `steps` or `int` row gives `null` for the corresponding measure,
even when Alloy supplies a default. If neither step endpoint is reported,
write `null` for the pair. If only one is missing, write `null` in its
position.

<a id="flags"></a>

### Flags

Flags apply only to a `base` question that found `no violation`. Record
each applicable flag.

| Engine | Flag | Condition |
| --- | --- | --- |
| TLC | `instant-pass` | Duration below 1,000 ms |
| TLC | `tiny-state-space` | Fewer than 100 reported distinct states |
| Alloy | `tiny-scope` | The scope allows fewer than two atoms of a signature declared without `one`, `lone` or `abstract` |
| Alloy | `tiny-trace` | The maximum trace length allows fewer than two steps |

For `tiny-scope`, use the following rules.

1. Use the bound that names the signature. For a top-level signature
   without a named bound, use the default scope number if there is one.
2. For a signature that extends or is a subset of other signatures,
   find its top-level ancestors in the command summary. The sum of
   their allowances caps its own allowance. The summary omits
   intermediate ancestors, so their bounds cannot reduce this count.
3. A `one` or `lone` signature allows at most one atom. Use the summary
   and the language server's declarations, including subset and private
   signatures. A private signature does not appear in the summary and
   cannot have a named scope. Use the default number for it. An abstract
   signature takes its atoms from its children.

The flag describes Forma's calculation from the command and declarations.
Where Alloy infers a parent scope, that scope can differ from the default
used here. The absence of the flag gives no guarantee that two atoms of a
signature occur together in a satisfying instance.

The lifecycle engine explores the whole phase abstraction. It sets no
time or size flags. It records the following flags from exploration,
each as the flag name, one space and the affected keys.

| Flag | Record one for each |
| --- | --- |
| `unreachable-phase <lifecycle>/<phase>` | Phase of the part's lifecycles absent from every reachable combination |
| `untaken-action <action>` | Action of the part that no reachable combination takes. For actions with cases, test each case and append `/<case>`. |
| `open-pair <lifecycle>/<phase>/<action>` | Empty or unresolved choice cell encountered in a reachable combination. For a case of a cell, append `/<case>`. |

For [standing](account.md#standing), the four TLC and Alloy flags clear
only with current evidence that the claim's property caught at least
one fault and that every declared witness reached its target. The claim
needs at least one witness. The fault and witnesses must be on the same
model bytes and bounds as the base.

Nothing clears a lifecycle flag on current base evidence. Each blocks
establishment on the model. A required action that is never enabled or
an Alloy `facts` question that fails to reach an instance also blocks
establishment.

<a id="own-check"></a>
<a id="its-own-check"></a>

### JSON format and digest

Forma writes each evidence file, surprise, reduction result and weaker
form result as a UTF-8 JSON object. Use the [specified key order](evidence.md#keys)
for that file, line feeds and two-space indentation. The exact form is
`JSON.stringify(value, null, 2)` followed by one line feed.

- Put each member on its own line as `"<key>": <value>`. Write an empty
  object `{}` or an empty array `[]` on one line.
- Within strings write characters literally except for `"`, `\` and
  control characters. Use the shortest JSON escape for each of these,
  with `\u00XX` for a control character without a shorter escape.
- To compute `digest`, set its value to the empty string and take the
  SHA-256 of the resulting bytes, including the final line feed. Write
  the resulting hexadecimal string as the value of `digest`.

A file counts only if it parses in this form, its digest holds and its
`name` and `kind` agree with its path. Check the keys, their order, the
basis, bounds and outcome, and the expectation and match where applicable.
The bounds digest must agree with the name where one is present, except
that a reduction has its own bounds under the original surprise's name.
For a surprise, check the question, basis digest prefix and `held` list.
For a reduction or weaker form, check the surprise named by `reduces` or
`weakens` against the path.

A file that fails these checks counts for nothing and appears as a
[change](door.md#change). Combining lines from different versions in a
merge breaks the digest. The digest detects accidental changes. Anyone
who can write the file directly can also recompute it.

<a id="written-moved"></a>

## When evidence is written, rewritten, moved or removed

<a id="written"></a>

### Written

Once a run passes the [checks before writing](evidence.md#forma-run),
Forma writes its question's evidence if and only if one of the following
conditions holds.

1. The question has no evidence. Its file is absent or
   [fails its own checks](evidence.md#own-check).
2. The run's basis digest differs from the recorded basis digest.
3. On the same basis, `found` differs in outcome, property or step.
4. On the same basis, the recorded outcome and the new outcome are both
   `unanswered` and the run had [larger limits](evidence.md#limits).
   Record the reason and the largest limits tried.

Otherwise Forma leaves the evidence byte for byte unchanged. A different
reason alone does not justify a rewrite. Another `unanswered` at the same
limits on the same basis leaves the first result intact. The first
run's measures, flags and `established` time remain, including any
`instant-pass` flag.

When Forma writes evidence, `established` is the end time of this run.
Set `previous` to `null` on the first write. If the outcome, property
and step are unchanged, retain the existing `previous` even across a
change of basis. Otherwise replace `previous` with the old `found` and
add `until` equal to the new `established`.

Each [reduction](evidence.md#reductions) and
[weaker form](evidence.md#weaker) writes its evidence once. A mismatch
on an ordinary question can [open a surprise](evidence.md#surprise-file)
even when its evidence needs no rewrite. The [clock rule](door.md#clock)
prohibits writing while a tracked time is more than one minute ahead of
this machine's clock.

<a id="versions"></a>

### Builds and versions

A change to an engine or runtime version makes its evidence stale on
this machine. A change to XState affects lifecycle evidence. A change
to Forma's package version or source digest affects every engine.

Machines using different Node versions can therefore replace one
another's lifecycle evidence. Builds of Forma with the same package
version and different sources can replace one another's evidence on
any engine.

A run due solely to those version or source differences spends nothing,
even if no runs remain. All project files, generated files and entry pins
must otherwise pass the [currency checks](evidence.md#currency). A change
to generated bytes, even one caused by a new build, costs a run.

Compare Forma package versions as semantic versions. If the question's
evidence or open surprise names a later package version than this build,
`forma run` identifies the question and does not run it. The same
protection applies to follow-up runs for a surprise written by a later
version. A different source digest alone does not imply a later version.

<a id="moved"></a>

### Moved

An accepted [Restate answer](design.md#removal) can move a thing to
another part's or span's folder while preserving its kind, key and pin.
Forma moves the entire corresponding folder
[in every model](models.md#parts-change).
For a choice it also moves the folders of the journeys its pick supplied.

For each moved evidence file, change only its `name`, the paths in
`basis` under the moved folder and the moved thing's `entry` in `basis`.
Restore byte order after renaming and recompute the
[digest](evidence.md#own-check). The underlying input bytes and pins do
not change. Current evidence stays current without a run.

Forma refuses to move anything an open surprise rests on. Surprise
files therefore stay in place.

<a id="removed"></a>

### Removed

Evidence stays with what it examines. Only the following operations
remove or replace it.

1. When an accepted [Restate answer](design.md#removal) removes a thing,
   action, world row, part or span, remove the evidence for every question
   that serves it in every model. Include the
   [journeys Forma adds](design.md#code-journeys) that go with it. A part
   includes its things, actions and world rows. A span includes its things.
   Removing and restoring a thing with the same key and pin in one answer
   preserves its evidence. Adding it back in a later answer restores no
   evidence. Its questions need fresh runs.
2. When an accepted [Model answer drops a part](models.md#parts-change),
   remove from that model the evidence for each action and world row of
   the part and each thing whose parts include it.
3. When an accepted [Repair of a model](models.md#model-repair) removes
   a slot, remove from that model all evidence for questions the slot
   served, at every bounds digest.
4. A later run can [replace the question's evidence](evidence.md#written).
5. A [ruling](evidence.md#at-ruling) removes the files of the surprises
   it names.

A lapse alone removes nothing. The [rules for removal](design.md#removal)
and [dropping a part](models.md#parts-change) prohibit removing anything
an open surprise rests on. The [freeze](models.md#freeze) also prevents
removal of a protected slot. None of these answers can remove a
surprise's files.

<a id="currency"></a>

## Currency

Ordinary evidence is **current** when its question is
[asked now](evidence.md#questions) and all four checks pass.

1. Each project file in the basis still counts and has its recorded
   SHA-256.
2. Each entry in the basis still exists and has its recorded
   [pin](design.md#pins).
3. The question still composes. Every project file the composition now
   reads appears in the basis. The generated files have exactly the same
   names and SHA-256 values as in the basis.
4. The engine, runtime and, where applicable, XState versions agree with
   those on this machine. Forma's package version and source digest
   must also agree.

Changing `model.md` or any engine file makes all evidence on that model
stale. Forma keeps the evidence and shows it as not current. Currency
returns without a run once the question is asked and all four checks
pass again. For example, confirming the same journey pin again can
restore the currency of its schedule's evidence without a fresh answer.

For a reduction or weaker form, apply checks 1 to 4 to its own basis.
The [diff](account.md#diff) treats both copies separately. For each
question asked in that copy, it applies only checks 1 and 2, uses the
versions recorded in the evidence and does not regenerate inputs.

<a id="surprises"></a>

## Surprises

<a id="surprise-file"></a>

### A surprise and its file

A **surprise** is the failure of one question on one basis. The engine
answered and its answer differed from the expected outcome. An
`unanswered` result leaves [work outstanding](account.md#items). Neither
it nor a [reduction or weaker form](evidence.md#never-counts) can open
a surprise.

For every mismatch, whether or not the run
[rewrites the evidence](evidence.md#written), Forma checks the
[surprise's path](evidence.md#stems) and [rulings](decisions.md#rulings).
If the file already counts or a ruling names that question's surprise
on that basis, Forma opens nothing. Otherwise it writes the surprise
once and never rewrites it. A failure on another basis is a different
surprise.

Use the [evidence keys](evidence.md#keys) and values for the run that
found the surprise, with these changes.

- Use the surprise's `name`. Immediately after it put `question`, the
  name of the question.
- Immediately after `basis` put `held`, a list of every file the
  [freeze](models.md#freeze) holds when the surprise opens. Record each
  path once as `{ "path", "sha256" }`, in byte order of path.
- Set `matches` to `false`. Include `trace` and `rendered` whenever the
  run gave a trace. Set `established` to the time this run finished.
  Omit `previous` and compute the surprise's own `digest`.

This separate file preserves the failure even if a later merge takes
the other copy of the question's evidence.

A surprise is **open** while its file [counts](evidence.md#own-check)
and no ruling names it. While it is open the following rules apply.

- Forma does not rerun the original question for evidence, even if its
  evidence is stale. The surprise's reductions and weaker forms can run.
- The [freeze](models.md#freeze) protects `model.md`, its bounds and all
  engine files on TLC and Alloy. For a lifecycle model, it protects the
  confirmed lifecycle pages named in the surprise's basis when it opened.
  For a claim question it also protects every slot of that claim on the
  model. Neither [removing an entry](design.md#removal) nor
  [dropping a part](models.md#parts-change) may remove anything the
  surprise rests on.
- An [Explain item](account.md#items) remains due until Forma accepts
  an explanation. The agent's recommendation then accompanies the
  surprise.

If a question still asked has current evidence of a mismatch but neither
a valid surprise file nor a ruling for it, Forma owes a run. If that run
finds the mismatch again, it recreates the missing surprise even if the
question's evidence is unchanged.

<a id="reductions"></a>

### Reductions

Forma tries smaller bounds for an open surprise on a TLC or Alloy `base`
or `fault` question that found a violation. No other surprise has
reductions. The lifecycle bound is always phase level.

A reduction repeats the surprise's question at smaller bounds, with
[all other inputs as they now stand](engines.md#composition). Its
evidence names the surprise and records the reduction's own bounds and
basis. A reduction is **kept** if it finds a violation of the same
property as the surprise. Retain the evidence for all reductions,
including those that fail this test. Show the original trace
and the [kept reductions' traces](presentation.md#rendering) in order
of length, shortest first. For equal lengths, show later reductions
before earlier ones and the original last.

Start with the surprise's bounds. Compose one reduction at a time,
after the previous run ends. Use the last kept bounds as the starting
point for each set of attempts.

**TLC.** Try one constant at a time in the order of the model's Bounds
table. Change only that constant by one step.

| Value | One step | Lower limit |
| --- | --- | --- |
| Set | Remove the last half of its elements, rounding the number removed down, with a minimum of one | Empty set |
| Range | Remove the last half of its values on the same rounding rule | One value |
| Positive integer | Subtract one | Zero |

Skip a constant that cannot be reduced. Leave strings, truth values,
the constraint and `choose` rows unchanged. If a reduction is kept,
restart at the first constant with the new bounds. Otherwise try the
next reducible constant at the last kept bounds.

**Alloy.** Reduce the default scope number by one, down to one. Leave
signature bounds, steps and bitwidth unchanged. A scope without a
default number has no reduction.

**Stopping and resumption.** Stop when no smaller bounds remain, when
no attempt from the last kept bounds is kept, or after six reductions
of this surprise, whichever comes first. Count all its reduction files
under its own stem, including attempts that did not reproduce the
violation. After an interruption, derive the next attempt from the
starting bounds and the recorded outcomes in reduction number order.
Each reduction runs once and [spends one run](evidence.md#forma-run),
subject to the [timeout retry rule](evidence.md#limits).

<a id="weaker"></a>

### Weaker forms

An accepted [Explain answer](evidence.md#explain) must supply one or more
weaker forms, strongest to weakest, exactly when a TLC or Alloy `base`
surprise found a violation of the encoding's own property. A prior
violation of the type invariant excludes weaker forms.

For each form, [compose](engines.md#composition) a `weaker` question as
the `base` question with that form in place of the encoding. Use the
same model and bounds and the other inputs as they stand. Each form
runs once and [spends one run](evidence.md#forma-run), subject to
the [timeout retry rule](evidence.md#limits). It has no expected
outcome and [cannot contribute to standing](evidence.md#never-counts).

Show the forms with the surprise in the agent's stated order, each
with its key and result. The **weakest that fails** is the last form
in that order whose run found a violation. If none did, say so. Forma
uses the submitted order without determining logical strength.

<a id="sent-back"></a>

### Sent back first

Forma sends a surprise back to the agent first if any of the following
conditions holds when the project is read.

- A lifecycle `base` or `lifecycle-path` trace takes a
  [guarded action](forms.md#actions) that a lifecycle of the part has as
  a column. A move to the same phase counts. A refused step and an action
  that every lifecycle lists as unaffected do not count.
- The [trace](presentation.md#rendering) takes a misbehaviour
  [struck now](forms.md#menu).
- A `path` surprise concerns a journey whose `start` question has current
  evidence of `not reached` on the same model at the same bounds.
- A `lifecycle-path` surprise reports `refused` at step 0.

Recompute the reasons from the surprise, current evidence and strikes
in force. Do not store the classification. Identify the step for a
guard or a strike, the start question for an unreachable start, or
step 0 for a lifecycle start refusal. The [Explain item](account.md#commands)
carries the reasons in `found`, so they appear in the
[packet's `item.json`](door.md#gives).

Forma offers a [ruling](decisions.md#rulings) once every surprise in
the decision has an accepted explanation and none has a reduction left
to run. This applies whether or not the surprise went back first.

<a id="at-ruling"></a>

### At the ruling

A ruling closes exactly the surprises it names and preserves what each
found and showed. When [`forma decide`](decisions.md#forma-decide)
records it, Forma removes each named surprise's file and every file
sharing its stem. These include the reduction evidence, weaker forms and
their evidence, and the explanation. Remove the
[receipt lines](door.md#receipts) for the explanation and weaker forms
with their files.

If a named surprise file reappears, for example after a merge, the ruling
still closes it. [`forma run`](evidence.md#forma-run) removes it and the
files sharing its stem. A file whose stem has no corresponding surprise
file counts for nothing. The question's own evidence remains until a
[later run replaces it](evidence.md#written).

<a id="explain"></a>
<a id="the-explain-answer-and-explanations"></a>

## The Explain answer

An [agent](SPEC.md#agents) explains one open surprise. The session must
have written none of the model. For TLC and Alloy, the model's authors
are the authors of `model.md` and the engine files. For a lifecycle
model they are the authors of the part's confirmed lifecycle pages.
Writing only slots does not make a session a model author. Forma shows
the explanation beside its own rendering. The recommendation records
no decision.

The [answer folder](door.md#answer-holds) holds `explain.md` and, only
when required below, one or more files named `weaker/<key>.<ext>`.
`explain.md` starts with a [field table](forms.md#page-rules). Supply
each field once. Field and column names are case-insensitive and their
order may vary.

| Field | Value |
| --- | --- |
| `Question` | The [name of the surprise's question](evidence.md#question-names) |
| `Basis` | The first twelve lowercase hexadecimal digits of the surprise's basis digest |
| `Verdict` | The recommended [verdict](decisions.md#rulings), one of `model wrong`, `property wrong`, `abstraction too coarse` or `real finding` |
| `Level` | `implementation`, `specification` or `requirement` |
| `Weaker` | The keys of the weaker forms from strongest to weakest, separated by `, ` exactly, or `none` |

The table must be followed immediately by these three sections in this
order. Each must contain text and may include deeper headings. No other
heading at level 1 or 2 is allowed.

| Heading | Content |
| --- | --- |
| `## Trace` | Give the trace in a few sentences in the developer's terms, using the words of the brief. Omit model operators, files and line numbers. |
| `## Failure shape` | Describe the form the failure takes in the same terms, with the same exclusions. |
| `## Mechanism` | Identify the mechanism that failed. Say briefly what the engine did and where in the model. |

Each weaker form must follow the
[encoding rules](engines.md#slot-forms) for the claim on that model.
Its `<key>` must meet the [key rule](forms.md#page-rules),
`[a-z][a-z0-9]*(-[a-z0-9]+)*`. Its `<ext>` must be that of the encoding,
`tla` on TLC or `als` on Alloy.

The [answer checks](door.md#forma-answer) first exclude authors of the
model and apply the other general conditions. If these pass, Forma
applies the following checks.

1. `explain.md` parses as specified. The folder contains nothing else
   except weaker forms. Each form has a distinct key. `Weaker` names
   each supplied key exactly once and no others.
2. `Question` and `Basis` identify the [open surprise](evidence.md#surprise-file)
   for this item. It has no accepted explanation.
3. A TLC or Alloy `base` surprise that found a violation of the
   encoding's own property requires at least one weaker form. No other
   surprise permits one. This excludes a TLC type violation, which
   precedes the property check. Each form must pass the
   [encoding checks](models.md#slot-answer) for that claim on that model.

On failure, Forma refuses the answer, reports each failed check and
leaves the tracked record unchanged. On acceptance, Forma saves
`explain.md` as `<stem>.explained.md` and each weaker form as
`<stem>.weaker-<key>.<ext>` [beside the surprise](evidence.md#stems),
each with a [receipt line](door.md#receipts). The
[weaker forms](evidence.md#weaker) are then due for execution by
`forma run` within the available allowance. The [ruling](decisions.md#rulings)
retains the explanation after the [files are removed](evidence.md#at-ruling).

<a id="rerun"></a>
<a id="running-again-where-a-machine-lacks-a-run"></a>

## Recovering engine output for an Explain packet

The tracked design record keeps neither raw engine output nor full
state values. To prepare an [Explain packet](door.md#gives), `forma give`
needs local output for the surprise and each reduction. For a `path`
surprise the packet also includes the journey's `start` evidence where
available.

1. Look in `runs/` under the question's name for the surprise and under
   each reduction's own name for that reduction. Reuse a run when
   `basis.json` names that question or reduction and the digest of its
   `basis` matches the basis in the corresponding tracked file.
2. If a run is missing or mismatched, the [clock rule](door.md#clock)
   must permit writing. Otherwise `forma give` refuses the request.
   Under the [writer's lock](door.md#lock),
   [compose the question](engines.md#composition) from the files as
   they stand. Use a reduction's recorded bounds. The
   [freeze](models.md#freeze) protects the held files. Use a filled
   slot even if it is [owed again or kept](models.md#slot-currency).
   The model need not be usable for ordinary runs.
3. Run it within the limits in its tracked file. If a generated input
   differs from the one recorded in the basis, for example after a
   lifecycle change, still run the question. List each such input path
   in `differ` in the packet's `item.json`, in byte order. The output
   can therefore describe different inputs.
4. If the question cannot be composed, for example because an input
   counts for nothing, or the toolchain is unavailable, the packet
   omits that run folder. [`forma give` reports why](door.md#gives).
   Matching runs and completed replays of other questions remain available.

This rerun writes only the corresponding run folder. It spends no run
allowance, changes no tracked file and opens no surprise. It supplies
output for the explanation and establishes no new evidence.

<a id="forma-run"></a>

## `forma run`

`forma run [--json]` runs the design questions due on this machine in
the selected [project folder](project.md#commands). Either an agent or
the [developer](SPEC.md#the-developer) may invoke it. It declares no
session and submits no answer or decision.

### Runs due

For each ordinary question [asked now](evidence.md#questions), first
exclude any question with an [open surprise](evidence.md#surprise-file).
For the others, the first applicable row determines the
[run item](account.md#items) and its reason.

| Condition | Reason for `run:<question>` |
| --- | --- |
| No evidence counts | `none` |
| The evidence is [not current](evidence.md#currency) | `not-current` |
| Current evidence is `unanswered` and the engine now has [larger limits](evidence.md#limits) | `larger-limits` |
| Current evidence records a mismatch and neither a file nor a ruling accounts for the [surprise](evidence.md#surprise-file) | `lost-surprise` |

For each open surprise, include its
[next reduction](evidence.md#reductions) as `run:<surprise>/reduction`
while another reduction is due. Include each unrun
[weaker form](evidence.md#weaker) from its accepted explanation as
`run:<surprise>/weaker-<key>`. Once a reduction or weaker form has
recorded evidence, even `unanswered`, it is no longer due.

### Conditions for starting

A run can be due but unable to start. Check for the following reasons
in order. Skip the affected question and report the reason. Continue
with other eligible questions.

1. A [later package version](evidence.md#versions) wrote the evidence
   or the open surprise. Report a question protected by a later open
   surprise even though the surprise already prevents a run.
2. A run of that name is [in progress here](evidence.md#in-progress).
3. The engine's [toolchain](evidence.md#toolchain) is missing or fails
   verification.
4. A required [time or memory limit](evidence.md#limits) is zero.
5. The question cannot be composed, for example because a required
   file counts for nothing.
6. The run would spend allowance and this machine has no runs left.

Before intake no engine has an allowance. When this machine has spent
all its runs, work that costs another run
[waits for the developer](account.md#waits) to
[allow more](decisions.md#intake). A run due only to a
[version change](evidence.md#versions) can still start.

### Execution and recording

1. Take the [writer's lock](door.md#lock), read the project with the
   [usual checks](door.md#read-checks) and determine the decisions in
   force. Remove [closed surprises and their files](evidence.md#at-ruling).
   Compose the questions due in byte order of name and select a batch
   within the [concurrency limits](evidence.md#limits).
2. Each run due solely to version changes spends nothing. For every
   other run, check that a run remains and
   [count one run locally](door.md#spent) as it starts. This includes
   reductions, weaker forms and retries under the same spending rules.
   Release the lock while the [engines run](evidence.md#running).
3. As runs finish, take the lock again and reread the project. Write
   [evidence](evidence.md#written) and [surprises](evidence.md#surprise-file)
   only if the question remains due and composes with the same project
   and generated files, by name and SHA-256. A
   [concurrent timeout](evidence.md#limits) or a failure to produce
   a result writes neither. A run already counted stays spent even
   if it writes no evidence.
4. [Retry concurrent timeouts alone](evidence.md#limits) where possible.
   Read the project again and compose what is now due, including newly
   eligible claim questions and the next reduction of each surprise.
   Continue until no further run can start. Apart from the timeout retry,
   attempt each name at most once per invocation.

### Files, output and refusal

The command reads the tracked project files, `runs/`, the local spending
record and writer's lock in `work/`, and the clock. It writes
[evidence](evidence.md#written-moved) and [surprise files](evidence.md#surprises)
under `models/`, including evidence for reductions and weaker forms,
and removes closed surprises and their related files. It writes each
`runs/<name>/` and records runs spent here.

The command reports [its results](presentation.md#run-output),
including skipped questions in byte order of name. It exits 0 even
when no question ran or an answer differed from its expectation.

Forma refuses the command if a tracked time is
[more than one minute ahead](door.md#clock) of this machine's clock or
any [general refusal condition](project.md#commands) applies. It runs
and writes nothing, prints each reason and exits 1. With `--json` the
refusal is `{"refused": [<reason>, ...]}`.
