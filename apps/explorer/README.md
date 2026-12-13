# Forma Explorer

Forma connects a software design to its formal models. Explorer puts each
design concern beside its specifications, the operations performed on them
and the limits of the evidence. It reads the project without changing it,
running an engine or deciding whether the software meets a claim.

## Open a project

Use Node.js 24 or later and the repository's version of pnpm. From the
repository root, install the dependencies and give the absolute path to your
project.

```sh
pnpm install
pnpm explorer --project /path/to/project
```

Open the complete launch URL. Its fragment authorises the tab to read the
project from the local server on `127.0.0.1`. Keep that URL private. When the
project changes, select **new reading** to take the next complete reading.
Stop the server with Control-C.

## Read an examination

**Examinations** opens first when the project has a saved examination.
A design with a brief and no examinations opens at **Brief**. A new
examination can hold a design concern alone. It needs neither a native
operation nor an Intent project.

- Search by name, design concern, subject ID or meaning, bound term,
  question, tool, operation, file, target or linked Check ID.
  Open a question under **Findings**. Read the outcome with its scope,
  assumptions and limits. Follow the filename to the source bindings
  and inputs. Open **native result** for the tool’s report.
- The header identifies the Forma build that produced the reading.
  Each recorded run names its tool and the Forma build used to run it.
  A changed build calls for another run. An inconclusive run has a result
  and leaves the question open.
- Select a saved revision to see its wording, files, declarations and runs.
  **Run from revision** identifies the execution behind an answer, including
  one that still applies after a change of wording. **Earlier runs** shows
  other executions recorded in that revision.
- In **Declared transitions**, select a state or action to see the moves
  involving it and any conditions the author gave. The diagram describes the
  model as the author understands it. A recorded trace shows the states a
  tool reported. The declaration alone cannot establish reachability.

## Follow a subject across models

**Subjects** groups current declarations by kind and full ID. Select
a kind, an examination or **Shared subjects** to narrow the list.
**Clear filters** restores the list and keeps the selected subject open.

A claim lists the outcomes of the questions bound to it. **No bound
questions** marks a gap in the record. **Compare findings** draws
attention to results that could pull in different directions. Open the
claim and check what each model assumes and each operation examined.
Different wordings appear together. Follow **Depends on** or **Used by** for direct
neighbours. Each examination retains its own interpretation, design
citations and bindings. A binding gives a literal term in a file. Step
through its matching lines, open the full source or follow the questions
the author associated with that term.

**Compare bound questions** restricts the choices to current questions
bound to that subject. **Compare** includes earlier revisions, even when
a question has since been removed. **Compare this question** opens a
matching ID from another revision when one exists. Each selection names
the revision. Links to Intent belong to the current revision alone.

Choose each question, path, step and value independently. The same name
or step number can carry different meanings. Compare the assumptions,
bindings and scope on both sides. Two revisions can draw on one run.
When they do, the comparison identifies it. Follow the question above
either history to read it in its revision. **Back** restores both
positions. Reloading the page keeps the selected questions and starts
each history at its last step.

**Brief** keeps the design account beside the developer's words. Use
**as recorded** and **here** to inspect its two standings. Both show the same
formal evidence. An examination gives a design claim no standing.

**Intent Checks** appears when Intent or a saved link supplies context.
Follow a link in either direction to read its reason, the original claim
and any review warnings. A saved link remains readable when Intent is
unavailable. Applying the Check to the software requires separate evidence.

## Export an offline reading

Choose a new or empty destination outside the project. Run these commands
from the repository root.

```sh
pnpm --filter @forma/explorer build
pnpm --filter @forma/explorer export --project /path/to/project /path/to/export
```

Open `index.html` directly. This one file contains both standings, the saved
revisions, native sources and reports, including folded material. Review
the contents before sharing it. Addresses for examinations, revisions,
subjects, comparisons and Checks work in the exported file and survive
a reload in the authorised tab.

## Implementation

- `src/domain/graph.ts` checks the [Explorer graph](../../spec/account.md#explorer-graph).
  `src/domain/intent.ts` describes its [formal reading](../../spec/checks.md#reading).
  The `formal` field is the project reading from `forma read --json`.
- `src/domain/derive/` builds one [sheet and its details](../../spec/presentation.md#explorer)
  per standing. `src/domain/reading.ts` defines the data shared by the worker,
  server and client.
- `src/server/` computes and caches complete generations, serves the local
  page and writes [self-contained exports](../../spec/project.md#explore).
  Node runs the server's TypeScript directly.
- `src/client/` renders the design, examinations, subjects, comparisons and
  linked Checks. Served and exported pages use the same components.

## Verify the Explorer

Run these commands from the repository root. The browser installation is
needed once per Playwright version.

```sh
pnpm --filter @forma/explorer typecheck
pnpm --filter @forma/explorer test
pnpm --filter @forma/explorer exec playwright install chromium --only-shell
pnpm --filter @forma/explorer test:browser
```

The domain and server tests check graph preservation, derivation, live reads
and exports. The browser tests build the client and exercise Export Ticket,
Paperclip ERP, Reminders, Lease and small independent examinations in Chromium.
Example graphs are cached under `node_modules/.cache/` by input fingerprint.
