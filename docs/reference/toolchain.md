# Native tools

Spock 0.18.0 is Forma's model checker and the front end for proofs,
trace checks and model-based tests. Proofs also require Z3.
[The pin file](../../apps/cli/src/toolchain.json) lists the archives
for macOS and Linux on arm64 and x64.

```text
forma-toolchain [--archive FILE] [--into DIR] [--json]
```

The installer reads a local archive if supplied, reuses the named
archive in the destination if present or fetches the release archive.
It checks byte count and SHA-256 before extracting `spock` with
`/usr/bin/tar` and checking its version. A different executable in the
destination prompts a refusal. Choose another directory with `--into`.
The default is `~/.cache/forma/spock/0.18.0/PLATFORM-ARCH`.

For an offline machine bring the exact archive for that platform.
The JSON output includes `spock`, `version`, `archive` and `sha256`.
Set `FORMA_SPOCK` in every shell that needs to run models. Choose the
Z3 installation separately and set `FORMA_Z3` for proofs. The recorded
examples use Z3 5.5.0. Confirm the binaries with

```sh
"$FORMA_SPOCK" --version
"$FORMA_Z3" --version
```

## The selected properties

For a search, proof or refinement, Forma reads the model Spock selected
after resolving imports and inheritance. In 0.18.0, `spock x ir` prints
that information as diagnostic text, even with `--json`. Forma depends on
that version’s layout for the names of the properties, the mapping and
the fairness assumptions. A missing list, an unknown model field or
an unresolved reference stops the run. Check the installed executable
before changing the theory. The result itself comes from the separate
native JSON report.

## Execution boundary

Use absolute paths outside the selected project. Forma checks the
resolved paths too. The native process gets a temporary home and source
root, a restricted search path and the selected files. A check uses
exact search with one worker, no cache and a one-million distinct-state
limit. A proof uses Z3 and a solver timeout of ten seconds. Native
commands have a 120-second limit and a 16 MiB output limit.

If the search exceeds the state limit or the process hits either
command limit, Forma refuses the batch and saves no run. If you
narrow the scope, state what the smaller experiment excludes.
A completed proof report can leave an obligation unknown. Forma
can save that answer as `inconclusive`.

Drive tests and recorders start in the area owner's directory.
A [shared entry](project-tree.md) with `project:` starts at the project root.
Replay needs the current adapter and the saved requests. It can run
without Spock. Neither operation provides a process sandbox. Inspect
the code and use only a trusted project with disposable data. The
[observation guide](../how-to/observe.md) explains the protocol.
