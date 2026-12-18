# Third-party material

The [licence](LICENSE) covers Forma's original material. Dependencies,
external tools and referenced material retain their own terms.

## Native tools

Forma runs Spock 0.18.0. The optional `forma-toolchain` command fetches
a release archive from the leostera/spock GitHub project or reads one
you supply. [The pins](apps/cli/src/toolchain.json) identify the expected
archive name, size and SHA-256 for each platform. A proof also requires
Z3. You supply that executable separately. Neither binary ships in
the Forma package.

## Command and server

The npm package bundles @methodologies/intent (CC0-1.0 OR 0BSD)
with its published metadata and notices. `dependency-inventory.json`
lists the installed packages and their versions. The Explorer server
and worker include code from Effect, @effect/platform-node,
@effect/platform-node-shared and ws (MIT). Their scripts carry the
versions and notices for the modules each uses.

## Browser

The client bundles React, React DOM, Scheduler, clsx,
use-sync-external-store, Effect and @effect/atom-react (MIT). React Aria Components,
React Aria, React Stately, @internationalized/number and
@internationalized/string use the Apache License 2.0.

The compass is the Methodologies mark. The Explorer uses system fonts.

The browser build collects the exact package
versions and licences from the modules in the browser script. The
script carries those notices into every offline export. The checkout records the versions in `pnpm-lock.yaml`.
