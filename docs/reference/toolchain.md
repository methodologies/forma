# The toolchain

You can read evidence, unpack a saved examination or open an Explorer
export without installing a formal tool. Use `forma unpack NAME DIR [--revision N]`
with the examination name and a new directory. It copies the [manifest
and native sources](../../spec/checks.md#attachment) from the current
or selected revision. For an [Intent Check](../../spec/checks.md#project),
use its full ID with `forma checks CHECK` or `forma handoff CHECK`.

Install the tools for your [native questions](native-questions.md#operations-and-outcomes)
or design runs. Run only trusted models.

## Pinned tools

Run `forma-toolchain` to fetch the [pinned Java tools](../../spec/evidence.md#toolchain).
It checks the size and SHA-256 of each download and unpacks the runtime.
The pins in `apps/cli/src/toolchain.json` target macOS on Apple silicon
(`darwin`, `arm64`). On another platform or architecture the command
refuses and reports the required and actual values.

| Component | Requirement |
| --- | --- |
| TLC | `tla2tools` 1.7.4 (TLC 2.19) |
| Alloy | Alloy 6.2.0 |
| Java runtime for both | Temurin 21.0.13+9 JRE |
| Lifecycle engine | Runs inside Forma with Node 24 or later and the XState version pinned in `apps/cli/package.json` |

Each [native TLC or Alloy operation](../../spec/checks.md#tlc-and-alloy)
has 30 seconds and 512 MiB of Java heap. A timeout or memory exhaustion
gives `inconclusive`. Design runs use TLC, Alloy or the lifecycle engine
with the [limits you set](settings.md#the-allowance).

## Where it lives

The default folder is `forma/toolchain` in your user cache, outside the
checkout and installed package. On macOS it is `~/Library/Caches/forma/toolchain`.
To change it, set `FORMA_TOOLCHAIN` to an absolute path for installation
and use.

Before running TLC or Alloy, Forma checks the engine file and runtime
archive against their pinned SHA-256 values. It compares the unpacked
runtime with the archive file by file, including missing and extra files.
For missing or damaged Java files, check `FORMA_TOOLCHAIN` and run
`forma-toolchain` again. For lifecycle runs, check the Node range and
XState pin in Forma’s `package.json`.

## Optional native tools

Install these tools separately. Set each variable to the **absolute
path** of a trusted executable outside the project. Forma selects the
executable and arguments for each [operation](../../spec/checks.md#tools).

| Operation | Executables | Limits |
| --- | --- | --- |
| `spock check` | `FORMA_SPOCK` for Spock 0.17.0 | Exact search of up to 1,000,000 distinct states |
| `spock prove` | `FORMA_SPOCK` for Spock 0.17.0 and `FORMA_Z3` for Z3 | 10 seconds per solver query |
| `quint simulate` | `FORMA_QUINT` for Quint 0.35.0 with its JavaScript simulator | 30 seconds per command. Up to 100 runs of at most 20 steps each, with seed 1. |

Spock uses one worker. Each command has 120 seconds and a limit of
16 MiB per output stream.

If a required tool is unavailable, `forma examine` refuses the request
and saves no partial results. For design runs,
[`forma run`](../../spec/evidence.md#conditions-for-starting) reports
each affected question, spends nothing on it and continues with other
eligible questions.

## Versions in the evidence

Use `forma --version` to check the package version and source digest.

**Examinations.** A [native result](../../spec/checks.md#results-and-currency)
records the tool version. Forma matches answers by question ID,
executable inputs and Forma build. After a build change you can still
read earlier answers. Run `forma examine NAME [ID]` for fresh evidence.
Review [Intent links](../../spec/checks.md#intent) separately.

**Design runs.** The [basis](../../spec/evidence.md#basis) records the
engine and runtime versions, Forma’s package version and source digest,
and the XState version for lifecycle runs. Different engine or runtime
versions make their evidence stale on this machine. A change to XState
affects lifecycle evidence. A change to Forma’s version or source digest
affects every engine, even between builds of the same package version.
Check `forma missing` for runs due here.

A run due only to [version or source differences](../../spec/evidence.md#versions)
is free even with no runs left. Changed generated files cost a run.
An open surprise blocks its question. If a later Forma package version
wrote the evidence or open surprise, `forma run` skips that question
and any follow-up runs for the newer surprise.
