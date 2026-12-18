# Projects and commands

[Forma](SPEC.md) stores its maintained knowledge with the software.
The [theory contract](checks.md) owns editable fields and references.
The [evidence contract](evidence.md) owns results, review and history.

## Tree

```text
project/
  forma/
    view.json
    system.json
    .index/forma.sqlite     (derived, ignored by Git)
    delivery/
      theory.json
      vocabulary.json
      specifications/promise.spock
      designs/receipt.spock
      implementations/worker.spock
      analysis/progress.json
      refinements/retention.json
      conformance/restart.json
      conformance/restart.ndjson
      findings/after-restart.json
      links/…
      reviews/progress.json
      runs/lost-reply.json
      contrasts/lost-reply.json
  editor/
    forma/
      delivery/
        theory.json
        designs/editor.spock
```

An **area** is a visible folder named `forma`. Its parent owns the
area. A theory has its own folder containing `theory.json`. An area
can keep theories directly under `forma/` or together under
`forma/theories/`. Each name must be unique across both locations
in that area. Its project-relative path is its full ID.
For example, `editor/forma/delivery` and `forma/delivery` are different
theories. A short name must be unambiguous in the selection.
The CLI also accepts `editor/delivery`, `./editor/delivery` and
`./delivery` as selectors. The initial `./` addresses a label from
the project root even when a folder name begins with a dash.
Use the full IDs in model imports and saved finding citations.
The [`--from` option](evidence.md#citing-another-finding) accepts a
selector and resolves it across the project before storing the ID.

The project owns `forma/view.json`. A component with an ordinary
`forma/` folder shares the project. A component with its own
`forma/view.json` starts an independent project. Discovery in the
parent stops at that directory, even if the inner view is unreadable.
Each project has its own theory addresses, vocabulary, Intent links,
file index and review. Use a local premise to describe a service that
another project supplies. A project boundary is an organisational
limit. A program you authorise can still access files on the machine.

An explicit `--project DIR` sets the boundary. Otherwise, use the
nearest directory with `forma/view.json` or a Git worktree marker,
including its sibling areas. Stop the upward
search at an excluded directory. Never climb out of an ignored working
area such as `.local-copy/` to select unrelated work. Without a visible
worktree use the nearest owner, including the starting directory.
An owner has a regular `theory.json` in either visible theory location,
a regular `forma/system.json` or a regular `intent/intent.json`. Look for the marker even if its
contents are damaged. Ignore links and nested repositories. If there
is no owner, use the starting directory.

Use `forma root [TITLE]` to create a view in the current directory,
including in a nested project. With `--project DIR` it creates the view
there. It refuses to replace a view. The first `init` creates
the default view at the resolved boundary if it is missing. From the
parent, `forma --area editor/forma init delivery` creates a shared area.
Use `forma --project editor init delivery` for an independent editor.
When splitting an existing area, recheck project-relative imports,
watches, findings and Intent roots. Keep earlier records intact.

The working directory determines where `init` creates a theory. Use
the enclosing area when inside one, or a `forma/` directory here.
An explicit `--project DIR` selects the project root instead.
`--area editor/forma` always selects that area relative to the boundary.

Within the selected area, `init` creates `forma/NAME` by default. If any
area has a `components/` or `theories/` directory, `init` puts new theories
under `forma/theories/NAME` throughout the project. Both directory names
are reserved directly under `forma/`. A `theory.json` in either is an error.

Both locations use the same short labels. For example, the selector
`editor/delivery` can address `editor/forma/theories/delivery`. Files
beside the area still resolve from `editor/`. Adding a component leaves
theories, citations and driver paths at their existing addresses.

The destination must be visible in discovery. Report the created path
and the resolved `root`. Give the `sharedArea` for an
area below the root and list any other theories with the `sameName`.
A short name that was unique may now need qualification.
`areas` identifies the resolved root and the selected
areas. An area selection limits operations. Imports can still use
other areas within the boundary.

Discover by directory entries. Leave hidden directories, links,
dependency and build directories, nested projects and nested Git worktrees out. Stop
at an area. Only a folder containing the marker belongs to Forma.
A managed path must stay inside the project. Reject links at each
managed component. Stored paths cannot be absolute or traverse a parent. A project
cannot supply its own tool executable.

## Commands

The CLI accepts `--project DIR`, `--area PATH` and `--json`. Run
`forma help` for command forms. A structured refusal exits with 1.
A completed operation can report an unexpected outcome. Use
`forma review --strict` to fail on pending work or an empty selection.

Keep a review item's explanation in `action`. Where the next step
has a complete invocation, give it separately in `command`. Use the
full theory address and an explicit project path. CLI suggestions
start in the directory of the invocation. Explorer commands start at
the project root, including in a portable reading. A suggestion to
run project code still requires an explicit decision by the reader.

- `init` creates an editable theory.
- `component ID` gives the component's responsibility and behaviours.
  `behaviours ID` and `claims ID` list its entries. Use
  `behaviour COMPONENT/ID` for the response, related findings and
  claims. `claim COMPONENT/ID` gives the assertion, its origin and the
  findings that support or challenge it. Add `--details` to either for
  experiments, bindings and limits. A behaviour's details also show
  its participants and transitions. JSON includes the full reading with
  or without this option. `context ID` compares current and saved
  Intent references. Only `context ID --save` changes the
  [saved context](accounts.md#intent-context).
- [`system`](system.md) follows participants and interactions. Select an
  ID to see its relationships, sources of context and paths into the
  relevant theories. An observed component can have both recorded and
  driven experiments. `init --about ID[,ID]` names existing participants
  or interactions in the new theory.
- [`view`](map.md#the-project-view), `areas`, `read`, `subject`, `impact`, `review`, `checks`, `handoff`,
  `gaps` and [`map`](map.md) inspect the project without changing its
  records. Follow [one model, result or argument](map.md#a-focused-reading)
  with `read THEORY --model ID`, `read THEORY EXPERIMENT` or
  `read THEORY --finding ID`.
  Navigation can update the [local index](#navigation-index).
  A Check handoff and `checks` read one Intent collection with
  indexing disabled. In text `checks` summarises the collection by layer.
  Count Checks with a link in the selection once each. `--linked`
  lists the connected Checks and `--all` lists every Check. A layer
  with a trailing colon selects that layer. A Check ID, ID fragment
  or claim text selects matching entries. JSON includes the complete
  selection. See [collection selection](checks.md#intent).
- `guide` prints [operating instructions](OPERATING.md).
  `guide using` covers [a change](USING.md). `guide base` opens
  the [Base](../base/README.md). `guide observe` explains how to
  [compare fresh observations](../base/observe.md).
  `guide checks` gives the file fields
  and `guide evidence` gives the rules for interpreting results.
  `help guide` and `guide --json` list the installed topics.
  [`guide flows`](../base/flows.md) lists tasks. Only `flows` accepts
  a second name, as in `guide flows conformance`. Its JSON lists
  `flows` and gives the selected `flow` when supplied.
- [`gaps`](map.md#gaps-in-the-argument) shows unexamined relationships
  separately from the work that `review` identifies.
- `trial` runs a temporary variation. `run --name NAME` records one
  experiment or a batch. `runs` explains the [selection](evidence.md#retention).
  `keep` records why a particular run should remain available.
  `prune` previews eligible files and gives a plan. `prune --apply PLAN`
  removes only the same selection after rechecking it.
  `compare` reads two recorded answers. `generate` produces
  a possible input history. `observe` compares fresh observations.
  `replay` uses recorded driver requests.
- [`confirm`](evidence.md#confirmation) records a person's review
  of an experiment, finding or connection without executing software.
  For [one shared change](evidence.md#one-change-to-several-experiments)
  a reviewer can name each experiment their reasoning covers.
- `find` records or replaces a finding. `propose` prepares an Intent
  handoff. `checks`, `link` and `unlink` inspect or maintain connections.
  `intent` passes the remaining arguments to the bundled Intent CLI.
  That CLI can write to the project, including its own ignored index.
- `explore --json` reads the project for presentation. It executes
  neither the models nor an adapter.

Give `impact` one or more paths. Resolve relative names from the current
directory, or from the explicit `--project DIR`. Absolute paths and
parent components in these lookup arguments must resolve inside the
project. Deduplicate paths and report project-relative names in `files`.
Keep `path` for one explicit argument. For explicit paths include
`missing`, the paths with no regular file at the time of the lookup.
A missing path can have a declaration. An existing path can be
`unused`. Preserve both facts.

With no paths, compare the working tree with HEAD or the commit specified
by `--base REV`. Include tracked changes and non-ignored untracked
files within the project. Omit files in separate Forma roots. Count both sides of a move. Before the first
commit, include indexed files. Leave submodules out. Record the requested
revision and its commit in `change`. A project that Git ignores, an
unavailable comparison or an unknown base needs explicit attention.
Use only the names reported by Git for this comparison. Omit
`missing` unless the caller supplied paths. Offer path lookup without Git.
Disable configured filters, external
diffs, text conversion and file system monitors during the comparison.
Filtered paths can therefore appear changed.

Make an empty answer explicit about the declared scope. Resolve the declared sources,
observations, driver, watched files and local or imported definitions
even when the named file is missing. Distinguish a likely rerun
from a review of meaning. List Check owners, relied-on records and tied
tests separately, using saved and live links. Report any theories or
imports that prevent a complete reading. These are possible effects of
an edit. Use `review` for the changes that the current reading detects.

A writer must not overwrite a different theory. Run files are immutable.
Prepare a complete result before installing it. A failed batch leaves
no partial run. Coordinate writes to the same theory and refuse a
changed input during execution. The digest on a saved record can detect
accidental edits. A writer able to replace the whole record can replace
its digest too.

## Navigation index

The versioned [view](map.md#the-project-view) gives each project its own
grouping rules. Build one disposable SQLite index in
`forma/.index/forma.sqlite` for each project with a view file. A local
`.gitignore` inside `.index/` excludes the contents, including SQLite
journals. A component area shares the enclosing index. An independent
project never shares it. A selection by area uses memory and leaves
the whole-project index alone. Projects without a view and
readers with `FORMA_INDEX=off` also work in memory. This setting
applies to `index` (including `--rebuild`) and to both Explorer
commands, `serve` and `export`. Read the current files without
creating or updating the on-disk index. An export still writes
its requested page outside the project.

The Library supplies this index to `system`, `component`, `behaviours`,
`behaviour`, `claims`, `claim`, `view`, `subject`, `impact`, the
whole project map, `explore --json` and both Explorer commands.
`index` covers the whole project and rejects `--area`.
`read` takes its summary and its
individual answers directly from the files. Like `map THEORY`,
`areas`, `review`, `gaps`, `checks` and `handoff`, it leaves both
the Forma and Intent indexes untouched. Invoking the separate
Intent command through `forma intent` can update Intent's index.

The tables connect theories, models,
imports, experiments, refinements, subjects and their uses, findings,
citations and Check links. They identify each file's roles, the
experiments, findings and links it affects, and the declarations that
name it. Store labels, search text, page groups and the
[paths through the views](map.md#the-project-view). The `branches`
table names each path and its parent. `branch_members` joins it to
theories. `members` joins each theory to its page items. A shared
item keeps a single row in `items` even when several paths reach it.
In index format 7, `participants` and `interactions` describe containment
and the two endpoints of each exchange. `context_files` and
`context_records` locate code and Intent records. `about` carries
the effective scope of theories, models and observed programs.
`system_members` adds the connections through endpoints and parent
components. `predictions` separates the model's interpretation from
the program observed. `transitions` records the declared state changes.
The `experiments` table gives the current outcome label and run name
where available. These help a reader locate a disagreement even after
an expected divergence has cleared review.

`accounts` locates a component's folder. `behaviours` and `claims`
give the entries their addresses and titles. `claim_behaviours`,
`behaviour_parts`, `behaviour_steps` and `account_terms` join them to
each other and to the software. `account_files` and `account_records`
supply the routes through code and Intent. `treatments` locates the
investigations and their selected experiments. `judgements` records
the directions explicitly given by findings. Read the actual statements
and saved Intent wording from the validated [account](accounts.md).

The index keeps each model's meaning beside its ID, path and role.
A search can distinguish two models declared in one file. Keep source
code, driver exchanges, recordings and run histories in their original
files. Read evidence and decide reviews from those files.

Before a lookup, discover the project from disk. Compare the build,
boundary, grouping rules, assembled definitions, file membership,
contents of declared inputs and saved records, current linked Intent
context, system declarations, available context files and the titles
and paths of referenced Intent records. Inspect file contents even when size and time match.
Check the stored rows before reusing them. After a change, replace
the whole set of relationships in one transaction. A damaged input
must still surface its diagnostics. Never reuse an incomplete scan.
Rebuild an obsolete Forma index from the project files. If the database
is unavailable, unrecognised or has a newer schema, leave it untouched
and use memory.

`forma index` gives the location, schema version, counts, diagnostics
and whether this call refreshed or reused the index or used memory.
Use `forma index --rebuild` to skip reuse. Deleting the index costs
a rebuild. Do not edit or distribute it. Anyone with the database
can read project and Check text.

## Explore

`forma-explorer serve [--project DIR] [--port N]` serves one reading at
a time on loopback. Use a fresh token carried in the URL fragment and
supplied to the API as a bearer token. Require the serving host and
origin when present, GET and a same-origin request. Keep project data
out of built assets. A detail request must name its generation. If the
generation is gone, return 409 and let the reader decide when to refresh.

Keep a complete reading while refreshing or recovering from a failure.
A live worker can reuse verified run data when all the bytes still
match. Check ownership and the file name on each read. Keep live
definitions, models, observations, findings and Intent context fresh.
A changed file with the same size and timestamp still needs inspection.
Keep the two latest complete generations in server memory. Include the
current interpretation, the saved runs and the review reasons in the
reading. A detail and its summary must name the same theory.

`forma-explorer export [--project DIR] OUT` reads the current project
files independently of any open tab. Write a self-contained
`index.html` to a new or empty folder outside the project. Inline the
built script and styles, data as escaped JSON and a content policy
that allows the built script and no network requests. Refuse to
overwrite an existing export. Refuse a page containing the absolute path
of the project, including its resolved path. Review models, histories,
linked text and observations for sensitive material before sharing.
