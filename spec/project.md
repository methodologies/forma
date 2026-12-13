# The project

A project is an existing directory. It can hold [formal examinations](SPEC.md#examinations),
a [design argument](SPEC.md#the-record), an [Intent project](SPEC.md#intent)
or any combination of the three. None requires another to initialise
the directory. Each record has a defined owner.

<a id="tree"></a>

## The tree

Paths are relative to the project root unless a command specifies another
base. Forma creates folders when it first needs to write there. The tree
shows the locations in a project using all three records.

```text
<project>/
  intent/
  .forma/
    examinations/<name>.json
  design/
    README.md  receipt  .gitattributes
    brief/
      sources/
    decisions/
    parts/<part>/
      README.md  actions.md  boundary.md  omissions.md  receipt
      decisions/
      lifecycles/<key>/  journeys/<key>/  claims/<key>/  premises/<key>/  choices/<key>/
          README.md  receipt  decisions/
    spans/<span>/
      README.md  receipt  decisions/
      journeys/<key>/  claims/<key>/
          README.md  receipt  decisions/
  models/
    .gitattributes
    <model>/
      model.md  <engine files>  receipt
      phases.<d>.json  facts.<d>.json
      parts/<part>/<kind>/<key>/
      spans/<span>/<kind>/<key>/
      actions/<part>/<action>.<d>.json
      world/<part>/<row>/
  work/
  runs/
```

| Material | Owning rules |
| --- | --- |
| Named examinations, revisions, native results and optional links | [Examination storage](checks.md#storage) |
| Optional Intent records and code roots | Intent, accessed through [the integration](checks.md#intent) |
| Brief documents and supplied sources | [Brief](design.md#brief) |
| Part list and part or span `README.md` | [Design paths](design.md#paths) and [front pages](forms.md#front-pages) |
| A part’s action, boundary and omission tables | [Design paths](design.md#paths) and [part tables](forms.md#part-tables) |
| A lifecycle, journey, claim, premise or choice page | [Design paths](design.md#paths) and [individual pages](forms.md#thing-pages) |
| Each `decisions/` folder and its files | [Decision files](decisions.md#decision-file) |
| Each `receipt` | [Receipts](door.md#receipts) |
| Design model descriptions and engine files | [Model paths](models.md#paths) and [model form](engines.md#model-md) |
| Slots | [Slot ownership](models.md#slots) and [native forms](engines.md#slot-forms) |
| Design evidence, surprises and files sharing their stems | [Question names and paths](evidence.md#names) |
| Local `runs/` and `work/` | [Run output](evidence.md#runs) and [local state](door.md#scratch) |
| Generated `.gitattributes` and `.gitignore` files | [Copies of a design](door.md#copies) |

Track `.forma/examinations/`, `design/` and `models/` when present.
Keep `work/` and `runs/` local. Deleting the local folders loses spending,
refusal history and diagnostic material. It leaves the tracked evidence
and the standing computed from it intact.

<a id="words"></a>

## The words

| Term | Meaning in these contracts |
| --- | --- |
| Examination | A named formal record with a concern, revisions and optional native questions. |
| Subject | A typed identity whose definition belongs to an examination revision. |
| Design | The behaviour described by the brief. The `design/` folder holds the brief, restatement and associated records. |
| Page | A restatement front page, table file or individual entry page. The Explorer page is the application’s interface. |
| Thing | A lifecycle, journey, claim, premise or choice with its own folder. |
| Journey | A sequence the design should admit or must refuse. Forma can also present a trace as a journey or offer a journey derived from a lifecycle. |
| Decision | A developer’s recorded choice. A ruling is a decision of kind `rule`. |
| Evidence | The result and basis of a formal operation. A design question has one evidence file. A named examination keeps its runs in the examination record. |
| Receipt | A record of accepted files, one line per file in the corresponding folder. |
| Surprise | An unexpected design result on one basis, with its own file until a ruling. |
| Item | A unit of [missing work](account.md#items) in a design argument. |
| Reading | The material Forma derives for a reader. `forma read` presents examinations, `forma account` presents the design argument and Explorer presents both from the graph. |

In the design argument a finding is a report from the lifecycle tool or
the verdict `real finding`. The Explorer’s **Findings** in an examination
list its native questions and outcomes.

<a id="commands"></a>

## Commands

Invoke `forma [--project DIR] COMMAND … [--json]`. The project defaults
to the caller’s current directory. An explicit path must be nonempty
and name an existing directory whose final component is not a symbolic
link. Resolve caller-supplied input and output folders from the caller’s
working directory. Resolve paths inside a project record from the project.

`forma --help`, `forma -h` and `forma help` list the starting commands.
`forma --version` prints the package version and source digest. These
requests take no other arguments and read no project.

Put `--project DIR` before or after a Forma command. Put it before
`intent`, which delegates its remaining arguments, streams and status to
the bundled [Intent command](checks.md#intent). Forma accepts `--json`
before or after its own command names. `explore` requires it.

A successful request exits with status 0. A refusal exits with status 1
and gives the reasons. Output defaults to text. A JSON command prints one
object. A JSON refusal has a `refused` array. The
[answer command](door.md#forma-answer) gives the reasons for failed
submission checks in its specified form. An unexpected model result
can still be a successful request.

Reject a missing or unknown command, an unknown or repeated option, a
missing required value, unexpected arguments or an invalid project folder
without writing. Apply the additional prerequisites of the selected
command before accepting its work.

The [examination commands](checks.md#project) are `init`, `save`, `unpack`,
`examine`, `read`, `subject`, `handoff`, `checks`, `link` and `unlink`.
Examination writes use the [record protocol](checks.md#storage). Design
commands apply the [project read checks](door.md#read-checks), the
[writer lock](door.md#lock) and the [design clock rule](door.md#clock)
as specified for each operation.

| Design command | Contract |
| --- | --- |
| `forma give ITEM DIR` | [Obtain inputs](door.md#forma-give) |
| `forma answer ITEM DIR --provider NAME --model NAME --session ID` | [Submit an answer](door.md#forma-answer) |
| `forma run` | [Run outstanding questions](evidence.md#forma-run) |
| `forma show KIND [ON]` | [Review a decision](decisions.md#forma-show) |
| `forma decide KIND [ON] …` | [Record a decision](decisions.md#forma-decide) |
| `forma missing` | [Outstanding work](account.md#commands) |
| `forma account [PART, SPAN OR THING]` | [Read the argument](account.md#commands) |
| `forma box` | [Read the conclusions](account.md#box) |
| `forma diff [COMMIT OR FOLDER]` | [Compare design records](account.md#diff) |
| `forma explore --json` | [Read the shared graph](account.md#explorer-graph) |

`forma-toolchain` fetches the [pinned Java tools](evidence.md#toolchain)
and reads no project. `forma-explorer` serves or exports the reading.

<a id="explore"></a>

## The Explorer

`forma explore --json` prints the project graph and exits. The
[Explorer](presentation.md#explorer) is a separate application. It uses
the same computation. Neither command accepts design answers, makes
decisions or executes a formal engine.

### Serving

`forma-explorer serve [--project DIR] [--port PORT]` serves one project
on `127.0.0.1`. The project defaults to the caller’s directory. The
operating system selects a port unless the caller supplies an integer
from 1 to 65535. The command prints the launch URL once it is listening.
Stopping the command closes the server and workers.

The URL fragment carries a fresh random token. The page supplies it as
a bearer token on each data read. The server requires the serving host,
checks the origin when present, rejects cross-site requests and accepts
only GET. Built scripts and styles contain no project data. The API
requires authorisation for every read.

| Read | Input and result |
| --- | --- |
| `/api/status` | Reports the held generation and computation time, whether another computation is running and the last failure. |
| `/api/sheet` | Takes `standing=recorded` or `standing=here` and returns the initial reading for that mode. |
| `/api/thing` | Also takes `id` and `generation`. Returns the detail from that generation, so a selection cannot silently switch to a different reading. |

Successful sheet and detail responses carry `Forma-Generation`. A
pending first computation returns 202. A failure with no reading returns
503. A generation no longer held returns 409. An unknown ID in a held
generation returns 404. Invalid parameters, other methods and unknown
paths are refused.

The server computes a reading on startup and when its inputs change.
The generation accounts for the project name, design inputs, formal
reading, local spending and refusals, computation versions, toolchain,
package dependencies and Git revisions. It changes only to a complete
new reading. On failure the server keeps the last complete reading and
reports the failure through `status`.

### The read index

Explorer may cache the readings in SQLite in the operating system’s
local cache under `forma/explorer/<SHA-256 of canonical project path>/reading.sqlite`.
The cache must remain outside the project. Store both modes of one
generation in one transaction. Reuse only a matching generation. Retain
the latest two. Rebuild a file with a different application or schema
version. Use memory when the clock rule applies or the cache cannot be
written. The project remains readable if the index is deleted.

### Export

`forma-explorer export [--project DIR] DIR` writes a self-contained
`index.html` in a new or empty folder outside the project. It checks
the design clock before and after computing. It refuses to overwrite an
existing file. The page opens from disk without network requests.

An export includes the built page, both readings, generation, input
hashes, versions and computation time. The local standing describes the
exporting machine at that time. The export omits the launch token and
refuses output containing the project’s machine path. Project text,
native files and results remain as supplied. The author must review the
contents before sharing.

### Refusals

Both Explorer commands refuse invalid commands, missing arguments,
unknown or repeated options, missing option values, additional arguments,
a missing project directory or an unavailable page build. Serving also
refuses an invalid or unavailable port. Export requires an explicit
destination. It refuses a destination inside the project, an occupied or
unwritable folder, or a reading that cannot be computed. A serving
process instead reports computation failure and remains available.
These failures write nothing in the project.
