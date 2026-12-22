# Files and names

Everything Forma maintains is a text file in the project. This page says
what each file is for, who writes it and where a name starts.

[The tree](#the-tree) · [The author of each file](#the-author-of-each-file) ·
[Names and paths](#names-and-paths) · [Discovery](#discovery) ·
[The local index](#the-local-index)

## The tree

```text
project/
  forma/
    view.json
    system.json
    components/ID/
      component.json
      behaviours/NAME.json
      properties/NAME.json
      assumptions/NAME.json
      vocabulary.json
      intent.json
    THEORY/
      theory.json
      vocabulary.json
      specifications/  designs/  implementations/      *.spock
      analysis/  refinements/                          *.json
      conformance/                                     *.json and *.ndjson
      runs/  findings/  links/  reviews/  contrasts/   *.json, sealed
    .index/forma.sqlite
  intent/
```

A theory can also sit in `forma/theories/THEORY/`. Any folder of the
project can have a `forma/` of its own, beside the code it is about. Each
such folder is an **area**.

## The author of each file

Edit the first group by hand. Never edit a sealed record, because any
change breaks its seal.

| File | Written by | It holds |
| --- | --- | --- |
| `forma/view.json` | You | [Ways through the project](../../spec/map.md#the-project-view). It also marks the root. |
| `forma/system.json` | You | [Participants and interactions](../../spec/system.md) declared in this area |
| `components/ID/component.json` | You | The responsibility of a component |
| `components/ID/behaviours/` | You | [What it does](../../spec/accounts.md#behaviours) |
| `components/ID/properties/` | You | [What must be true of that](../../spec/accounts.md#properties-worth-keeping) |
| `components/ID/assumptions/` | You | [What it takes for granted](../../spec/accounts.md#assumptions) |
| `components/ID/vocabulary.json` | You | Words those entries share |
| `theory.json` | You | [Title, situation and models](../../spec/checks.md#definition), with `"format": 4` |
| `vocabulary.json` | You | [Terms, properties, assumptions and bindings](../../spec/checks.md#subjects-and-transitions) of one theory |
| `specifications/`, `designs/`, `implementations/` | You | Spock sources. One file can hold several targets. |
| `analysis/`, `refinements/`, `conformance/` | You | [Experiments](../../spec/checks.md#experiments), one per file, and recordings |

| File | Written by | It holds |
| --- | --- | --- |
| `runs/NAME.json` | `forma run` | The exact inputs and what Spock reported |
| `findings/ID.json` | `forma find`, `forma confirm` | A conclusion and the answers it cites |
| `reviews/ID.json` | `forma confirm` | A judgement about one experiment |
| `links/DIGEST.json` | `forma link`, `forma confirm` | The connection to an Intent Check |
| `contrasts/NAME.json` | `forma keep` | Why a run is kept |
| `components/ID/intent.json` | `forma context ID --save` | The Intent wording last reviewed |
| `forma/.index/` | Any lookup | A copy of the connections. Git ignores it. |

Commit everything except the index. Look through recordings, driver
transcripts and linked text for sensitive data before you share them.

## Names and paths

An ID starts with a lower-case letter and has at most 64 lower-case
letters, digits and hyphens. A file name without `.json` is the ID of its
experiment or entry.

| A name for | Starts from | Form |
| --- | --- | --- |
| A theory | The project | `checkout/forma/receipts` |
| A theory, in a command | Anything that is unique | `receipts`, `checkout/receipts` or `./orders` |
| An area | The project | `checkout/forma` |
| A model of another theory | The project | `forma/orders#promise` |
| A model of this theory | The theory | `provider` |
| A component entry | The project | `scheduler/one-request` |
| A property or assumption of this theory | The theory | `one-change` in a list, `property:one-change` elsewhere |
| A Spock source or a recording | The theory | `designs/provider.spock` |
| A watched file, a driver or a recorder | The folder that contains `forma/` | `src/issue.js` |
| The same, shared | The project | `project:tools/driver.mjs` |
| `trial --source` | The project | `checkout/variant.spock` |
| `impact FILE` | The working directory, or `--project DIR` | `src/issue.js` |
| An Intent collection | The project | `.` for `intent/` at the root |

`impact` takes the real path of a file, without the `project:` prefix.

## Discovery

Forma finds areas by walking the folders of the project. It skips hidden
folders, symbolic links, nested Git projects, other Forma projects and
these names.

```text
node_modules  vendor  dist  out  build  target  coverage  __pycache__
```

It stops at `forma/`. An explicit path to a file can still reach into a
skipped folder. A theory that cannot be read appears as an issue, and
nothing should be concluded from an empty list until it is resolved. The
[contract](../../spec/project.md#boundary) says how the root is found.

## The local index

`forma/.index/forma.sqlite` speeds up lookups across the project. Every
lookup checks it against the files, and it can be deleted at any time.

| Command | It may write inside the project |
| --- | --- |
| `read`, `runs`, `prune` without `--apply`, `map THEORY`, `areas`, `review`, `gaps`, `checks`, `handoff`, `context` without `--save`, `compare` | Nothing |
| `system`, `component`, `behaviours`, `properties`, `assumptions` and their singular forms, `view`, `subject`, `impact`, `index`, the full `map`, `explore`, both Explorer commands | The index |
| `trial`, `observe`, `replay`, `generate` | Nothing by Forma. A driver or a recorder can write what it likes. |
| `intent …` | Depends on the Intent command. A lookup can refresh Intent's own index. |

`FORMA_INDEX=off` keeps every lookup in memory, including `index --rebuild`
and both Explorer commands. It has no effect on Intent's index. An export
still writes its page outside the project.
