# Commands

Use `forma [--project DIR] COMMAND [--json]`. The current directory is
the project root unless you select another with `--project`. Forma
requires an existing directory and refuses a symbolic link as the root.
Relative input and output paths on the Forma command line resolve from
your working directory.

[Examinations](#examinations), [Intent Checks](#checks-and-examinations)
and the [design argument](#design-ceremony) work independently. You can
start in an empty folder. `forma --help` lists the starting commands and
`forma --version` prints the package version and source digest. Use help
and version on their own. They accept no other arguments and read no project.

For project commands put `--project DIR` before or after the command.
Forma refuses unknown commands, unknown or repeated options, missing
values and extra arguments. Output is text by default. Use `--json` before
or after the command for one object on standard output.
`forma explore` requires it. Put `--project` before
[`intent`](#checks-and-examinations), which handles its own arguments,
streams and exit status.

The [exit status](../../spec/project.md#commands) describes the request.
Success exits 0, including when a tool returns a counterexample or an
inconclusive result. A refusal exits 1. In JSON, `refused` lists the
reasons. Each identifies the check, gives a message in `says` and names
the file, entry or field where applicable. A counted
[design answer](#supply-work-and-make-decisions) has its own refusal format.

## Examinations

`NAME` identifies an examination in this project. `ID` on `examine`
identifies one native question within it. `N` is a positive decimal
revision number without leading zeroes. [Native questions](native-questions.md)
defines names, files, subjects and operations.

### Read the evidence

| Command | Printed reading | Selection with `--json` |
| --- | --- | --- |
| `forma read` | Current concerns, revisions, link and citation warnings, question outcomes and a subject index. | The whole [project reading](../../spec/checks.md#reading), including earlier revisions, native files, reports and available Checks. |
| `forma read NAME [--revision N]` | The concern, saved links, definitions and transitions. Each question gives its scope, assumptions, limits, latest matching answer and earlier outcomes in this revision. | One examination at the selected revision, its history up to that point, subjects and linked Checks. The current revision is the default. |
| `forma subject ID` | The [typed subject](native-questions.md#subjects-and-transitions), direct dependencies and uses, local meanings, source lines, related transitions and bound questions. | One entry in `subjects` and the complete examinations that declare it, including their other questions and linked Checks. Use `subjects[0].questions` for the bound operations. |
| `forma handoff NAME` | The current examination, available linked Checks, proposed next actions and the limits of the evidence. | The named reading with `next` and `limit`. |

These commands run no formal tool and create no project files. An empty
project gives an empty reading. An unknown name, subject or revision is
refused. `--revision` requires a name. Earlier revisions have no live links.

The summary marks an answer from a different revision with `from revision N`.
`earlier build` calls for a fresh run. `no run` means no run matches the
question and its inputs. The detailed reading gives the tool version,
time, Forma build and any steps. Inspect [the stored answer](native-questions.md#reading-a-stored-answer)
to compare the original wording and earlier runs.

### Save, recover and run

| Command | Effect | Successful JSON |
| --- | --- | --- |
| `forma init NAME "Design concern"` | Create revision 1 with the stated concern and no native files or operations. Refuse an existing name. | `name`, `revision`, `changed` and question IDs in `questions` |
| `forma save DIR [--replace N]` | Save an [authoring folder](native-questions.md#authoring-folder) as a new examination or revise the named one. Validate the inputs without running a tool. | The same fields as `init`. An identical save gives `changed: false`. |
| `forma unpack NAME DIR [--revision N]` | Copy the selected manifest and native files to a new folder. The default is the current revision. Even an empty existing destination is refused. | `name`, `revision` and filenames in `files` |
| `forma examine NAME [ID]` | Run the selected question or all questions in order on the current stored revision. Append the answers to that revision. | `name`, `revision` and the questions and results from this invocation in `questions` |

A new name starts at [revision 1](../../spec/checks.md#attachment).
For an existing name, a change to the manifest, native files or cited
design hashes creates the next revision and requires `--replace N`.
Forma checks a supplied number even on an identical save. If another
writer changed the record, read it and reconcile the changes before
saving. Unpacking recovers editable inputs. Use `read` for runs and links.

**Run only models you trust.** Inspect all the files before execution.
An examination with no native questions cannot run. A missing tool or
an invalid report can cause refusal even after a successful save. A
refused batch adds no runs. Any answer still visible came from a previous
run. Check the [tool requirements](native-questions.md#inputs-and-limits)
and the reported reason before retrying.

## Checks and examinations

Intent owns Checks, the methods and tests in force, and reports about
the software. An examination can address several Checks. A Check can
draw on several examinations. Each pair has its own reason and its own
review status. Use the full ID from `forma checks` for `CHECK`.

| Command | Effect |
| --- | --- |
| `forma checks` | List available Check IDs, claims and linked examinations. Show examinations with links that need attention. With `--json`, return the same full project reading as `forma read --json`. |
| `forma checks CHECK` | Read the Check's source, claim, conditions, evidence, limits, declared and effective methods, active tests and linked examinations. |
| `forma handoff CHECK` | Read that Check across its examinations and add `next` actions and a `limit`. Both this command and `checks CHECK` select only links to this Check. JSON includes the examinations' native files, history and reports. |
| `forma link NAME CHECK --because TEXT [--relies ID,ID]` | Explain the connection to a live Check. Save the current claim and revision with any additional Intent record IDs. Repeat after review to replace that link. |
| `forma unlink NAME CHECK` | Remove just this link, even if Intent is absent. Keep the examination, its runs and the Check. Refuse a pair with no link. |
| `forma [--project DIR] intent …` | Run the bundled Intent 0.3.0 command in the selected folder. Put `--project` before `intent`. Intent receives the remaining arguments and streams, and Forma returns its exit status. |

`forma intent start` creates Intent explicitly. By default Intent inspects
code across the project. Repeat `--code-root PATH` on `start` to select
specific files or folders. Use `forma intent --help` for commands and
`forma intent guide` for record forms. `forma intent checks --list` shows
which Checks a change selects and why, including individual Checks named
by folder rules. Omit `--list` to request a report form too. `forma checks`
lists the whole project regardless of the changed paths.

Forma reads Intent at the exact project root with indexing disabled.
Warnings permit reading. If Intent is unavailable, check for an enclosing
project, unsafe paths or errors reported by `forma intent validate`.
The examinations and design argument remain available.

`--because` takes nonblank text. `--relies` takes one or more distinct
record IDs separated by commas without spaces. Forma always tracks the
owning record. Supply the full additional list on renewal. Omitting it
clears those additional dependencies. With `--json`, `link` returns
`name`, `check`, `revision`, `because` and `relies`. `unlink` returns
`name` and `check`. Neither command adds an examination revision. Renewing
or removing a link discards its previous reason and dependencies.

| [Link status](../../spec/checks.md#intent) | Interpretation and action |
| --- | --- |
| `current` | The linked revision and tracked Intent dependencies match. Judge whether the model still represents the behaviour. |
| `review` | The revision, Check text, section, declared or effective method, active test ties or a record's meaning changed, or a dependency is missing. Read the reasons before renewing the link. |
| `missing` | Intent is readable but the Check is gone. Compare the saved claim with the records in force. |
| `unavailable` | Intent is absent or unreadable. Restore access to compare the saved claim with the live Check. |

A saved link keeps the original claim visible when the live Check is
missing. Forma refuses an ID with neither a live Check nor a saved link.
Moving the Check's file alone preserves the link. Forma compares the
saved and current records, so an identical restoration can hide a
deletion. A test's implementation can change while its tie stays the same.

Linking changes no native answer, design standing, test tie or Check
report. A handoff keeps opposing results visible and gives no combined
verdict. [Apply each Check](../how-to/review-a-check.md) separately in
Intent using the method in force.

## Design ceremony

The design argument starts from the developer's [brief](../../spec/design.md#brief).
`forma missing` names the work. The developer makes the
[intake decision](../../spec/decisions.md#intake) once, setting scope and
[allowances](settings.md). The design uses its own models, questions,
evidence and decisions. `forma examine` grants no design standing and
opens no design surprise.

### Read the account

| Command | Reading | Output |
| --- | --- | --- |
| `forma missing` | List [items](items.md) by supplier, with prerequisites, this machine's allowance and reasons for refused answers. | [`here` and `items`](../../spec/presentation.md#missing-output) |
| `forma account [KEY]` | Read [standing](../../spec/account.md#standing), evidence and missing work for the project, a part or span by key, or a lifecycle, journey, claim, premise or choice by `PART-OR-SPAN/KIND/KEY`. | [Account](../../spec/presentation.md#reading) |
| `forma box` | List [established claims](../../spec/account.md#box) with bounds, premises and mechanisms from repairs by model. A claim still labelled `accepted` appears separately once all premises on its page are carried. Establishment takes precedence. Include carried premises, falsifiers and limits. | [Markdown or JSON](../../spec/presentation.md#box-output) |
| `forma diff [COMMIT-OR-DIR]` | Compare [two accounts](../../spec/account.md#diff) using their recorded versions. An existing directory takes precedence over a commit. The default is the commit that added the latest decision. | [Stale work, changed outcomes, opened and closed items, and decisions waiting](../../spec/presentation.md#diff-output) |

### Supply work and make decisions

| Command | Effect | Output |
| --- | --- | --- |
| `forma give ITEM DIR` | Write a [packet](../../spec/door.md#forma-give) for an agent into a new or empty folder outside the project. An Explain packet may require [replay](../../spec/evidence.md#rerun) to recover local output. | [Files, differences and any replay problem](../../spec/presentation.md#give-output) |
| `forma answer ITEM DIR --provider NAME --model NAME --session ID` | Check an [answer](../../spec/door.md#forma-answer) from the agent's own folder outside the project. Record accepted files with receipts or give reasons for refusal. | [Acceptance, paths, reasons and spending](../../spec/presentation.md#answer-output) |
| `forma run` | Run [design questions due](../../spec/evidence.md#forma-run) on TLC, Alloy and the lifecycle engine within the local allowance. Record evidence and open a surprise for each new, unruled mismatch on an ordinary question. | [Progress as text, or one final JSON object](../../spec/presentation.md#run-output) |
| `forma show KIND [ON] [--words TEXT \| --from FILE]` | [Show the decision](../../spec/decisions.md#forma-show) and its options. Forma returns a token except for `intake` and `allow`. | [Showing, options, pins and token](../../spec/presentation.md#show-output) |
| `forma decide KIND [ON] [OPTION …]` | [Record the decision](../../spec/decisions.md#forma-decide) with the [options for its kind](decisions.md). | [Decisions recorded and files written or removed](../../spec/presentation.md#decide-output) |

**Answers.** A missing argument, a path that fails to name a directory,
the [clock rule](../../spec/door.md#clock) or an exhausted allowance
can stop an answer before it counts. JSON then gives `refused`. Forma
counts the submission before checking the folder's location and contents.
A subsequent refusal spends one answer, leaves the design record intact
and gives `accepted: false` and `reasons` in JSON. `forma missing` shows
reasons kept on this machine.

**Runs.** Inspect `skipped` in the JSON even after exit 0. A missing
toolchain, exhausted allowance or open surprise can leave work outstanding.
An open surprise blocks its question until the developer rules.
A rerun due solely to changed versions and an Explain replay spend no
allowance. A replay changes no tracked evidence. Design writers share
a [lock](../../spec/door.md#lock). A tracked time more than a minute
ahead of this machine's clock blocks design writes.

**Decisions.** At a terminal, `decide` can show the decision and prompt
for the choices and name. If either input or output is outside a terminal,
supply `--by NAME`, the required options and the declared session.
An agent acting as developer must always supply `--provider`, `--model` and
`--session`, including at a terminal.

Pass the token from `show` as `--shown TOKEN` when the kind takes one.
If the material shown has changed, Forma refuses the token. Read the
decision again before submitting it.

## Explorer and toolchain

`forma explore --json` prints the [graph](../../spec/account.md#explorer-graph)
and exits. Its `formal` field equals `forma read --json`. Both design
readings share it. `modes.here` judges design evidence with local versions.
`modes.recorded` uses the versions in each evidence file. Neither mode
runs an engine or makes a decision.

| Command | Effect |
| --- | --- |
| `forma-explorer serve [--project DIR] [--port N]` | Serve one project on `127.0.0.1`. Open the complete URL the command prints and keep its token private. The OS chooses the port unless you specify 1–65535. |
| `forma-explorer export [--project DIR] DEST` | Write a self-contained `index.html` in a new or empty folder outside the project. It includes both design readings, saved revisions, native sources and reports. Review the contents before sharing. |
| `forma-toolchain` | Fetch the pinned Java runtime, TLC and Alloy on macOS with Apple silicon. Check each download's size and SHA-256 and unpack the runtime. The command reads no project. |

See [Explore a project](../how-to/explore-a-project.md) for live and
offline readings and [The toolchain](toolchain.md) for installation
paths and optional executables.

## Who runs what

- A reader can inspect saved examinations, Checks and the design account.
  An author can save or revise examinations, run trusted models and
  explain or remove links.
- An agent uses `give` and `answer` for design work. An explanation
  requires a session that did not write the model. A developer or an
  agent can run the design questions. `run` requires no session.
- Only the developer, a person or an agent entrusted with that role,
  records decisions. A [session](../../spec/door.md#sessions) is the
  combination of `--provider`, `--model` and `--session`. It cannot both
  submit counted answers and decide. A counted refusal bars that session
  from deciding in this project copy. Refusal for lack of allowance leaves
  the session unrecorded.
