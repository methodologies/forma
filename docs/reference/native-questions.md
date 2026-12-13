# Native questions

An examination records a design concern. Each native question names one
operation a tool can perform on a model. The author states the scope,
assumptions and limits. Forma keeps the sources, the answer and the
revision that produced it. You can [read the evidence](#reading-a-stored-answer)
without installing the tool.

<a id="packet"></a>

## Authoring folder

`forma save DIR` reads `examination.json` and up to 63 native files.
Each file, including the manifest, must be a regular UTF-8 file of at
most **1 MiB**. Forma refuses symbolic links and subdirectories. Filenames
match `[A-Za-z0-9_][A-Za-z0-9_.-]{0,119}` and must be unique ignoring case.
[Start a project](../how-to/start-a-project.md) shows how to prepare the inputs.

**Review every file before saving.** Even a file that no question uses
enters the tracked record, JSON readings and offline exports. Removing it
from a later revision leaves it in the earlier one.

The [manifest](../../spec/checks.md#attachment) is a JSON object.
Forma refuses unknown fields and duplicate keys at any depth, including
keys that become identical when JSON escapes are decoded. Supply every
field unless marked optional or specific to one tool. Text fields and
native files must contain nonblank Unicode without NUL. Examination names,
question IDs and the names in subject IDs match `[a-z][a-z0-9-]{0,63}`.

| Manifest field | Value |
| --- | --- |
| `name` | Stable examination name, unique within the project. |
| `question` | The design concern in prose. |
| `questions` | An ordered list of zero to 32 question objects. Use `[]` for a concern with no operations yet. |
| `subjects` | Optional list of [local definitions](#subjects-and-transitions). |
| `transitions` | Optional list of moves between declared states. |

| Question field | Value |
| --- | --- |
| `id` | A name unique in this examination revision. Use it with `forma examine NAME ID`. |
| `ask` | The precise question the operation addresses. |
| `engine`, `operation` | One of the [supported pairs](#operations-and-outcomes), in lower case. |
| `file`, `target` | A supplied native filename and the exact target name or label in it. |
| `config` | A supplied `.cfg` filename. Required for TLC and forbidden for other tools. |
| `scope` | The cases and bounds the author intends to cover. |
| `assumptions` | A list of statements taken as given. The list can be empty. |
| `limits` | A list naming at least one case the question leaves open. |

The model, configuration and tool arguments determine what runs. Changing
`scope`, `assumptions` or `limits` alone changes the author's description.
Manage [Intent links](commands.md#checks-and-examinations) separately
with `forma link` and `forma unlink`.

## Subjects and transitions

Use a [subject](../../spec/checks.md#subjects) to give a design concept
the same identity across models. Declare it once in each revision that
uses it. Its meaning and representation can differ between examinations.

| Subject field | Value |
| --- | --- |
| `id` | `kind:name`. The kind is `entity`, `state`, `action`, `claim`, `premise` or `model`. |
| `meaning` | What this subject means in this examination. |
| `dependsOn` | Optional list of distinct IDs of other subjects in the same revision. |
| `design` | Optional project-relative path to an existing `.md` file under `design/`. No component can be a symbolic link. |
| `bindings` | Optional list of objects locating representations in the native files. |

Each binding names a supplied `file`, a literal `term` on one line in it
and a list of distinct question IDs in `questions`. Each named question
must use the file as input. Use `[]` to locate the term without associating
an operation. The `lines` array gives every matching line number, starting
at one. The author judges what the text represents.

Each transition has `from` and `to` state IDs, an `action` ID and an
optional `when` condition in prose. Declare all three IDs in this revision.
The diagram shows the declared moves. A trace shows one execution.
The diagram alone establishes neither reachability nor completeness.

`forma subject ID` groups current definitions by exact typed ID. Compare
the local meanings when `varies` is true. `dependsOn` and `usedBy` give
direct neighbours, and `questions` gives each bound operation by examination
`name` and question `id`. A subject can have no bound operation. No result
passes from one definition to another or along a dependency.

For a design citation, Forma records the SHA-256 of the file's bytes as
`designHash`. A changed or unreadable page adds reasons to `review`.
Review the page and update the declaration if needed. Use
`forma save DIR --replace N` to record a changed citation. A citation
alone gives a design claim no standing.

## Operations and outcomes

Read the [operation](../../spec/checks.md#tools) with its target before
using the outcome. A single instance can establish possibility. To rule
out a case, check the extent and completion of the search.

| `engine` | `operation` | `target` | Meaning of the answer |
| --- | --- | --- | --- |
| `tlc` | `check` | TLA+ invariant | A violating trace gives `counterexample`. A completed, nonempty search without a violation gives `no-counterexample` for that specification and configuration. |
| `alloy` | `run` | Command label | An instance is a `witness`. `no-witness` excludes an instance within the command's scope and step bounds. |
| `alloy` | `check` | Command label | An instance is a `counterexample` to the assertion. `no-counterexample` applies within the command's scope and step bounds. |
| `spock` | `check` | Model name | An exact search can yield `counterexample`, `no-counterexample` or a reachability `witness`. Read the named property and the paths separately. Suite expectations have no effect on the answer. |
| `spock` | `prove` | Model name | `proved` requires at least one obligation, all obligations discharged and no unchecked requirements. A failed induction step can start in an unreachable state. |
| `quint` | `simulate` | Boolean invariant | A violating sample gives `counterexample`. A clean or empty sample is `inconclusive`. |

**Inconclusive.** Forma records the attempt and exits 0. The question
remains open when TLC finds no initial states or encounters a deadlock
before settling the invariant, or when TLC or Alloy reaches its time or
memory limit.

Forma records `inconclusive` when Spock reports a failed assumption,
an empty search or any unchecked requirement. A branching prefix or the
initial state of a probability calculation alone cannot show a violating
execution. A valid proof report that falls short of the conditions for
`proved` also gives `inconclusive`.

**Refusal.** An unavailable executable, a mismatched target or stage,
or a malformed report causes [`forma examine`](commands.md#save-recover-and-run)
to exit 1. No new answer survives a refused batch. Check the reason and
the saved inputs before retrying.

## Inputs and limits

`forma save` checks the shape of every question and its inputs without
running a model. `forma examine` uses the current saved revision, even
if the authoring folder has changed. Forma chooses the program, arguments
and temporary workspace. Run only models you trust.

### TLC and Alloy

The [pinned toolchain](toolchain.md#pinned-tools) supplies TLC 2.19 and
Alloy 6.2.0. Each operation has 30 seconds and 512 MiB of Java heap.
Identifiers match `[A-Za-z][A-Za-z0-9_]*`. A legal filename can still have
an invalid module name. Use ordinary line endings and close all strings.
Block comments cannot nest.

**TLC.** Give one standalone `.tla` module named after the file stem. It
can extend `Naturals`, `Integers`, `Sequences` and `FiniteSets`. Forma
refuses `INSTANCE`.

The `.cfg` file names one `SPECIFICATION` and one `INVARIANT` that matches
`target`. Give each a distinct definition in the module. Use at most one
`CHECK_DEADLOCK` with `TRUE` or `FALSE`. Assign every declared constant
once, one per line, with a Boolean or a natural number from 0 to
2,147,483,647. Forma refuses overrides. Omit the assignments when there
are no constants.

For a module declaring `MaxRetries` and `KeepResult` and defining `Spec`
and `AtMostOne`, the following configuration selects `AtMostOne`.

```text
SPECIFICATION Spec
CONSTANTS
MaxRetries = 1
KeepResult = TRUE
INVARIANT AtMostOne
```

**Alloy.** Give a standalone `.als` module without `open`. Give every
`run` and `check` a distinct explicit label. The selected label must name
the requested operation. For `TryRetry: check Once for 3`, the target is
`TryRetry`. Compare the author's `scope` with `native.measures`. Read
`scope` for the overall scope, `scopes` for bounds on individual
signatures and `bitwidth` for the integer width. For temporal commands,
`stepsFrom` and `steps` give the lower and upper step bounds. An
unspecified overall scope appears as `null`. A bound of zero appears as `0`.
The detailed reading marks unreported relations. An omitted field leaves
its value unknown. An explicit empty list of tuples records an empty
relation for that atom.

### Spock and Quint

Use absolute paths to trusted [executables](toolchain.md#optional-native-tools)
outside the project.

**Spock.** Set `FORMA_SPOCK` to Spock 0.17.0. The selected `.spock` file
must declare the named model exactly once. Give the model a property
for the requested operation. A deadlock check can also supply the subject
of a search. All supplied `.spock` files are inputs because Spock resolves
imports. Exact search uses one worker and a limit of 1,000,000 distinct
states. Proof also needs `FORMA_Z3`. Forma records the Z3 version with
the Spock version. Each solver query has a 10-second limit. Each Spock
command has 120 seconds and up to 16 MiB per output stream.

**Quint.** Set `FORMA_QUINT` to Quint 0.35.0. Supply one standalone `.qnt`
module named after the file stem with `init` and `step` actions and a
Boolean `invariant` or `val` for the target. Quint typechecks the module
and runs its JavaScript simulator with seed 1, up to 100 runs of at most
20 steps and one retained trace. Each command has 30 seconds. The trace
can have its own seed in `native.report.seed`.

## Reading a stored answer

`forma read NAME` prints each question's target, scope, assumptions and
limits with its latest matching answer. Add `--json` for source text,
native data and history. The [project reading](../../spec/checks.md#reading)
from `forma read --json` also appears as the `formal` field of
`forma explore --json`.

| Field | Interpretation |
| --- | --- |
| `examinations` | Examinations in name order. Each gives `name`, the selected revision's fields, `history` in revision order and `links`. Only the current revision has live links. |
| `revision`, `at`, `question`, `files` | Revision number, save time, design concern and native sources by filename. Each revision also gives its local `subjects`, `transitions` and `questions`. |
| Project `subjects` | Subjects in ID order, including those declared only once. Each lists `meanings`, `varies`, `dependsOn`, `usedBy` and bound `questions`. |
| `intent` | `status` is `available`, `absent` or `unavailable`. `problem` explains unavailability. `checks` gives the live Checks in the selection. |
| Check `method`, `effective`, `tests` | Declared method, method in force and active test ties. |
| Examination `links` | Each gives `check`, the saved `claim`, `because`, `relies`, linked `revision`, [`status`](commands.md#checks-and-examinations) and `review` reasons. |
| Question `result`, `current` | `null` and `false` when no run matches. A result can be current and still be `inconclusive`. |
| Question `basis`, `forma`, `at`, `fromRevision` | Digest of the operation, inputs and Forma build, the build identifier, run time and revision that supplied the result. Present when a run matches. |
| Question `previous` | Earlier runs of this question **in this revision**. Open the revision that supplied a reused result to inspect its earlier runs. |
| Result `version`, `outcome`, `detail` | Tool version, outcome and an explanation of the answer. |
| Result `steps`, `native` | One sequence of `label` and `values` entries where available, and the underlying data from the tool. |
| Handoff `next`, `limit` | Suggested actions and the boundary of the conclusion. A Check handoff includes only links to that Check. |

**Paths and proofs.** A static Alloy instance describes relations. Several
temporal states can form a loop. A TLC or Quint trace describes a particular
execution. Matching step numbers or printed names across models do not
establish that two states mean the same thing.

For Spock search, the detailed CLI reading prints the main trace and
each witness separately. Each witness has its own name, kind and path.
JSON retains the main trace in `native.trace` and witness paths in
`native.witnesses[].trace`. The single `steps` list shows the main
trace when present. For a successful search with witnesses, it shows
the first witness. A witness can coexist with a violation of another
property.

Spock can report a violating run and leave another requirement unchecked.
The overall answer is then `inconclusive`. The handoff names the violation
and asks you to resolve the open requirement. Read both findings before
changing the model.

Spock and Quint can report integers too large to represent exactly as
JavaScript numbers. The CLI and Explorer display their digits. In JSON,
read the string in `{"#bigint":"<digits>"}` as a decimal integer. Preserve
it as text or use an arbitrary-precision integer when processing the data.

For Spock proof, `steps` is empty. An obligation is a statement the prover
must establish as part of the argument. A requirement listed as unchecked
lies outside the completed proof, even if every generated obligation was
proved. Read `obligations`, `proved`, `failed`,
`unknown` and `unchecked` in `native`. Inspect `failures` and `unknowns`
where supplied. A failed obligation needs independent evidence of
reachability before its states can support a claim about an execution.

### Currency and history

Forma selects the latest run at or before the requested revision with
the same question ID, engine, operation, target, input filenames and file
contents. TLC uses its module and configuration. Alloy and Quint each
use the selected file. Spock uses every `.spock` file. The Forma build
must also match for `current` to be true. A changed build leaves the
answer readable and due for a fresh run. Changed inputs with no matching
run leave `result` set to `null`.

Changing prose can preserve a current answer while changing its meaning
for the design. If `fromRevision` differs from `revision`, compare the
original wording and limits with `forma read NAME --revision N`, using
`fromRevision` for `N`. Review changed design citations and Intent links
separately. No native result applies a Check or establishes a design claim.

Track [`.forma/examinations/NAME.json`](../../spec/checks.md#storage).
Each record, including all revisions and runs, must fit in 64 MiB.
If it would exceed that limit, start a separate examination. Forma
refuses damaged records and conflicting writes. Restore a damaged file
from version control. After a concurrent change, read the record again
before retrying. Use `forma unpack NAME DIR --revision N` to recover
the manifest and native files of an earlier revision.
