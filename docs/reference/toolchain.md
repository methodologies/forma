# Spock and Z3

Spock is a model checker. It searches a model for a history that breaks a
property, checks a recording against a model and lets a model drive a
program. For a proof it hands the logic to Z3, a solver. Forma uses Spock
0.18.0. Reading saved evidence needs neither tool.

| Tool | Version | Found through | Needed for |
| --- | --- | --- | --- |
| Spock | 0.18.0 exactly | `FORMA_SPOCK` | `trial`, `run`, `generate` |
| Z3 | Any that reports a version. The examples were recorded with 5.5.0. | `FORMA_Z3` | An experiment with the operation `prove` |

Each variable holds the absolute path of an executable outside the
project. A path that resolves into the project is refused.

## The installer

```text
forma-toolchain [--archive FILE] [--into DIR] [--json]
```

| Option | Effect |
| --- | --- |
| `--archive FILE` | Uses a local copy of the pinned archive. |
| `--into DIR` | Installs there. The default is `~/.cache/forma/spock/0.18.0/PLATFORM-ARCH`. |
| `--json` | Prints `spock`, `version`, `archive` and `sha256`. |

It uses the archive you name, the one already in the destination or the
[release archive](#the-archives) from the network, in that order. It
compares size and digest, extracts `spock` with `/usr/bin/tar` and asks it
for its version. It refuses a destination that holds a different
executable.

It prints the line that sets `FORMA_SPOCK`. Set the variable in every shell
that runs models.

## The archives

If the machine has no network, fetch its archive elsewhere from the
[Spock 0.18.0 release](https://github.com/leostera/spock/releases/download/v0.18.0/),
adding the file name to that address.

| Machine | File | Bytes | SHA-256 |
| --- | --- | --- | --- |
| macOS on arm64 | `spock-aarch64-apple-darwin.tar.gz` | 13,547,311 | `cb3fd0a39edd98c1d041ace0ef5afedc836e6079f7145d88aea2ce55d37ec4c0` |
| macOS on x64 | `spock-x86_64-apple-darwin.tar.gz` | 15,227,386 | `ba2502f7e40ccceae4c48b4b1503f4e3addae9ec8d038f0e507ed60f7f79dab5` |
| Linux on arm64 | `spock-aarch64-unknown-linux-musl.tar.gz` | 13,670,476 | `a376ca271aed22c96e4f0fa9ac8600385dcd2c19b7c4e568f46ba27d8978a972` |
| Linux on x64 | `spock-x86_64-unknown-linux-musl.tar.gz` | 15,667,832 | `f7ae5ca79a7386361ebc39b60920ed438e6a8679867cfeaae2e8efba856f08ee` |

## Limits of one execution

| Execution | Limit |
| --- | --- |
| A search | Exact, one worker, no cache, at most 1,000,000 distinct states |
| A proof | Ten seconds for each query to Z3 |
| Any command of Spock | 120 seconds and 16 MiB of output |
| A recorder | 120 seconds and 8 MiB of output |
| A drive test | A transcript of 16 MiB |
| A replayed episode | 30 seconds |

A search that reaches its limit saves nothing. Narrow the model and say in
`limits` what the smaller one leaves out. A proof that leaves an obligation
unknown is a result, with the outcome `inconclusive`.

A process of Spock gets a temporary home and source root, a restricted search
path and copies of the selected files. Drivers and recorders start in the
folder that contains their `forma/`, or at the project root for a `project:`
entry. None of this is a sandbox. Run only code you trust, on data you can
lose.

## Names of what was checked

Forma reads which properties, restrictions, fairness assumptions and
constants a target selects from `spock x ir`. In 0.18.0 that is diagnostic
text, and Forma depends on its exact form. A missing list, an unknown field
or a reference that leads nowhere stops the run. Check which executable
`FORMA_SPOCK` names before you suspect the theory. The outcome itself comes
from Spock's separate JSON report.

| Spock construct | What Forma does |
| --- | --- |
| `assumptions`, `constraints`, `step_constraints`, `symmetry`, `terminal` | Runs it and [names it with the result](../../spec/evidence.md#restrictions-on-the-search) |
| `view` | Refuses, because a violation could disappear |
| A property about progress under `constraints` or `step_constraints` | Refuses, because the search ends such histories early |
