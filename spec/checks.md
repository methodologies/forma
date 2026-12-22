# Writing a theory

A [theory](SPEC.md#a-theory) is a folder of small files that an author
edits by hand. Each file has one job. The first one needs two lines, and
the others are added when the investigation needs them.

[The folder](#the-folder) · [Names](#names) · [Definition](#definition) ·
[Subjects and transitions](#subjects-and-transitions) · [Experiments](#experiments) ·
[Controls](#controls) · [Observations](#observations) ·
[Application paths](#application-paths) · [Intent](#intent)

## The folder

```text
NAME/
  theory.json          the title, the situation and the list of models
  vocabulary.json      what the terms mean, with the properties and assumptions
  specifications/      Spock · the effects a design may show
  designs/             Spock · mechanisms, competing designs and their faults
  implementations/     Spock · the steps visible at a software boundary
  analysis/            experiments that search or prove
  refinements/         experiments that compare two models
  conformance/         experiments that observe software, with their recordings
```

Forma writes the remaining folders itself. They hold the [runs, findings,
links, reviews and contrasts](evidence.md).

A `theory.json` with a `format` and a `title` is a complete theory. It says
that a concern exists before anyone knows how to test it.

```json
{
  "format": 4,
  "title": "Duplicate changes after a lost reply"
}
```

Every file is UTF-8, and a JSON file has no byte-order mark. A definition or
a source can hold up to 4 MiB, and a recording up to 8 MiB.

JSON files refuse duplicate keys, unknown fields and references that lead
nowhere. A misspelled field could otherwise switch off an assumption without
a word. The parts of a theory are one argument, so one refused file stops
the whole theory from being read. Other theories stay readable. An input
that is missing, a source or a recording, blocks only the experiments that
need it.

## Names

An ID has one to 64 characters. It starts with a lower-case ASCII letter
and continues with lower-case letters, digits or hyphens. An ID is unique
within its list.

A short name means something nearby and a full name means something
elsewhere.

| In this field | A short name is | A full name is |
| --- | --- | --- |
| `examines` of an experiment | A `property:` of this theory | `COMPONENT/ID`, an entry of a [component](accounts.md) |
| `assumes` of an experiment or a model | An `assumption:` of this theory | `COMPONENT/ID`, a property or an assumption of a component |
| `imports`, `refinement.against` | A model of this theory | `THEORY#MODEL`, with the full path of the other theory from the project root |
| `uses`, `dependsOn` | A term of this theory with its type, written `state:due` | None |
| `refersTo` of a property or an assumption | None | `COMPONENT/ID` |
| `refersTo` of an entity, a state or an action | None | `COMPONENT/TYPE:ID`, with the same type |
| `about`, `program` | A [system ID](system.md) | None |

Prose fields must contain visible text. A character that no font draws is
none. A list of names repeats none. Leave out a list that would be empty.
Some lists have to say something, and their message tells you so.

## Definition

`theory.json` describes the investigation and lists its models.

| Field | | Contents |
| --- | --- | --- |
| `format` | required | 4 |
| `title` | required | The concern, on one line |
| `context` | optional | Why someone would come back to this theory |
| `topic` | optional | One line that groups related theories. It affects navigation only. |
| `about` | optional | [System IDs](system.md#scope-and-role) this theory explains. A model without its own list takes this one. |
| `examines` | optional | Component entries this theory is concerned with, as `COMPONENT/ID`. It places the theory beside them and gives no evidence. |
| `models` | optional | The models, in the form below |

A **model** entry points to one source file and says what it stands for.
Spock uses the same word for a block inside that file, which Forma calls a
**target**. A target says where to begin, which steps to take and what to
check. An experiment names both, the model and the target.

| Field | | Contents |
| --- | --- | --- |
| `id` | required | The name experiments use |
| `file` | required | A `.spock` file one folder below the theory |
| `meaning` | required | What the model represents and what it leaves out |
| `represents` | optional | `existing`, `proposal`, `prototype`, `alternative` or `fault` |
| `variants` | optional | The same choice for particular targets in the file, as `{"TARGET": "fault"}`. Each has to exist, whether or not an experiment uses the model. |
| `imports` | optional | Models whose sources this one needs |
| `assumes` | optional | What is built into the model and taken for granted |
| `uses` | optional | Terms that travel with the model |
| `about` | optional | System IDs, when they differ from the theory's |

**The folder states the role.** `specifications/` holds observable effects
a design may show. `designs/` holds mechanisms. `implementations/` holds
steps seen at a software boundary. A location establishes no relationship
with another model. Only a [refinement](evidence.md#refinement) does.

A file name starts with an ASCII letter, digit or underscore, continues
with letters, digits, underscores, dots or hyphens and ends in `.spock`.

**What travels.** A model carries its `assumes` and `uses` into every
experiment that starts from it or imports it. A limit built into a model
therefore stays visible wherever somebody relies on the model.

**Imports.** Spock still needs its own `use` statement. The models an
experiment needs, taken together, must contain no import cycle and no two
with the same file name, whatever the case of its letters. Two entries for
one file cannot meet in one experiment either.

## Subjects and transitions

`vocabulary.json` holds the **terms** that the models and experiments share,
in a list called `subjects`, and the steps between them in a list called
`transitions`. Both are optional. A theory without shared terms needs no
such file.

The `id` of a term starts with its type.

| Type | The term names |
| --- | --- |
| `entity:` | A thing the models distinguish |
| `state:` | A condition the system can be in |
| `action:` | A step |
| `model:` | A model discussed as a subject in its own right |
| `property:` | What this theory puts to the test, as its models express it |
| `assumption:` | What this theory takes for granted |

| Field | | Contents |
| --- | --- | --- |
| `id` | required | The typed name |
| `meaning` | required | What the term means here. For a property or an assumption, the statement itself. |
| `failsWhen` | optional | The event that would make it false. An assumption without one appears as a [gap](map.md#gaps-in-the-argument), unless it refers to a component entry, which answers for it. |
| `refersTo` | optional | The component entry this term interprets |
| `dependsOn` | optional | Other terms here that its meaning needs. They must not lead back to it. |
| `bindings` | optional | Where the term is built into a source |
| `watch` | optional | [Application files](#application-paths) whose changes call for a fresh reading, or for a new run of a drive test |

A `title` belongs only to a [component's own words](accounts.md#shared-words)
and is refused here.

**A binding** joins the author's words to the exact line. It has a `file`,
the `experiments` it applies to and a `term`, which here is a piece of text
copied from one line of that file. Each of those experiments must use the
file. If the text stands on several lines, all of them are bound. Readings
then show the words directly above the text the tool checked.

A binding also brings its term into the experiments it names. A bound
property is examined and a bound assumption is assumed, whether or not the
experiment lists it too. The list serves whoever opens the experiment, and
the binding adds the line.

**An interpretation.** A model often checks something narrower than a
component's property. Give the narrower version its own `property:` term
and point `refersTo` at the component entry. A finding against the narrow
version can still refute the wide one. Support for the narrow version
leaves the rest of the wide one open.

A shared name lets a reader compare two meanings. It transfers no
evidence, and neither does a binding.

**A transition** names a `from` state, an `action` and a `to` state from the
subjects, with an optional `when`. It describes the design as its author
sees it. A step that Spock reached appears in a recorded history.

**Example.** One assumption bound to the line that builds it in.

```json
{
  "id": "assumption:retention",
  "meaning": "The server can recognise the request throughout the retry window.",
  "failsWhen": "A retry can arrive after the key expires or after the server loses its store.",
  "bindings": [
    { "file": "designs/delivery.spock", "term": "const REMEMBER = true;", "experiments": ["once", "retry"] }
  ]
}
```

## Experiments

An experiment is one JSON file. The file name gives its ID, and an explicit
`id` must agree with it. Its folder follows from the operation.

| Folder | Operation | It |
| --- | --- | --- |
| `analysis/` | `check` | Searches the reachable states of a model |
| `analysis/` | `prove` | Proves a property by induction |
| `refinements/` | `refine` | Compares a model with a simpler specification |
| `conformance/` | `trace` | Checks one recording against a model |
| `conformance/` | `test` | Lets a model choose the calls and compares the replies |

These fields apply to every operation.

| Field | | Contents |
| --- | --- | --- |
| `statement` | required | What is under test, as something that could turn out false |
| `operation` | required | One of the five above |
| `model` | required | A model of this theory |
| `target` | required | The `model` block to run inside that source. One inside a comment does not count. |
| `scope` | required | What the experiment covers |
| `limits` | required | What it leaves out, as a list with at least one line |
| `examines` | optional | The behaviours, properties and assumptions it puts to the test |
| `assumes` | optional | What it takes for granted, beyond what its model already does |
| `uses` | optional | `entity:`, `state:`, `action:` and `model:` terms it needs |
| `watch` | optional | Implementation or design files to follow. Required for a `test`. |
| `expect` | optional | The outcome its author expects, when it differs from the default |
| `control` | optional | On a `check` only, the experiment it [tests](#controls) |

**The two lists.** `examines` and `assumes` give an entry its part, and an
experiment cannot name one entry in both, under any of its names. Properties
and assumptions are refused in `uses`, which would leave that part unstated.
One that arrives through the `dependsOn` of another term is taken for
granted. A search or a proof cannot examine what its own model assumes. The
rules for what comes with an entry are in the [component
accounts](accounts.md#investigation-and-evidence).

**The statement** stays the same whatever comes back. Write what must hold,
even in an experiment that is meant to refute it. For a witness, state the
possibility. For an observation, state what the model should admit. The
conclusion belongs in a finding. Readings show the author's words exactly.

**Order.** Readings list `analysis/`, then `refinements/`, then
`conformance/`, each in ascending UTF-8 order of its file names. A control
follows the experiment it tests, witnesses first. A repeated ID, a nested
folder, a symbolic link or an operation in the wrong folder is an error.

**A misplaced experiment** would be missed without a word, because Forma
reads these three folders only. `review` therefore names a JSON file that
looks like an experiment and lies beside `theory.json`, beside a model or
directly in any other folder of the theory. It looks no deeper.

Each operation has inputs of its own.

| Operation | Also takes |
| --- | --- |
| `check` | Optional `control` |
| `prove` | Nothing |
| `refine` | `refinement`, with `against` (a model it imports directly), `spec` (a `spec` block there), `via` (the function in the source that maps a state), and `preserves` and `hides` in prose |
| `trace` | `trace` (an `.ndjson` file in `conformance/`), `observes` (state fields every line must have), optional `recorder` and `program` |
| `test` | `test` (the test block in the source), `driver` (an application file), `observes`, optional `program` |

**Expectations.** The first value in each row is the default.

| Operation | `expect` can be |
| --- | --- |
| `check` | `no-counterexample`, `witness`, `counterexample` |
| `prove` | `proved` |
| `refine` | `no-counterexample`, `counterexample` |
| `trace` | `matches`, `diverges`, `counterexample` |
| `test` | `matches`, `diverges` |

A statement can be one that its author expects to see refuted. A reading
then prints it as **Expected to fail**, and any other statement as **Under
test**.

An expectation never changes what an answer means. An unexpected answer
stays readable and stays unexpected. Changing the expectation afterwards
leaves a [trace of the earlier one](evidence.md#states-of-an-experiment).
On a `trace`, `diverges` means that the model cannot follow a recorded
step, and `counterexample` means that it can follow the step along a path
that breaks a property.

## Controls

A favourable answer can come from a model that never reaches the
interesting case, or from a property that nothing could break. A **control**
is a separate `check` that rules one of these out.

| Kind | It shows | Meets its purpose when |
| --- | --- | --- |
| `witness` | The interesting history can happen | The named witness is found |
| `fault` | The property notices a missing protection | The named property is the one violated |

`control` holds `for`, the ordinary experiment it tests, `kind` and `name`,
the name of the witness or the property as the tool reports it. A violation
of anything else leaves the control unmet. A control has its own
expectation, so it takes no `expect`. Once the main experiment has an
answer, a fault that names a property it does not check appears as a
[gap](map.md#gaps-in-the-argument).

| To name | Write |
| --- | --- |
| A property or a witness | The name in the source, as in `Server::at_most_once` |
| A mapping | `refines FILE::SPEC via FUNCTION`, as the comparison prints it |
| A state from which nothing can happen | `deadlock` |
| A value outside the type of its field | The field with its type, as in `Server.changes: 0..=2` |

A fault can also be a target marked `fault` in `represents` or `variants`.
Either way it inherits none of the assumptions of the property it examines,
because it may break one of them on purpose. What its own model assumes
still counts, since that is built in.

For a `refine`, the faulty design gets a comparison of its own that expects
a `counterexample`. A `check` of it can also be the control, with the
mapping as its `name`.

**Example.** The server never records the key, and the property has to
notice.

```json
{
  "statement": "The server applies the change at most once even when it never records the key.",
  "operation": "check",
  "model": "service",
  "target": "forget",
  "examines": ["one-change"],
  "scope": "One request, one lost reply and at most two attempts.",
  "limits": ["No distinct client requests, timeouts or concurrent writers."],
  "control": { "kind": "fault", "for": "once", "name": "Server::at_most_once" }
}
```

## Observations

A `trace` reads a file. A `test` runs a program. Both compare what the
software showed with what a model admits.

**Recordings.** Keep them in `conformance/` and name them from the theory
folder, with the suffix `.ndjson`. The same rules as for a model file apply
to the base name.

**The program.** `program` names the component that was observed, by its
system ID. Name it even when the experiment tests a competing design, so
that nobody mistakes the prediction for the program.

**A recorder** supplies a fresh recording on standard output. It has a
`runtime` of `node` or `exec`, an `entry` and an optional `args` list of
literal strings. Forma watches the entry. Name its helpers and the
application files it exercises in `watch`. Only
[`observe`](evidence.md#implementation) runs a recorder.

**A driver** answers the requests of a `test`. The `test`, `target` and
`driver` must match the name, model and entry of a test block with
`mode = drive` in the source. A runtime of `js` or `node` uses the same Node
executable as the CLI, and `exec` runs a prepared executable. The program
runs only with `--allow-exec`. Reading a project never starts it.

## Application paths

`watch`, `driver`, the `entry` of a recorder and the `files` of an account
name files of the application. They start from the folder that contains
the `forma/` folder of the declaring area. The prefix `project:` starts
from the project root instead, as in `project:server/src/store.js`.

These paths are relative and use forward slashes. Refused are an empty name,
an absolute path, the steps `.` and `..`, a doubled slash, a colon, a hash,
a backslash and a control character. Refused as well are a symbolic link
and a path into a nested Git project or another Forma project. An explicit
path can reach a regular file in a folder that discovery skips, build
folders included. Model sources and recordings always stay inside the
theory.

The test block uses the same spelling as `driver`, including the prefix. The
program starts in the folder its entry is named from.

## Intent

Intent holds the commitments. A **Check link** says which experiments bear
on one of its Checks, why, and what they leave open. It gives no verdict
on the Check.

### The collection

A project can hold several Intent collections, and two of them can use the
same Check ID. A link therefore keeps the root of its collection together
with the ID.

| Command | Collection it reads |
| --- | --- |
| `link` | The one nearest to the theory, inside the project |
| `checks`, `handoff CHECK` | The one nearest to the selected area, or to the explicit project root, or to the working directory |
| `handoff THEORY`, `review` | The address saved with each link |

`--intent-root DIR` names one explicitly, relative to the project. It is
required for `link`, renewals included, when the theory already links the
same ID at a root other than the nearest. `confirm` and `unlink` accept the
ID alone while only one saved link has it.

`checks` and `handoff CHECK` count only links at the collection they read.
They list links to the same ID at other roots under `otherLinks`, each with
its `theory`, `root` and `check`. That list neither equates the Checks nor
searches every collection.

### Making a link

`link` needs a live Check, a reason, the part left open and at least one
experiment of the theory. It saves the text of the Check, its record and
section, the method, the tied tests, any records named in `--relies` with
the Checks in them and the experiments, with their inputs and their
interpretation. A later change to any of these calls for review, and so does
another name for the file of a record. A new run does not end that review.
Line numbers and blank lines around the words call for nothing, and neither
does an edit to another Check of the same record.

**Covered code.** In Intent, code never names a record or a Check. Every link
and every `intent` reference names one. While `code` in `intent/intent.json`
covers the theory, `link` therefore writes nothing. Forma reads no collection
that Intent finds an error in, and for this one it names the folder to leave
out.

A missing Check, a missing record and an unreadable collection leave the
saved link readable. `handoff CHECK` then prints the claim as it was at
linking.

### Keeping a link current

| Option | It |
| --- | --- |
| `--because` | Replaces the reason |
| `--renew` | Keeps the reason for a link that exists at this root |
| `--on` and `--limits` | Replace the whole list of experiments and the whole limit, every time |
| `--relies` | Replaces the records the link relies on. Omitting it keeps them. |
| `--clear-relies` | Removes all of them |

Choose one of `--because` and `--renew`, and one of `--relies` and
`--clear-relies`. An experiment that is left out of `--on` leaves the link.
The output names each dropped experiment and dependency and shows the
earlier limit when it changed. JSON returns the new record.

**What changed.** When the words in Intent have changed, the link carries
`wordChanges`. Each entry has the `reason` it belongs to, the `field`, and
the sentence `before`, at linking, and `after`, as it stands now. It covers
the claim, the conditions, the evidence and the limits of the Check, its
method and its tests, the title, the summary and the file of its record and
the section around it. `review`, `handoff CHECK` and the Explorer print both
versions. An edit elsewhere in the record, or in one the link relies on, is
named without its words, because the link keeps none of them. Git has both
versions.

A link to the same ID at a new root is a new connection. It needs a reason
and starts without dependencies. `unlink` removes one link and nothing else.

### Proposing a change

`propose` turns a finding into a draft for one layer of Intent. The draft
carries the steps of each cited history, the assumptions, the limits and
what would reopen the finding. It warns when the evidence needs review. It
edits nothing. An owner decides whether to record it.
