# Reading a project from Node

The Library interprets saved Forma projects. It owns project discovery,
editable definitions, the meaning of native evidence and the reasons a
claim needs review. The CLI and Explorer use this same reading.

```js
import { readProject, readModel } from '@methodologies/forma'

const { map, theories, issues } = readProject(process.cwd())
for (const issue of issues) console.warn(issue.theory, ...issue.reasons)
for (const check of map.checks) console.log(check.root, check.check, check.theories)
for (const theory of theories) {
  console.log(theory.key, theory.title)
  for (const model of theory.models) {
    const { importedBy, incoming } = readModel(map, theory.key, model.id)
    console.log(model.file, importedBy, incoming.map((q) => [q.theory, q.id, q.outcome]))
  }
  for (const finding of theory.findings) {
    console.log(finding.state, finding.conclusion, finding.reopen)
  }
}
```

Give an explicit directory and optionally a project-relative area as
the second argument. Check `issues` even when `theories` is nonempty.
A reading can refresh [the navigation index](../spec/project.md#navigation-index)
under `forma/.index/`. Set `FORMA_INDEX=off` for an in-memory index.
A reading leaves the records alone and launches neither Spock nor an adapter.
Paths in the result are relative to the chosen project. A reading can
include source code and transcripts. Review it before sharing.

[`readModel`](../spec/map.md#a-focused-reading) uses the supplied map without
reading any files. Use the full theory key and a local model ID. Distinguish
the models importing it from the refinement experiments targeting it.
For the latter, inspect the source target, destination specification,
mapping, scope and limits before combining results.

For a list or a dependency lookup use `readNavigation`. Each call checks
the current files. The result contains plain values, so a client cannot
hold a stale database handle across edits.

```js
import { readNavigation } from '@methodologies/forma'

const root = process.cwd()
const { participants, interactions } = readNavigation(root, { kind: 'system' })
const notifier = readNavigation(root, { kind: 'system', id: 'notifier' })
const { branches } = readNavigation(root, { tree: true })
const { groups, issues } = readNavigation(root, { page: 'files', under: 'Components/Scheduler', group: 'Models' })
const { affected, findings } = readNavigation(root, { kind: 'impact', paths: ['src/scheduler/scheduler.js'] })
const { meanings } = readNavigation(root, { kind: 'subject', subject: 'premise:observer' })
```

Check `issues`, and `unresolved` on a subject or impact lookup. Supply
project-relative paths for impact. The pages and groups match
[`forma view`](../spec/map.md#the-project-view).

For repeated readings, call `projectReader()` once and use the returned
function in place of `readProject`. Each call discovers the project again
and reads every record. The function can reuse a verified run only when
its complete file still matches. Treat those runs as immutable. A reader
retains up to 64 MiB of run files by encoded size for the next pass.
This budget limits reuse. It leaves the returned history complete.

See [the project](../spec/project.md), [the map](../spec/map.md) and
[the evidence](../spec/evidence.md).
