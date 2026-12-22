# The Forma command

`forma` reads, tests and records the theories of a project. It is a thin
layer. It interprets the arguments, asks the [Library](../../library/README.md)
and prints the answer for a person or, with `--json`, for a program.

[Use it](#use-it-from-this-checkout) · [Find the code](#find-the-code) ·
[Change a command](#change-a-command) · [Test it](#test-it)

## Use it from this checkout

```sh
node apps/cli/src/cli.mjs --project examples/reminders system
```

`pnpm forma` does the same from the root. Set `FORMA_SPOCK`, and `FORMA_Z3`
for a proof, to executables outside the project.
[Set up Forma](../../docs/how-to/set-up.md) says where to get them. Reading
needs neither.

A first theory is worked through in [the tutorial](../../docs/tutorials/first-theory.md).
[Commands](../../docs/reference/commands.md) lists every option, and
[Structured output](../../docs/reference/output.md) every field of `--json`.

## Find the code

| Question | File |
| --- | --- |
| Which commands and options exist, and what each does | [commands.mjs](src/commands.mjs) |
| How a result reads in the terminal | [print.mjs](src/print.mjs) |
| What `forma help COMMAND` says | [hints.mjs](src/hints.mjs) |
| How a definition is read and refused | [definition.mjs](../../library/src/definition.mjs) |
| How an experiment gets its models, assumptions and files | [inputs.mjs](../../library/src/inputs.mjs) |
| How a run, a finding or a link is saved | [work.mjs](../../library/src/work.mjs) |
| How a saved answer is compared with today's files | [reading.mjs](../../library/src/reading.mjs) |
| How Spock is started and its answer understood | [spock.mjs](../../library/src/checks/spock.mjs) |
| How `forma-toolchain` installs Spock | [setup-toolchain.mjs](src/setup-toolchain.mjs) |

## Change a command

A command has one reading and two forms. Compute it in the Library, so the
Explorer can show the same. Print it here.

1. Change the table of commands and the hints.
2. Change the [command reference](../../docs/reference/commands.md). A test
   compares its options with the code.
3. State the exact rule in the [specification](../../spec/SPEC.md).

A refusal says what is wrong, where, and what to do next. It leaves every
file as it was.

## Test it

```sh
pnpm --filter @forma/cli test
```

The tests work in temporary projects. A test that needs Spock or Z3 is
skipped when its variable is unset, so set both before you trust a full
pass. [The tutorial test](tests/tutorial.test.mjs) runs the published page
as it is printed.
