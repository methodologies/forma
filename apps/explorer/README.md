# Forma Explorer

Build with `pnpm build` at the repository root. Start a loopback
reading with `pnpm explorer --project examples/reminders`. The installed
commands are `forma-explorer serve --project DIR` and
`forma-explorer export --project DIR OUT`. Keep the launch URL private.

Follow [the Reminders reading](../../docs/how-to/explore-a-project.md).
When a project declares its [system](../../spec/system.md), **System**
opens on its components. Open **Notifier** in Reminders. The finding
about identical requests leads to a named run. Open the **after-stop**
recording and advance to the second observation. The model can supply an
occurrence number that the notifier never received. **Back** returns to
the finding and then to the component.

**Theories** opens the project's classifications. It is the starting
page for projects without a declared system. Each level of the selected
branch has its own row. The short label on a theory narrows the directory
to that theory. Its title opens **Map**, where a finding leads to its
evidence. Open **Theory paths** to reach other branches and related parts
of the system. The project's classifications and the declared
[participants and interactions](src/client/System.tsx) describe different
relationships. Sharing either one gives no reason to combine two results.

The [reader contract](../../spec/reader.md) distinguishes a measured
field from a possible explanation. The project sheet contains the same
[map](../../spec/map.md) consumed by `forma map`. Its links select
the view, branch, theory, experiment, run and position.
The [directory](src/client/Directory.tsx) uses the same paths as
`forma view --tree`. [Search](src/client/ProjectSearch.tsx) covers
the full project even inside a branch. [History](src/client/History.tsx)
and [comparison](src/client/Compare.tsx) read the
[same frames](src/domain/histories.ts).

## The application

The Explorer uses TypeScript, Effect, React and React Aria Components.
The [entry point](src/client/main.tsx) mounts one atom registry for the
tab. [App](src/client/app/App.tsx) handles startup and recovery.
[Workspace](src/client/app/Workspace.tsx) follows the address and
restores focus after the selected page and its data arrive.
[ProjectFrame](src/client/app/ProjectFrame.tsx) keeps navigation, search,
help and refresh available across visits.

System and the project directory use the project sheet. A
[theory page](src/client/app/TheoryPage.tsx) asks for one theory.
Comparing it with another can request a second. Keep a feature's controls
with its page. Share the [reading controls](src/client/primitives.tsx),
[component links](src/client/components/links.tsx) and
[design tokens](src/client/tokens.css) when the interaction is the same.
Put a shareable selection in the [address](src/domain/address.ts).
Keep temporary control state in the component that owns it.

## The reading

[ReadingSource](src/client/reading/source.ts) supplies a sheet, a theory
and the status of the reading. The [live layer](src/client/reading/live.ts)
uses Effect's HTTP client. The offline layer checks the embedded reading
once. Both use the same [Effect schemas](src/domain/reading.ts). Pages
obtain data through [hooks](src/client/reading/hooks.ts). A new data
source belongs behind the service, where it can be tested independently
of a browser.

Each launch has its own [atoms](src/client/reading/atoms.ts).
An open theory keeps its generation while project lists can follow a
newer one. The detail key includes the generation and full theory path.
An expired generation requires an explicit refresh. Leaving a reading
releases its subscriptions and interrupts pending work.

The [project contract](../../spec/project.md#explore) describes the
read boundary and offline export. The [server](src/server/serve.ts)
opens a loopback socket. Each command owns a scoped
[project reader](src/server/compute.ts). Its [worker](src/server/reading-worker.ts)
reads the same graph as `forma explore --json`. Live readings share one
worker and an in-memory cache of verified run records. The CLI,
live reader and exporter share the [navigation index](../../spec/project.md#navigation-index)
in `forma/.index/`. Every refresh checks the bytes and the owning paths.
The [server keeps](src/server/store.ts) two complete generations.
A failed refresh leaves the previous reading intact.

## Build and check

`pnpm build` makes three outputs. The [live client](vite.config.ts)
loads page modules on demand. The portable build packages the same
components together so an exported file opens without a network.
The [Node build](vite.server.config.ts) produces the command and its
worker for the installed package. Every build includes dependency
notices. The client and its export load no external resources.

`pnpm typecheck` checks the TypeScript sources, build and tests.
`pnpm --filter @forma/explorer test` exercises addresses, the reading
layers, cancellation and the loopback server.
For `pnpm --filter @forma/explorer test:browser` set `FORMA_SPOCK`
to Spock 0.18.0 and install Playwright Chromium or set `FORMA_CHROMIUM` to
a local Chromium executable. The browser suite runs the starter in a
temporary project and checks both live and offline readings.
