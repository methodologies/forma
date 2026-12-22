# Reading across theories

One [theory](SPEC.md#a-theory) knows the queue, another knows the provider,
and a change can touch both. The map gathers the connections a team has
declared across a [project](project.md#tree) and leaves the missing ones
visible. It is read-only and needs no index, server, engine or Intent
installation.

[The map](#project) · [One argument](#one-argument) ·
[Gaps](#gaps-in-the-argument) · [Focused readings](#a-focused-reading) ·
[The system](#the-system) · [Components](#component-readings) ·
[Changed files](#from-a-changed-file) · [Project views](#the-project-view)

## Project

`forma map` reads every visible theory, and `forma map THEORY` reads one.
`--area` limits it to one area. An imported model keeps its full address
even when its owner is outside the selection.

| In the result | It holds |
| --- | --- |
| `theories` | Each [argument](#one-argument), with its gaps and its open work |
| `system` | The [participants, interactions](#the-system) and [component accounts](#component-readings) |
| `subjects` | Terms grouped by typed ID, each with its meaning in every theory that uses it |
| `checks` | Intent Checks grouped by collection root and full ID, with the theories that link to them |
| `files`, `unresolved` | [Declared inputs](#from-a-changed-file), and declarations that lead nowhere |
| `issues` | Theories, accounts and system files that could not be read, with the state `blocked`. Words from Intent that await a [review](accounts.md#intent-context) are here too. |
| `closed` | Folders that [nobody could open](project.md#tree) |
| `unexamined`, `circular` | [Properties, assumptions and reasons](#gaps-in-the-argument) that nothing settles, on a complete reading only. Any other has `incomplete`. |
| `view` | The [ways through the project](#the-project-view) |

**A limited reading says so.** `selection` holds the filter and a notice.
A map of one theory cannot report problems elsewhere or who else uses its
terms, and it refuses a theory it cannot read. A missing experiment, a
missing connection, an unreadable file and a closed folder are never
evidence of anything.

**Meanings stay with their owner.** One term can mean different things in
two theories, so each meaning keeps its theory. When a model carries a term
into another theory, the experiments there appear as `consumers`, apart
from the local `experiments`. A term also keeps its `refersTo`.

**Results are never added up.** One Check can gather evidence from several
theories. Each reason and limit stays with the link it belongs to. A proof
does not cross from one theory to another through a shared name.

## One argument

A theory in the map holds its title, context, models, experiments,
findings and Intent links. Each connection answers a different question.

| Reading | It leads | It leaves open |
| --- | --- | --- |
| **Findings** | From a conclusion to the experiments and runs its author used. `available` says whether the cited answer is still there. | A citation can stay available after an edit has reopened the finding. |
| **Formalisation** | From a Check to the experiments that bear on it, with the reason and the limit | Only Intent supplies a commitment. A draft belongs to its finding. |
| **Models** | From a declaration to its file, purpose and role | An import makes a model available and establishes nothing else. |
| **Analysis** | From a model and target to the outcome and its scope, with the controls | Whether the software behaves that way |
| **Refinement** | From a model and target, through a named mapping, to a specification | Anything the mapping hides |
| **Conformance** | From a model and target to a recording or a driver, the observed fields and the software paths | Executions nobody observed |

Failed and alternative mappings stay in the map beside the successful one.
A completed check belongs to its own mapping.

**A boundary between two refinements.** One comparison can end at a
specification while the next starts from another target in the same file.
`boundary` lists those next experiments with their targets. Compare the
initial states, actions and constants before joining the results. No number
of successful comparisons shows that the two middle models behave alike.

**A different target.** A test of one target supports another only through
an argument that relates the two. Agreeing observations do not supply it.

**The exact text.** An experiment that examines a component's entry carries
`checked`. It lists each property the tool selected, with its file, line and
text, the entry it states where a binding says so, and `brokenBy`, the
experiments that show it false today. `undecided` marks a property the
[result leaves open](evidence.md#the-exact-properties).

The map is built again from the current files on every reading.

## Gaps in the argument

A gap names something the argument leaves open. It is a prompt for
judgement. A design can be useful on its own, and an unanswered Check can
be the start of a theory. Gaps add no work to `review` and never change an
exit status.

Within a theory they come in the order of this table. What weakens a result
stands before what nobody has started. Text names several models together
when the same sentence applies to them.

| `kind` | It says |
| --- | --- |
| `fault` | Nothing here breaks a property that passed, so nothing shows that it can fail. |
| `control` | A fault is meant to break a property that the experiment it tests does not check. |
| `assumption` | An assumption in use says nothing about what would make it false, and refers to no component entry that could. One that comes with an imported model has the address of its theory in `owner`. |
| `property` | A `property:` in the vocabulary of the theory that no experiment here examines, by name or through a binding. |
| `boundary` | A refinement ends where others begin. Check the [middle](#one-argument). |
| `check` | A Check link has no experiment here with a matching run. |
| `conformance` | An implementation model, or a model or target marked `existing` or `prototype`, has no recording or drive test here with a matching run. |
| `refinement` | A design has no comparison with a simpler specification here that has a matching run. Or an implementation model shares a participant or an interaction with a design or specification here, and none relates it to a simpler model. |

An `assumption` gap closes as soon as its event is written down, a
`property` as soon as an experiment examines it and a `control` as soon as
the fault names a property its main experiment checks. A `boundary` stays
for as long as both comparisons are declared. The others take an answer
that still matches today's files, and a declaration alone closes none of
them. A missing source leaves an `assumption`, a `property` and a
`boundary` in place, because they rest on declarations alone.

Several theories can bring the same assumption along. Over the whole project
it is one gap, under the theory that states it if that theory relies on it
too, and `theories` lists all of them.

A property counts as broken when the selected answer of some experiment in
the theory shows it false, whatever kind of experiment that was and whatever
its author intended. Two experiments speak about the same property when the
same function states it. A fault can therefore stand in a file of its own
and import the design it weakens. The tool stops at the first violation, so
a list with several properties needs a fault for one of them before this gap
closes. Read which one it was. A result that checked for a deadlock and
nothing else gets no such gap.

A complete reading of the project looks further. It covers every theory,
every theory, component and system file can be read, and no experiment is
blocked, because the missing part could hold the answer. Otherwise
`forma gaps` says that this list is left out, and `incomplete` is true in
JSON. That holds for a request about one theory or one area as well. A
closed folder outside the areas leaves the list in place and is named below
it, because most such folders hold nothing of the kind.

| In a complete reading | It names |
| --- | --- |
| `unexamined` | A property of a component that no experiment examines and no finding judges. An assumption that something relies on, for which the same is true and which no judged property of another component supports. |
| `circular` | A chain of properties and assumptions that comes back to where it started. Each can look supported by the next. The chain is named whatever has examined its members, until one of its links is taken out. When two chains share a part, one is named. |
| `outside` | Participants and interactions that no theory mentions, in `forma gaps` only |

What a theory assumes for itself alone is left out, because nothing there
could examine it. The list says so, and `forma assumptions` has it. Give it
an entry of a component when somebody should examine it.

`forma gaps [THEORY]` lists them all. The same gaps appear in the map, the
readings and the handoff of each theory. `review` ends by counting the same
list, kind by kind. An empty list says nothing about undeclared
relationships, and nothing about how strong a property is.

## A focused reading

Most readers need one thing. These readings start from it and lead
outwards. Text gives the short form, and `--json` gives every field.

### A theory

`read THEORY` starts with the situation and the conclusions, then the
results and then the conditions that qualify them. An identical condition is
printed once, below a heading that names the experiments it applies to. JSON
keeps the conditions of every experiment.

`handoff THEORY` prepares the same argument for a colleague. It adds the
exact properties, the experiments behind each Check, the open work and each
deliberately kept [contrast](evidence.md#retention) with its run, digest,
reason and experiments. A contrast is never a current answer and never a
citation.

`handoff CHECK` starts from an Intent Check and gathers the evidence from
every theory that links to it. It names the owner of the Check and its
tied tests. A tie says that a test exists. It says nothing about its
result. A contrast appears only under a link with which it shares an
experiment ID, and lists only those. The shared ID gives no assurance that
the earlier model or meaning still applies.

Every link carries `records`, the Intent records it relies on. `linkedFile`
gives the path at the time of linking, and `file` appears only while the
record can be found.

### A model

`read THEORY --model ID` shows what the model stands for, who takes part
and every experiment that starts from it, with the target, the role of its
prediction and the program observed. `assumptions` holds what is built into
the model and into its imports, each with the event that would end it. An
experiment on the model takes the same for granted, whatever it adds. The
reading lists direct imports and importers, and comparisons in both
directions, each with the theory that owns it. An import is no comparison.
Terms from imported models keep their owner.

This reading looks through the whole project for other users and shows
their issues, or states a narrower scope under `--area`. Findings and
Checks appear when they refer to the experiments shown. A model that is
shared has not necessarily had all of its interactions tested. The
[Library](../library/README.md) gives the same reading of a map with
`readModel(map, theoryKey, modelID)`. What stays open about the experiments
shown and about their assumptions stands at the end.

### A conclusion

`read THEORY --finding ID` shows the conclusion, the reasoning, the entries
it supports or challenges, what would reopen it and the findings it cites.
The prediction is labelled apart from the conclusion.

`evidence` has an entry for each cited answer. The statement, the exact
properties in `checked`, the scope, limits, assumptions, restrictions,
expectation and outcome come from that answer, whatever the files say
today. `refutes` or `reaches` names the property it broke or the witness it
found, and `problem` says why today's reader cannot vouch for it. A missing
or changed citation stays unavailable.

An entry carries the `fault` and `control` [gaps](#gaps-in-the-argument) of
its experiment while the experiment still selects the cited answer. A later
answer can leave something else open.

Text quotes the properties and restrictions of a result when they are short
together, and names them otherwise. The command beside each result opens it
by name, even after its experiment has changed.

### An experiment

`read THEORY EXPERIMENT` follows one experiment to its result.

| Part | It holds |
| --- | --- |
| `experiment`, `current` | The ID, and today's declaration with its state |
| `choices` | The runs a reader has to choose between, when several remain |
| `result` | The selected answer, as it was recorded |
| `controls` | The witness and the faults that test it. `reaches` or `refutes` names what each found, and `steps` the step. `unrelated` marks a fault that is meant for a property this experiment does not check. |
| `citations` | The findings that cite exactly this answer |
| `links` | The Checks linked to the experiment. They can exist before any result. |
| `gaps`, `review` | What stays open about it, and its outstanding work. A `historical` answer has no gaps, because they are about the answers that count today. |

`result` puts the [exact properties, restrictions, fairness and
constants](evidence.md#answers) beside the outcome. `result.checked` holds
the text and `result.assumptions` holds what was taken for granted, each in
the words that applied to the run. When today's words differ, the changes
are shown separately, even after a confirmation. `result.refutes` names the
property the answer broke, `result.reaches` the witness it found and
`result.steps` the length of that history.

`result.problem` appears when an answer does not say what it checked, or
when today's reader [reads its report
differently](evidence.md#review). Such an answer can still be read. Nothing
rests on it.

`result.status` says how this answer was chosen.

| `status` | The answer is |
| --- | --- |
| `selected` | The one that matches today's inputs |
| `previous` | The latest one, when none counts today |
| `parallel` | One of several that a reader has to choose between |
| `historical` | Another one, named with `--run` or left from an experiment that has been removed |

`result.keep` gives the reason for a contrast. The outcome and the
expectation are separate facts. Spock can report a disagreement that the
author predicted.

**Compared with today.** While the experiment can still be resolved, the
reading compares this answer with today's files.

- `result.changes` lists what differs, down to the field of an edited
  experiment.
- `result.wordChanges` has an entry for each changed field of the
  experiment, its models, its terms, the component entries it names and the
  parts of the system in its scope. An entry has `reason`, the line of
  `changes` it belongs to, `field`, and `before` and `after`. An added
  sentence has no `before` and a removed one no `after`. With neither, the
  field changed and holds no sentence.
- `result.sourceChanges` gives the first differing line of each model whose
  source changed.

A model or term of the theory itself is matched by its ID, and an imported
one by its full address. An added or removed model has no pair of lines. A
blocked or missing declaration has no comparison. In the reading of a whole
theory, `wordChanges` compares with the answer in `run`, or in `previous`
when nothing matches, so a named historical answer can differ from it. No
reading opens an old path to rebuild earlier text.

**Runs that say something else.** `current.expectedBefore` lists the runs
that [surprised their author](evidence.md#states-of-an-experiment) before
the expectation was edited. `current.disagreements` lists the runs that gave
another outcome for the same inputs. `current.moved` names one that failed
as expected on another step or property.

**Observations.** The recorder that was declared, the recorded file and
the program a test drove stay apart. The hash of a watched file identifies
its contents. It cannot show which program was built from them.

With `--run NAME` and no experiment, `read` returns the sealed record
itself.

### A history

`result.histories` lists the paths in an answer with an index, a label and
a step count. `--path N` selects one. The default is the first, or the
original failing episode of a drive test. Attempts to shorten a failure are
marked.

`result.path` holds the chosen history. A recording shows observed values
only. The closing action of a loop and the step it returns to stand apart.
Text shows a short history in full and marks what it leaves out. `--step N`
shows one position and the step before it. Paths and steps count from one,
and the initial state or reset is step one. A position that does not exist
is refused.

Spock can report a shortened failure. `original_steps` and `shrunk_steps`
count actions, and its line numbers refer to the shorter history, with the
reset on line one. The report stays apart from the chosen episode. Length
alone cannot tell which attempt failed.

**A failed proof** has no history. Below the outcome stand the state before
the step that does not hold and the state after it, with how far the tool
looked for a history that leads to the first. `result.answer.native.failures`
holds them as `pre`, `post` and `reachability`. An initial state has only
`post`. A property that the induction does not imply has only `pre`.

### Two histories

`compare` puts two saved answers side by side. `comparable` is true when
both have a history. `firstDifference` then gives the first differing step,
which can be the end of the shorter one, or `null` when they agree.
Without a history on one side, `comparable` is false and `firstDifference`
is `null`. A difference in a loop is reported apart.

`changes` names what differs between the inputs of the two answers, and the
fairness they assumed. Each side carries its own fairness and restrictions,
and a `problem` when nothing can rest on it.

**Two drive tests** can only be compared where the program was asked the
same things. `requests` gives the length of the common start, reset
included, and the length of each sequence. If they part, it names other
histories that begin with the whole of the opposite sequence, when that has
at least two requests. The chosen histories stay as they were.

When one test failed and the other did not, the failing side opens at the
original failure. Forma then looks on the other side for the one episode
that begins with all of the failing requests, the reset and at least one
step. If exactly one does, that episode is chosen, and `requests.aligned`
says on which side. Naming a path on either side turns this off.

## The system

`system` in the map groups [participants and interactions](system.md) by ID.
Each names its declaring file, its application files, its Intent references
and the theories that refer to it. A project can have participants before
it has theories. A theory selection includes what that theory describes. An
area selection adds what the area declares, with endpoints and enclosing
components. Structural issues are those of the whole project, because
declarations are shared. A map of one theory leaves them out. Its own
experiments still name whatever blocks them.

`forma system ID` follows containment and endpoints from one of them. Each
related theory is a way on. A model in scope leads to its own reading, and
an observed program leads to the experiment that observed it. The outcome
and the run stand beside an answered experiment, and the state beside any
other. A divergence can be current and expected.

Three facts look alike and stay apart. One is a recording of a program,
another is a test that drove it and the third is work about an interaction
next to it. An enclosing component names the program that was really
observed. A reference to a program shows no execution.

## Component readings

[Component accounts](accounts.md) appear in `system.accounts`, with or
without a theory. Each entry lists where it is used.

| Field | On | It lists |
| --- | --- | --- |
| `treatments` | Every entry | Theories that examine it, with the experiments that do. A theory can name an entry without an experiment. |
| `assumedIn` | Properties, assumptions | Theories that take it for granted, with their experiments |
| `assumedBy` | Properties, assumptions | Properties that rest on it |
| `positions` | Properties, assumptions | Findings that support or challenge it, with their state |

An experiment that examines a property also counts for the behaviours of
that property.

An entry leads to the findings that took a position on it. A behaviour can
also lead to a finding through an experiment alone. A finding is listed
once. The answers it cites stay apart from the current reading of each
experiment.

**From the other side.** `participatesIn` on a participant or interaction
lists the behaviours of other components that name it, directly or through
an interaction. `expectedBy` lists the assumptions that others make about
it. Each is given once by `component`, `id` and `title`, and an empty list
is omitted. Enclosing a component gives no such role.

A file can lead to an entry directly or through an experiment. A file
listed for navigation alone creates no dependency.

## From a changed file

`files` lists every declared input once, by its path from the project root.
It covers model sources and their imports, definitions, recordings,
drivers, watched files, account files and the files behind saved and
current Check context. Each keeps its roles for each experiment and link.
A theory's own files are listed before it has an experiment. A missing
watched file still has a role. A file that is absent from this list can
still matter to the design.

**Where a file is named.** `declarations` gives each place that can be
edited, with the `file`, the `id` of the entry there and the `field`. In a
theory these are model `file`, `bindings[].file`, `trace`, `driver`,
`recorder.entry`, `watch` and the watches that come with an imported term.
In a `system.json` and in a component they are `files` and `intent`. Each
place appears once. A broken import leaves the local places visible. The
list does not search application code, model sources, sealed records or
prose.

**`impact`** uses the same index for one or more files and answers what an
edit could affect.

| Field | It lists |
| --- | --- |
| `affected` | Experiments, each with its `effect`. A changed source, driver, recording or implementation of a drive test calls for a rerun. A changed declaration or interpretation calls for review. If both apply, it is a rerun. |
| `affected[].checks` | Checks reached through that experiment |
| `assumptions` | Assumptions that follow one of the files, each with the event that would end it. Text puts them first. |
| `accounts` | Component entries to reconsider |
| `findings` | Findings that depend on an affected experiment, and findings that cite those. `via` names the steps between. |
| `links` | Checks reached directly, through an Intent record or a tied test |
| `declarations` | The places that name the files |
| `missing` | Files that were named and do not exist |
| `unused` | Files that no declaration names |
| `unresolved` | Experiments with a part of their declaration that leads nowhere, and the reason. Their other connections are in the lists above. The missing one may lead to the file. |

A Check can appear by both routes and is counted once for each. With
several files, experiments, findings and links are merged and keep the
role of each file under `files`.

These are possible consequences of an edit. `review` compares today's
files with the recorded ones.

## The project view

`forma/view.json` gives a team its own ways through the same theories. It
also marks the [root](project.md#tree) of the project. A view changes
nobody's evidence.

| Field | | Contents |
| --- | --- | --- |
| `format` | required | 1 |
| `title` | optional | The name of the project, on one line |
| `views` | optional | One or more named trees. The first opens by default. |
| `groupBy` | optional | How the other pages are grouped |

The file can hold up to 1 MiB. Unknown fields and rules are errors. Readers
never write to it. A damaged file still marks the boundary. `forma view`
reports the error, while the map and the Explorer show the default trees
with a warning. Warnings appear in `view.warnings` on the map and in
`warnings` on `areas`, `index` and `view`.

### Trees

A tree uses one of two rules.

- **`groups`** maps branch names to further groups or to lists of theories.
  A theory is named by its short label, `delivery` at the root and
  `editor/delivery` in an area. `./delivery` and the full addresses work
  too. A label that matches nothing is reported with its branch, and the
  empty branch is left out. Theories without a place appear under **Other
  theories**, a reserved name.
- **`by`** lists one or more of `area`, `topic`, `stage`, `participant` and
  `interaction`, each once. Each adds a level below the one before. An area
  follows the names of its enclosing folders, or **Project root**.

Without `views`, a project has **Topics**, **Areas** and **Models**. Once it
declares a system, **Participants** comes first and **Interactions** is
added. A participant route follows containment from the outside in. An
interaction groups theories by the effect. Combined, an interaction appears
only under its two ends. Two things with one display name can share a
branch and keep their IDs. A theory without a declaration appears under
**No participant yet** or **No interaction yet**.

A theory can sit in several branches. A parent lists it once, and its count
covers distinct theories. Child headings appear only when the children
share nothing. Named groups keep their order. Derived names are in UTF-8
order.

`view.branches` gives each branch its `name`, `path`, `parent` and full
`theories`. An empty parent marks a tree. A path joins names with `/` and
writes `~` as `~0` and `/` as `~1` inside a name.

**Topics and stages.** A theory can name its topic. An unnamed one takes the
topic of the theories it is connected to by imports and citations, directly
or through others, if they name exactly one. Otherwise it takes its most
detailed model stage. Under a `stage` rule a theory appears under every
stage it declares. A shared term or Check connects nothing here.

### Pages

`groupBy` controls the pages inside each branch.

| Page | Default | Other rule |
| --- | --- | --- |
| `checks` | `layer` | `record` |
| `subjects` | `kind` | `use` |
| `files` | `role` | `folder` |
| `review` | `kind` | `theory` |

Checks are grouped by Intent layer or by record. A linked claim that has
changed keeps the earlier words in `savedClaim`, and `unavailable` marks a
Check that is gone. Terms are grouped by type, or by use in several
theories, in one or in none. A file is listed once under its first role, in
the order of recorder, recording or driver, model source, definition,
component account, watched software, system context, Intent record, tied
test and cited finding. Its details keep all of them. Outstanding work and
gaps are grouped apart.

`view.pages` is built from the selected map on every reading. A page holds
groups with a `name` and `items`. An item has an `id`, a short `label`, a
`detail`, its theories and the words a search uses. Labels leave out the
`forma/` part of a path, and so does a command while the short form is
unambiguous. Addresses and saved evidence keep it.

### Selection

`forma view --tree` lists every path with its count. A bare `forma view`
offers the trees. `--under PATH` selects a branch. Text shows the next
branches and any theories at that level, and the entries at a leaf. Naming
a page, a group or a theory, or filtering, asks for entries at any level.
JSON always gives the page. On `theories`, `here` lists theories that
belong to a parent and to none of its children.

`forma view [PAGE]` shows the same groups as the Explorer, `theories` by
default. A branch keeps every item that relates to one of its theories.
Within it, `--group`, `--theory` and the words of `--filter` all have to
match. The case of letters matters for `--theory` alone, which takes a name
or an address as it is written. On `theories`, `--group` can name a child
branch even when its members also belong to a sibling.

A filter on `theories` searches branch names and the names, paths and
meanings of models as well as the theory's own words. A model that matched
appears in `matchedModels` with its ID, role and path. `files` matches
paths, roles and the models declared at a path. A shared item stays and
keeps its other connections. Notices about unreadable theories stay outside
a filtered list. Filtering never changes a strict review.
