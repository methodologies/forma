# Read a project on disk

A directory named `forma/` is an **area**. Its parent folder owns it.
Each **theory** has a folder containing `theory.json`, either directly
under `forma/` or under `forma/theories/`.

Run `forma areas` to see the project root and all the visible areas.
Run `forma view --tree` to see how readers reach the same theories
by component, domain or any other [project view](../../base/navigation.md).

This excerpt shows one argument in
[Reminders](../../examples/reminders/README.md), with one example
of each kind of experiment or record.

```text
reminders/
  intent/behavior/snoozed-reminder-comes-back-once.md
  forma/
    view.json
    system.json
    .index/forma.sqlite     (local, ignored)
    components/
      scheduler/
        component.json
        vocabulary.json
        behaviours/retry.json
        behaviours/snooze.json
        claims/one-request.json
        intent.json
      prototype/…
    attempts/…
    occurrences/
      theory.json
      vocabulary.json
      specifications/promise.spock
      designs/receipt.spock
      implementations/worker.spock
      analysis/progress.json
      refinements/worker.json
      conformance/
        restart.json
        restart.ndjson
        drive.json
        drive.mjs
        observe.mjs
        record.mjs
      findings/worker-restart.json
      links/<digest>.json
      reviews/restart.json
      runs/receipt-lifetime.json
      runs/interrupted-retries.json
      runs/worker-restart.json
      contrasts/interrupted-retries.json
  prototype/delivery.mjs
  src/…
```

In Reminders, `attempts/` and `occurrences/` sit beside `components/`.
Because the project has a `components/` directory, `forma init NAME`
creates `forma/theories/NAME/` for the next theory. The same rule applies
once any area has a `theories/` directory. Both directory names are
[reserved](../../spec/project.md#tree) directly under `forma/`.

From `reminders/`, use `forma system` to find the scheduler and the
receipt prototype. Open `forma read occurrences --model worker`
to inspect the worker's role. Follow `forma read occurrences restart`
to the saved recording. Only `drive` ran the prototype during
`worker-restart`.

Read the [project map](../../spec/map.md) with `forma --project . map`
from `reminders/`. Open an experiment by its filename. A projection
from one model to another belongs in `refinements/`. The trace
that reopens the stores belongs in `conformance/`. The prototype
itself lives in the application tree.

## Ownership of the files

| File | Contents |
| --- | --- |
| `forma/view.json` | Commit the project's [views and grouping rules](../../spec/map.md#the-project-view). Its directory sets the project boundary. |
| `forma/components/ID/` | Keep the [behaviours and claims](../../spec/accounts.md) of a component declared in this area. Forma writes the optional sealed `intent.json` on `context ID --save`. |
| `forma/system.json` | Describe [participants, boundaries and interactions](../../spec/system.md) in this area. Each other area can add declarations to the same project. |
| `forma/.index/` | Forma refreshes the local navigation index here. Keep it out of Git. |
| `theory.json` | Write the title, situation, optional topic, `about` IDs and source declarations. A title and `"format": 3` are enough to start. |
| `vocabulary.json` | Define terms, assumptions, source bindings and transitions when useful. |
| `specifications/`, `designs/`, `implementations/` | Write native Spock files. A single file can declare several competing targets. |
| `analysis/NAME.json` | Declare a search or proof. A control has its own experiment. |
| `refinements/NAME.json` | Name the mapping and explain what it preserves and hides. |
| `conformance/NAME.json` | Identify a trace or drive test and the fields the observer must see. |
| `reviews/` | A confirmation of an experiment’s interpretation. Keep the sealed record alongside the run. |
| `findings/` | Use `forma find` to save a conclusion, why, when to reopen it and the cited answers. |
| `links/` | Use `forma link` to connect experiments to an Intent Check and save the relevant context. |
| `contrasts/` | Use `forma keep THEORY NAME --because TEXT` to record the value of a contrast after saving the run. Keep the reason and run together. |
| `runs/` | Use `forma run THEORY --name NAME` to save exact inputs and native results. Preview redundant files with `forma prune THEORY`. |

Create folders as needed. The filename supplies the experiment ID.
Experiment IDs are unique within their theory across all three folders.
Preserve observations with their provenance. Include the adapter,
helpers and watched files in version control. Inspect inputs and
driver responses for sensitive data before saving or sharing a run.
Never edit sealed records. See the [definition contract](../../spec/checks.md)
and [review rules](../../spec/evidence.md#review).

## Names across owners

```text
shop/
  intent/…
  forma/orders/theory.json
  checkout/
    src/issue.js
    forma/receipts/theory.json
```

From `shop/`, `forma --project . areas` finds two theories. A short
name must be unique in the selection. The examples below assume
a model called `promise` in `orders` and `provider` in `receipts`.

| Name | Relative to | Example |
| --- | --- | --- |
| Full theory ID | Project | `checkout/forma/receipts` |
| Area | Project | `checkout/forma` |
| Imported model | Project and full theory ID | `forma/orders#promise` |
| Local model | Theory | `provider` |
| Native source, trace | Theory folder | `designs/provider.spock`, `conformance/retry.ndjson` |
| Local watch, recorder or driver | Area owner | `src/issue.js`, `forma/receipts/conformance/driver.mjs` |
| Shared watch, recorder or driver | Project | `project:warehouse/src/stock.js`, `project:tools/driver.mjs` |
| `trial --source` | Project | `checkout/variant.spock` |
| `impact` | Working directory, or explicit project | `src/issue.js` from checkout, `checkout/src/issue.js` with the shop as project |
| Intent collection owner | Project | `.` for `shop/intent/` |

For `checkout/forma/receipts`, `src/issue.js` names
`checkout/src/issue.js`. A `project:` reference can reach a sibling
without leaving the project or crossing a repository boundary.
An explicit path such as `project:build/shared/driver.mjs` can reach
a regular file even though discovery skips `build/`. Inspect the
actual file before execution. Keep source inputs available to anyone
who needs to repeat the test.
`forma impact` takes the actual file path without that prefix.

An import carries transitive model sources and the named model's
`uses` into the experiment. A shared subject such as `claim:delivered`
keeps each local meaning. `forma subject claim:delivered` compares them.

## Discovery

Use `--project DIR` to choose a boundary explicitly. Otherwise
Forma looks upwards for the nearest `forma/view.json` or Git
worktree marker. With neither it looks for the nearest owner of
a visible theory in either location, `forma/system.json` or
`intent/intent.json`. With no such owner it falls back to the starting directory. The upward search stops at an
excluded directory.

The first `init` creates a missing view at the resolved
boundary. Without an explicit project, `init` creates the theory in
the current directory's area, or a sibling in an area you are already
inside. Use `forma root [TITLE]` in an independent program before
adding a theory there. An enclosing project skips this program as
soon as its own `forma/view.json` exists. A project cannot import
theories or watch files inside another project.

Discovery skips hidden directories, symbolic links, nested Git projects
and the following names.

```text
node_modules  vendor  dist  out  build  target  coverage  __pycache__
```

It stops at `forma/`. Use `--area checkout/forma` for one area.
Imports may still resolve elsewhere in the project. An unreadable
theory appears as an issue. Resolve it before relying on an empty list.

## Local index

A project with a view file can keep one index at
`forma/.index/forma.sqlite`. Each area shares that index. For an
independent project in `customer/`, only its own navigation can
create `customer/forma/.index/forma.sqlite`. Each directory's
`.gitignore` covers the database and its temporary files.

| Reader | Possible writes inside the project |
| --- | --- |
| `forma read`, `runs`, `prune` without `--apply PLAN`, `map THEORY`, `areas`, `review`, `gaps`, `checks`, `handoff`, `context` without `--save` | None. These commands read the records directly. |
| `forma system`, `component`, `behaviour`, `behaviours`, `claim`, `claims`, `view`, `index`, `subject`, `impact`, the full `map`, `explore --json`, Explorer service or export | The ignored Forma index. An export also writes the requested page outside the project. |
| `forma intent …` | Depends on the Intent command. Even a lookup can refresh `intent/.index/files.json` in the selected collection. |

Before reusing the index, the CLI and Explorer check file membership,
contents and linked Intent context. They can rebuild the index from
the project files at any time. They always read evidence from those files.

Navigation uses memory when the project has no view file, the database
is unavailable or you select one area. The `forma index` command covers
the whole project and refuses `--area`.

For read-only navigation, set `FORMA_INDEX=off` on the command.
This includes `forma index --rebuild`, `forma-explorer serve` and
`forma-explorer export`. The export still writes a new page outside
the project. The setting has no effect on writes to records or on
Intent's index. See the [refresh rules](../../spec/project.md#navigation-index)
and [index commands](commands.md#create-and-read).
