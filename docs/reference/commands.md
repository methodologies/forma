# Forma commands

Use `forma help` for the installed interface. Upper-case words stand for
values. Quote prose and paths containing spaces. Use comma-separated
IDs for `--on`, `--from` and `--relies`.

```text
forma [--project DIR] [--area PATH] [--json] COMMAND …
```

[The project boundary](project-tree.md) determines the full names and
paths. `--area` selects one visible `forma/` folder inside it. `--json`
returns structured output. The Explorer graph always uses JSON. An
Intent invocation passes its own options through to Intent.

## Create and read

```text
forma root [TITLE]
forma init NAME [TITLE] [--example] [--topic TEXT] [--about ID[,ID]]
forma areas
forma system [ID]
forma component COMPONENT
forma behaviours COMPONENT
forma behaviour COMPONENT/ID [--details]
forma claims COMPONENT
forma claim COMPONENT/ID [--details]
forma context COMPONENT [--save]
forma view [theories|checks|subjects|files|review] [--tree] [--under PATH] [--theory THEORY] [--group NAME] [--filter TEXT]
forma index [--rebuild]
forma map [THEORY]
forma gaps [THEORY]
forma read [THEORY [EXPERIMENT [--path N] [--step N]] [--run NAME]]
forma read THEORY --model ID
forma read THEORY --finding ID
forma review [THEORY] [--strict]
forma subject TYPE:ID
forma impact [FILE… | --base REV]
```

- `root` starts an independent project in the current directory or
  `--project DIR`. It refuses to overwrite `forma/view.json`. To add an
  area to a project use `init` inside it. If the project has no view,
  `init` adds the default one at the resolved project boundary.
- `init` creates a title and optionally the [starter](../../base/README.md).
  In a subdirectory, `init` creates the local area. Inside an existing
  area it creates a sibling theory. Read the project root and the
  shared area in the reply. When another area has the same theory name,
  qualify the name. For example, `./delivery` selects the root theory
  and `worker/delivery` selects the one in `worker/forma/`. An explicit
  `--project` defaults to the project root. Use `--area` for a specific
  destination. A project with component accounts or a `theories/` folder
  [groups new theories](../../spec/project.md#tree) in `theories/`.
  `init` refuses to replace an existing destination.
- `system` shows [participants and interactions](../../spec/system.md)
  across the selected areas. Follow one ID to its neighbours and the
  models that describe it. `init --about ID[,ID]` gives a theory
  its participants or interactions. Use `read THEORY --model ID`
  to distinguish a proposal from the program a test actually drove.
- `component` shows the component’s responsibility and the behaviours
  a reader can follow. `behaviours` and `claims` each list one kind
  of entry. `component` and `behaviours` also show **Related behaviours**
  owned elsewhere. Follow the owner shown on the entry.
  Use the singular commands for a [specific response or claim](../../spec/accounts.md#following-evidence).
  `--details` adds the relevant experiments, bindings and limits.
  `--json` always returns the complete reading.
- `context` compares current and saved Intent wording. After reviewing
  all references on this component, `--save` writes `intent.json` in
  its folder. Select the area holding the account. A blocked issue
  in that folder prevents saving, including a missing file or an
  unavailable reference. See `forma review`. Saving leaves the Intent
  collection and each Check link unchanged.
- `view --tree` lists [paths through the project](../../base/navigation.md)
  and counts distinct theories. Add `--under PATH` to inspect a subtree.
  Without a page, follow one level at a time. Use `view theories`
  to list the whole selection. Follow a path on any page, for
  example `forma view files --under Domains/Delivery --group Models`.
  `--theory` selects related items and `--filter` matches all words
  regardless of case. A matching model appears with its role and file
  under the theory. On **Files** the model's meaning can lead to the
  source even when the word is absent from the path. Use `--tree`
  separately from page filters.
  `init --topic TEXT` supplies a topic for automatic grouping.
  A warning names any branch with a missing theory. If the view file
  is invalid, `view` reports the error. Use `map` or Explorer to
  browse the default views while you repair it.
- `index` inspects the [local SQLite index](project-tree.md#local-index).
  It checks current inputs and refreshes changed relationships before
  reporting counts. `--rebuild` bypasses reuse. `index` covers the whole
  project and refuses `--area`. The commands `system`, `component`,
  `behaviour`, `behaviours`, `claim`, `claims`, `view`, `subject`,
  `impact`, the full `map`, `explore --json` and both Explorer commands can refresh
  this ignored file. Use `FORMA_INDEX=off` for an in-memory read.
- `map` follows [the argument](../../spec/map.md) from Intent to the
  models, experiments, observations and conclusions. It omits run bodies.
  Use `map --json` for the subject and Check groups. A single-theory
  map omits consumers and issues elsewhere.
- `gaps` lists [open connections](../../spec/map.md#gaps-in-the-argument)
  in the selection. Use it to judge the reach of the evidence even
  when there is no work in `review`. On a complete project reading,
  `outside` identifies participants and interactions without theories.
- `areas` lists project-relative names. `read` summarises the selection.
  Use `read THEORY` for its current interpretation. Follow a single
  experiment to its result, controls and citations. A current answer
  can refute the statement under test. Under each linked Intent Check,
  read `experiments` to see which results its reason covers together.
  Add `--run NAME`
  to read that exact record, including historical sources and results.
  Use `--finding ID` to examine the answers a conclusion cites, even
  when the current reading selects another run. The command beside
  **Inspect the disagreement** opens the result that reopened the finding.
  **Earlier judgement** gives the reason for a prior interpretation
  preserved at confirmation. Use `--model ID` to follow the model
  through imports, mappings, tests and findings.
  A single experiment opens at the first path, or at the original
  failing episode for a drive test. Choose another with `--path N`.
  Use `--step N` for a step and its predecessor. Count each from one.
  The initial state, reset or first observation counts as step one.
  Use the selected answer's vocabulary to interpret recorded fields.
  When Spock reduces a failure, its report counts lines in the shorter
  history, including the reset. The original episode keeps all its steps.
  A reduction attempt can pass. Choosing a different path changes the
  displayed replies and leaves the failure report for the seed intact.
  For stale experiments, `sourceChanges` in the current reading gives
  the first differing line per changed model relative to `previous`.
  A focused read with `--run NAME` compares that particular result
  with today’s declaration. Look for `result.changes` and
  `result.sourceChanges` when the current inputs resolve. A changed
  line needs the same model ID in both versions, including the theory
  address for imports. The excerpts mark clipping with an ellipsis.
  When the description of a corresponding model has changed, the
  same answer includes `result.descriptionChanges`. Each entry
  contains `ref`, `before` and `after`. The model’s source can be
  unchanged even when its description needs review.
  On the experiment itself, `descriptionChanges` compares today's
  descriptions with `run` or, if absent, `previous`. A named
  `result` can refer to a different run.
- `review` lists outstanding work. `--strict` returns 1 for pending
  work or no selected theories. When the work list is empty and gaps
  remain, the text output gives their count and a `gaps` command for
  the same selection. Gaps alone leave the exit status unchanged.
  See [review states](../how-to/review.md).
- `subject` compares local meanings of a typed ID. It lists the local
  experiments separately from `consumers` in other selected theories
  that import that meaning through a model.
- `impact` follows one or more paths, including a missing file.
  Paths may be absolute or relative to the working directory, or
  to DIR with `--project DIR`. They must stay in the project.
  For example, use `forma --project portal impact policy.md` for
  `portal/policy.md`. The reply lists explicit paths with no regular
  file in `missing`. A deleted file may still have dependants.
  Omit the paths to inspect the Git change since HEAD. Use
  `--base REV` for a different commit. The comparison includes
  non-ignored untracked files and both sides of a rename. It
  skips submodules and bypasses external filters. See the
  [project contract](../../spec/project.md#commands).
  Each affected experiment includes its `operation`. Inspect `checks`
  there for links through the experiment. Top-level `links` come from
  the Intent records or tied tests themselves. `impact` names potential
  effects even when `review` shows that the evidence is up to date.
  `declarations` locates the editable fields naming the selected inputs,
  including watches on imported subjects. See [a moved file](../how-to/review.md#follow-a-moved-file).
  Read `unused` alongside `issues` and `unresolved` before trusting
  an empty list. A file can matter without a declared dependency.

## Run Spock

```text
forma trial THEORY [EXPERIMENT…] [--source FILE] [--target MODEL] [--allow-exec]
forma run THEORY [EXPERIMENT…] --name NAME [--keep TEXT] [--allow-exec]
forma runs THEORY
forma keep THEORY NAME --because TEXT
forma prune THEORY [--release NAME] [--apply PLAN]
forma generate THEORY EXPERIMENT [--seed N] [--steps N]
forma observe THEORY EXPERIMENT [OTHER] --allow-exec [--ndjson]
forma replay THEORY EXPERIMENT [--run NAME] [--failure | --episode N] --allow-exec
forma compare THEORY EXPERIMENT THEORY EXPERIMENT [--left-run NAME] [--right-run NAME] [--left-path N] [--right-path N]
```

- `trial` executes the selected experiments without saving a run.
  A trace checks its saved file. A drive test runs project code.
  For both `trial` and `run`, omitting the list selects the whole
  theory. If any selection includes a drive test, Forma refuses
  the entire batch without `--allow-exec`.
  Supply one experiment to vary its entry source or native model
  in a trial. The replacement file is relative to the project.
  Other model sources, bindings and semantic checks still apply.
  For a drive test, `--target` must agree with the native test block.
  Supply `--source` with a copy of the source whose test selects
  that model. Forma never rewrites the block.
- `run` keeps a set of results as one named record. Give it a useful
  name such as `retry-after-stop`. Start with a lower-case ASCII letter.
  Use at most 64 lower-case ASCII letters, digits and hyphens. A name
  is unique in its theory. Supply `--keep TEXT` to explain the value of
  a contrast that should outlast a newer answer.
  Both commands take experiment IDs in execution order. A successful
  execution can yield an unexpected answer. Check `asExpected` for each.
- `runs` lists the records the reading uses and why each stays.
  A finding or a review can still reserve a name after its file
  leaves the reading. That includes a run named in a comparison of
  observed fields or conflicting evidence. A reserved name alone keeps
  no transcript. Choose a fresh name. `run` checks it before executing
  experiments and again before saving.
- `keep` records a reason for keeping an existing run as a contrast,
  even after it leaves the reading. The original file must still exist
  and have no keep reason. You can do this after removing the experiment.
  The run’s bytes and the selection of answers stay unchanged.
- `prune` previews [superseded files](../../spec/evidence.md#retention).
  Use `--release NAME` to inspect a single run. Both previews leave
  the files untouched. The single-run preview sets aside its
  contrast reason and reviews of experiments you removed. Look for
  **experiment removed**. **Earlier statement** identifies wording
  under an ID the author kept or reused. Citations and active reviews
  still protect the run. The preview names any separate reason file and reviews
  that would go with that run. A new run can
  supersede a review only if it lists the earlier run as a predecessor
  and supplies the single current answer. A trace can still rely on an earlier
  review of its observed fields.
  Check the preview and any history you need in Git. Use the printed
  command with `--apply PLAN` to remove the same files. JSON gives
  the plan in `plan` and the files in `removable`. A plan applies
  only in this checkout and theory with the same `--release` choice.
  If the file set or its contents change, review a fresh preview.
- `generate` prints model-generated NDJSON. The defaults are seed 0
  and 20 steps. Some targets, including branching properties, require
  a search instead.
- `observe` runs the recorders for one or two distinct trace experiments
  in the same theory. Inspect the programs before allowing execution.
  **Saved** and **Fresh** label the first difference from each readable
  file. For a pair, **Fresh recordings** labels the two new histories
  by experiment ID. A missing or malformed file leaves the fresh
  comparison available. Forma checks no model and saves no evidence.
  With one experiment, `--ndjson` prints just the fresh events.
  Use an unused output path. Combining `--ndjson` with `--json` or a
  second experiment is refused before either recorder starts.
- `replay` runs the current adapter on saved requests. Select the
  original failing episode, a one-based episode or all exchanges.
  Zero changed replies can reproduce a disagreement with the model.
  Check `identical` and `changes`. Read `recordedOutcome`, the required
  `observes` fields and `inputChanges` alongside those replies.
  `selectedBy` gives `explicit` for `--run` and `reading` for the default.
  Inspect the saved runtime, entry and arguments with `read THEORY EXPERIMENT --run NAME`
  before allowing replay. The `launch` field reports these settings and
  today's working directory. `driver.path` identifies the current entry.
  Compare `driver.hash` with `driver.recordedHash` for its current and
  recorded SHA-256. Rebuild compiled inputs first. Watching a source
  file cannot establish which executable came from it.
  Edits to the Spock block can change the next drive test. Replay
  always uses the recorded runtime and arguments.
  It requires a recorded drive test and the same declared test name and
  driver path. Choose at most one selector. `--failure` requires a
  recorded failing seed. In `read THEORY EXPERIMENT --run NAME --json`
  look for `result.answer.failureEpisode`, even for an inconclusive test.
  `--episode N` must identify an episode in that run. Replay leaves the
  model and the recorded result alone.
- `compare` reads two saved answers. The first differing action,
  argument, recorded state or end of a history determines the step.
  The first difference can precede the effect you are investigating.
  Use `read THEORY EXPERIMENT --run NAME --step N` on each side for
  a later step. Object member order and blank lines have no effect.
  Trace comparisons use observed fields and leave out inferred state.
  In JSON check `comparable` first. If false, a history is absent and
  `firstDifference` is `null`. For example, the starter’s `once` search
  supplies no steps to compare with `forget`. When `comparable` is
  true, `null` means the displayed steps agree. Check the outcomes,
  requests and loops separately. A comparison cannot establish a
  semantic correspondence.
  For tests the default path is the original failure if known.
  When just one drive test fails, Forma looks for the same requests
  in the other test. If exactly one episode starts with all the failing
  requests, including reset and at least one step, Forma selects it.
  `requests.aligned` names the side if that changes the selection.
  Either path option disables this pairing. Other answers use the
  first path. Paths are numbered from one.
  For two drive tests, read `requests` first. This compares requests
  from reset, including the seed. If they differ, an alternative path
  may start with all the requests in the other selection. Use the
  suggested path flag to try that comparison. A difference in requests
  can explain a difference in replies. Equal replies can disagree
  with one of the two predictions. On a loop, inspect the return step
  and action as well as the sequence leading to it.
- `compare` and `replay` follow the answer in the current reading,
  including after a revert. If no answer matches the inputs, check the
  previous result's basis. Choose explicitly among parallel answers
  with `--run`, `--left-run` or `--right-run`. To revisit an earlier
  conclusion, select the [name](../../spec/evidence.md#record-bytes)
  the finding actually cites.

Inspect [native tool requirements](toolchain.md) and
[execution permissions](../how-to/observe.md) before running code.

## Preserve the interpretation

```text
forma find THEORY NAME --on ID[,ID] --conclusion TEXT --because TEXT --reopen TEXT [--from THEORY#FINDING[,…] | --clear-from] [--supports REF[,REF]] [--challenges REF[,REF]] [--clear-judgements] [--replace]
forma confirm THEORY experiment ID… --because TEXT [--by NAME]
forma confirm THEORY (finding|link) ID --because TEXT [--by NAME] [--intent-root DIR]
forma propose THEORY FINDING --layer LAYER [--text TEXT]
forma link THEORY CHECK --on ID[,ID] (--because TEXT | --renew) --limits TEXT [--relies ID[,ID] | --clear-relies] [--intent-root DIR]
forma unlink THEORY CHECK [--intent-root DIR]
forma checks [FILTER] [--linked | --all] [--intent-root DIR]
forma handoff THEORY|CHECK [--intent-root DIR]
forma intent ...
```

- `find` pins each experiment to the run selected for it. The state
  must be `current` or `unexpected`. An inconclusive answer can help
  explain why a decision is still open. Citing the answer leaves the
  experiment’s `unexpected` state unchanged. Provide
  the conclusion, reasoning, reopening condition and experiments
  again with `--replace` to revise a finding. For `--from`, copy the
  reference beside **From** in `handoff`. A bare theory name must be
  unique across the project, even with `--area`. Use
  `--from ./attempts#same-requests` at the root or
  `--from app/attempts#same-requests` in `app/forma`. Forma saves the
  full path in both cases. Omitting `--from` keeps existing citations.
  Use `--clear-from` to remove them. See [citing another finding](../../spec/evidence.md#citing-another-finding).
  Use `--supports` or `--challenges` with `COMPONENT/ID` for a claim
  addressed by a selected experiment. On replacement, giving either
  flag sets the entire list of judgements. Omit both to keep them or
  use `--clear-judgements` to remove them.
- `confirm` records the reason a reviewed interpretation, conclusion or
  Check connection still holds. When `review` identifies a shared
  change, name only the experiments you have reviewed together. The
  command checks every item before writing. A review resolving a
  field change or conflicting evidence includes the references in
  `compared`. Look for **Recorded comparison** on confirmation, on a
  focused reading and alongside the judgement in a theory handoff.
  It names the experiment and run, outcome and first twelve characters
  of the run digest. Use `--json` for the full digest. A comparison
  alone cannot provide a transcript. Read the immediately preceding
  pins and their reviews with `read THEORY --finding ID`. Confirming
  again replaces that note. Git holds committed older revisions.
  For one ID, `confirm` returns one saved record. For several IDs
  it returns `theory` and an array of `reviews`. Each file is installed
  separately. If interrupted, read `review` again to see what remains.
  Confirm one finding or Check link at a time. Use `--intent-root`
  only for a link.
  [Work through an example](../how-to/review.md#confirm-an-unchanged-conclusion).
- `propose` emits a Markdown draft or structured proposal. Layers are
  `behavior`, `assurance`, `blueprint`, `description` and `discipline`.
  `--text` supplies proposed wording. Otherwise the finding's conclusion
  is the starting text. This operation writes no Intent record.
- `link` creates or replaces one connection. Give `--because` for a
  new reason or `--renew` to keep an existing one. Choose only one.
  Both forms replace the full list in `--on` and the text in `--limits`.
  The text response names any removed experiments and dependencies
  and shows a changed limit alongside the old one. JSON gives the
  new link. Both forms preserve dependencies at the same address unless you
  specify `--relies` or `--clear-relies`. At a new root, state the
  reason and supply any dependencies again. `unlink` removes one
  saved connection. For `link` the nearest collection is the
  default. If this theory links the same Check ID at another root,
  choose `--intent-root DIR` explicitly, even on renewal. `confirm` and
  `unlink` require the root when several links share an ID. For a Check
  read, discovery starts from the selected area owner, the explicit
  project root or, by default, the working directory. See [Intent integration](../how-to/intent.md).
- `checks` summarises the layers in this collection and counts the
  Checks connected to the selection. Use `--all` for every claim.
  A layer followed by a colon, such as `behavior:`, selects that layer.
  Other filters match an ID, an ID fragment or text in the claim.
  JSON includes the matching entries in full, even without a filter.
  `--linked` restricts the list to connected Checks in this collection.
  `handoff` selects the relevant evidence from either end. Read the full
  Check ID from `checks --linked` before requesting its handoff.
  A theory handoff includes the contrasts the team kept. A Check
  handoff shows only the experiments in each contrast that share an
  ID with that link. Follow the printed command to compare the old
  inputs with the current ones. A contrast can describe a rejected
  design. It supplies no new evidence for the Check by itself. Follow
  the file paths in `records` to the Intent records the link relies on.
  **At linking** identifies a former path when the current path has
  changed or cannot be read. Intent names tests. Look in the project's
  test reports for their results. Both reads show
  `otherLinks` separately for matching IDs linked at other roots. They
  leave the project and Intent index untouched.
- `intent` runs the bundled CLI. Place `--project`, `--area` or
  `--intent-root` before `intent`. Everything after it belongs to Intent.

## Read the method and explore

```text
forma guide [TOPIC [FLOW]]
forma explore --json
forma help [COMMAND]
forma version
```

```text
forma-explorer serve [--project DIR] [--port N]
forma-explorer export [--project DIR] OUT
forma-toolchain [--archive FILE] [--into DIR] [--json]
```

`guide` prints [Writing a theory](../../spec/OPERATING.md). Use
`guide using` to [review a change](../../spec/USING.md) or `guide base`
for the [Base](../../base/README.md). Use `guide observe` to
[compare fresh executions](../../base/observe.md) and `guide checks` for the
[fields and expected outcomes](../../spec/checks.md#experiments) and
`guide evidence` for the [report rules](../../spec/evidence.md).
`help guide` and `guide --json` list the installed topics.
`guide flows` lists [tasks](../../base/flows.md). Only this topic accepts
a second name. For example, `guide flows refinement` prints the files,
comparison and limits for a refinement. `guide flows --json` lists
the available names in `flows`.
`version` or `--version` prints the package version and source
identifier. The [Explorer](../how-to/explore-a-project.md) uses the
same reading as `explore`. Use a local port from 1 to 65535 or omit it
for an automatically assigned port. An export needs a new or empty
folder outside the selected project.

## Structured output and exit status

| Request | Fields to inspect |
| --- | --- |
| `init` | `root`, `theory`, `files`, optional `sharedArea` and other paths with the `sameName` |
| `system` | `title`, `participants`, `interactions` and `issues`, with `focus` and `theories` for one ID |
| `view` | `under`, `branches`, `groups` with optional `matchedModels` on theory items, `issues` and any `warnings` |
| `map` | `theories` with experiment and evidence references, `issues`, `files`, `unresolved`, `subjects`, `checks` and `view` |
| `read` | `theories` and `issues`, or a theory with `key`, `models`, `subjects`, `experiments`, `runs`, `contrasts`, `findings`, `links` and `review` |
| `read THEORY EXPERIMENT` | `experiment`, `current`, `choices`, `result`, `citations`, `links`, `controls` and `review` |
| `read THEORY --model ID` | `model`, `participants`, `interactions`, `subjects`, `importedBy`, `incoming`, `experiments`, `findings`, `links`, `gaps`, `review` and `issues` |
| `read THEORY --finding ID` | `finding` and the `evidence` it cites. Each available citation includes `expected` and `asExpected` from that run. |
| `runs`, `prune` | `theory`, `retained`, plus `removable` for the pruning plan. A contrast has `keep` and a separate reason also has `noteDigest`. Each entry in `reviews` has `id`, `digest` and `because`. Only a removed declaration gives `experimentRemoved: true`. A changed statement can give `previousStatement`. Both commands list any broken pair of review and run in `unmatched`. |
| `handoff` | A theory includes `contrasts`. A Check includes them on each matching entry in `links`. Each contrast has `run`, `digest`, `because` and `experiments`. |
| `keep` | A sealed record with `id`, `runDigest`, `because` and its own `digest` |
| `review` | `theories` count and `work` entries with `theory`, `kind`, `id`, `state`, `reasons` and `action`. An unmatched review has `kind: review`, the experiment ID, `run` and `runDigest`. Optional `shared` groups name their `theory`, `experiments`, `reasons` and any experiment IDs with `recorders` |
| `impact` | `files`, `path` for one explicit input, `missing` for explicit paths, `declarations`, `accounts` when present, `affected` with `checks` on each experiment, `findings`, direct `links` through Intent records or tied tests, `unused`, `unresolved` and `issues` |
| `run`, `trial` | `build` and `answers` with `input`, `basis`, `version`, `native`, `outcome`, `detail` and `asExpected` |
| `observe` | `recordings[]` with `ndjson`, `missing`, `saved`, `difference` and any `problem` with the file. For two recorders, `firstDifference` compares fresh events in argument order. |
| `compare` | `left`, `right`, `changes`, `comparable`, `firstDifference`, `requests` for two drivers and `loopChanged` when applicable |
| `explore` | `format`, `build`, `generation`, `map`, full `theories` and `issues` |

In a focused reading, `result.status` describes which evidence was
selected. The [selection rules](../../spec/map.md#a-focused-reading) cover
`selected`, `previous`, `parallel` and `historical`. Read
`result.answer.outcome` for what happened and `result.answer.asExpected`
for whether the experiment predicted it. `result.histories` lists paths.
`result.path.steps` gives the chosen history as structured data, with
`result.path.selectedStep` for a requested position. Each step has a
`label`, optional `args` and `values`. A recording shows only the fields
observed. For a saved trace, `result.answer.native.behavior` gives
the model path. In a single-experiment trial use `answers[0].native.behavior`.
The answer’s `missing` lists required fields absent on any line.
`native.coverage.missing_fields` lists model fields the recorder
never observed. A field in the second list can be optional.

A successful request returns 0. A CLI refusal returns 1 and, with
`--json`, an object containing `error`. Use `review --strict` to
reject outstanding work in automation. A successful read can include
individual theory issues. Inspect the reported outcome before using
any answer. Intent preserves its own output and exit status.
