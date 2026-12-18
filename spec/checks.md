# Authoring a theory

[Forma](SPEC.md#a-theory) reads UTF-8 JSON and native Spock files.
An author edits them directly. Duplicate keys, unknown fields and
unresolved references are errors. An ID has one to 64 characters,
starts with a lower-case ASCII letter and continues with lower-case
letters, digits or hyphens. Names within each list are unique.

## Definition

A `theory.json` file needs two fields. Set `format` to 3 and give the
theory a `title` that names its concern. All other fields are optional.
Prose fields must contain visible text. Omitted lists are empty.

The `context` explains why someone would return to this theory. A
`topic` is a single line naming the part of the system it explains.
Use the same words on related theories. Grouping by topic affects
navigation only.

Use [`about`](system.md#behaviour) for the participants and interactions
the theory explains. A model can supply its own scope. An omitted
`about` inherits the theory's list. Each explicit list must be nonempty
with distinct system IDs. The lists `behaviours` and `claims` point to
[component records](accounts.md#investigation-and-evidence) within
the theory's scope.

Each entry in `models` has an `id`, `file` and `meaning`. Use `represents`
and the native target names in `variants` to distinguish a proposal
from the working system. Store the native source one level down.
The directory describes the model's role.

| Directory | What a reader finds |
| --- | --- |
| `specifications/` | The observable effects a promise allows |
| `designs/` | Mechanisms, competing designs and their assumptions |
| `implementations/` | Models of steps visible at a software boundary |

A file has an ASCII basename starting with a letter, digit or
underscore, followed by letters, digits, underscores, dots or hyphens
and ending in `.spock`. Bindings use the same relative file path.
A source may contain several native targets. A source's location
cannot establish a relationship with another model.

Use `imports` to name other models. Optional `uses` names local
subjects that travel with the model when another theory imports it.
A local ID names a model here. The full form
`editor/forma/delivery#reader` names one in another theory.
Spock still needs its native `use` statement. The transitive set of
input files must be acyclic and have distinct basenames. The native
target is selected separately, so several variants can share a file.

## Subjects and transitions

Keep the optional lists `subjects` and `transitions` together in
`vocabulary.json`. Omit this file for a theory with no shared terms.

A subject has a typed `id` and a local `meaning`. A short `title` belongs
only to the [component vocabulary](accounts.md#participants-and-vocabulary).
The subject types in a theory are `entity`,
`state`, `action`, `model`, `premise`, `claim` and `property`.
For example, `premise:retention` can describe how long a provider
remembers a delivery. Optional `failsWhen` describes a falsifier.
Optional `dependsOn` lists other local subject IDs. A subject may
`watch` files whose changes call for a fresh interpretation.

A local term can name the [component meaning](accounts.md#investigation-and-evidence)
it interprets in `refersTo`. A `claim:` or `property:` can bind an
assertion to a Spock term. Keep the model’s actual range in the local
meaning. The Reminders check counts calls while the due time stays at
09:00. It can refute the broader claim with one duplicate.

Each optional binding in `bindings` has `file`, `term` and `experiments`.
Find the literal single-line term in that source and show the lines.
Every named experiment must use the file. A shared typed ID lets
readers compare meanings across theories. Neither a binding nor a
shared ID transfers evidence.

A transition names `from` and `to` state subjects and an `action`
subject, with optional prose `when`. It describes a possible design
step according to the author. Look for an executed history before
saying Spock reached it.

## Experiments

An experiment may name `behaviours` or `claims` as nonempty lists of
component addresses. A claim brings its behaviours with it. The
same fields on the theory describe its scope for navigation. Each
experiment selects its own dependencies. See [the account](accounts.md).

An experiment is one JSON object. Its filename gives its ID, such as
`conformance/restart.json`. An explicit `id` must agree. Store each
experiment once. Read these directories in the order below, with files
in ascending UTF-8 byte order inside each. Group controls with
their experiment, witnesses before faults, retaining file order among
peers. A duplicate ID anywhere in
the theory, a nested folder of experiments, a symbolic link or an
operation in the wrong directory is an error.

| Directory | Operations |
| --- | --- |
| `analysis/` | `check`, `prove`, including witnesses and deliberate faults |
| `refinements/` | `refine` |
| `conformance/` | `trace`, `test` |

Keep observation files in `conformance/`. Give the path relative to
the theory, including that directory and the suffix `.ndjson`.
The same basename rules apply as for a model. A team can observe a design
directly or relate several levels of detail.

Write declaratively by default. Give the theory a subject that
survives a change of outcome. State the behaviour to test, even for
an experiment expected to refute it. For a witness, state the
possibility. For conformance, identify the observations the model
should admit. Leave the resulting judgement to a finding. A reader
must preserve the author's text verbatim.

Each experiment has a `statement`, `operation`, `model`, `target`,
`scope` and a nonempty list of `limits`. The model ID is local.
The target names one native Spock model in that source. Use optional
`assumptions` for local statements and `uses` for subject IDs.
The reader follows both explicit uses and source bindings to the
subjects they depend on. A `watch` list names implementation or design
files to review.

A trace or drive test may name a `program`. Use a component ID from
the system, even when the experiment is testing a competing model.

Resolve `watch`, `driver` and a recorder's `entry` from the parent
of the declaring area's `forma/` folder. Prefix an application path
with `project:` to start at the project root, as in
`project:server/src/store.js`. This also applies to watches on an
imported subject. Reject empty names, absolute paths, parent traversal,
symbolic links and crossings into nested Git projects. An explicit
application path can name a regular file in a directory that area
discovery skips, such as `build/`. Model sources and saved traces
remain local to the theory.

| Operation | Additional inputs |
| --- | --- |
| `check` | Optional `control` for a witness or deliberate fault |
| `prove` | None |
| `refine` | `refinement` with `against` (direct model import), `spec` (native specification), `via` (native mapping), `preserves` and `hides` (prose) |
| `trace` | `trace` (a local NDJSON file), `observes` (required state fields), optional `recorder` |
| `test` | `test` (a native drive block), `driver` (an application path), `observes` (required fields), nonempty `watch` for the implementation |

A `recorder` supplies a fresh trace on standard output. Give its
`runtime` (`node` or `exec`), an `entry` and optionally
an `args` array of literal strings. Forma watches this entry as part
of the interpretation. Include helpers and application files in
`watch`. Only [`observe`](evidence.md#implementation) runs the recorder.

Match the `test`, `target` and `driver` to the native block's name,
model and entry. Use `mode = drive`. Forma runs `runtime = js` or
`runtime = node` with the same Node executable as the CLI. Use
`runtime = exec` for a prepared executable. Use the exact same
`project:` prefix in the native entry and driver when present.
Run from the directory the entry names files from, with an explicit
`--allow-exec`. Read-only commands never start a driver.

A `control` names another experiment with `for`, a `kind` of `witness`
or `fault` and the native `name` of the witness or violation to look
for. An unrelated violation cannot meet the control. An optional
`expect` on an ordinary experiment names the intended Forma outcome.
The first outcome in each row is the default.

| Operation | Allowed `expect` values |
| --- | --- |
| `check` | `no-counterexample`, `witness`, `counterexample` |
| `prove` | `proved` |
| `refine` | `no-counterexample`, `counterexample` |
| `trace` | `matches`, `diverges`, `counterexample` |
| `test` | `matches`, `diverges` |

For a trace, `diverges` means the model cannot follow a recorded
step. A `counterexample` follows a model path that violates a property.
For a named fault or witness use `control` on a check so a different
violation or witness cannot satisfy it.
Unexpected results remain readable. The [evidence rules](evidence.md)
determine their meaning independently of expectations.

## Intent

A theory defaults to the nearest enclosing collection inside the
project. Name a different owner with `--intent-root DIR` relative to
the project. Keep the root identity with the full Check ID. Resolve
each saved link at its chosen collection even if another appears nearer.
When the theory already links the same ID outside the nearest collection,
require an explicit root for `link`, including renewal. This also applies
when creating the second connection. For `confirm` and `unlink`, select
a saved connection by its Check ID alone only if it is unique.

For `checks` and `handoff CHECK`, start the search for a collection
at the selected area’s owner, otherwise at the explicit project root
or, by default, at the working directory. `--intent-root` selects a
collection directly. Include only links at that root in the evidence.
Report saved connections in the selected theories at other addresses
under `otherLinks`, each with its `theory`, `root` and `check`. For
`checks` use the matching IDs in the selected collection before
filtering by `--linked`. This list neither equates the Checks nor
searches every Intent collection. `handoff THEORY` and `review`
resolve each connection at its saved address.

`link` requires a live Check, a reason, the part left open and one or
more local experiment IDs. Capture the Check text, owning record and
meaning, containing section, declared and effective methods, test ties,
extra records in `--relies` and the interpretation of the experiments.
A change to any of those meanings requires review. Source line numbers
alone do not change the interpretation. Missing Checks, missing relied-on
records and absent or unreadable collections leave the saved link
readable. A link to the same ID at a new address is a new connection.
It needs `--because` and starts without dependencies unless given
`--relies`.

For an existing connection, use `--renew` to keep the previous reason
or `--because` to replace it. Refuse both together. Supply the experiment
IDs and limits on every renewal or replacement. Each replaces the
entire selection and its limits. Omitting an experiment removes it
from the connection. Keep dependencies at the same address unless
given `--relies` to replace them or
`--clear-relies` to remove them all. These options are mutually
exclusive. In the text acknowledgement, name dropped experiments
and dependencies and show the previous limit if it changed. JSON
returns the new record. `unlink` removes only that connection.
`checks` and `handoff` show the reverse relationship.

`propose` starts from a finding. Emit a proposed addition to a named
Intent layer, the supporting histories, conditions and unresolved decisions.
Mark a proposal based on superseded evidence for review. This command
does not edit Intent. Confirm the decision with the owner before
recording it in the appropriate project.
