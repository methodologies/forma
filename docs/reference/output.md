# Structured output

`--json` prints one JSON object. Fields under **Sometimes** appear when they
have something to say, so test for them before you read them. A refusal
prints an object with `error` and exits with 1.

`issues` holds what could not be read, and `closed` the folders that
nobody could open. Look at both before you rely on an empty list anywhere
else. `closed` can come with every request that looks through the whole
project. `explore` keeps it in its `map`.

`selection` comes with a request that follows connections and was narrowed
to an area or a theory. Its `notice` says what that leaves out.

[The project](#the-project) · [Components](#components) ·
[Evidence](#evidence) · [Open work](#open-work) ·
[Execution](#execution) · [Records](#records) · [Shared parts](#shared-parts)

## The project

| Request | Always | Sometimes |
| --- | --- | --- |
| `areas` | `root`, `areas` | `warnings` |
| `system` | `participants`, `interactions`, `issues` | `title`, `selection` |
| `system ID` | `focus`, `theories`, `participants`, `interactions`, `issues` | `title`, `account`, `selection` |
| `view PAGE` | `page`, `under`, `branches`, `groupBy`, `groups`, `issues` | `title`, `here`, `tree`, `warnings`, `selection` |
| `map` | `theories`, `system`, `issues`, `files`, `unresolved`, `subjects`, `checks`, `view` | `selection`, `unexamined`, `circular`, `incomplete` |
| `subject TYPE:ID` | `subject`, `meanings`, `issues`, `unresolved` | `selection`, `components` |
| `index` | `file`, `format`, `state`, `counts`, `issues`, `unresolved` | |
| `explore` | `format`, `build`, `generation`, `map`, `theories`, `issues` | |

`state` of the index is `refreshed`, `reused` or `memory`. `file` is `null`
in memory. `title` is missing while `forma/view.json` has none. `account`
counts the entries of the component. `tree` is true for `view --tree`. Each
entry in `groups` has a `name` and `items`. An item on the theories page can
have `matchedModels`. A model in `map` can have `assumptions` and
`incomplete`, as an [experiment](#shared-parts) can.

## Components

| Request | Always | Sometimes |
| --- | --- | --- |
| `component ID` | `component`, `source`, `components`, `behaviours`, `properties`, `assumptions`, `intent`, `structure`, `issues` | `responsibility` |
| `behaviours ID` | `component`, `behaviours`, `issues` | `participatesIn` |
| `properties ID` | `component`, `properties`, `issues` | `theories` |
| `assumptions ID` | `component`, `assumptions`, `issues` | `expectedBy`, `theories` |
| `properties` | `components`, `issues` | `theories` |
| `behaviour COMPONENT/ID` | `component`, `behaviour`, `subjects`, `participants`, `interactions`, `properties`, `evidence`, `issues` | |
| `property COMPONENT/ID` | `component`, `property`, `subjects`, `behaviours`, `assumes`, `assumedBy`, `assumedIn`, `evidence`, `issues` | |
| `assumption COMPONENT/ID` | `component`, `assumption`, `subjects`, `participants`, `interactions`, `supportedBy`, `assumedBy`, `assumedIn`, `evidence`, `issues` | |
| `context ID` | `component`, `name`, `source`, `references` | `saved` |

Each of these except `context` can add `selection`. The lists `behaviours`
and `assumptions` without a component have the same form as `properties`. An
entry of `theories` names a `theory` and what it states for itself, each
with `id`, `statement`, `experiments` and, for an assumption, `failsWhen`.
Each entry of `evidence` belongs to one theory and holds its `experiments`,
`models` and `findings`. An experiment there can have `checked`, the exact
properties with their text and `brokenBy`.

## Evidence

| Request | Always | Sometimes |
| --- | --- | --- |
| `read` | `theories`, `issues` | |
| `read THEORY` | `key`, `name`, `area`, `format`, `title`, `models`, `subjects`, `transitions`, `experiments`, `findings`, `links`, `runs`, `contrasts`, `gaps`, `review` | `context`, `topic`, `about`, `examines`, `account` |
| `read THEORY EXPERIMENT` | `theory`, `title`, `experiment`, `current`, `choices`, `result`, `citations`, `links`, `controls`, `gaps`, `review` | |
| `read THEORY --model ID` | `theory`, `title`, `model`, `participants`, `interactions`, `assumptions`, `subjects`, `importedBy`, `incoming`, `experiments`, `findings`, `links`, `gaps`, `review`, `issues` | `incomplete`, `selection` |
| `read THEORY --finding ID` | `theory`, `title`, `finding`, `evidence` | |
| `compare` | `left`, `right`, `changes`, `comparable`, `firstDifference` | `requests`, `loopChanged` |
| `runs THEORY` | `theory`, `retained` | `unmatched` |
| `prune THEORY` | `theory`, `retained`, `removable`, `plan` | `release`, `unmatched`, `applied` |
| `handoff THEORY` | `theory`, `title`, `transitions`, `gaps`, `experiments`, `findings`, `contrasts`, `assumptions`, `checks`, `review`, `next` | `about`, `account` |
| `handoff CHECK` | `check`, `root`, `context`, `links`, `otherLinks`, `next`, `issues` | `accounts`, `problem` |
| `checks` | `root`, `checks`, `otherLinks`, `issues` | |

**Where to look first in a result.** `result.answer.outcome` says what
happened, `result.answer.asExpected` whether the author expected it and
`result.status` [how it was chosen](../../spec/map.md#an-experiment).
`result.checked` holds the exact properties, each with `undecided` when the
result leaves it open, and `result.answer.restrictions` what cut the search
short. `result.refutes` or `result.reaches` names what the answer found, and
so does an entry of `controls`, with `steps`. A `result.problem` says that
nothing can rest on this answer. `current.expectedBefore` and
`current.disagreements` list runs that say something else, and
`current.moved` has the `run` of an expected failure in another place, with
`was` and `now`.

A conclusion gives the same for each cited answer, in
`evidence[].checked`, `evidence[].restrictions`, `evidence[].assumptions`,
`evidence[].problem` and `evidence[].gaps`.

**Where to look in an observation.** `result.path.steps` holds what was
observed, each step with a `label`, optional `args` and `values`.
`result.answer.native.behavior` holds the path of the model. A step there
whose `line` is `null` was recorded by nobody.
`result.answer.missing` lists required fields that were absent, and
`result.answer.native.coverage.missing_fields` lists fields only the model
supplied.

An entry of `removable` has `id`, `digest`, `at`, `results` and can have
`keep`, `noteDigest`, `released` and `reviews`. `released` lists the notes
that would go with the run. A review there has `id`, `digest` and `because`,
and can have `experimentRemoved` or `previousStatement`.

## Open work

| Request | Always | Sometimes |
| --- | --- | --- |
| `review` | `theories`, `work` | `shared` |
| `gaps` | `theories`, `gaps`, `issues` | `selection`, `outside`, `unexamined`, `circular`, `incomplete` |
| `impact FILE` | `files`, `path`, `missing`, `issues`, `affected`, `findings`, `links`, `declarations`, `unused`, `unresolved` | `selection`, `assumptions`, `accounts` |
| `impact` | `files`, `change`, `issues`, `affected`, `findings`, `links`, `declarations`, `unused`, `unresolved` | `selection`, `assumptions`, `accounts` |

An entry of `work` has `theory`, `kind`, `id`, `state`, `reasons` and
`action`, and can have `command` and `root`. `kind` is `theory`, `model`,
`experiment`, `finding`, `link`, `review` or `system`. An experiment, a link
or a finding can also have `wordChanges`, both versions of [each changed
sentence](../../spec/map.md#an-experiment). An entry there without `before`
and `after` is a field that holds no sentence. An experiment can have
`settled`, what [an earlier review](../../spec/evidence.md#review)
covered. An entry of `shared` has
`theory`, `experiments`, `reasons` and can have `recorders`.

A gap has `theory`, `kind`, `id` and `message`. A Check adds `root` and
`link`. An assumption that comes with an imported model adds `owner`, the
theory that states it, and `theories` when several rely on it. An entry of
`unexamined` has `kind`, `ref` and `title`, and `failsWhen` for an
assumption. `incomplete` is true when `unexamined`, `circular` and `outside`
are left out, because the request names a theory or an area or because
something could not be read.

`path` appears for one named file. `missing` appears when files were named.

## Execution

| Request | Always | Sometimes |
| --- | --- | --- |
| `trial THEORY` | `theory`, `trial`, `build`, `answers` | `unread` |
| `run THEORY` | `format`, `theory`, `kind`, `id`, `at`, `build`, `answers`, `after`, `digest` | `keep` |
| `observe THEORY EXPERIMENT` | `theory`, `recordings` | `firstDifference` |
| `replay THEORY EXPERIMENT` | `theory`, `experiment`, `run`, `selectedBy`, `recordedOutcome`, `disagreed`, `observes`, `launch`, `driver`, `inputChanges`, `requests`, `episodes`, `identical`, `changes` | `episode` |
| `generate THEORY EXPERIMENT` | `origin`, `seed`, `target`, `ndjson`, `actions` | |

An answer has `id`, `basis`, `input`, `version`, `native`, `outcome`,
`detail`, `expected` and `asExpected`. A search, a proof and a refinement
add `properties`, `restrictions`, `fairness` and `constants`, and `steps`
for the history that was found. An observation adds `missing`. A test adds
`config` and `episodes`, and `failureEpisode` after a failure. A control
adds `required`. In a trial, `saved` lists each saved run of the same inputs
with `run` and `same`, `changedSince` names a `run` and the watched `files`
that have changed after it, and `unread` says why the saved runs could not
be compared. `run` prints the record alone, so try the experiments first
when a program has to read that comparison.

An entry of `recordings` has `id`, `recorder`, `path`, `steps`, `missing`,
`saved` and `ndjson`, and can have `difference` or `problem`.

## Records

`run`, `find`, `keep` and `link` print the record they saved, and so does
`confirm` for one item. A record has the [common
fields](../../spec/evidence.md#record-bytes) and its own.

| Request | Its own fields |
| --- | --- |
| `find` | `conclusion`, `because`, `reopen`, `pins`, and `from`, `supports` or `challenges` |
| `keep` | `runDigest`, `because` |
| `link` | `root`, `check`, `claim`, `because`, `limits`, `relies`, `pins`, `context` |
| `confirm … experiment` | `because`, `run`, `runDigest`, `interpretation`, `basis`, `changes`, `statement`, `scope`, `limits`, and `by`, `compared` or `assumptions` |
| `confirm … finding`, `confirm … link` | The record with a `confirmation` |

`confirm` for several experiments prints `theory` and `reviews`. `unlink`
prints `theory`, `removed` and `root`. `propose` prints `draft`, `theory`,
`finding`, `layer`, `state`, `histories` and `markdown`. An entry of
`histories` has the words of one cited answer and its `steps`. `init` prints
`root`, `theory`, `files`, and `view`, `sharedArea` or `sameName`. `root`
prints `root` and `view`.

`guide` prints `topics` and `shelves`, the same topics in groups, each with
`about`. `guide TOPIC` prints `topic`, `topics` and the page as Markdown in
`text`. `guide flows` adds `flows`, and with a flow its name as `flow`.

## Shared parts

| Part | Fields |
| --- | --- |
| `firstDifference` | `step`, `left`, `right` and the differing `fields`, or `null` |
| `requests` | `shared`, `left` and `right` as counts, and `aligned` when a history was chosen to match |
| `pins` | `id`, `run`, `digest`, `outcome`, `available` |
| `assumptions` | `name`, `statement` and `failsWhen`. One that a theory states adds its `theory`, and `refersTo` if it stands for an entry of a component. Without a `statement`, nobody can read its words. |
| `examined` | `ref`, `kind` and `title`. The address stands alone for an entry that cannot be read. |
| `incomplete`, on an experiment or a model | True when its declaration [needs a repair](../../spec/evidence.md#states-of-an-experiment) and may name more than these lists show |
| A theory item in a list | The full address in `id` and the short label in `label` |
