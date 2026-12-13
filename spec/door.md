# The door

An [agent](SPEC.md#agents) submits work on a [design argument](SPEC.md#the-record)
through `forma answer`. Forma checks the submission against the current
project. Acceptance records the files and their receipts. Refusal leaves
the tracked record unchanged. A refused answer can still spend allowance
and leave a local record of the session and reasons.

This contract defines `forma give`, `forma answer` and the checks that
produce `change:<path>`. It specifies each `receipt`, the local files
in `work/`, the [Git files](door.md#copies) and coordination of writers.
[Presentation](presentation.md#outputs) defines command output. Paths
are relative to the [project folder](project.md#commands) unless specified
otherwise. Byte order means UTF-8 byte order.

<a id="door"></a>

## The door

A design argument starts with a brief. The agent chooses an [item of
missing work](account.md#items) from `forma missing`, obtains its inputs
with [`forma give`](door.md#forma-give) and prepares the answer in a
separate folder. [`forma answer`](door.md#forma-answer) accepts only
items an agent can supply, including the additional witnesses and faults
described below. [Design runs](evidence.md#forma-run) answer the generated
questions. Only the [developer](SPEC.md#the-developer) makes decisions,
through [`forma decide`](decisions.md#forma-decide). No agent's answer
may contain a decision or evidence.

A [named examination](SPEC.md#examinations) can stand alone. Its author
prepares a manifest and any native files, saves revisions and can run
one or more operations with [`forma examine`](checks.md#tools). Its
typed subjects, native answers and optional [Intent links](checks.md#intent)
belong to the examination. They supply no design item, confer no design
standing and open no design surprise. Run only trusted models. Saving
an examination shares the [writer's lock](door.md#lock) with design
writes.

**Access to the project.** The developer may authorise an agent to
write `design/brief/` directly. For all other design work the agent
must work outside the project and use Forma commands for changes. The
agent must have no direct write access to the rest of the project or
to Forma itself. The environment must enforce this boundary. Checking
folder paths does not restrict a process's filesystem permissions.
The [checks on reading](door.md#read-checks)
can detect accidental edits. A writer with direct access can forge a
consistent file and its receipt, name or digest. Forma cannot authenticate
that writer or verify the declared session.

<a id="forma-give"></a>

## `forma give`

`forma give <item> <folder> [--json]` writes a [packet](door.md#gives)
for one item. It records no request, reserves no work and [spends no
allowance](door.md#spent).

| Argument | Requirement |
| --- | --- |
| `<item>` | Use the exact name from `forma missing`. The [item](account.md#items) must be missing now and list an agent as a supplier of an [answer](door.md#answer-holds). This includes a [`change:<path>`](door.md#change) for a file an answer can supply. The exception for additional slots follows below. |
| `<folder>` | Resolve the path from the caller's working directory. After resolving symbolic links in the existing path, the destination must be outside the project, distinct from the project folder itself. It must be absent or an empty directory. Forma creates an absent directory. |

**Further witnesses and faults.** Both `forma give` and `forma answer`
also accept `slot:<the claim's folder>/witness` or `/fault` when the
generic item is absent from the list. Omit the leading `models/` from
the folder. The model must be usable and the claim's encoding on it
must be a current property. The answer must use a key unused by an
accepted slot of that kind for the claim on that model. The [slot
rules](models.md#owed) and the freeze still apply.

Forma checks for missing arguments, then checks the folder, then the
item. A dangling symbolic link at the destination is an existing entry
that fails the directory check. Forma [reads the design](door.md#read-checks)
with the local allowance and [refusals](door.md#scratch) in `work/refused/`.
It reads its own contracts and Base pages. For Explain it also inspects
[`runs/`](evidence.md#runs). Only a required Explain replay takes the
[lock](door.md#lock) and writes in the project. Forma writes the packet
files in byte order of path and [reports the contents](presentation.md#give-output)
with exit status 0. With `--json` it gives `item`, the absolute `folder`,
`files` as a list of `{path, sha256}` and `differ`, an empty list when
no differences were found. A replay problem can add `cannot`.

Forma refuses without writing if an argument is missing or empty, the
item or destination fails the rules above, the [clock](door.md#clock)
blocks a required replay or a [general command check](project.md#commands)
fails. It prints the reasons and exits 1. With `--json` the refusal is
`{"refused": [<reason>, ...]}`. An unavailable replay after these checks
has a different effect, described below.

<a id="gives"></a>

## What Forma gives

A **packet** contains the selected project inputs, the applicable
contracts, Base and `item.json`. Copy each available input once, with
its current bytes at its project path (`design/…`, `models/…` or `runs/…`).
A file can help an agent correct a change even when it counts for
nothing in the record. A packet does not certify the files it contains.

### Project inputs

| Kind | Project files |
| --- | --- |
| Restate | Every regular file under `design/brief/`, including the [documents and supplied sources](design.md#brief) with their provenance, and every page under `design/` outside `design/brief/`. The brief copy includes non-Markdown files and skips symbolic links, even when the brief reader follows a link to an external document. |
| Model | `design/README.md` and every page in each part's folder for the parts the [model covers](engines.md#model-md) or the item names. Include each thing page [filed in a span](design.md#filing) whose nonempty set of parts lies wholly within those parts. Include the named model's `model.md` and engine files where present. For `cover:`, `span:` and `express:`, include these files for every TLC and Alloy model. |
| Fill a slot | The page of the thing served and the pages of the entries it names. For each part involved include `actions.md`, `boundary.md` and every lifecycle page. Include `model.md` and the engine files where applicable, the other accepted slots in the same folder and the slot's own file if [owed again](models.md#slot-currency) or requested as a change. A misbehaviour witness uses the world row's part and slot folder. |
| Explain | The [surprise](evidence.md#surprises), the evidence for its reductions and weaker forms and, for a `path` or `path-to-<n>` surprise, the journey's `start` evidence at the same bounds. Include the inputs and local runs specified below. |
| Repair | The inputs for each possible [repair target](door.md#repair-answer). For a model target add every slot file on that model, including unaccepted files and slots for other claims. |

A lifecycle model has no `model.md` or engine files. Its key identifies
its part. For a Model answer, take the model from the question for
`unanswered:` and from the path for `change:`. If its `model.md` does
not count, use any parts recoverable by parsing the current bytes.
For `express:` the claim supplies the parts. For `cover:` and `span:`
the item names the parts directly.

If the item permits several answers, combine their inputs and contracts.
For example, `span:` gives both Restate and Model inputs. A `repair:`
for `property wrong` gives both the restatement and the model inputs.
The [answer's files](door.md#answer-holds) must still fit one kind and
one target.

### Explain inputs and replay

For `explain:<surprise>` use the named surprise. For a change to an
explanation or weaker form use the surprise with the same stem. If
that surprise is absent or does not count, `forma give` still supplies
the contracts, Base and `item.json`. It supplies no surprise inputs,
attempts no replay and omits `differ` from `item.json`. An Explain answer
cannot be accepted for that change until the surprise counts again.

For the surprise and each evidence file listed in the Explain row, take
the entries in its basis and the actions, world rows and lifecycles named
in its trace. Include their pages and each whole brief document or source
containing a [passage](design.md#passages) they cite. Include every
available project input named by those bases, the model's `model.md` and
engine files where applicable, and the accepted slots in the surprise's
own folder. A slot elsewhere enters only if a basis names it.

Include the regular files under `runs/<name>/` for the surprise's
**question** and for each reduction under its own name, excluding
`running.json`. These can include the composed inputs and raw engine
output. Weaker forms and the start question contribute evidence without
their run folders.

1. For the question and each reduction that counts, check that the
   `name` in its local `basis.json` identifies that run. Compare the
   [digest](evidence.md#basis) of `basis` in the run's `basis.json`
   with the digest of the basis in the corresponding surprise or reduction
   file. Matching both reuses the folder as it stands. Missing output alone does
   not trigger a rerun. The check ignores `running.json`.
2. If any name or basis is absent, unreadable as JSON or different, check the
   clock and take the writer's lock. [Replay](evidence.md#rerun) rechecks
   the surprise and the local bases under the lock. Rebuild each missing
   run from the files as they stand, using the reduction's recorded bounds
   where applicable. Replay can use a filled slot that is owed again.
   It can also use a [kept slot](models.md#slot-currency) on a model
   that is unusable for ordinary runs. Neither case requires a new
   Fill-a-slot answer before replay.
3. Compare each newly composed generated input with its recorded SHA-256.
   List its `runs/<name>/inputs/<file>` path in `differ` if its digest
   differs or the basis lacks that generated name. A difference does not
   prevent execution. Use the limits in the tracked file. Each run started
   replaces its own local run folder. Replay [spends nothing](door.md#spent),
   writes no evidence and opens no surprise.
4. If the surprise is no longer available, the question cannot be rebuilt
   or composed, or its toolchain is unavailable, Forma reports why and
   still supplies the packet. It continues with other available runs.
   The command's JSON gives the last such reason in `cannot`. Omit the
   local folder of each run that could neither be reused nor replayed.
   Keep the tracked files, the matching runs and the completed replays.
5. For a fresh replay, match the name, basis and finish time of that
   execution. Check the bytes of each selected `basis.json` again after
   collecting its folder. If the file disappears or changes, omit that
   folder and report the change in `cannot`.

A filesystem or execution error that interrupts `forma give` can leave
a partial packet or run folder. The CLI reports an uncaught error on
standard error and exits 1.

### Contracts and Base

Copy the following contracts under `forma/`. A link can refer to a
contract outside the packet.

| Packet | Contracts |
| --- | --- |
| Every packet | `door.md`, `account.md`, `presentation.md` |
| Restate | `design.md`, `forms.md`, `lifecycle-tool.md` |
| Model or Fill a slot | `models.md`, `engines.md`, `design.md`, `forms.md`, `evidence.md` |
| Explain | `evidence.md`, `engines.md`, `models.md`, `decisions.md`, `design.md`, `forms.md`, `lifecycle-tool.md` |
| Repair | The contracts for each target kind and `decisions.md` |

Copy every Base page under `base/`. Base gives advice. Forma copies it
without using it to check an answer.

### `item.json`

Forma writes the fields below in order, omitting the last three when
inapplicable. Use UTF-8, two-space indentation and a final line feed.

| Field | Value |
| --- | --- |
| `item` | The [item](account.md#items) from `forma missing --json`, including any `found` or `waits`. For an unlisted further slot, use its generic name as `item`, `[{"by":"agent","answer":"slot"}]` as `supply`, the name without `slot:` as `on` and `"further"` as `why`. |
| `confirmed` | Each [unit](design.md#units-and-pins) with [confirmation in force](decisions.md#in-force) represented by an entry on a supplied page, as `{name, pin}` in name order. Include the confirmed `parts` unit when `design/README.md` is given. |
| `picks` | Each pick in force on a supplied choice or on one posed by a supplied lifecycle, including a cell already filled by the pick. Give `{choice, journey, cells}` in choice order. Use the single journey name when there is one, otherwise the list of generated journey names. The [cell effects](lifecycle-tool.md#as-read) give `lifecycle`, `phase`, `action`, `case`, `choice`, `pick` and `outcome`. |
| `struck` | The [strikes](decisions.md#carry) in force for parts whose pages are given, in name order. Select exclusions before testing independent support for the carry. |
| `refused` | For each [refusal kept here](door.md#scratch), the list of reasons, oldest refusal first. Use `[]` when there are none. |
| `journey` | For a slot or surprise concerning a [journey added by Forma](design.md#code-journeys), its text in journey page form. This supplies no new project page. |
| `decision` | For a repair, the [decision's contents](door.md#repair-answer) with the identity fields omitted. A ruling with a project file table includes `surprises.files` in table order. Each row gives `surprise`, `path` and `sha256`. |
| `differ` | For Explain with a recognised surprise, the generated paths described above in byte order, or `[]` if none differ. |

The packet excludes project receipts, decision files and files under
`work/`. It contains no other project material. These exclusions do not
redact copied content. In particular a refusal reason can quote a
declared session.

<a id="answer-holds"></a>

## What an answer holds

An answer must contain at least one regular file. Only regular files
and the directories needed to hold them may appear inside the folder.
A symbolic link, an empty directory, any other file type or a file at
an unrecognised path causes refusal. No answer may include a brief
file, decision, receipt, evidence or JSON.

The [item's suppliers](account.md#items) determine the possible answer
kinds. All paths must fit a single kind. For example, a `span:` answer
may contain Restate files or Model files. Mixing the two causes refusal.

| Kind | Files in the answer folder | Checks |
| --- | --- | --- |
| `restate` | Pages at their project paths under `design/` outside `design/brief/`, with removals in `removed.md` at the top of the answer folder. Supply at least one page or one removal. No page may use a reserved journey key. | [Restate](design.md#restate) |
| `model` | `models/<model>/model.md` and every engine file of that one model beside it. For `model:<model>` the key must match. | [Model](models.md#model-answer) |
| `slot` | Exactly one slot file at its project path under `models/<model>/`. A generic witness or fault item takes `witness-<key>.md` or `fault-<key>.md` in the named claim folder. | [Fill a slot](models.md#slot-answer) |
| `explain` | `explain.md` at the top of the answer folder, naming the surprise, and `weaker/<key>.<ext>` for each required weaker form. | [Explain](evidence.md#explain) |
| `repair` | Files for one target and `repair.md` at the top of the answer folder. For a model target, list any slot removals in `removed.md` there. | [Repair](door.md#repair-answer) |

For [`change:<path>`](door.md#change) use the answer kind that supplies
`<path>`. Supply the specified page or slot at that path. Supply an
explanation as `explain.md` and a particular weaker form as
`weaker/<key>.<ext>` alongside `explain.md`. A Model answer replaces
the named model's files as a set and can omit an engine file to remove it.

An empty file supplies its own bytes and must pass its kind's checks.
It removes nothing. In particular, an empty `removed.md` lists no
removals. Forma applies the removals in `removed.md` and removes any
previous engine files omitted from a replacement model.
Forma refuses a Restate answer that [removes or re-files](design.md#removal)
anything an open surprise rests on. It also refuses a Model answer that
[drops a part](models.md#parts-change) on which an open surprise on
that model depends.

<a id="forma-answer"></a>

## `forma answer`

`forma answer <item> <folder> --provider <name> --model <name> --session <id> [--json]`
submits one answer with its [declared session](door.md#sessions).
An agent may submit without requesting a packet. The checks are the
same either way.

All five values are required and must be nonempty. Resolve `<folder>`
from the caller's working directory. A missing or empty argument, an
absent folder, a path that is not a directory or a [clock refusal](door.md#clock)
stops the command before it writes or counts anything.

Otherwise Forma takes the [writer's lock](door.md#lock), [reads the
project](door.md#read-checks) again and applies the following steps.
It uses the decisions for sessions and the [allowance](decisions.md#intake)
and the [local files](door.md#scratch) `work/spent.json`,
`work/sessions.json` and `work/refused/`.

1. **Check the allowance.** Refuse before counting if there is no intake
   or the number of answers spent is at least the [number allowed](door.md#spent).
   Record neither the session nor this refusal. The developer must
   supply the intake or further allowance.
2. **Count the submission.** Spend one answer and add the declared
   session to the sessions seen here. Both changes stand on refusal.
3. **Check the item, folder and session.** The item must currently list
   an agent as a supplier or qualify for a [further witness or fault](models.md#owed).
   After resolving symbolic links, the folder must be outside the project
   and distinct from the project folder. Check its [contents and paths](door.md#answer-holds)
   against the item. The session must have made no decision. For Explain
   it must also be outside the [authors of the model](door.md#receipts)
   on which the surprise arose. Report all applicable failures together.
   If any fail, go directly to step 6.
4. **Check the answer kind.** Apply that kind's checks to the project
   as it would stand after the answer. Report each failed check.
   If a required tool fails and a check cannot finish, give that failure
   as a reason. On any failure go to step 6.
5. **Accept.** Apply the required moves, then removals, then writes.
   Include the dependent files specified by the answer's contract.
   Write each supplied file at its project path, placing Explain files
   [beside the surprise](evidence.md#stems). Update [receipts](door.md#receipts),
   [repair marks](door.md#repair-answer) and the relevant [Git files](door.md#copies).
   Keep neither `removed.md` nor `repair.md`. Delete the local refusals
   for this item and exit 0.
6. **Refuse.** Leave all tracked files unchanged. Report the reasons
   and exit 1. Append them to this machine's refusal history only if
   the item was missing and listed an agent as a supplier. A refused
   additional slot for an unlisted item has no such history. The
   agent may try again.

The order matters. For example, a folder inside the project, a session
that has made a decision and an item already supplied each cause a
**counted** refusal if the submission reaches step 3.

### Writing accepted files

For each replacement, write the new receipt line alongside the old
lines for that name. Write the new file, then drop the old lines.
Remove a file before removing its lines. Write each file whole by
renaming a temporary file from `work/tmp/` into place. A reader can
therefore match either version of a previously accepted file to a
receipt line during replacement. An interruption can leave extra lines
or only part of a multi-file answer installed. There is no transaction
over the entire answer. An uncaught error during installation stops
the CLI with exit status 1 and a diagnostic on standard error. It does
not roll back earlier writes.

When re-filing moves a folder of slots, rename the entry in their
recorded pins, sort the pins again and update the [moved evidence](evidence.md#moved).
Evidence that cannot be parsed moves unchanged and remains subject to
the read checks.

### Reasons and output

Each failed check in any contract gives a reason with all five fields.
Use `null` for an inapplicable location.

| Field | Value |
| --- | --- |
| `check` | The contract and section that state the check, such as `door.md §forma-answer` |
| `file` | The path in the answer folder, or the project path for a file outside the answer, or `null` |
| `entry` | The [entry name](design.md#pins) or `null` |
| `field` | The field or column name or `null` |
| `says` | A sentence explaining the failure |

The [answer output](presentation.md#answer-output) distinguishes an
early refusal from a counted submission. With `--json` an early refusal
gives `{"refused": [<reason>, ...]}`. A counted submission gives `item`,
`kind`, `accepted`, `written`, `removed`, `reasons` and `answers`.
The kind can be `null` if the checks could not select one. On refusal
both path lists are empty. On acceptance `reasons` is empty. Report
written files with their SHA-256 values and removed paths separately,
each list in path order. A move reports the old path as removed and
the new path as written. `answers` gives `spent` and `allowed`. The text
output includes these counts for a counted submission or an allowance
refusal.

<a id="repair-answer"></a>

## The Repair answer

A decline gives the reason for a repair. A [ruling](decisions.md#rulings)
gives the verdict and target. The [item](account.md#items) names the
decision as `repair:<decision>`, or `repair:<decision>/<model>` for
each model, even when there is only one. The [packet](door.md#gives)
contains the decision's name, rows and sections except for the
[identity fields](decisions.md#who-decides) `Provider`, `Model`, `Session`
and `By`. Forma omits the decision file and its path.

| Decision | Target for an agent |
| --- | --- |
| Decline with an outstanding repair | The restatement of the declined unit, or the lifecycle for a declined offered journey |
| `abstraction too coarse` | The restatement over the parts or spans in the ruling |
| `property wrong` | The restatement of the affected claims or the encoding on the model named by the item |
| `model wrong` | Each model on which the ruled surprises ran, separately |
| `real finding` | The model targeted by the ruling. A target of `brief`, `premise:` or `choice:` gives no agent repair. |

### Files and checks

Every Repair answer must contain `repair.md` and files for one permitted
target. The entire contents of `repair.md` must be one [field table](forms.md#page-rules)
with header `| Field | Value |` and exactly one row, `Mechanism`.
The nonblank value describes what the repair adds or changes in the
developer's terms.

| Target | Files besides `repair.md` | Checks |
| --- | --- | --- |
| Restatement | A Restate answer, including `removed.md` for removals | [Restate](design.md#restate) |
| TLC or Alloy model | A complete Model answer, one or more slots of that model, or both | [Model](models.md#model-answer) for the model files except the item coverage check, [Fill a slot](models.md#slot-answer) for each slot and the [model repair rules](models.md#model-repair) |
| Lifecycle model | One or more slots of that model, its part's confirmed lifecycle pages, or both | [Restate](design.md#restate) for the pages, [Fill a slot](models.md#slot-answer) for each slot and the [model repair rules](models.md#model-repair) |

For a lifecycle model the path check selects lifecycle pages by part.
Confirmation determines which pages constitute the model. The path
check alone does not establish confirmation.

Check slots against the model as the answer leaves it. A slot must
exist but need not be missing. For either model target `removed.md`
may also name filled slots to remove. Give each project path once,
one per line without surrounding text or blank lines. The answer
must supply a slot in the same claim, journey or world row folder as
each removal. It must not supply a file it lists for removal. It cannot
remove the last encoding of a claim, or its last witness or fault while
the resulting encoding is a property. Remove the affected receipt lines
and question evidence with the slots.

Apply each remaining [freeze](models.md#freeze) and the [verdict's
requirements](models.md#model-repair). A Repair answer must change the
bytes of a file, add a file or remove one. Refuse an answer that makes
no such change or fails to [meet the decision](decisions.md#expects).
A mechanism description alone cannot meet a repair.

For a model repair, if a ruled surprise arose on the target model,
change at least one [recorded input](models.md#model-repair) of a
question that produced a surprise still governed by this ruling on
that model. A `real finding` can target another model, in which case
this input requirement does not apply.

- For `model wrong`, preserve the affected claims' encodings.
- For `property wrong`, change an encoding on the named model for a claim
  still at the pin read by a ruled surprise on that model. Count only
  those surprises when identifying recorded inputs. Leave the model's
  own files unchanged, including lifecycle pages. A restatement repair
  must leave each model with either a [qualifying receipt](decisions.md#expects)
  or no affected claim at its recorded pin.
- For a `real finding` concerning a claim, supply a fault on the target
  model for an affected claim with the same `Mechanism` as `repair.md`.
  A ruling with no affected claim requires no such fault.

### Recording the repair

For each file changed to meet the repair, the [receipt](door.md#receipts)
records the decision name in `answers`, its mechanism with the decision
in `mechanisms`, the previous SHA-256 in `before` (`null` for a new
file) and the new SHA-256 in `sha256`. An unchanged file included in an
answer earns no repair mark merely by being supplied.

If an answer for another item [meets an open repair](decisions.md#expects),
record the decision and previous hash on each qualifying file's line.
Only a Repair answer for that decision supplies its mechanism. Forma
keeps no `repair.md` and writes nothing from an answer into `decisions/`.

For removals record the decision in `answers` and each removed file's
relative path and previous SHA-256 in `removed` on the surviving line
below. A Repair answer also adds the decision and mechanism to
`mechanisms` there.

| Files removed | Surviving receipt line |
| --- | --- |
| Pages in a part or span | That part's or span's `README.md`, or `design/README.md` if the whole part or span goes |
| Files under `models/<model>/` for TLC or Alloy | That model's `model.md` |
| Files of a lifecycle model under `models/<model>/` | Its part's `README.md`, or `design/README.md` if the same answer removes the whole part |

If the answer also writes the surviving file, use its new line.
Otherwise amend each existing line for its name without changing
`sha256` or `at`. The absence of the removed file is its state after
the repair. The receipt records hashes. Recover previous contents
from project history where they were committed.

<a id="receipts"></a>

## Receipts

Each folder that holds files accepted by [`forma answer`](door.md#forma-answer)
or written by a [redirect](decisions.md#redirect) has one file named
`receipt`. This applies to `design/`, the folders for parts, spans and
things, model folders and any folder holding slots, explanations or
weaker forms. Files in `design/brief/`, decisions and evidence have no receipt.

Forma alone writes receipts. It updates them on acceptance, redirect,
[removal](design.md#removal), [model repair](models.md#model-repair),
[changes of parts](models.md#parts-change) and [removal of a ruled
surprise's files](evidence.md#at-ruling). The [read checks](door.md#read-checks)
use them to establish which files count. They also supply the authors
and [sessions](door.md#sessions), the state of [models and slots](SPEC.md#models-and-slots)
at acceptance, the information for [decisions](decisions.md#who-decides),
[rulings and `brief` decisions](decisions.md#rulings) and the mechanisms
reported in the [box](account.md#box).

### Line format

Write UTF-8. Each line must be exactly the text `JSON.stringify` produces
for one object, followed by a line feed, including the last line. Use
only the keys below in the order shown, omitting inapplicable keys.
Nested objects also use the key order shown. Write distinct lines in
byte order of the complete line. All list orderings below use byte order
and include each sort key once.

| Key | Value | When present |
| --- | --- | --- |
| `file` | A nonempty file name in this folder, excluding `.`, `..` and names containing `/` | Always |
| `sha256` | SHA-256 of the file's bytes as written, in 64 lowercase hexadecimal digits | Always |
| `at` | The [time](door.md#clock) of the write | Always |
| `session` | `{"provider", "model", "session"}`, the three nonempty strings declared for the answer | Answer, in place of `decision` |
| `decision` | The [redirect's name](decisions.md#decision-file), eight digits, `T`, six digits, `Z-redirect-` and twelve lowercase hexadecimal digits | Redirected page, in place of `session` |
| `authors` | Sessions that wrote the file, ordered by `provider`, `model`, then `session`. Include the line's own `session`. | Every answer and any redirect that inherits authors |
| `pins` | `[{"entry", "pin"}]`, the names of entries the slot was written for with their [pins](design.md#pins), ordered by `entry`. Each name is a string and each pin a SHA-256. | Every slot and only a slot |
| `strikes` | Names of [strikes in force](decisions.md#carry) over the covered parts at acceptance, each `strike:<part>/<row>/<item>` as given by the decision's `On`, ordered by name | Every `model.md` and only `model.md`, even for `[]` |
| `answers` | Nonempty names of the decisions whose repairs the file made or met, ordered by name | Each file credited with a [repair](door.md#repair-answer), including a removal, and later versions |
| `mechanisms` | `[{"decision", "mechanism"}]`, each a pair of nonempty strings giving a decision in `answers` and the `Mechanism` from `repair.md`. Order by `decision`, then `mechanism`. | Each file credited by a Repair answer, including a removal, and later versions |
| `before` | SHA-256 of the previous file or `null` if there was none | A replacement or addition made to meet a repair |
| `removed` | `[{"file", "before"}]`, the nonempty path of each file removed relative to this folder and its previous SHA-256. Order by `file`, then `before`. Exclude folders and evidence. | The surviving `README.md` or `model.md` specified for a [removal](door.md#repair-answer) and later versions |

Exactly one of `session` and `decision` must appear. Each of `mechanisms`,
`before` and `removed` requires `answers`. All SHA-256 values use the
same form as `sha256`.

### Reading and replacing lines

A [Git merge](door.md#copies) can leave several lines for one file. Read
the lines as a set, in any order, ignoring duplicates. Check each line's
syntax and whether its fields apply to the kind of file it names. Ignore
each invalid line and report [`change:<path>`](door.md#change) for the
receipt. Other valid lines still count. Rewriting a receipt drops lines
that fail to parse. A line that parses but has the wrong fields for its
file can survive a write for a different name.

A file's **entry** is the valid line that matches both its name and the
SHA-256 of its current bytes. Of several matches, take the latest `at`,
breaking ties by the first complete line in byte order. Without an entry
the file counts for nothing. A redirected page can match through its
`decision` line. Use the selected entry for the current `session`, `pins`
and `strikes`.

For the history of a file, use **all** valid lines for its name, including
lines for different bytes. Replacing the file leaves one new line. Join
the `authors`, `answers`, `mechanisms` and `removed` of the replaced lines
with the new values. Keep distinct mechanisms for the same decision and
distinct previous hashes for the same removed path. A later ordinary
replacement does not inherit `before`.

Removing a file removes all its lines. Removing the last line removes
the receipt. A removed thing can retain its `decisions/` folder. A folder
that Forma moves keeps its receipt because `file` names a file within
that folder. Git preserves earlier versions that were committed.

### Authors, strikes and pins

**Model authors.** For TLC and Alloy, combine the authors of `model.md`
and each engine file present, using every valid line for each name.
For a [lifecycle model](models.md#lifecycle-model), combine the authors of
its part's confirmed lifecycle pages. Writing slots alone confers no
model authorship. An author of a model cannot explain its surprises.

**Strikes.** A strike is in force when the latest decision at its
current premise pin is an unrevoked `carry`. For TLC and Alloy, select
these exclusions before checking independent support for the carry.
Loss of that support alone does not withdraw a strike. If a strike on
the selected `model.md` entry ceases to be in force, TLC requires a new
Model answer even if the row is present. For Alloy, check the rows
against the [menu](forms.md#menu) now required. Strikes do not apply
to the lifecycle model.

**Slot pins.** Compare each recorded pin with the entry's current pin.
A changed or missing pin can make a filled slot [owed again](models.md#slot-currency)
even when its bytes have not changed. The same applies when the model
no longer accepts the slot. A filled slot that no longer exists or
whose model is unusable is kept. It is neither current nor owed again
until it exists on a usable model.

<a id="sessions"></a>

## Sessions

A session is the triple declared by `--provider`, `--model` and
`--session`. Two sessions are the same exactly when all three strings
match. Forma records the declaration and cannot verify it.

| Check | Effect |
| --- | --- |
| [`forma answer`](door.md#forma-answer) | Add the session to [`work/sessions.json`](door.md#scratch) for every counted submission, even on refusal. Refuse an answer from a session named by any valid [decision](decisions.md#decision-file), including a superseded one. |
| [`forma decide`](decisions.md#who-decides) | Refuse a declared session listed locally or named in `session` or `authors` on any valid [receipt line](door.md#receipts) in the project. The line need not match a current file. |
| Reading the design, including after a merge | If a file's selected entry names a deciding session as its `session`, the file counts for nothing and becomes `change:<path>`. A historical author alone does not trigger this check. The decision stands. |

A session known only through refused submissions is known only in the
copy where it submitted them. Merging decisions and receipts brings
their session information into the other copy.

<a id="spent"></a>

## The allowance spent

Before intake the design allowance is zero. Add the [intake in force
and every allowance](decisions.md#intake) row by row. The totals give
the numbers of answers and engine runs allowed and each engine's limits
for one run. [`work/spent.json`](door.md#scratch) counts spending in
this project copy. A fresh clone or a copy whose `work/` was deleted
starts at zero. The remaining count cannot fall below zero.

| Operation | Charge |
| --- | --- |
| [`forma answer`](door.md#forma-answer) | One answer at step 2, including a submission refused at a later step |
| [`forma run`](evidence.md#forma-run) | One run for each chargeable start, including a reduction, weaker form or retry. The charge stands if the run fails or writes no evidence. |
| A design run whose basis differs from that of its question's evidence only in [versions](evidence.md#versions) | None |
| [Explain replay by `forma give`](door.md#gives) | None. Use the limits recorded for the run. |
| `forma examine` | No design allowance applies. |

Forma counts an answer only when fewer answers have been spent than
allowed. It starts a chargeable run only when fewer runs have been spent
than allowed. A free run can start with no runs left, subject to its
other checks and limits. The developer can grant further allowance.

After intake the [account](account.md#waits) shows a local `allow` item
when missing work needs answers or chargeable runs and that count is
exhausted. It also reports a missing run whose engine lacks time or
required memory. No other item waits for `allow`. Local spending
affects what can start here and leaves the tracked record unchanged.

<a id="scratch"></a>

## Scratch: `work/`

Only Forma writes `work/`. [Git ignores it](door.md#copies). Deleting
it leaves the tracked design and its standing unchanged. It clears local
spending, refusals and sessions seen here. Sessions recorded in receipts
and decisions remain visible.

Apart from `work/.gitignore` and temporary files, write UTF-8 JSON with
two-space indentation and a final line feed. Read absent or unparseable
JSON as absent. Replace each file whole when next writing it.

| Path | Contents | Writers | Readers |
| --- | --- | --- | --- |
| `work/.gitignore` | `*` and a line feed | Forma | Git |
| `work/refused/<h>.json` | `{"item": <name>, "refusals": [[<reason>]]}`, one list of [reasons](door.md#forma-answer) per refusal kept, oldest first | `forma answer` | [`forma missing` and `forma account`](account.md#commands), [`forma give`](door.md#gives) |
| `work/spent.json` | `{"answers": <n>, "runs": <n>}`, both nonnegative safe integers. If either is invalid, read both as zero. | `forma answer` and [`forma run`](evidence.md#forma-run) | [Allowance checks](door.md#spent), [account items](account.md#items) and design runs |
| `work/sessions.json` | `[{"provider", "model", "session"}]`, each triple once in byte order of provider, model and session. Ignore invalid entries. A value other than an array gives no sessions. | `forma answer` | [Session checks](door.md#sessions) in `forma answer` and `forma decide` |
| `work/lock` | `{"pid": <n>, "at": <time>}`, the process holding the [lock](door.md#lock) | Commands taking the lock | Commands taking the lock |
| `work/tmp/` | Temporary files named for the writing process, containing the bytes to be written | Writers using [whole-file replacement](door.md#forma-answer) | No design reader |

For a refusal file, `<h>` is the first twelve lowercase hexadecimal
digits of the SHA-256 of the item's UTF-8 name. Check the stored name
and the lists of reasons. A malformed list or a different name gives
no history for this item. The next refusal kept for it replaces such
a file. Acceptance deletes the item's file unless it names another item.
The file has no separate session or time for a refusal.

The writer renames each temporary file into place or removes it. The
next process to acquire the lock clears temporary files left by
processes that are no longer running.

<a id="lock"></a>

## The writer's lock

One project copy has one writer's lock, `work/lock`. It serialises the
operations below. A command can do other work outside the lock.

| Command | Work under the lock |
| --- | --- |
| `forma answer` | Read the project again, check allowance, count the submission, check it and record acceptance or refusal. |
| `forma decide` | After showing and checking the decision, read the project again. If the record changed, recompute the showing. Refuse if it is no longer available or its token changed. Recheck and record the decision and any resulting changes. |
| [`forma run`](evidence.md#forma-run) | Select and charge design runs. Release the lock for execution and local run output. Reacquire it to check and write results. |
| `forma give` | Only when Explain needs [replay](door.md#gives), recheck the bases and hold the lock **through engine execution**. The initial read and packet assembly are outside the lock. |
| `forma init`, `forma save`, `forma examine`, `forma link`, `forma unlink` | Check and replace a [named examination](checks.md#storage). Run its native operations before taking the lock. |

On a design run's return, the question must still be owed and compose
from the same project and generated files, matching names and SHA-256
values. Otherwise discard the result. If execution stops with an
exception, write no evidence. A returned `unanswered` result follows
the [evidence rules](evidence.md#written). A timeout alongside another
run writes no evidence and can be retried separately if still due and
allowed.

For an examination, compare the prior digest, including absence for a
new record. Recheck new design citations or the Intent information being
linked. Refuse on a mismatch. A changed record replaces the previous
one by renaming a complete temporary file in the same folder. A refused
batch saves no partial set of results. Saving the same manifest, files
and design hashes again adds no revision.

### Taking and releasing the lock

1. Ensure `work/.gitignore` is in place. Write the lock file in
   `work/tmp/`, then make a hard link to it at `work/lock`. This creates
   the lock whole in one step and fails if the name is already present.
   Remove the temporary name.
2. If the lock already exists, read its `pid`. A positive safe integer
   naming a live local process holds the lock. Treat a permission error
   testing liveness as live. The lock's `at` gives no expiry. Wait and
   retry while another live process holds it, normally every 50 ms.
   Attempting to take the same lock twice in one process fails.
3. If the file has disappeared, retry. A missing or invalid `pid`, an
   unparseable file or a dead process makes the lock stale. Move a stale
   lock aside under `work/tmp/`. If its contents changed in the meantime,
   try to link the moved file back. Remove the temporary name and retry.
4. On acquisition, clear abandoned temporary files. Release the lock
   on completion or failure by removing `work/lock` only if its contents
   still match the lock acquired.

A command that only reads takes no lock and writes nothing in the
project. It can see part of a multi-file answer during installation.
A packet can also span more than one state of the record. Forma checks
the submission against the project read under the lock, even if the
agent obtained its packet earlier.

If two agents submit an encoding, the second submission finds the slot
filled after the first succeeds. It fails the item check. [Further
witnesses and faults](models.md#owed) can still use distinct unused keys.
Separate clones share no lock. Both can accept an answer for the same
item before the [merge](door.md#copies).

<a id="read-checks"></a>

## Checks whenever the project is read

Whenever Forma reads the design argument, including after a merge, it
checks the following files. The [account](SPEC.md#the-account) uses
the record that passes these checks. Examination records have their own
[read checks](checks.md#storage).

| Files | Checks |
| --- | --- |
| `design/brief/` | Read documents and sources by the [brief rules](design.md#brief). They require no acceptance or receipt. |
| [Pages](design.md#paths) elsewhere under `design/` | Match the [receipt](door.md#receipts), check the page's own form and apply the [restatement checks](design.md#at-read). |
| Files in `decisions/` under `design/` | Check each [decision's name and contents](decisions.md#decision-file). |
| [Model files and slots](models.md#paths) under `models/` | Match the receipt. Check `model.md`, engine file extensions and slot forms against the model where known. Check the model and slots against the current restatement. |
| [Explanations and weaker forms](evidence.md#stems) | Match the receipt and check the form, surprise, weaker forms and authorship as specified below. |
| [Evidence](evidence.md#question-names) under `models/` | Apply its [own checks](evidence.md#own-check), including its digest and the question named by its path. |
| Every `receipt` | Check every line, including fields specific to the file it names. |
| `design/.gitattributes` and `models/.gitattributes` | Check the required presence and exact bytes of the [Git files](door.md#copies). |
| Other files or special entries in either tree outside `design/brief/` | Report a [change](door.md#change). This includes symbolic links. |
| `work/` and `runs/` | Use the local rules for [scratch](door.md#scratch) and [run folders](evidence.md#runs). Neither supplies tracked evidence. |

Other project files supply no part of the tracked design. The commands
that consult Git are described under [Two copies](door.md#copies).

### Restrictions on accepted files

**Freeze.** Each open surprise records the paths and hashes it holds in
`held`. For TLC and Alloy these include `model.md` and the model's engine
files. For a lifecycle model they include the confirmed lifecycle pages
in the basis when the surprise opened. For a claim question they also
include every accepted slot of that claim on that model, even a slot
the question did not use.

Apply every open surprise's [freeze](models.md#freeze) independently.
Report a missing held file. Discount a held file with different bytes,
a new engine file for the frozen model or a new encoding, witness or
fault for the frozen claim on that model. Compare paths and hashes
regardless of dates. At submission the restriction is stronger. An
answer cannot even resubmit the same bytes for a held path.

**Sessions and authors.** Apply the [session rule](door.md#sessions) to
the selected receipt entry. Also discount an explanation or weaker
form whose entry's session is among the [authors](door.md#receipts) of
the surprise's model.

### Other failures and deletions

A failure of a file's own checks can give `change:<path>`. A broken
relationship has the effect its contract specifies. A citation or
reference that no longer resolves leaves work [owed](design.md#at-read).
A model whose rows no longer match its parts needs a [Model answer](models.md#parts-change)
as `model:<model>`. A slot that its model no longer accepts can be
[owed again](models.md#slot-currency).

When reading accepted files, do not repeat the checks on the item's
availability to the agent, the [allowance](door.md#spent) or the
[answer folder](door.md#answer-holds). The same applies to the checks
specific to submission in [Model](models.md#model-answer) and
[Fill a slot](models.md#slot-answer). Reading an answer accepted
elsewhere spends nothing here and cannot reject it on local allowance
grounds.

A deleted file usually leaves no bytes to check. Its absence can reopen
work or change standing, and Git can show the deletion. Required Git
files and paths held by a freeze have explicit absence checks. A
surviving file can also require a companion that is now missing.

<a id="change"></a>

## `change:<path>`

A [change item](account.md#items) gives `<path>` relative to the project. In
`forma missing --json`, `on` is that path and `found` joins the `says`
texts of the reported [reasons](door.md#forma-answer) with `; `.
Changes can appear even before intake.

1. **No receipt entry.** A page, model file, slot, explanation or weaker
   form has no [entry](door.md#receipts) matching its name and bytes.
   This includes unaccepted files, direct edits by anyone, including the
   developer, and merged text that matches no line.
2. **Invalid form.** A [page](design.md#at-read), `model.md` or Markdown
   slot fails a check of its own form. An engine file has the wrong
   extension for its known engine.
3. **Freeze, sessions, authorship or surprise files.** A [read
   restriction](door.md#read-checks) discounts a file, a [held
   file](models.md#freeze) is gone, a file shares a stem with no
   surprise file, or an explanation or weaker form fails the applicable
   [Explain checks](evidence.md#explain) below.
4. **Invalid decision.** A file in a `decisions/` folder fails the
   [decision checks](decisions.md#decision-file). A directory directly
   inside `decisions/` and each file nested within it are changes too.
5. **Invalid evidence.** The file fails its [own checks](evidence.md#own-check),
   including a failed digest or a question inconsistent with the path.
   Treat the question as having no such evidence. It needs a run if
   the design run rules require one.
6. **Invalid receipt.** A [line](door.md#receipts) fails to parse or
   has fields incompatible with the file. The other valid lines remain
   available.
7. **Git attributes.** Either [attributes file](door.md#copies) has
   different bytes, `design/.gitattributes` is missing while `design/`
   contains a file outside `design/brief/`, or `models/.gitattributes`
   is missing while `models/` contains a file. Missing or altered
   `work/.gitignore` and `runs/.gitignore` give no item. Forma reinstates
   each on its next write there.
8. **Other files.** Any unrecognised file under `design/` outside
   `design/brief/` or under `models/` counts for nothing. The same holds
   for anything there other than a regular file or directory, including
   a symbolic link.

### Explain checks on reading

Check the explanation's form. For check 2, `Question` must match the
surprise of its stem and `Basis` must give the first twelve hexadecimal
digits of that surprise's basis digest. A companion whose surprise
file is present but invalid waits for it.

For check 3, require at least one weaker form only for a base question
whose result was a violation of the encoding's own TLC `Invariant` or
`Property` or Alloy `Claim`. Forbid weaker forms in all other cases,
including a violation of the TLC type invariant. A forbidden weaker
form fails even if the explanation does not count.

Each key in `Weaker` must have a corresponding file. With a valid
explanation, check that each weaker form is named, has the encoding's
extension and passes the checks on encoding text. Defer checks that
need a missing model or claim. If the parser cannot run for lack of
the toolchain here, leave that check outstanding until it can run.
This exception applies on reading. An answer that needs the parser
must pass the check before acceptance.

### Clearing a change

Treat a discounted file as absent. What depends on it waits or becomes
owed. A file that fails only because another counts for nothing acquires
no change item of its own. Forma keeps no restoration copy. Whoever
maintains the project's history can restore the required bytes from
Git or another copy.

| Affected file or rule | Ways to clear the change |
| --- | --- |
| Page | Restore the page or supply it in a Restate answer. |
| Model file | Restore the file or supply a Model answer for the model. |
| Slot | Restore the file or answer for the slot. |
| Explanation or weaker form | Restore the file or supply an Explain answer if the surprise is open and has no accepted explanation. |
| Freeze | Restore the held file, remove a new file or obtain the developer's ruling. Other open surprises can still hold the same file. |
| Session or authorship | Restore an eligible version or supply an answer from an eligible session. |
| Decision | Restore the file or remove the invalid file. |
| Evidence | Restore the file or let the next [design run](evidence.md#forma-run) that writes its question replace it. |
| Receipt | Restore it or let Forma replace the invalid lines on a subsequent write. |
| `.gitattributes` | Restore it or let Forma reinstate it on the next [write](door.md#copies) in that tree. |
| Unrecognised file | Remove it. |

A replacement [answer](door.md#answer-holds) can serve `change:<path>`
or another item for which it supplies the affected file. All ordinary
checks still apply. In particular, an agent supplier listed for a
change gives no exemption from a freeze.

<a id="copies"></a>

## Two copies

The person maintaining the project commits and merges the files. Forma
does neither and restores no earlier version. Track `design/` and
`models/` for the [design argument](SPEC.md#tracking) and
`.forma/examinations/NAME.json` for each [examination](checks.md#storage).
Uncommitted changes remain local. Keep `work/` and `runs/` out of Git.
Forma supplies their ignore files. The project's own `.gitignore` needs
no change.

[`forma diff`](account.md#diff) can read a commit from Git to obtain an
earlier copy. Comparison with another folder needs no Git history.
[Explorer](project.md#explore) also runs `git rev-parse HEAD` and
`git rev-parse --all` when computing its cache key. It hashes the two
trimmed results, using `null` for a failed command. A change of revisions
can invalidate the cache. Git history supplies no design standing.

### Git files

Forma writes the following `.gitignore` and `.gitattributes` files.
It leaves other Git files unchanged. Before a whole-file write, ensure
that `work/.gitignore` and the file for the destination tree have
exactly the stated bytes. Replace each missing or different file.
Removal alone need not reinstate one. Each line ends in a line feed.

**`work/.gitignore` and `runs/.gitignore`**

```
*
```

**`design/.gitattributes`**

```
* -text -ident -filter -working-tree-encoding
receipt merge=union
brief/** !text !ident !filter !working-tree-encoding !merge
```

**`models/.gitattributes`**

```
* -text -ident -filter -working-tree-encoding
*.json -merge
receipt merge=union
```

The attributes disable text conversion, identifier expansion, filters
and working-tree encoding for Forma's files in these trees. Files in
`design/brief/` revert to Git's defaults for the listed attributes.
Receipts use the union merge driver. JSON under `models/`, including
every [evidence file](evidence.md#evidence-file), has line merging
disabled.

### Resolving a merge

Resolve a conflict in a file Forma wrote by taking one side's file
whole. Do not edit the contents to settle the conflict. If one side
removed a file and the other changed it, keep the removal or the whole
file, taking its folder's receipt from the same side.

| File | Effect of the merge |
| --- | --- |
| Page, model file, slot, explanation or weaker form | Git can merge lines without a conflict. If the resulting bytes match no receipt line, the file has a [`change:` item](door.md#change). Restore a whole accepted version. |
| Receipt | A union merge keeps both sides' lines. Select each file's [entry](door.md#receipts) by its bytes. |
| Evidence, including a surprise's own file | Conflicting versions require a whole file. Even identical outcomes can have different times and durations. Either complete version can be taken in that case. A combined file whose digest fails is a change. The next applicable run can replace evidence that is no longer current. Taking one version of a question's evidence leaves the separate surprise file in place. |
| Decision | Decisions with distinct names occupy separate files. Keep both. The [decision rules](decisions.md#in-force) determine which is in force. |

The design attributes do not apply to examination records. Each saved
examination must pass its own digest and record checks. Forma provides
no automatic combination of divergent examination histories.

After a merge apply the [read checks](door.md#read-checks), including
the freeze and the session rule. Local refusals, [spending](door.md#spent),
sessions seen only here, the [lock](door.md#lock) and runs in progress
stay in their own copy.

<a id="clock"></a>

## The clock rule

The design clock check compares the latest tracked time with the
machine's clock. The check fails when the latest time is **more than
60 seconds ahead**. Exactly 60 seconds is allowed. A refusal or
warning names the file and the time. The check passes as soon as the
difference is within the limit.

| Source | Times included |
| --- | --- |
| [Receipts](door.md#receipts) | `at` on every valid line, even if it matches no current file |
| [Decisions](decisions.md#decision-file) | `At` on every valid decision read under its own name, even when no longer in force |
| [Evidence](evidence.md#keys) | Valid `established` and `previous.until` times in files whose digest holds, including surprises, reductions and weaker forms, even if another check fails |

Exclude filesystem dates, local scratch and examination records. Use
UTC to the millisecond in the form `YYYY-MM-DDTHH:MM:SS.sssZ`. The
value must name a real instant. Ordinary answer receipts use the
machine's clock. A decision uses the machine's time if it is later than
the latest tracked time. Otherwise add one millisecond to the latest
tracked time. All decisions made together share this `At`. A redirect
uses it for the page's receipt as well.

| Operation | Effect when the check fails |
| --- | --- |
| `forma answer`, `forma run`, `forma decide` | Refuse with exit status 1. The initial check precedes the lock, spending and all writes in the record, `work/` and `runs/`. |
| `forma give` | If an Explain replay is needed, refuse before taking the lock or writing the packet. Otherwise give the packet without a clock warning. |
| `forma show`, `forma missing`, `forma account`, `forma box`, `forma diff`, `forma explore` | Continue reading and give the clock warning on standard error, including with `--json`. |
| [`forma-explorer`](project.md#explore) | Keep the read index in memory. Check before and after computing an export and refuse the export if either check fails. |
| Examination commands and the Intent passthrough | The design clock check does not apply. Examination writes still use the writer's lock. |

The clock check applies at specific points. `forma run` checks again on
first acquiring the lock. `forma decide` rechecks when recording, using
the time taken for the decision. `forma answer` and Explain replay do
not repeat the clock check after waiting for the lock.
