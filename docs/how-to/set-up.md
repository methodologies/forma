# Set up Forma

Use Node.js 24 or later on macOS or Linux, arm64 or x64. The package
includes the CLI, Explorer, Library, Base and Intent 0.4.0. You can read
saved evidence without installing Spock or Z3.

## Install the commands

Install the 0.3.0 package from a registry carrying that version or
from a local npm tarball. Choose one installation.

```sh
npm install --global @methodologies/forma@0.3.0
```

```sh
npm install --global ./methodologies-forma-0.3.0.tgz
```

Run `forma --version`. Expect `0.3.0+` followed by twelve hexadecimal
digits that identify the build. Use `command -v forma` to check which
installation your shell found.

If you have a project, start with `forma guide using`. To try the
starter in an empty directory, [run a model](#run-a-model) here or
follow `forma guide base` in your terminal. When you’re ready to
write your own theory, `forma guide` walks you through it.

## Run from source

From the repository root use pnpm 11.9.0 and the locked dependencies.
Keep the project selection explicit when reading an example.

```sh
pnpm install --frozen-lockfile
pnpm forma --project examples/reminders read attempts --finding same-requests
pnpm explorer --project examples/reminders
```

The saved finding explains why a notifier cannot reliably suppress
a retry without losing a snooze. Look for **Reopen**. Explorer
prints a local URL. Stop it with Ctrl+C. From the checkout root,
`node apps/cli/src/cli.mjs` is the source equivalent of `forma`.
For a standalone export, build the page first.

```sh
pnpm build
node apps/explorer/src/server/cli.ts export --project examples/reminders dist/reminders
```

The export directory must be new or empty and outside the selected project.

## Run a model

Use `forma-toolchain`, or `pnpm toolchain` at the source root, to install
the pinned Spock archive. Run the printed `export FORMA_SPOCK=…` command
in your shell. To use an existing installation, set `FORMA_SPOCK` to
the absolute path of Spock 0.18.0. For proofs set `FORMA_Z3` to the
absolute path of a trusted Z3 executable. Keep both outside the project.
See [toolchain details](../reference/toolchain.md) for offline installation.

In a new working directory, run

```sh
forma --project . init delivery --example
forma --project . run delivery --name lost-reply
forma --project . review --strict
```

Expect `no-counterexample` for `once`, `witness` for `retry` and
`counterexample` for `forget`. The last result is a deliberate
failure in the model that never records the key. Review reports
no outstanding work and one gap. The design has no refinement to
a simpler specification. Keep this directory and [compare the saved
histories](start-a-project.md#compare-the-control) to see when the
retry makes a second change.
