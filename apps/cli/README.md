# Forma CLI

A client retries a request after losing the reply. The
[starter](../../docs/how-to/start-a-project.md) varies whether the
server recorded the request key. Start in an empty project directory
with [Forma and Spock configured](../../docs/how-to/set-up.md).

```sh
forma init delivery --example
forma run delivery --name lost-reply
forma compare delivery retry delivery forget
```

At step 2 both servers have applied the change once. Only `retry`
recorded the key. Follow the effect to step 4.

```sh
forma read delivery retry --run lost-reply --step 4
forma read delivery forget --run lost-reply --step 4
```

`changes` stays at 1 in `retry` and reaches 2 in `forget`. To try
a variation without saving a run, use `forma trial delivery once --target forget`.
This challenges the ordinary claim with the faulty model.

For a project with evidence, use `forma guide using` before an edit
and `forma guide observe` to compare fresh observations. The
[working method](../../spec/OPERATING.md) covers authorship and the
[command reference](../../docs/reference/commands.md) lists operations
and their effects.

From this checkout use `node apps/cli/src/cli.mjs --project DIR …`.
Set `FORMA_SPOCK` and, for proofs, `FORMA_Z3` to trusted executables
outside that project. `forma-toolchain` fetches and verifies Spock on
supported platforms. Reads work offline without a toolchain.

[commands.mjs](src/commands.mjs) interprets arguments.
The [Library](../../library/README.md) owns the project reading.
[definition.mjs](../../library/src/definition.mjs) and [inputs.mjs](../../library/src/inputs.mjs)
resolve the editable theory. [work.mjs](../../library/src/work.mjs) records runs,
findings and links. [reading.mjs](../../library/src/reading.mjs) compares their
bases to the present theory and [graph.mjs](../../library/src/explore/graph.mjs)
exposes this reading to the Explorer.
