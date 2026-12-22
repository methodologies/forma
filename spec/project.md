# Projects and commands

A project keeps its [theories](SPEC.md#a-theory) next to the code whose
changes should make someone look at them again. This page decides where
the files live, which ones belong together and what each command may
touch.

[Tree](#tree) · [Boundary](#boundary) · [New theories](#new-theories) ·
[Commands](#commands) · [Changed files](#changed-files) ·
[Writing](#writing) · [Index](#navigation-index) · [Explorer](#explore)

## Tree

```text
project/
  forma/
    view.json                     the boundary, and the ways through the project
    system.json                   participants and interactions
    components/scheduler/         what the scheduler does, owes and assumes
    delivery/                     a theory
      theory.json
      vocabulary.json
      specifications/  designs/  implementations/
      analysis/        refinements/  conformance/
      runs/  findings/  links/  reviews/  contrasts/     written by Forma
    .index/forma.sqlite           derived, ignored by Git
  editor/
    forma/
      theories/delivery/          a theory of the editor
```

An **area** is a visible folder named `forma`. The folder around it owns
the area, and local application paths start there.

A theory is a folder with a `theory.json`, directly under `forma/` or
under `forma/theories/`. Its name is unique across both places in one area.
Its **address** is its full path from the project root, so
`editor/forma/theories/delivery` and `forma/delivery` are two theories.

`forma/components/` and `forma/theories/` are reserved. A `theory.json`
placed directly in either is an error.

**Selectors.** Commands accept a shorter form when it means one theory.

| Written | Selects |
| --- | --- |
| `delivery` | The only theory with that name in the selection |
| `editor/delivery` | The one in `editor/forma`, wherever it sits there |
| `./delivery` | The one at the project root. The prefix also helps when a folder name begins with a dash. |

Imports and saved citations use the full address. `--from` on a finding
accepts a selector and [saves the full
form](evidence.md#citing-another-finding).

**What discovery reads.** It goes by folder entries and stops at an area.
Hidden folders, symbolic links, dependency and build folders, nested Forma
projects and nested Git worktrees are left out. Only a folder with the
marker belongs to Forma. A managed path stays inside the project, and a
link anywhere along it is refused. A stored path is never absolute and
never steps to a parent. A project cannot supply its own tool executable.

**A folder that cannot be opened** is passed over, although it could hold
an area. Every reading of the whole project names it in `closed`, so that
nothing missing there passes for an absence. Where the folder certainly
holds records, it is open work in the review as well. That is an area, or
its `components/` or `theories/`. A single theory or component that cannot
be opened has a name already. The review and `issues` give it with the
reason. All other records stay readable.

## Boundary

`forma/view.json` makes a folder the root of a project. Every area below it
belongs to that project until another folder has a `forma/view.json` of its
own. Discovery stops there, even when that file is damaged.

Each project has its own addresses, terms, Intent links, index and review.
Describe a service that another project supplies as an
[assumption](accounts.md#assumptions). The boundary organises work. It does
not contain a program you authorise to run.

`--project DIR` names the root. Without it, Forma looks upwards from the
working directory.

1. It stops at the nearest folder with `forma/view.json` or a Git worktree
   marker, however damaged its contents are.
2. With neither, it takes the nearest owner of a theory in either place,
   of `forma/system.json` or of `intent/intent.json`.
3. With no owner, it takes the working directory.

The search never climbs out of a folder that discovery would skip, so an
ignored working copy never selects the project around it.

`forma root [TITLE]` creates the view in the current directory or in
`--project DIR`, inside another project as well. It refuses to replace one.
When you split an area off, check the imports, watches, findings and Intent
roots that crossed the new boundary. Leave earlier records as they are.

## New theories

`forma init NAME` creates a theory in the area of the working directory, or
in the enclosing area when you are inside one. An explicit `--project DIR`
means the root of that project, and `--area PATH` always names an area
from the boundary. A missing view is created on the way.

The theory goes to `forma/NAME`. Once any area of the project has a
`components/` or `theories/` folder, new theories go to
`forma/theories/NAME` instead. One that cannot be opened counts too, because
a theory in it may already have the name. Short labels stay the same, and
files beside the area still start from its owner. Existing theories,
citations and driver paths keep their addresses.

The destination has to be visible to discovery. The output gives the path,
the resolved `root`, the project's `view` file when this command created it,
the `sharedArea` when the area is below the root and the other theories with
the `sameName`, whose short names may now need more.

`--example` copies the starter. `--topic TEXT` sets the topic, and
`--about ID[,ID]` names participants or interactions that are already
declared.

## Commands

Every command accepts `--project DIR`, `--area PATH` and `--json`, except
that `root` and `index` concern the whole project and refuse `--area`.
`forma help COMMAND` gives its form. A refusal exits with 1. An operation
that completed exits with 0, whatever it found, unless `--strict` says
otherwise. `forma intent` returns the status of the Intent command.

A suggested command is complete where it was printed, or at the project root
in the Explorer. It names a theory by the shortest name that is unambiguous
today, and the project whenever it is not the current folder. Give the full
address in a script that has to last. A suggestion to run project code
still leaves the decision to the reader.

**Find the way.** None of these changes a record. Some refresh the
[index](#navigation-index).

| Command | It shows |
| --- | --- |
| `areas` | The root, the areas and their theories |
| `system [ID]` | [Participants and interactions](system.md) |
| `component`, `behaviours`, `properties`, `assumptions` and their singular forms | [What components do, owe and assume](accounts.md#following-evidence) |
| `view [PAGE]` | [Ways through the project](map.md#the-project-view) |
| `map [THEORY]` | [The declared connections](map.md) |
| `subject TYPE:ID` | One term in every theory that uses it |
| `index [--rebuild]` | The state of the index |

**Read the argument.**

| Command | It shows |
| --- | --- |
| `read THEORY` with `EXPERIMENT`, `--model ID`, `--finding ID` or `--run NAME` | [One result, model, conclusion or record](map.md#a-focused-reading) |
| `compare` | Two saved answers side by side |
| `review [THEORY] [--strict]` | [Outstanding work](evidence.md#review). `--strict` exits with 1 when there is some or when nothing was selected. |
| `gaps [THEORY]` | [What the argument leaves open](map.md#gaps-in-the-argument) |
| `impact [FILE…]` | [What an edit could affect](#changed-files) |
| `handoff THEORY`, `handoff CHECK` | The argument prepared for someone else |
| `checks [FILTER]` | One Intent collection. Without a filter, text counts Checks by layer. `--linked` lists the connected ones and `--all` lists every one. A layer with a colon, a Check ID, part of an ID or words of a claim select. Every word has to match, in any order. JSON always holds the full selection. |

**Try and keep evidence.**

| Command | It does |
| --- | --- |
| `trial`, `run` | [Runs experiments](evidence.md#runs), without and with a record |
| `runs`, `keep`, `prune` | [Explains and curates](evidence.md#retention) saved runs |
| `observe`, `replay` | [Runs a recorder or a driver](evidence.md#implementation) and saves nothing |
| `generate` | Prints a possible history from a model |

**Record a judgement.**

| Command | It does |
| --- | --- |
| `find` | [Saves or replaces a finding](evidence.md#findings) |
| `confirm` | [Records that a judgement still holds](evidence.md#confirmation) |
| `context ID [--save]` | [Compares Intent wording](accounts.md#intent-context) and, with `--save`, keeps it |
| `link`, `unlink` | [Connects experiments to a Check](checks.md#intent), or removes the link |
| `propose` | Drafts a change for an Intent owner |

**Guides and tools.** `guide` lists the installed guides with a line about
each. `guide TOPIC` prints one, and `guide flows NAME` one task for an
agent. Only `flows` takes a second name. A printed page names the command
that leads to the next. `explore --json` gives the reading the Explorer
shows. `intent …` passes everything after it to the bundled Intent CLI,
which can write to the project. `version` prints the version and the source
digest.

A review item gives its explanation in `action` and, where the next step is
one complete invocation, that step in `command`.

## Changed files

`impact` takes one or more paths. They start from the working directory, or
from DIR with `--project DIR`. Absolute paths, steps to a parent and links
above the project are accepted while they arrive inside it. The output gives
each path once from the project root in `files`, and in `path` when there was
one. Where the disk finds one file under several spellings, the declarations
under each of them count. When only the spelling of a name changes, Git lists
the old name and the new one, and each answers for itself.

`missing` lists named paths with no regular file, and `unused` lists paths
that no declaration names. A missing path can still have dependants, and an
existing one can have none. Both facts stay.

**Without a path**, `impact` compares the working tree with HEAD, or with
`--base REV`. It includes tracked changes, files that are neither tracked
nor ignored and both ends of a move. Before the first commit it uses the
indexed files. Submodules, separate Forma roots and everything outside the
project are left out. `change`
records the revision and its commit. Configured filters, external diffs,
text conversion and file system monitors are off, so a filtered path can
appear changed. A file with a new date and the same bytes does not.
`missing` is omitted, because Git supplied the names. A project that Git
ignores, an unknown revision and a comparison that cannot be made are
reported, and naming paths still works without Git.

The result covers declared connections even when a file is gone. It keeps a
likely rerun apart from a review of meaning, and Checks reached through an
experiment apart from those reached through a record or a test. Theories
and imports that prevented a complete reading are listed. An empty answer
says how far it looked. Use `review` for what has already changed.

## Writing

A write prepares a complete file and installs it in one step.

- A command never overwrites a different theory or an existing run.
- One writer at a time holds the lock of a theory. A second one is refused.
- Inputs that change while a tool runs stop the run, and nothing is saved.
- A batch is saved whole or not at all.

The digest on a record shows an accidental edit. Someone who can replace
the whole record can replace its digest too.

## Navigation index

Lookups across a project use one disposable SQLite file at
`forma/.index/forma.sqlite`. It holds addresses and connections. Evidence
is always read from the project files.

**Where it applies.** A project with a view file has one index for all of
its areas. An independent project has its own. A `.gitignore` inside the
folder excludes everything in it. A project without a view, a selection by
`--area` and any reader with `FORMA_INDEX=off` work in memory and leave the
disk alone. That setting covers `index --rebuild` and both Explorer
commands. An export still writes its page.

| Reads through the index | Reads the files directly |
| --- | --- |
| `system`, `component`, `behaviours`, `properties`, `assumptions` and their singular forms, `view`, `subject`, `impact`, the full `map`, `index`, `explore --json`, both Explorer commands | `read`, `map THEORY`, `areas`, `review`, `gaps`, `checks`, `handoff`, `runs`, `prune`, `context` |

The commands on the right leave both the Forma and the Intent index
untouched. `forma intent` can refresh Intent's own index.

**Freshness.** Before a lookup, Forma discovers the project and compares
the build, the boundary, the view, the definitions, the member files, the
contents of declared inputs and records, the linked Intent context and the
titles and paths of referenced records. A file whose size and time are
unchanged is read as well. The stored rows are checked before they are
used. Any difference replaces all of them in one transaction. An incomplete
scan is never reused, and a damaged input still shows its problem. An index
of an older format is built again. One that is unavailable, unknown or
newer is left alone, and the lookup works in memory.

`forma index` gives the location, the format, counts, problems and whether
this call refreshed the index, reused it or used memory. It covers the
whole project and refuses `--area`. `--rebuild` skips reuse. Deleting the
file costs one rebuild. Never edit or distribute it, because it holds
project and Check text.

**Tables.** The format is 8. Three groups of tables hold the project.

- **The system.** `participants` and `interactions` hold containment and
  the two ends of each exchange. `context_files` and `context_records`
  locate code and Intent records. `about` holds the scope of theories,
  models and observed programs, and `system_members` the connections
  through ends and enclosing components. `predictions` keeps what a model
  stands for apart from the program observed. `transitions` holds declared
  steps.
- **The accounts.** `accounts`, `behaviours`, `properties` and
  `assumptions` hold the entries. `property_behaviours`,
  `property_assumes` and `assumption_support` join them. `entry_parts`,
  `behaviour_steps` and `account_terms` join them to the system and to
  words, and `account_files` and `account_records` to code and Intent.
  `treatments` holds each theory and experiment that uses an entry with the
  `role` it has there. `judgements` holds the positions that findings take.
- **The theories.** `theories`, `models`, `model_imports`, `experiments`,
  `refinements`, `findings`, `citations`, `check_links`, `evidence`,
  `meanings`, `subject_uses`, `files`, `experiment_files`,
  `finding_files`, `check_files` and `declarations` hold the arguments and
  what each file affects. `branches`, `branch_members`, `items` and
  `members` hold the ways through them. `problems` holds diagnostics.

The outcome and the run in `experiments` help a reader find a disagreement
after its review is done. Source text, exchanges, recordings and run
histories stay in their own files.

## Explore

The Explorer reads a project in a browser. `serve` gives a live reading on
this machine, and `export` writes one page that works without a server.
What a reader sees is defined in [the Explorer contract](reader.md).

```text
forma-explorer serve [--project DIR] [--port N]
forma-explorer export [--project DIR] OUT
```

**Serve.** It listens on loopback only. The printed address carries a fresh
token in its fragment, and the API takes it as a bearer token. A request
has to be a `GET` from the same origin with the serving host. Project data
never enters the built assets. A detail names its generation. When that
generation is gone, the reply is 409 and the reader decides when to
refresh.

A complete reading stays available while the next one is prepared and after
a failure. The two latest are kept in memory, each with its
interpretation, runs and review reasons. A detail and its summary name the
same theory. Verified run data can be reused while every byte still
matches. Definitions, models, observations, findings and Intent context are
read fresh, including a changed file with the same size and time.

**Export.** It reads the files itself and ignores any open tab. It writes
one `index.html` to a new or empty folder outside the project, with the
script, the styles and the data inside it and a content policy that allows
that script and no network request. It refuses to overwrite an export, and
it refuses a page that would contain the absolute path of the project.
Read the models, histories, linked text and observations for anything
sensitive before sharing the page.
