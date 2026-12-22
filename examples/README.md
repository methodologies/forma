# Example projects

Four small projects, each with a real decision in it. They keep their
models, their saved results and their conclusions, so you can read
everything without running anything.

| Project | The decision | What it adds |
| --- | --- | --- |
| [Reminders](reminders/README.md) | Whether the notifier can drop a repeated request | The whole road, from two messages to a different design and a program that tries it. Begin here. |
| [Todos](todos/README.md) | Where a deletion has to be remembered | One promise with two owners, and a different meaning at each |
| [Lease](lease/README.md) | Which late writes a store has to refuse | A proof, and the assumption that carries it |
| [Paperclip ERP](paperclip-erp/README.md) | How long a receipt has to last | An account shared by two components, and a commitment in Intent |

Reminders is the only one with an application behind it. The others hold a
design.

## Reading one

Run a command from inside the project it is about.

```sh
cd examples/reminders
forma --project . system
```

`--project .` says that this folder is the whole project. In the right
folder it changes nothing. In a wrong one the command finds nothing, and no
other project answers in its place. In your own project you can leave it
out.

Each example is its own root, so nothing from its neighbours appears.
`forma-explorer serve --project .` opens the same evidence in a browser.

## Trying a change

Work on a copy. `forma trial` saves nothing, and needs
[Spock](../docs/how-to/set-up.md#install-the-model-checker). A proof needs Z3
as well.

Three experiments in Reminders run code, through two drivers. Read the
[app driver](reminders/forma/attempts/conformance/driver.mjs) and the
[prototype driver](reminders/forma/occurrences/conformance/drive.mjs)
before you allow it.
