# The Library

The Library reads a saved Forma project from Node.js. The command line and
the Explorer are built on it, so a program of yours sees what they show.
It decides what a file means, what an answer rests on and what needs
another look.

[Read a project](#read-a-project) · [Look one thing up](#look-one-thing-up) ·
[Read more than once](#read-more-than-once) ·
[Limits of a reading](#limits-of-a-reading)

## Read a project

`readProject(DIR)` returns the whole project as plain values.

| Part | It holds |
| --- | --- |
| `issues` | Each file that could not be read, with the reason |
| `map` | The system with its components, the models, the Checks and what no theory examines |
| `theories` | Each theory in full, with its experiments, runs, findings and links |

Look at `issues` first. A broken theory is left out, and the others are
still returned. `map.closed` appears when there are folders that nobody
could open, and names them. Whatever seems to be missing may lie there.

```js
import { readProject, readModel } from '@methodologies/forma'

const { map, theories, issues } = readProject(process.cwd())
for (const { theory, reasons } of issues) console.warn(theory, ...reasons)

for (const { component, properties } of map.system.accounts ?? []) {
  for (const { id, statement } of properties) console.log(component + '/' + id, statement)
}
for (const { title, findings } of theories) {
  for (const { state, conclusion, reopen } of findings) console.log(title, state, conclusion, reopen)
}
```

A second argument limits the reading to one area, given from the root of
the project. Every path in the result starts there too.

`readModel` takes the map you already have and follows one model through it.
It reads no file. Give the full key of the theory and the ID of the model.

```js
for (const theory of theories) for (const model of theory.models) {
  const { importedBy, incoming } = readModel(map, theory.key, model.id)
  console.log(model.file, importedBy.length, incoming.map((q) => [q.theory, q.id, q.outcome]))
}
```

`importedBy` lists the models that use its source. `incoming` lists the
refinements that compare another model with it. An import is no comparison.
Compare the target, the mapping, the scope and the limits before you join
two results. [A focused reading](../spec/map.md#a-focused-reading) defines
both.

## Look one thing up

`readNavigation(DIR, QUERY)` answers one question without the full
reading. Each call checks the files as they are now.

| Query | It returns |
| --- | --- |
| `{ kind: 'system' }` | The participants and their interactions |
| `{ kind: 'system', id: 'notifier' }` | One of them, with the theories about it |
| `{ kind: 'impact', paths: ['src/scheduler/scheduler.js'] }` | What depends on the files, given from the root |
| `{ kind: 'subject', subject: 'assumption:observer' }` | Each meaning the project gives one term |
| `{ tree: true }` | Every branch of the project view |
| `{ page: 'files', under: 'Components/Scheduler', group: 'Models' }` | One group on one page of [the view](../spec/map.md#the-project-view) |

```js
import { readNavigation } from '@methodologies/forma'

const { affected, findings, issues, unresolved } =
  readNavigation(process.cwd(), { kind: 'impact', paths: ['src/scheduler/scheduler.js'] })
console.log(affected.length, findings.length, issues.length, unresolved.length)
```

An empty list is an answer only when `issues` is empty and `closed` is
absent. For an impact or a subject, `unresolved` has to be empty as well.

## Read more than once

A program that stays open calls `projectReader()` once and uses the
function it returns in place of `readProject`.

```js
import { projectReader } from '@methodologies/forma'

const read = projectReader()
const before = read(process.cwd()).generation
const after = read(process.cwd()).generation
console.log(before === after)
```

Every call finds the project again and reads every record. What it saves is
the check of a run whose file is still the same, byte for byte. It keeps up
to 64 MiB of run files for that. The limit never shortens what it returns.
Treat a run it gave you as fixed, and never write to it.

## Limits of a reading

- It starts neither Spock nor code from the project.
- It can refresh the [local index](../spec/project.md#navigation-index) in
  `forma/.index/`. Set `FORMA_INDEX=off` to leave the disk alone.
- The result can hold source code and recordings. Look through it before
  you pass it on.

[The project](../spec/project.md) · [The map](../spec/map.md) ·
[Evidence](../spec/evidence.md)
