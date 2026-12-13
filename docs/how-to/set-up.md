# Set up Forma

Use a Mac with Apple silicon and Node 24 or later. You can start an
examination and read saved evidence without installing an engine. Forma
includes Intent 0.3.0 for projects that use it.

## With npm

1. Install the package.

   ```bash
   npm install --global --ignore-scripts @methodologies/forma
   ```

   It puts `forma`, `forma-explorer` and `forma-toolchain` on your path.
   The package includes the contracts in `spec/`, the agent base and the
   built explorer. The documentation, examples and tests are in the checkout.

2. [Check the installation](#check-it). [Fetch the toolchain](#the-toolchain)
   before you run TLC or Alloy or submit a design answer containing
   TLA+ or Alloy text.

## From a checkout

You also need git and pnpm. These pages assume a checkout at `~/forma`.

1. Get Forma and its dependencies.

   ```bash
   cd ~
   git clone https://github.com/methodologies/forma.git forma
   cd forma
   pnpm install
   ```

2. Build the explorer's page. Repeat after updating the checkout.

   ```bash
   pnpm build
   ```

3. Put the commands on your path.

   ```bash
   mkdir -p ~/bin
   ln -s ~/forma/apps/cli/src/cli.mjs ~/bin/forma
   ln -s ~/forma/apps/cli/src/setup-toolchain.mjs ~/bin/forma-toolchain
   ln -s ~/forma/apps/explorer/src/server/cli.ts ~/bin/forma-explorer
   ```

   If `~/bin` is missing from your path, add `export PATH="$HOME/bin:$PATH"`
   to `~/.zshrc` and open a new terminal.

4. [Check the installation](#check-it). To read a recorded example, run
   the following from the checkout.

   ```bash
   forma --project examples/lease read lease
   ```

## Check it

Read a new project. The following commands leave the folder empty.

```bash
mkdir ~/try-forma && cd ~/try-forma &&
forma read
```

Expect `No examinations yet`. [Start an examination](start-a-project.md),
[inspect a recorded project](explore-a-project.md) or
[write a design brief](build-a-design-argument.md).

To connect an existing Intent project, run `forma checks` at its root.
Use `forma intent validate` to investigate any errors. If the project
has no Checks, [write one before linking](review-a-check.md). To create
a new Intent project, choose the code roots first. By default,
`forma intent start` treats the whole project as a code root. A visible
design file naming an Intent record can then trigger `CODE_NAMES_ID`.
Use `forma intent start --code-root src` if the code lives in an existing
`src/` folder. Repeat `--code-root` to include other code folders.

## The toolchain

1. For TLC or Alloy, fetch the pinned Java runtime and both engines.

   ```bash
   forma-toolchain
   ```

   The command downloads about 71 MB, checks each size and SHA-256 against
   `apps/cli/src/toolchain.json` and unpacks Java in
   `~/Library/Caches/forma/toolchain`. It prints `toolchain ready in <folder>`
   once Java runs. No separate Java installation is needed. For a different
   location, set `FORMA_TOOLCHAIN` to its absolute path for the fetch and
   for every Forma command, including an agent's.

2. If a run reports a missing or changed file, run `forma-toolchain` again.
   It keeps files matching their pins and replaces a changed runtime, even
   if the only difference is a `.DS_Store` file. Upgrading Forma keeps the
   cache.

Spock and Quint use [separate executables](../reference/toolchain.md) you
supply. The lifecycle engine belongs to the design argument and runs inside
Forma.
