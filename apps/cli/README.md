# Forma CLI

<a id="forma"></a>

Forma connects a design concern to the models that represent it and the
evidence from formal tools. The `forma` command keeps each examination's
sources and results by revision. It shows where a subject appears across
models, which operations address it and what each result leaves open.

TLC checks TLA+ invariants. Alloy searches for instances and counterexamples.
Spock searches a model or proves obligations with Z3. Quint samples executions.
Forma records the operation, inputs, tool version and outcome. Reading the
record requires no engine.

Examinations stand alone. When a project uses [Intent](../../spec/checks.md#intent),
an examination can address several Checks and a Check can draw on several
examinations. Intent owns the Checks, their methods, test ties and reports.
Only the optional [design argument](../../spec/SPEC.md#the-record) gives
claims standing. It has its own brief, model evidence and decisions.

## Run it

Use Node.js 24 or later and the repository's version of pnpm. After
`pnpm install` at the repository root, `pnpm forma` runs the CLI.
`pnpm forma --help` lists the starting commands. Select the project with
`--project DIR` or run the installed `forma` command from the project root.

[Set up Forma](../../docs/how-to/set-up.md) covers installation.
`pnpm toolchain` fetches the pinned Java runtime, TLC and Alloy on macOS
with Apple silicon. See [The toolchain](../../docs/reference/toolchain.md)
for `forma-toolchain` and the separate Spock, Z3 and Quint executables.

See [Commands](../../docs/reference/commands.md) for selection, output
and refusals, and [Native questions](../../docs/reference/native-questions.md)
for the authoring format and the meaning of each answer.

## The code

| Path | Responsibility | Contract |
| --- | --- | --- |
| `src/cli.mjs` | Select the project, parse options, dispatch commands and report refusals. | [Commands](../../spec/project.md#commands) |
| `src/checks/commands.mjs`, `examination.mjs`, `records.mjs` | Save revisions and runs, recover inputs, produce readings and handoffs, and invoke the bundled Intent CLI. | [Examinations](../../spec/checks.md) |
| `src/checks/subjects.mjs` | Resolve bindings, check design citations and group definitions by subject ID. | [Subjects](../../spec/checks.md#subjects) |
| `src/checks/intent.mjs` | Read Intent Checks and compare saved links with the records in force. | [Intent](../../spec/checks.md#intent) |
| `src/checks/tools.mjs`, `java.mjs`, `spock.mjs`, `quint.mjs` | Select inputs, validate and run native operations, and interpret tool reports. | [Operations](../../spec/checks.md#tools) |
| `src/record/` | Read the brief, pages, models, decisions, evidence, receipts and pins of the design argument. | [Project](../../spec/project.md), [design](../../spec/design.md), [forms](../../spec/forms.md) |
| `src/design/` | Check the restatement, derive entries and analyse lifecycles. | [Design](../../spec/design.md), [lifecycle tool](../../spec/lifecycle-tool.md) |
| `src/door/` | Prepare work, check answers and manage receipts, sessions, the writer's lock and local spending. | [Work interface](../../spec/door.md) |
| `src/decisions/` | Show and record developer decisions. | [Decisions](../../spec/decisions.md) |
| `src/evidence/` | Compose design questions, run TLC, Alloy and the lifecycle engine, and track evidence, surprises and explanations. | [Evidence](../../spec/evidence.md), [engines](../../spec/engines.md) |
| `src/account/` | Compute standing, missing work, the box and changes to the account. | [Account](../../spec/account.md), [presentation](../../spec/presentation.md) |
| `src/explore/` | Supply the shared formal reading and both design readings to `forma explore --json` and [Explorer](../explorer/README.md). | [Graph](../../spec/account.md#explorer-graph), [Explorer](../../spec/project.md#explore) |
| `src/tlc.mjs`, `src/alloy.mjs`, `src/sany.mjs`, `src/lifecycle-machine.mjs` | Drive TLC and Alloy, parse TLA+ with SANY and share lifecycle transitions with the diagrams. | [Engines](../../spec/engines.md) |
| `src/toolchain.mjs`, `src/toolchain.json`, `src/setup-toolchain.mjs` | Pin, fetch and verify Java, TLC and Alloy for `forma-toolchain`. | [Toolchain](../../spec/evidence.md#toolchain) |
| `src/version.mjs` | Identify the Forma build by package version and source digest. | [Versions](../../spec/evidence.md#versions) |

Every file under `src/` contributes to the digest. A change leaves earlier
answers readable. A native answer needs a new run to count as current on
the changed build. The [design account](../../spec/evidence.md#currency)
also checks the versions and inputs behind its evidence.

## Tests

From the repository root, `pnpm --filter @forma/cli test` runs the CLI tests.
From `apps/cli/`, `node --test tests/check-workflow.test.mjs` exercises
the examination commands and `node --test tests/door.test.mjs` exercises
the design work interface.

The tests build disposable projects from `tests/fixtures/` and the recorded
examples. Tests that need an external tool can skip if it is absent.
Check the list of skipped cases to see which tools ran.
