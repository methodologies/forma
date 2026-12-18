# Reading across theories

The [model](SPEC.md#the-relationships) distinguishes a relationship
between models from an observation of software. The map is a
read-only view of those relationships in one [project](project.md#tree).
It requires no index, running server, engine or Intent installation.

## Project

`forma map [THEORY]` selects all visible theories or one theory. With
`--area`, include just the selected area. An imported reference retains
its full project path even when its owner is outside this selection.
The project map lists unreadable
theories in `issues`. A single-theory map refuses an unreadable
selection. It cannot report other theories’ problems or the use
they make of this theory's terms. For a limited map or an area-limited
impact report, include the filter and a notice in `selection`.
A missing experiment, an absent
relationship or an unreadable part of the project supplies no evidence.

Return `theories`, `issues`, `files`, `unresolved`, `subjects`,
`checks`, `system` and `view`. Subjects and Checks group occurrences by typed subject ID and by the pair of Intent root
and full Check ID respectively. A subject's meaning belongs to its own
theory. A Check can gather evidence from several theories. Keep each
reason and limitation with the link it qualifies. Never add the
outcomes together or transfer a proof across a shared name.

When a model brings a subject with it, show the importing experiments
under the meaning at its origin. Distinguish these `consumers` from
the local `experiments`, even when both theories use the same ID.
The index covers the selected theories and their resolved uses.
Retain a subject’s optional `refersTo` with that local meaning.

## A focused reading

The terminal map names the connections in a theory. It follows the
Checks into models, analysis, refinement and conformance, then traces
findings to the run behind each result. For complete definitions,
reasons and limits use `map --json` or `read THEORY`.

The text reading of a theory starts with its situation and conclusions.
Keep each condition with the experiments it qualifies. An identical
condition can appear once under a list of applicable experiments.
Preserve every experiment's original conditions in structured output.
Name the Check owner alongside every link. A handoff includes the
experiments through which each Check applies to the theory.
Include `records` for each link in `checks` and in either handoff.
Each entry has the relied-on ID, its project-relative `linkedFile`
from the saved context when available and `file` only when the live
context resolves. A Check handoff identifies its current owner and
test ties. A tie declares a test. It supplies no execution result.

A theory handoff includes each deliberately retained [contrast](evidence.md#retention).
Keep these separate from selected answers and from citations. Give the
run name, digest, reason and the IDs of the experiments in that run.
On a Check handoff, include a contrast under a link only where at least
one saved experiment ID occurs on that link. List just those IDs.
A shared ID alone gives no assurance that the earlier model or meaning
still applies. A contrast never extends the link’s scope.

`read THEORY --model ID` starts with one declared model. Its
interactions and participants come from the effective `about`. The
experiments starting from that model include the native target,
the role of each prediction and the observed program, when declared.
Keep an import separate from a refinement. Follow direct imports and
importers and show comparisons in both directions, matching the
qualified model reference. Each incoming comparison belongs to its
own theory. Compare constants and actions at the boundary before
joining results. A shared model does not mean a test exercised all of
its interactions.

This reading checks the whole project for other users. Show their
issues, or the narrower scope when `--area` selects only one part.
Include the Checks and findings that refer to the selected experiments.
Keep the meanings they use in `subjects`, including terms from
imported models. Preserve each meaning's owning theory.
A finding can cite a different run. Follow it to read the original.
The [Library](../library/README.md) provides the same projection of a
project map with `readModel(map, theoryKey, modelID)`.

`read THEORY --finding ID` starts from the saved conclusion. Give the
reason, reopening condition and references to other findings. For
each pin, take the statement, scope, limits, expectation and outcome
from that exact answer. Label the prediction separately from the
conclusion. A finding can cite a disagreement the author expected.
A missing or changed citation stays unavailable. The terminal points
to each result by name, even if its experiment has since changed.

`read THEORY EXPERIMENT` follows one experiment. Keep the current
declaration, controls, review and Check links separate from the
selected result. Report the scope, limits, assumptions and meanings as
run. When the current interpretation differs, identify changed wording
and conditions separately, even after a confirmation. For observations,
distinguish a declared recorder from the recorded file and the program
that a drive test ran. A watched file's hash identifies its contents.
It cannot establish that a particular binary was built from that source.

Use [the shared selection rule](evidence.md#selection).
List parallel choices and leave the result open until the reader
chooses one. Add `--run NAME` to follow a particular history.
An older run can still name an experiment that has left the theory.
Only show incoming citations to the selected result at its exact digest.
A link concerns the experiment and can exist before any result.

The selected result's `status` gives its place in the reading.
Use `selected` for the answer chosen on today's execution inputs,
`previous` for the previous result without a match, `parallel` for a
choice among competing results and `historical` for an earlier answer
outside that selection. For a [contrast](evidence.md#retention) include
the reason in `result.keep`, regardless of status. Distinguish the
outcome from the expectation.
For instance Spock can report disagreement with the model, and Forma
can report that the experiment correctly predicted that disagreement.

A reader opening an earlier answer can be looking at two designs.
Name the run selected today separately when it differs from the
requested result. When the experiment still resolves, compare that
specific result with the current inputs. Use `result.changes` for
the differences and `result.sourceChanges` for the first differing
line of each corresponding model whose source changed. When a
corresponding model’s `meaning` changed, also include
`result.descriptionChanges`. Each entry names the current `ref`
and the full `before` and `after` descriptions. A change to the
description alone leaves `sourceChanges` empty. In the reading of
a whole theory the experiment's `descriptionChanges` uses the result
in `run`, or `previous` when there is no matching result. Omit it
when the inputs cannot be read or the descriptions agree. A named
historical answer can therefore have a different comparison.
Match a local model by ID and an import by qualified address. An added or removed
model has no pair of lines to show. Omit the comparison for a missing
or blocked declaration. Never read from an old file path to reconstruct
the earlier text.

`result.histories` gives the index, label and step count for each
history. Select a history with `--path N`. By default use the first
history, preferring the original failing episode in a driven test.
Mark later reduction attempts. A Spock report can describe a shorter
failure. If `original_steps` and `shrunk_steps` give a reduction, these
are action counts. Its line numbers refer to the shorter history, with
reset at line one. Label the report separately from the selected episode.
Length alone cannot identify the attempt that failed.

In `result.path`, keep the index, label
and structured steps. For a recording, use only observed values.
Keep a model loop's closing action and destination separately. Show
the terms as recorded, including the meanings of state fields.
Show short histories in full and mark any omitted steps in text.
`--step N` selects one position and shows the preceding step where
available. Count both paths and steps from one. Include the initial
state or reset. Reject an unavailable position or ambiguous run.

`compare` uses the same paths. If one drive test failed and the other
did not, start with the original failure. With neither path specified,
choose the other episode whose requests begin with the entire failing
sequence, including the reset and at least one step. Require a unique
match. Otherwise leave the defaults alone. Report `requests.aligned`
as `left` or `right` when this selects a different path. An explicit
path on either side suppresses this choice.

For two drive tests, report the
common request prefix including reset and the lengths of both
request sequences. If the requests diverge, identify alternatives
that begin with the other path's entire request sequence of at
least two requests. Keep both selections unchanged. The ordinary
first difference concerns the recorded actions, arguments and
states. Report a changed loop separately.

Set `comparable` to true only when both selected answers have paths.
Then `firstDifference` gives the first differing step, including the
end of a shorter history, or `null` when the steps agree. When either side
lacks a path, return `comparable: false` and `firstDifference: null`.
Make the missing history explicit in text.

Use `--json` to read the selected answer in full. The digest in
this reading identifies the entire saved run. Omit the experiment
with `--run NAME` to recover the sealed record itself.

## The system

A [system](system.md) groups participants and their interactions by ID.
Each entry names its declaring file, application files, resolved Intent
references and the theories that refer to it. A project's system can
include participants without theories. A theory selection includes the
parts that theory describes. An area also includes the declarations made
there, with their endpoints and parents. Report structural issues for
the whole project on an area reading since declarations are shared.

`forma system ID` follows containment and endpoint references. List
nearby participants and the direct interactions at the selected ID.
Give each related theory its own route. A model in scope leads to its
own reading. A directly observed program leads to an experiment.
Distinguish a recording and a
drive test of a named program from work about an adjacent interaction.
For an answered experiment, give the outcome and name of the run.
A divergence can be current and expected. A parent component names
the program actually observed. An unanswered or stale experiment
remains visible with its state.
A reference to the program supplies no evidence of execution.

## Component readings

A component can have a [behavioural account](accounts.md) before it
has a theory. Include visible accounts in `system.accounts`. Group
each behaviour’s and claim’s current uses in `treatments` by theory.
A theory can declare an interest without naming an experiment. List
only the experiments that address the entry. An experiment addressing
a claim also addresses each of its behaviours.

A claim leads to the findings that explicitly support or challenge it.
Keep the cited answers separate from each experiment’s current reading.
A behaviour can also lead straight to a finding through an experiment.
Use the positions on its claims to avoid repeating the same finding.
On each participant or interaction, `participatesIn` lists related
behaviours by `component`, `id` and `title`. Include the participants
named on the behaviour, each named interaction and both endpoints.
List each behaviour once, excluding the component’s own behaviours.
Omit empty lists. A parent component has no such role solely by
containment. These routes give no authority over the owner’s claims.

Direct and indirect file references can both lead to an account. A file
listed for navigation alone creates no execution dependency.

## The project view

`forma/view.json` declares the [root](project.md#tree). Its required
`format` is 1. An optional single-line `title` names the project.
The file can occupy up to 1 MiB. Unknown fields and unknown rules
are errors. A reader never writes calculated memberships to the file.

A malformed declaration still marks a boundary. The explicit `view`
command reports the error. The map and Explorer use the default rules
and show a warning. Keep the evidence, its review and all the usual
path checks intact. Return any warnings in `view.warnings` on the map
and `warnings` on `areas`, `index` and a successful `view`.

`views` names one or more trees. The first tree opens by default.
Use a single-line name for each tree and branch. Each tree uses one
of the following rules.

- `groups` maps branch names to further groups or nonempty lists of
  theory labels. Use `delivery` for the root theory and
  `editor/delivery` for its neighbour. Also accept `./delivery` and
  the full addresses `forma/delivery` and `editor/forma/delivery`.
  These are exact addresses inside this project. Report a missing
  label with its branch, even if the branch becomes empty. Check labels
  before limiting the reading to an area or a theory. Omit empty branches
  from the reading. Collect unassigned theories
  under the reserved top-level name **Other theories**.
- `by` lists one or more of `area`, `topic`, `stage`, `participant` and
  `interaction`, each at most
  once. Each rule adds levels below the previous rule. For an area,
  follow the enclosing folder names in order, or use **Project root**
  at the boundary. Topics and stages follow the rules below.

Without `views` use **Topics**, **Areas** and **Models** with one rule
apiece. When the project declares a system, start with **Participants**
and include **Interactions** too. A participant route follows containment
from the outermost component. An interaction groups theories by the
declared effect. When combining the two rules, place each exchange only
at its endpoints. Equal display labels can share a branch. Their IDs
stay distinct. A theory without a matching declaration remains visible
under **No participant yet** or **No interaction yet**.

A theory may occur in several branches. A parent collects distinct
theories below it. Show a theory once in a parent's list. Use child
headings only when the children partition the list. Otherwise use a
single parent heading and show the counts for each route separately.
The count on a branch always includes its shared members. Keep the
declared order for named groups and sort derived group names by UTF-8.
The map returns `view.branches` with each branch's `name`, `path`,
`parent` and full `theories` addresses. The empty parent marks a tree.
Paths start at the tree and join names with `/`. Within a name, write
`~` as `~0` and `/` as `~1`.

The optional `groupBy` object controls the other pages within each
branch. Omit a field to use its default.

| Page | Default | Other rules |
| --- | --- | --- |
| `checks` | `layer` | `record` |
| `subjects` | `kind` | `use` |
| `files` | `role` | `folder` |
| `review` | `kind` | `theory` |

A theory can name its own topic. For unnamed theories follow declared
model imports and resolved finding citations in both directions within
the reading. Use a topic shared by the connected set only if exactly
one distinct topic was named. Otherwise use the most detailed model
stage declared locally, from specification through design to
implementation. In a view with a `stage` rule, place the theory under
**every** stage it declares, including intermediate designs. A theory
with no model has its own group. A shared subject or Check alone
supplies no connection for this purpose.
Group membership has no effect on an experiment, link or finding.

Group Checks by Intent layer or owning record. Show the current
claim, retain `savedClaim` when it differs and mark saved text
`unavailable` when there is no current Check. Group subjects by type
or by use in several theories, a single theory or none. A file can
serve several purposes. List it once, preferring a recorder, recording
or driver, then model source, definition, watched software, system
context, Intent record, tied test or cited finding. Keep all roles in the file's
details. Group outstanding work separately from gaps.

Build `view.pages` again from the selected map on each reading. Each
page contains nonempty groups with a `name` and `items`. An item gives
its `id`, a short `label`, a `detail`, the related theory addresses
and search terms. Labels omit the `forma/` segment. Addresses, paths
used in commands, saved evidence and file details retain it. Review
references index the work and gap lists of this reading only.

`forma view --tree` lists paths and counts of distinct theories.
`--under PATH` selects one branch. In text, a bare `forma view`
offers the views. With one view or a selected path, show the next
branches and any theories directly at this level. At a leaf list
the entries. Naming a page such as `view theories`, selecting a
group or theory, or filtering asks for entries at any level.
In JSON always give the selected page. On the theories page `here`
lists the IDs of displayed theories outside any child branch when
a parent has both kinds of membership.

`forma view [PAGE]` reads the same
groups as Explorer. The default page is `theories`. A branch keeps
any item related to one of its theories. Within that selection
intersect a named group, a theory and all words of
the text filter, ignoring case in text. On the theories page, `--group`
can select an immediate child even when its members also belong to a
sibling. Filter theories by branch names and the names, paths and
meanings of their models as well as their own text. For a text filter on
theories, show any individual matching models in `matchedModels` with
their ID, role and full path. Match file entries by path, role and the
models declared at that path. A theory filter includes shared items.
An entry retains its other connections. The CLI omits the search terms
from structured output. Filtering never changes strict
review. Retain unreadable-theory notices outside a filtered list.

## Gaps in the argument

`forma gaps [THEORY]` lists limits of the declared connections.
Each entry identifies its theory, kind, subject and explanation.
The same `gaps` appear in each theory's map, reading and handoff.

- A design has no local refinement to a simpler specification.
- An implementation model has no local trace or drive experiment.
- An implementation model shares an explicit participant or interaction
  with a design or specification in this theory, with no refinement
  from the implementation to any simpler model.
- A refinement ends in a source with further refinements. Check the
  [intermediate targets](#one-argument) before combining the results.
- A Check link has no experiment with a matching execution.

On a complete project reading with no issues, `gaps` also names
participants and interactions that no theory mentions, in `outside`.
Those entries are separate from gaps within theories. Omit this list
when it is empty or when the selection could hide a consumer.

These are prompts to exercise judgement. An unanswered Check may be
the starting point of a new theory. A design can be useful on its own.
A gap by itself adds no work to `review`. An empty list supplies no
evidence for undeclared relationships or the completeness of a model.
Unreadable theories remain visible as issues.

## From a changed file

`files` gives each declared input one project-relative path. Include
the model sources and their imports, definitions, observations, drivers,
watched files and the files identified by saved or current Check
context. Keep the roles of each file for each experiment and each
direct Check link. A theory's own definition, populated vocabulary,
model files and watched paths are visible before its first experiment.
A declaration alone contributes its owner to file navigation and no
experiment, finding or review work. A missing watched file still has a role. List
unresolved declarations in `unresolved`. The rest of the map stays
available. A file absent from this list can still matter to the design.

Each file's `declarations` lists the editable locations that name it
in local declarations and resolved imports. A broken import leaves
the local declarations visible. Give the project-relative `file`, the
model, experiment or subject `id` and the `field`. Include model
`file`, applicable `bindings[].file`, `trace`, `driver`,
`recorder.entry` and `watch`, including watches inherited from
another theory. List a location once however many experiments use
it. A location points to a field to inspect. Its contents may name
several files. This index does not search application code, native
source text, sealed records or prose for references.

`impact` uses that same index for one or more files. Return the
matching locations in `declarations`, with the selected input's
`path` on each one. For an experiment that uses a source,
driver, observation or drive test implementation, a change calls for a
rerun. Changes to a declaration or the interpretation of a recording
call for review. If both apply, show the rerun. Show dependent findings
and Checks separately from links that use the file directly.
`affected[].checks` names the Checks reached through each experiment.
`links` lists connections through Intent records and tied tests. A Check
can appear by both routes. For the summary count each link once per
route, using the theory, collection root and Check ID.
For cited findings, include their record paths. Follow citations from
each affected finding to other selected findings that use its
conclusion. List each affected finding once per file with its direct
`experiments` and the intermediate references under `via`. In
`impact`, aggregate experiments, findings and direct links across
the selected files. Retain each file's role under the corresponding
item's `files`. A rerun takes precedence over review for the same
experiment. `unused` lists paths absent from the index. These are
consequences of a possible edit. The review state compares the
actual inputs with the recorded ones.

## One argument

Each theory retains its key, title, context, findings, Intent links,
models and experiments. The map distinguishes these readings.

- **Discoveries** lead from conclusions to the experiment IDs and
  specific runs the author used, with a reason to reconsider.
  `available` on each citation tells whether the saved run, digest,
  experiment and outcome match. A citation can remain available when
  an edit reopens the finding.
- **Formalisation** leads from a Check to relevant experiments with the
  reason, limit and review state of that connection. A draft belongs
  to its finding. Only Intent can supply a commitment.
- **Models** give the declaration's path, ID, purpose and role. A
  native target identifies a variant in that source. An import
  establishes availability alone.
- **Analysis** names the model and target, the experiment, outcome
  and scope. A witness or fault names its intended experiment when the
  author declared that relationship.
- **Refinements** go from the selected model and target to a specific
  imported model and specification through the named mapping. Show
  what the mapping preserves and hides. Retain failed and alternative
  mappings separately. A completed check stays with that mapping.
  If the imported model is the starting point of further refinements,
  show their experiment IDs and native targets under `boundary`.
  This is a reading aid. No number of successful comparisons certifies
  that the intermediate specification and model have the same behaviour.
- **Conformance** pairs a model and target with a trace or driver,
  observed fields and declared software paths. A test of a different
  target needs an argument about the relation between targets.
  Agreement of observations does not establish the relation.

The project view groups by theory first. When opening an experiment from
another view, retain the full theory key, experiment and run. Expose
the distinction between an earlier answer and a current interpretation,
including any changed premise. Reconstruct the map from current
definitions and recorded evidence on each new reading. See
[review](evidence.md#review) and [the reader](reader.md).
