# The Forma Explorer

The Explorer shows a project in a browser. A reader starts from a part of
the software and goes down to the exact evidence, or starts from a result
and goes up to the decision that depends on it. It only reads.

[Run it](#run-it) · [Layout](#layout) ·
[The path of a reading](#the-path-of-a-reading) ·
[Change a page](#change-a-page) · [Build](#build) · [Test it](#test-it)

## Run it

From the root of the repository, build once and open an example.

```sh
pnpm build
pnpm explorer --project examples/reminders
```

It prints an address that holds a secret for this launch. Keep it to
yourself. [A first reading](../../docs/tutorials/first-reading.md) walks
through this very project, and
[Explore a project](../../docs/how-to/explore-a-project.md) covers your own.

The installed commands are `forma-explorer serve` and
`forma-explorer export`. The [Explorer contract](../../spec/reader.md) says
what a reader has to see on every page.

## Layout

| Folder | It holds |
| --- | --- |
| [`src/client/`](src/client/main.tsx) | The pages, in React with React Aria Components |
| `src/client/app/` | The frame around them. [App](src/client/app/App.tsx) starts and recovers, [Workspace](src/client/app/Workspace.tsx) follows the address and restores the focus, and [ProjectFrame](src/client/app/ProjectFrame.tsx) keeps navigation, search and help in place. |
| `src/client/components/` | What several pages show in the same way, with [properties and assumptions](src/client/components/Entries.tsx) and [the evidence for one](src/client/components/Evidence.tsx) among them |
| `src/client/reading/` | How a page gets its data |
| [`src/domain/`](src/domain/reading.ts) | Plain rules without a browser. [Addresses](src/domain/address.ts), [histories](src/domain/histories.ts), [accounts](src/domain/accounts.ts) and the [argument around a result](src/domain/argument.ts) live here. |
| [`src/server/`](src/server/serve.ts) | The loopback server, the worker and the export |

Two ways in lead to the same evidence. **System** opens on the
participants. **Theories** opens on the project's own trees, and it comes
first where no system is declared. Two results that share a participant or
a branch are not joined by it.

## The path of a reading

```text
files on disk ─► worker ─► two generations ─► /api ─► atoms ─► a page
                 Library   in memory          token   one per
                                                      launch
```

**The server.** One [worker](src/server/reading-worker.ts) reads the project
through the same Library as `forma explore --json`. It then
[asks the Library](src/server/rules.ts) what today's rules make of each saved
answer. The server [keeps](src/server/store.ts) the two latest complete
readings. A refresh that fails leaves the last good one in place.

**The page.** [ReadingSource](src/client/reading/source.ts) supplies the
project sheet, one theory and the state of the reading. The
[live source](src/client/reading/live.ts) asks the server. The exported
page has the reading inside it and checks it once. Both pass through the
same [schemas](src/domain/reading.ts), and pages use
[hooks](src/client/reading/hooks.ts) alone.

**Freshness.** An open theory keeps its generation while the lists around
it follow a newer one. When its generation is gone, the reader decides when
to refresh. Leaving a page ends its requests.

The [project contract](../../spec/project.md#explore) states the rules for
access, freshness and export.

## Change a page

- **Compute in the Library.** The command line has to be able to say the
  same thing. A page arranges it.
- **Load nothing that needs Node.** The worker applies a rule that lives
  beside code for files, and its result travels with the reading.
- **Put a selection in the address** when somebody could want to share it.
  Leave the state of an open menu in its component.
- **Reuse the shared parts** when the interaction is the same. They are the
  [controls](src/client/primitives.tsx), the
  [links](src/client/components/links.tsx) and the
  [tokens](src/client/tokens.css).
- **Let blue speak for Forma and ink for the author.** The author's words
  keep one colour and one face wherever they appear.
- **Put a new source of data behind the service**, where a test can reach
  it without a browser.

## Build

`pnpm build` makes three things.

| Output | For |
| --- | --- |
| [Live client](vite.config.ts) | The server. It loads each page when it is opened. |
| Portable client | The export. It holds every page in one file and opens without a network. |
| [Server and worker](vite.server.config.ts) | The installed command |

Each carries the notices of the packages inside it. Neither client loads
anything from another host.

## Test it

```sh
pnpm typecheck
pnpm --filter @forma/explorer test
pnpm --filter @forma/explorer test:browser
```

The second covers addresses, sources, cancellation and the server. The
third runs the starter in a temporary project and reads it live and
exported, at desk and phone width, and follows
[the published reading](tests/browser/tutorial.spec.ts) choice by choice.
It needs `FORMA_SPOCK`, and Chromium from Playwright or from
`FORMA_CHROMIUM`.
