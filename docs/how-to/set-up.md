# Set up Forma

You need Node.js 24 or later on macOS or Linux, on arm64 or x64. That is
enough to read what others have saved. To search a model you also need
[Spock](#install-the-model-checker), the model checker.

## Install the commands

Choose one of these.

**From a registry** that carries this version.

```sh
npm install --global @methodologies/forma@0.4.0
```

**From an archive** on this machine.

```sh
npm install --global ./methodologies-forma-0.4.0.tgz
```

**Into a folder of your own.** The commands are then in
`tools/node_modules/.bin`. Add that folder to your `PATH`.

```sh
npm install --prefix tools ./methodologies-forma-0.4.0.tgz
```

Check the result.

```sh
forma --version
```

Expect `0.4.0+` and twelve hexadecimal digits that identify the build. If
you see something else, `command -v forma` shows which installation your
shell found.

You now have three commands. `forma` works in the terminal, and
`forma guide` lists where to begin. `forma-explorer` shows a project in the
browser. `forma-toolchain` installs the model checker. Intent, a separate
tool for recording what a team has promised, comes along as `forma intent`.
You can leave it alone until you want it.

## Install the model checker

Forma runs Spock 0.18.0. This command downloads it, compares it with a
known digest and prints a line to run in your shell. Spock goes to
`~/.cache/forma`, or to a folder you name with `--into`.

```sh
forma-toolchain
```

Run the printed `export FORMA_SPOCK=…` line in every terminal that runs
models. Then confirm it.

```sh
"$FORMA_SPOCK" --version
```

- **You already have Spock 0.18.0.** Set `FORMA_SPOCK` to its absolute path.
- **The machine has no network.** Bring the
  [archive](../reference/toolchain.md#the-archives) and pass it with
  `--archive`.
- **You want to [prove something](prove.md).** A proof also needs Z3. Set
  `FORMA_Z3` to the absolute path of a Z3 you trust. No tutorial needs it.

Keep both tools outside your project. A tool inside it could be changed by
the code you are checking, so Forma refuses to run one.

## Get the example projects

The [example projects](../../examples/README.md) come with the source and
not with the package. Take a copy of the
[source](https://github.com/methodologies/forma). From its root, the commands
above read them.

```sh
forma --project examples/reminders read attempts --finding same-requests
forma-explorer serve --project examples/reminders
```

## Run from source

This is for work on Forma itself, or for a version without a package. Use
pnpm 11.9.0. From the root of the repository, install the locked
dependencies and read an example.

```sh
pnpm install --frozen-lockfile
pnpm forma --project examples/reminders read attempts --finding same-requests
```

Expect a conclusion that begins *The notifier cannot distinguish*. In this
checkout, `pnpm forma` stands for `forma`, `pnpm toolchain` for
`forma-toolchain` and `pnpm explorer` for `forma-explorer serve`.

To write a page that opens without a server, build once and name a new or
empty folder outside the project you export.

```sh
pnpm build
node apps/explorer/src/server/cli.ts export --project examples/reminders dist/reminders
```

## Next

| To | Go to |
| --- | --- |
| Run a small model | [A first theory](../tutorials/first-theory.md) |
| Write one | [A first model](../tutorials/first-model.md) |
| Read evidence somebody else saved | [A first reading](../tutorials/first-reading.md) |
| Begin in your own project | [Start a theory](start-a-theory.md) |
