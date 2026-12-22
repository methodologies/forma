# Commands

`forma help` prints the same forms, and `forma help COMMAND` adds advice.
Words in capitals stand for values. Quote prose and paths with spaces.
Separate several IDs with commas and no spaces.

```text
forma [--project DIR] [--area PATH] [--json] COMMAND …
```

| Option for every command | Effect |
| --- | --- |
| `--project DIR` | Uses DIR as the project root. Without it, Forma [looks upwards](../../spec/project.md#boundary) from the working directory. |
| `--area PATH` | Limits the work to one area, which is a `forma/` folder, named from the root. Imports and citations can still reach outside it. |
| `--json` | Prints [structured output](output.md). |
| `--help`, `--version` | Prints help for the command, or the version. |

THEORY accepts any [selector](../../spec/project.md#tree). A name that
several areas use needs its area. `./delivery` names the one at the root.

| Purpose | Commands |
| --- | --- |
| [Start](#start) | `root`, `init` |
| [Find the way](#find-the-way) | `areas`, `system`, `view`, `map`, `subject`, `index` |
| [Read components](#read-components) | `component`, `behaviours`, `properties`, `assumptions`, `behaviour`, `property`, `assumption`, `context` |
| [Read evidence](#read-evidence) | `read`, `compare`, `runs` |
| [See what is open](#see-what-is-open) | `review`, `gaps`, `impact` |
| [Run](#run) | `trial`, `run`, `observe`, `replay`, `generate` |
| [Curate](#curate) | `keep`, `prune` |
| [Judge](#judge) | `find`, `confirm` |
| [Work with Intent](#work-with-intent) | `checks`, `handoff`, `link`, `unlink`, `propose`, `intent` |
| [Guides and tools](#guides-and-tools) | `guide`, `help`, `version`, `explore` |
| [Other programs](#other-programs) | `forma-explorer`, `forma-toolchain` |

## Start

### root

```text
forma root [TITLE]
```

Creates `forma/view.json` in the current directory or in `--project DIR`
and makes that folder the root of a project. Refuses to replace one, and
refuses `--area`.

### init

```text
forma init NAME [TITLE] [--example] [--topic TEXT] [--about ID[,ID]]
```

Creates a theory in the area of the current directory. Prints the root, the
files it made, any theory elsewhere with the same name and a command to go
on with. The first theory of a project also creates `forma/view.json`, which
marks the root. Refuses an existing destination.

The folder is `forma/NAME`, or `forma/theories/NAME` in a [project that
groups its theories](../../spec/project.md#new-theories).

| Option | Effect |
| --- | --- |
| `--example` | Copies the starter with a working model and three experiments. |
| `--topic TEXT` | Sets the topic used for grouping. |
| `--about ID[,ID]` | Names participants or interactions that are already declared. |

## Find the way

### areas

```text
forma areas
```

Prints the root, each `forma/` folder and the full paths of its theories.
Folders that cannot be opened come last, as in every reading of the whole
project.

### system

```text
forma system [ID]
```

Lists the outermost [participants](../../spec/system.md) and says how many
components each contains. JSON lists every participant and interaction. With
an ID, shows what is inside it, its neighbours, its files and its
theories.

### view

```text
forma view [theories|checks|subjects|files|review] [--tree] [--under PATH] [--theory THEORY] [--group NAME] [--filter TEXT]
```

Follows the [project's own views](../../spec/map.md#the-project-view). On its
own, lists them. With a page, lists entries. The page is `theories` when a
filter is given without one.

| Option | Effect |
| --- | --- |
| `--tree` | Lists every branch path with its number of theories. |
| `--under PATH` | Selects a branch, on any page. |
| `--theory THEORY` | Keeps entries related to one theory. |
| `--group NAME` | Keeps one group of the page. |
| `--filter TEXT` | Keeps entries that contain every word, in any case. |

### map

```text
forma map [THEORY]
```

Follows the [declared connections](../../spec/map.md) from Intent through
models and observations to conclusions. With THEORY, leaves out other users
and problems elsewhere.

### subject

```text
forma subject TYPE:ID
```

Compares the meanings of one term in every component and every theory that
defines it. The types are `entity`, `state`, `action`, `model`, `property`
and `assumption`.

### index

```text
forma index [--rebuild]
```

Reports the location, format, counts and state of the [local
index](project-tree.md#the-local-index). Covers the whole project and
refuses `--area`.

| Option | Effect |
| --- | --- |
| `--rebuild` | Builds the index again from the project files. |

## Read components

### component

```text
forma component COMPONENT
```

Shows the responsibility of a component, its behaviours, properties and
assumptions, and the entries of others that involve it.

### behaviours, properties and assumptions

```text
forma behaviours [COMPONENT]
forma properties [COMPONENT]
forma assumptions [COMPONENT]
```

Lists one kind of entry for a component, or for the whole project.
Properties show their origin and what findings say. Assumptions show the
event that would make them false. What a theory states only for itself
follows below, for the theories that concern the component.

### behaviour, property and assumption

```text
forma behaviour COMPONENT/ID [--details]
forma property COMPONENT/ID [--details]
forma assumption COMPONENT/ID [--details]
```

Shows [one entry](../../spec/accounts.md#following-evidence). A property
comes with the exact text each experiment checked and what broke it. An
assumption comes with those who depend on it.

| Option | Effect |
| --- | --- |
| `--details` | Adds the experiments, their scope and limits, bindings and sources. |

### context

```text
forma context COMPONENT [--save]
```

Shows the current and the saved wording of the component's [Intent
references](../../spec/accounts.md#intent-context). Refuses to save while a
file of that component is blocked.

| Option | Effect |
| --- | --- |
| `--save` | Replaces the component's sealed `intent.json` with the current wording of every reference. |

## Read evidence

### read

```text
forma read [THEORY [EXPERIMENT [--path N] [--step N]] [--run NAME] | THEORY --model ID | THEORY --finding ID]
```

Without THEORY, summarises the theories. With THEORY, gives its
conclusions, results and conditions. The other forms [focus on one
thing](../../spec/map.md#a-focused-reading).

| Option | Effect |
| --- | --- |
| `--run NAME` | Uses that saved run instead of the selected one. Without EXPERIMENT, prints the whole record. |
| `--path N` | Shows one history of the answer, counted from 1. The default is the first, or the original failure of a drive test. |
| `--step N` | Shows one step and the one before it, counted from 1. The initial state or reset is step 1. |
| `--model ID` | Follows a model to its experiments, imports and other users. |
| `--finding ID` | Shows a conclusion with the exact answers it cites, what each one checked and what nothing here breaks today. |

### compare

```text
forma compare THEORY EXPERIMENT THEORY EXPERIMENT [--left-run NAME] [--right-run NAME] [--left-path N] [--right-path N]
```

Puts two saved answers side by side and reports the [first
difference](../../spec/map.md#two-histories). Runs nothing. The order of
object members and blank lines make no difference. A trace compares only
observed fields.

| Option | Effect |
| --- | --- |
| `--left-run NAME`, `--right-run NAME` | Uses that run on one side. Required when several independent runs answer the experiment. Two runs of one experiment need both, because each side shows the answer in use otherwise. |
| `--left-path N`, `--right-path N` | Chooses a history on one side and turns off the automatic choice. |

### runs

```text
forma runs THEORY
```

Lists the runs in the reading and every reason each one stays.

## See what is open

### review

```text
forma review [THEORY] [--strict]
```

Lists outstanding work with the
[state](../../spec/evidence.md#states-of-an-experiment) of each item, both
versions of a changed sentence and the next command. For an edit elsewhere in
a record of Intent it names the record alone. A last line counts what
`forma gaps` would list, kind by kind.

| Option | Effect |
| --- | --- |
| `--strict` | Exits with 1 on outstanding work or when no theory was selected. Gaps do not count. |

### gaps

```text
forma gaps [THEORY]
```

Lists [what the argument leaves open](../../spec/map.md#gaps-in-the-argument).
A complete reading of the project adds properties and assumptions of
components that nobody examined, circular reasons and participants without
a theory.

### impact

```text
forma impact [FILE… | --base REV]
```

Lists what [could be affected](../../spec/project.md#changed-files) by a
change to the files. Begins with the assumptions that rest on them. Without
FILE, takes the changes in the Git worktree since HEAD. A FILE starts from
the working directory, or from DIR with `--project DIR`, and may be missing.

| Option | Effect |
| --- | --- |
| `--base REV` | Compares the worktree with that commit. |

## Run

`trial`, `run` and `generate` need `FORMA_SPOCK`, and proofs need
`FORMA_Z3`. `--allow-exec` permits project code to run. Without it, a
command that would run any refuses before it starts.

### trial

```text
forma trial THEORY [EXPERIMENT…] [--source FILE] [--target MODEL] [--allow-exec] [--strict]
```

Runs the experiments, or all of them, and saves nothing. Prints each answer
with the [exact property and the conditions](../../spec/evidence.md#runs) it
rests on, and says whether it agrees with every saved run of the same
inputs. A trace checks its saved file, and names watched files that have
changed since it was first judged.

| Option | Effect |
| --- | --- |
| `--source FILE` | Replaces the entry source of one experiment with a file named from the project root. |
| `--target MODEL` | Replaces the target of one experiment. For a drive test, the test block in the source has to select it too. |
| `--allow-exec` | Permits drive tests. |
| `--strict` | Exits with 1 when an answer is unexpected, differs from a saved run or cannot be compared with the saved runs, and when an [expected failure has moved](../../spec/evidence.md#states-of-an-experiment). |

### run

```text
forma run THEORY [EXPERIMENT…] --name NAME [--keep TEXT] [--allow-exec] [--strict]
```

Runs the experiments in the given order and saves all answers or none.
Prints what a trial prints. A last line appears when nothing has broken one
of these properties, when a fault is aimed at another property, or when
nothing could end one of the assumptions.

| Option | Effect |
| --- | --- |
| `--name NAME` | Names the run. It starts with a lower-case letter, has at most 64 lower-case letters, digits and hyphens and is new in this theory. |
| `--keep TEXT` | Keeps the run as a contrast, for this reason. |
| `--allow-exec` | Permits drive tests. |
| `--strict` | Exits with 1 when an answer is unexpected. The run is saved either way. |

### observe

```text
forma observe THEORY EXPERIMENT [OTHER] --allow-exec [--ndjson]
```

Runs the [recorders](../../spec/evidence.md#fresh-recordings) of one or two
trace experiments. Compares each result with its file and the two with each
other. Saves nothing.

| Option | Effect |
| --- | --- |
| `--allow-exec` | Permits the recorders to run. Required. |
| `--ndjson` | Prints one recording and nothing else. Cannot be combined with OTHER or `--json`. |

### replay

```text
forma replay THEORY EXPERIMENT [--run NAME] [--failure | --episode N] --allow-exec
```

Sends the [saved requests](../../spec/evidence.md#replaying-requests) of a
drive test to today's driver and compares the replies. Saves nothing.

| Option | Effect |
| --- | --- |
| `--run NAME` | Uses that run. Without it, uses the selected one. |
| `--failure` | Repeats the original failing episode. |
| `--episode N` | Repeats one episode, counted from 1. |
| `--allow-exec` | Permits the driver to run. Required. |

### generate

```text
forma generate THEORY EXPERIMENT [--seed N] [--steps N]
```

Prints a possible history of the model as NDJSON. It is evidence about
nothing but the model. A target that asks for a witness is refused, because
it needs a search.

| Option | Effect |
| --- | --- |
| `--seed N` | Chooses the history. The default is 0. |
| `--steps N` | Limits its length. The default is 20. |

## Curate

### keep

```text
forma keep THEORY NAME --because TEXT
```

Keeps a saved run as a [contrast](../../spec/evidence.md#retention). The run
and the selected answers stay as they are. Refuses a missing run and one
that already has a reason.

| Option | Effect |
| --- | --- |
| `--because TEXT` | The reason a later reader sees. Required. |

### prune

```text
forma prune THEORY [--release NAME] [--apply PLAN]
```

Previews the runs that nothing uses and prints the command that would
remove them. Writes nothing without `--apply`.

| Option | Effect |
| --- | --- |
| `--release NAME` | Considers one run, and sets aside its reason, its notes about an edited expectation, another outcome or another failure, and reviews of removed experiments. |
| `--apply PLAN` | Removes exactly the previewed files. Refuses when anything differs. A plan is valid for this checkout, theory and `--release`. |

## Judge

### find

```text
forma find THEORY NAME --on ID[,ID] --conclusion TEXT --because TEXT --reopen TEXT [--from THEORY#FINDING[,…] | --clear-from] [--supports REF[,REF]] [--challenges REF[,REF]] [--clear-judgements] [--replace]
```

Saves a [finding](../../spec/evidence.md#findings). Each experiment has to be
`current` or `unexpected`. No command removes one. [Delete its
file](../how-to/review.md#settle-each-item) to withdraw it.

| Option | Effect |
| --- | --- |
| `--on ID[,ID]` | The experiments it rests on. Required. On a replacement, the output names each one that is no longer cited. |
| `--conclusion TEXT` | The conclusion. Required. |
| `--because TEXT` | The reasoning. Required. |
| `--reopen TEXT` | What would reopen it. Required. |
| `--from THEORY#FINDING[,…]` | Other findings it relies on, looked up in the whole project. |
| `--clear-from` | Removes them on a replacement. Omitting both keeps them. |
| `--supports REF[,REF]`, `--challenges REF[,REF]` | Properties or assumptions, as `COMPONENT/ID`, that a named experiment examined. On a replacement, giving either replaces both lists, and the output names each position that went. |
| `--clear-judgements` | Removes both lists on a replacement. |
| `--replace` | Revises an existing finding. Every required option has to be given again. |

### confirm

```text
forma confirm THEORY (experiment ID…|finding ID|link ID) --because TEXT [--by NAME] [--intent-root DIR]
```

Records that [one judgement](../../spec/evidence.md#confirmation) still holds
after a change. Several experiments can be named when `review` groups them
under one shared change. All are checked before the first is written.

| Option | Effect |
| --- | --- |
| `--because TEXT` | Why it still holds. Required. |
| `--by NAME` | Who says so. |
| `--intent-root DIR` | The collection of a link, when several share the Check ID. |

## Work with Intent

`--intent-root DIR` names the folder that contains `intent/`, from the
project root. Without it, a command takes the [nearest
collection](../../spec/checks.md#the-collection).

### checks

```text
forma checks [FILTER] [--linked | --all] [--intent-root DIR]
```

Counts the Checks of one collection by layer. With FILTER, lists the ones
that match. FILTER is a layer with a colon, or words that all have to appear
in the ID or in the sentence of the Check.

| Option | Effect |
| --- | --- |
| `--linked` | Lists Checks with a link in this selection. |
| `--all` | Lists every Check. |
| `--intent-root DIR` | Chooses the collection. |

### handoff

```text
forma handoff THEORY|CHECK [--intent-root DIR]
```

Gathers an argument for someone else, from a theory or from a full Check
ID. Includes the conclusions, the exact properties behind them, the
conditions, the outstanding work, the contrasts and what stays open. A Check
comes with its conditions and, when its words have changed, with each
sentence as it was at linking and as it stands now.

| Option | Effect |
| --- | --- |
| `--intent-root DIR` | Chooses the collection of a CHECK. |

### link

```text
forma link THEORY CHECK --on ID[,ID] (--because TEXT | --renew) --limits TEXT [--relies ID[,ID] | --clear-relies] [--intent-root DIR]
```

Creates or replaces the [link](../../spec/checks.md#making-a-link) between
experiments and one Check. Prints what a replacement removed.

| Option | Effect |
| --- | --- |
| `--on ID[,ID]` | The whole list of experiments. Required. |
| `--because TEXT` | The reason. Required for a new link. |
| `--renew` | Keeps the reason of the link at this root. |
| `--limits TEXT` | What stays open. Required. |
| `--relies ID[,ID]` | Other Intent records the reason depends on. Omitting it keeps them. |
| `--clear-relies` | Removes them. |
| `--intent-root DIR` | Chooses the collection. Required when the Check is already linked outside the nearest one. |

### unlink

```text
forma unlink THEORY CHECK [--intent-root DIR]
```

Removes one link and nothing else.

| Option | Effect |
| --- | --- |
| `--intent-root DIR` | Chooses the link, when several share the Check ID. |

### propose

```text
forma propose THEORY FINDING --layer LAYER [--text TEXT]
```

Prints a draft for an owner of Intent. Writes nothing.

| Option | Effect |
| --- | --- |
| `--layer LAYER` | `behavior`, `assurance`, `blueprint`, `description` or `discipline`. Required. |
| `--text TEXT` | The proposed wording. The default is the conclusion of the finding. |

### intent

```text
forma intent ...
```

Runs the bundled Intent command. Everything after `intent` belongs to it,
and it keeps its own output and exit status. It can write files. Place
`--project`, `--area` or `--intent-root` before `intent`.

## Guides and tools

### guide

```text
forma guide [TOPIC [FLOW]]
```

Lists the installed guides, with a line about each. With `TOPIC` it prints
one. A link on a printed page names the command that leads there. Only
`forma guide flows` takes a second name.

### help

```text
forma help [COMMAND]
```

Prints every form, or one form with advice.

### version

```text
forma version
```

Prints the version and the digest of the source.

### explore

```text
forma explore --json
```

Prints the reading that the Explorer shows. It is always JSON.

| Option | Effect |
| --- | --- |
| `--json` | Accepted and redundant. |

## Other programs

```text
forma-explorer serve [--project DIR] [--port N]
forma-explorer export [--project DIR] OUT
```

`serve` prints a private local address and runs until it is stopped. The
port is from 1 to 65535, or free when omitted. `export` writes one page to
a new or empty folder outside the project. See the [service
contract](../../spec/project.md#explore).

```text
forma-toolchain [--archive FILE] [--into DIR] [--json]
```

Installs the pinned model checker. See [Spock, Z3 and their
limits](toolchain.md).

## Exit status

| Status | Meaning |
| --- | --- |
| 0 | The request completed. The outcome may still be unwelcome, so read it. |
| 1 | The request was refused, or `--strict` found something. |

`forma intent` keeps the status of the Intent command.
