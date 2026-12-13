# Formal examinations

An examination records how a design concern is represented, what the tools
examined and how to read their answers. Each examination is independent.
The project reading connects their subjects. The [design argument](SPEC.md#the-record)
and [Intent](#intent) are optional.

<a id="project"></a>

## Commands

Use the [project folder](project.md#commands) or select it with `--project DIR`.
Input and output directories on the command line resolve from the caller's
working directory. The project must be a real, existing directory. Each
command except the Intent passthrough accepts `--json`.

| Command | Effect |
| --- | --- |
| `forma init NAME "Design concern"` | Start a named examination with no model or questions. |
| `forma save DIR [--replace N]` | Store an authoring folder as a new examination or revise the specified current revision. |
| `forma unpack NAME DIR [--revision N]` | Write the authoring folder for that revision to a new directory. The current revision is the default. |
| `forma examine NAME [ID]` | Run one question or all questions on the current revision and retain the answers. |
| `forma read [NAME] [--revision N]` | Read the project, one examination or one of its revisions. A revision requires a name. |
| `forma subject ID` | Find the examinations that declare this subject, its neighbours and the operations bound to it. |
| `forma handoff NAME` | Read one examination with the work and judgements it leaves open. |
| `forma intent …` | Invoke the bundled Intent command. |
| `forma checks [CHECK]` | Read the available Checks and connections, optionally for one full Check ID. |
| `forma link NAME CHECK --because TEXT [--relies IDS]` | Record or renew the relevance of an examination to a Check. |
| `forma unlink NAME CHECK` | Remove the connection while retaining the examination and its answers. |
| `forma handoff CHECK` | Read the evidence and outstanding work for a Check across examinations. |

The project needs no initialisation step. An author can begin with a brief,
a prepared model, an existing Check or a concern in prose. Reading a project
with no examinations gives an empty collection. Reading executes no model
and creates no project files. Missing named resources, invalid inputs and
failed prerequisites give a reason and exit one. Recording a counterexample
succeeds and exits zero. The command status describes the request.

<a id="attachment"></a>

## Authoring and revision

The authoring folder contains `examination.json` and up to 63 native files.
Each is a regular UTF-8 file of at most 1 MiB. The name has 1 to 120 ASCII
letters, digits, underscores, dots or hyphens and starts with a letter, digit
or underscore. Case alone cannot distinguish names. Directories and symbolic
links are refused. Every native file is nonblank. **Every supplied file**
becomes part of the tracked record, JSON reading and exported page, including
files no operation names. Include only material suitable for those readers.

The manifest is an object with the following fields. Across this contract
names match `[a-z][a-z0-9-]{0,63}`, text is nonblank Unicode without NUL and
lists retain author order unless specified. Unknown or duplicate fields
are refused, including repeated keys with different JSON escape sequences.

| Field | Form |
| --- | --- |
| `name` | Stable name within the project |
| `question` | The design concern in prose |
| `questions` | Zero to 32 native operations with distinct IDs |
| `subjects` | Optional list of [definitions](#subjects) |
| `transitions` | Optional list of declared transitions |

Each native question has the following fields.

| Field | Form |
| --- | --- |
| `id` | Name within the examination |
| `ask` | What the operation examines |
| `engine`, `operation` | A supported [pair](#tools) |
| `file`, `target` | Supplied file and native subject |
| `config` | Supplied configuration file, required for TLC and forbidden otherwise |
| `scope` | The author's description of the scope |
| `assumptions` | List of statements taken as given |
| `limits` | Nonempty list of cases left open |

A new name starts at revision 1. Saving the identical manifest, sources and
design citations again adds no revision. A different save to an existing
name requires `--replace` with its current positive decimal revision number.
A supplied revision must match even on an identical save. Revisions increase
by one. The name stays fixed. Removing a question from a revision leaves
its earlier sources and results readable. Unpacking copies the manifest
and native sources only. An existing destination is refused.

<a id="subjects"></a>

## Subjects and transitions

A subject has an `id` of the form `kind:name`. Its kind is `entity`, `state`,
`action`, `claim`, `premise` or `model`. Its `meaning` describes the subject
in this examination. Declare each ID once per revision. Three optional
fields qualify the definition.

- `dependsOn` lists distinct other subject IDs in this revision. The
  relationship states an explicit dependence. No conclusion propagates
  along it, including around a cycle.
- `design` cites a project-relative Markdown file under `design/`. Each
  component must be real. Saving records the SHA-256 of the file's bytes.
  If the file changes or becomes unavailable, the reading calls for review.
  Save a revision after review to renew the citation. A citation confers
  no design standing.
- `bindings` lists representations in the specification. Each names a
  supplied `file`, a single-line literal `term` occurring in that file and
  distinct `questions` by ID. Each named operation must take the file as
  an input. An empty list associates the term with the source alone.
  Forma reports every matching line, numbered from one. A textual match
  establishes a location. The author is responsible for its interpretation.

A transition gives `from` and `to` state IDs, an `action` ID and optionally
a `when` condition in prose. All three subjects must be declared locally.
The diagram shows the transitions an author describes. Neither reachability
nor completeness follows from this declaration.

The system reading groups definitions only by exact typed ID in current
revisions. It preserves each wording and source, flags distinct wordings,
lists direct dependencies in both directions and identifies the distinct
questions associated through bindings. Unbound subjects remain visible.
An operation on one representation grants no result to another.

<a id="storage"></a>

## Record and concurrency

Track `.forma/examinations/NAME.json`. Each file contains its own name, format
version 2, revisions in order and current Intent links. Each revision
retains the manifest, files, design hashes, creation time and ordered runs.
Each stored run identifies its question and revision. The document carries
a [digest](evidence.md#own-check) and fits in 64 MiB. The digest detects
accidental damage. A writer with direct filesystem access can forge it.

A missing or damaged record cannot supply a result. Refuse malformed
records, mismatched names, invalid references and links in the record
path. The reader checks the operation, target and corresponding native
report. Its outcome and projected steps must agree with the saved result.
Reading performs this check without executing a formal tool.

Under the [writer lock](door.md#lock), check the previous digest
and any new external citations again, then atomically rename one complete
replacement. A competing writer causes refusal. Never hold the lock while
a formal tool runs. No partial set of results survives a refused batch.

<a id="tools"></a>

## Running a native operation

Run only trusted models. The adapter validates each question without
running the model on save. On execution it chooses the executable,
arguments and temporary workspace. A packet cannot select a shell
command. The model comes from the stored revision. Invalid reports,
unavailable tools and mismatched subjects or stages cause refusal. An
examination with no native questions cannot run.

| Engine | Operation and target | Meaning |
| --- | --- | --- |
| `tlc` | `check` a named invariant of a TLA+ specification | A violating trace or a completed search without one |
| `alloy` | `run` a command by label | An instance is a witness |
| `alloy` | `check` a command by label | An instance is a counterexample |
| `spock` | `check` a model by name | Exact search, independent of suite expectations |
| `spock` | `prove` a model by name | Proof obligations, including what the prover leaves open |
| `quint` | `simulate` a named Boolean invariant | A failing sample can refute it. A clean sample is inconclusive. |

### TLC and Alloy

Use the pinned Java tools with 30 seconds and 512 MiB of heap per
operation. A timeout or memory exhaustion gives `inconclusive`. Identifiers
start with an ASCII letter followed by ASCII letters, digits or underscores.
Block comments cannot nest.

TLC uses one standalone module whose name matches the file stem. It may
extend `Naturals`, `Integers`, `Sequences` or `FiniteSets`. Refuse `INSTANCE`
and overrides. The configuration supplies one `SPECIFICATION`, one
`INVARIANT` naming the target, optionally one `CHECK_DEADLOCK` and
assignments for exactly the declared scalar constants. Assign one Boolean
or natural number through 2147483647 per line under `CONSTANT` or
`CONSTANTS`. Neither a deadlock nor a search without initial states
settles the invariant. A counterexample requires a trace violating that
invariant. Record the termination status with the parsed report.

Alloy uses a standalone module without `open`. Every command has a distinct
explicit label. The receipt must identify just the requested label and
operation. A satisfying instance is a witness for `run` and a
counterexample for `check`. The respective negative answers are
`no-witness` and `no-counterexample`. Report the actual scope, signature
bounds, integer bitwidth and step limits in `native.measures` as `scope`,
`scopes`, `bitwidth`, `stepsFrom` (lower bound) and `steps` (upper bound).
Identify the loop in a temporal trace. A static instance has no playback loop. A
field omitted from the receipt supplies no evidence that its relation
is empty.

### Spock

Spock uses an explicit absolute `FORMA_SPOCK` for 0.17.0. Proof also uses
an explicit absolute `FORMA_Z3`. Use one worker and the selected model in
the stored source folder. Disable the cache and ignore suite expectations.
Inspect the lowered model to verify the subject. Search uses exact states
and a limit of 1,000,000 distinct states. Proof allows ten seconds per
solver query. Allow 120 seconds and 16 MiB per output stream for each
command. Refuse a tool failure or a missing or malformed report.
A model with no subject, an unexpected operation or a different model cannot
answer the question. A failed induction step alone gives no reachable trace.
An unchecked requirement makes the overall result inconclusive, including
in a search. If the same report includes a run that violates a requirement,
identify that violation separately. A proof requires at least one
obligation and all of them proved.
A failed or unknown obligation yields `inconclusive`.

An exact, nonempty completed search without a violation gives
`no-counterexample`, or `witness` if Spock reports a reachability
witness. A violating run with no unchecked requirements gives
`counterexample`. A failed assumption,
a branching prefix or a probability at the initial state alone leaves the
result inconclusive. Retain each named witness independently of the
primary trace. The `steps` projection gives the search trace or, for a
successful witness result, the first witness path.

### Quint

Quint uses an absolute `FORMA_QUINT` for 0.35.0 and its JavaScript simulator.
One standalone module has the file stem as its name, `init` and `step` actions
and the stated invariant. The seed is 1. Sample up to 100 runs of at most
20 steps, retaining one trace. Allow 30 seconds per command. A clean sample
and a sample with no initial state are both inconclusive. A violation
requires a nonempty trace. All optional executables live outside the project.
Preserve the trace's own seed separately from the requested seed.

### Exact integers

Keep the decimal digits of Spock and Quint model integers outside the
safe JavaScript range. JSON represents such a value as
`{"#bigint":"<digits>"}`, including the sign for a negative value. Render
the digits in states and action arguments without rounding. Tool counts
must remain safe integers.

### Results and currency

Results distinguish `witness`, `no-witness`, `counterexample`,
`no-counterexample`, `proved` and `inconclusive`. Retain the operation,
the tool version, the report and the steps it supplies. Keep a successful
reachability witness separate from a violating trace. A static instance
gives a set of relations. A failed induction step can begin in an
unreachable state. Show measured quantities separately from the scope
the author stated.

**Currency.** Match by question ID and exact executable input. Include the
engine, operation, target, file names and file contents. TLC uses its module
and configuration. Standalone Alloy and Quint use the selected file.
Spock includes every supplied `.spock` file because of imports. Include the
Forma build in the run basis. Record the actual tool version even when the
reader has no executable installed.

In a revision, show the latest matching answer up to that revision, with
the revision it came from. A changed build leaves it readable and due for
a fresh run. A changed executable input with no matching run leaves the
question unrun. Changing prose can leave the formal answer current. Inspect
the original interpretation and limits before using it. Previous runs
remain available under the revision that produced them. A refusal adds no
run. Never attribute a prior answer to the refused attempt.

<a id="intent"></a>

## Intent

Forma bundles `@methodologies/intent` 0.3.0. `forma intent …` passes the
remaining arguments and streams to its declared command and returns its
status. Place `--project DIR` before `intent` to set the working directory.
Use `forma intent start` to create Intent explicitly. The integration
reads the exact project root, with indexing disabled. Intent can inspect
the configured code roots. With no code root specified, Intent starts
with the project root. Repeat `--code-root` on `start` to restrict inspection
to the given paths. A visible design file in a code root that names an
Intent ID can produce `CODE_NAMES_ID`. Hidden examination records lie
outside that scan.

The reading includes the full Check ID, claim, conditions for holding
and failing, evidence, limits, source, declared method, effective method
and active tests. `forma checks` includes every Check in the project.
A folder’s `selects` relation names a Check for a code change. It creates
no test tie or examination link. A named test can apply only when the
Check declares `test`. A conflicting tie leaves the declared method in
force. Check the paths of inactive ties for symbolic links too.

Intent warnings permit reading. Errors, an unsafe path
or an enclosing project prevent the use of that Intent project. The
examinations and the design argument remain available.

A link records the full Check ID, its current claim, a nonblank explanation
of relevance, any additional Intent record IDs in the comma-separated
`--relies` list and the examination revision. It captures the Check hash,
containing prose section, declared and effective methods, active test ties
and meaning hashes of the owner and named records. When a heading repeats,
store its position separately as `sectionNumber`, counting prose headings
from one. Display the heading with ` (section N)` appended. A missing
number on a repeated heading calls for review.
An examination can have one link per Check. Any number of examinations
can link to the same Check.

Use Intent's meaning hash for each record. It covers the record's prose,
including its title, after Intent normalises whitespace. It excludes
Check blocks and the Relations and Read against sections. Editing a
different Check in the same record leaves this hash unchanged. Track the
linked Check and its method and test ties separately.

A changed revision or dependency calls for review. A missing Check leaves
the original claim and connection visible. A change of path alone preserves
the link. Endpoint readings cannot detect deletion followed by identical
restoration. A test implementation can change without a change in its tie.

Repeat `link` after review to replace the connection with the supplied
reason and dependencies. Omitting `--relies` means no additional records.
Only linking needs a live Check. Unlinking works without Intent.

Links belong to the current examination record. Replacing or removing
a link changes that record without creating a revision. Earlier revisions
retain no link history. Neither operation changes a native answer, a
decision, a test tie, design standing or a Check report. Apply the whole
Check independently using Intent's effective method.

<a id="reading"></a>

## Reading and handoff

The JSON project reading from `forma read` is the `formal` field of
`forma explore --json`. Both design readings share it. The fields are
`examinations` in name order, `subjects` in ID order and `intent`.

- An examination supplies `name`, the current revision, `history` of
  earlier revisions in order and `links`. Each revision supplies `revision`,
  `at`, `question`, `files`, `subjects`, `transitions` and `questions`. Subject
  readings include matching `lines` on each binding, the cited `designHash`
  where applicable and `review` reasons. A previous revision is evidence
  of the work then. Links belong to the live examination.
- A question adds `result` and `current`, initially null and false. A
  matching answer gives `basis`, `forma`, `at` and `fromRevision`. The result
  holds `version`, `outcome`, `detail`, `steps` with `label` and `values`, and
  `native`. The `previous` list holds earlier runs from that revision.
- A shared subject lists `id`, `meanings` by examination `name`, whether
  the wording `varies`, `dependsOn`, `usedBy` and `questions` by examination
  `name` and question `id`.
- Intent supplies `status` (`available`, `absent` or `unavailable`),
  `problem` and `checks`. A link gives `check`, `claim`, `because`, `relies`,
  `revision`, `status` (`current`, `review`, `missing` or `unavailable`) and
  `review` reasons.

Named readings select the requested material. When selecting a Check, keep
only its links and the examinations that name it. A missing Check can
still be selected by its saved connection. After the last link is
removed, only a live Check remains selectable by that ID. A handoff adds
`next` actions and a `limit` to the selected reading. Include opposing
answers, unrun or inconclusive work, changed dependencies and open
judgements. Identify subjects without a bound operation within each
examination. On a direct subject reading, include review warnings on its
immediate dependencies.
When a link cites an earlier revision, the handoff names results from
that revision that the current questions no longer display. Give the
command to inspect them. No combined verdict follows from the reading.

The Explorer makes the design concern, model, native results and controls
available together. A comparison can select questions across examinations
or across revisions, including a question removed from the current revision.
Select the two histories independently, with direct access to both ends.
Each explicit selection names the examination, revision and question.
Read its definitions, sources and results from that revision. A comparison
restricted to a shared subject offers only its current bindings.
Preserve scope, assumptions and
review warnings. Printed names and step numbers give no assurance of shared
meaning. A proof reading shows supplied obligation totals, failures,
unknowns and unchecked requirements. An offline export includes the source
files and evidence it displays.
