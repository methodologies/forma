# The system under study

A system file names who takes part and what passes between them. It gives
a [theory](SPEC.md#a-theory) a way to say where it applies, before any
model or software exists.

[Structure](#structure) · [Sources of context](#sources-of-context) ·
[Scope and role](#scope-and-role) ·
[Relationships and change](#relationships-and-change)

## Structure

Each [area](project.md#tree) can hold one `system.json` directly under its
`forma/` folder. The files of a project add up to one system. A nested
project has a system of its own, even when it uses the same names. A theory
can start without any.

```text
project/
  forma/
    system.json             participants and the interactions between them
    components/ID/          the account of one component declared here
    theories/NAME/          investigations, of one component or several
  service/
    forma/
      system.json           more participants and interactions, same system
```

`system.json` is one UTF-8 JSON object of up to 1 MiB, without a byte-order
mark and with `format` set to 1. It has two optional lists. Omit one that
would be empty.

**A participant** takes part in the behaviour under study.

| Field | | Contents |
| --- | --- | --- |
| `id` | required | Its name everywhere in the project |
| `kind` | required | `component`, `actor` or `external` |
| `name` | required | The name a reader sees, on one line |
| `within` | optional | The component that encloses this one. Only a component has it. |
| `files`, `intent` | optional | [Where to find it](#sources-of-context) |

| Kind | It is |
| --- | --- |
| `component` | Part of the software under study. It can have an [account](accounts.md). |
| `actor` | A person or a role that uses the software |
| `external` | Another system whose inside lies outside this project |

**An interaction** is one effect that crosses from one participant to
another.

| Field | | Contents |
| --- | --- | --- |
| `id` | required | Its name everywhere in the project |
| `from`, `to` | required | Who acts, and who can observe the effect |
| `title` | required | The effect, on one line |
| `files`, `intent` | optional | [Where to find it](#sources-of-context) |

A reply that matters gets an entry of its own. Two interactions listed
side by side promise nothing about order or delivery. A model expresses
order, failure and interference.

Participants and interactions share one set of [IDs](checks.md#names) across
the project. Declare each once, in the area that owns it, and refer to it
from anywhere. Two declarations of one ID are both refused. Enclosing
components cannot form a circle.

**Example.** A scheduler inside an app asks a notifier to send.

```json
{
  "format": 1,
  "participants": [
    { "id": "reminders", "kind": "component", "name": "Reminders" },
    { "id": "scheduler", "kind": "component", "name": "Scheduler",
      "within": "reminders", "files": ["src/scheduler/scheduler.js"] },
    { "id": "notifier", "kind": "component", "name": "Notifier" }
  ],
  "interactions": [
    { "id": "send", "from": "scheduler", "to": "notifier",
      "title": "The scheduler requests a notification" }
  ]
}
```

### Sources of context

`files` lists [application files](checks.md#application-paths) that help a
reader find the part. `intent` lists the Blueprints and Descriptions about
it. Each has its `record` and the `root` of its collection, which is `.`
when it is left out. Forma resolves the title and the path through Intent.
The decision or the description stays there.

These references guide a reader. A missing one needs attention, and an edit
to what it points at changes no evidence. To make particular bytes matter
to an experiment, use [`watch`](checks.md#experiments). To make an argument
rest on a commitment, use a [Check link](checks.md#intent).

## Scope and role

**Scope.** `about` places a theory or a model at participants and
interactions. A model without its own list takes the one of its theory. A
theory appears at everything that it and its models name. A component also
places it at the components around it. An interaction places it at both ends
and at the components around those.

Scope helps readers find work. It joins no results. To say which behaviour,
property or assumption an experiment puts to the test, use
[`examines` and `assumes`](accounts.md#investigation-and-evidence).

**Role.** Two independent facts describe a model. Its
[folder](checks.md#definition) gives the level of detail, and `represents`
gives what it stands for.

| `represents` | The model stands for |
| --- | --- |
| `existing` | Software as it works today |
| `proposal` | A design under discussion |
| `prototype` | A separate program that tries a design |
| `alternative` | Another way to do it |
| `fault` | A design with a protection taken away |

Leaving it out leaves the interpretation open. `variants` gives a choice for
one target when a file holds several. A deliberate fault control always
tests a fault. A rejected design can still have a working prototype.

A model or a target marked `existing` or `prototype` stands for software
that can run. It appears as a [gap](map.md#gaps-in-the-argument) until a
saved recording or drive test answers for it.

**The program.** An observation names what it observed in `program`. A test
can drive one component while its model predicts a competing design. The
two stay apart in every reading, even when all replies agree.

## Relationships and change

An account can grow in either direction. An owner can supply a commitment,
or an investigation can expose a failure nobody expected. The owner
decides whether a proposed commitment belongs in Intent.

```text
component ──► behaviour ◄── property ──► assumption ──► another component's
                  ▲            ▲              ▲               property
                  │            │              │
                  └── examines ┤              │
                               │              │
                          experiment ── assumes
                               │
                          cited answer
                               │
                            finding ──► supports or challenges a property
                               │
                               └──────► can inform an Intent proposal
```

An investigation can also work from a model alone, before any account
exists.

```text
 actor ── interaction ──► component ── interaction ──► external
              │              │
              └── about ─────┘
                    │
                  theory ──────► terms and declared transitions
                    │
                  model ───────► imported models and what they assume
                    │
                    ├── analysis ──────► property or possible history
                    ├── refinement ────► simpler model via a mapping
                    └── conformance ───► recording or driven program

 Intent Check ───► link ───► experiment ◄── answer in a named run
                                  ▲                ▲
                                  └──── finding ───┘
                                           │
                              other findings or a proposal
```

**What an answer remembers.** The participants and interactions of the
model, the program and the component entries it uses are saved with each
answer. A changed endpoint, enclosing component, name, title or role changes
its [interpretation](evidence.md#review) and leaves the execution standing.
A missing endpoint blocks the experiments that need it. An unrelated
component, an unused variant and a changed view leave the interpretation
alone.

**Moving a component.** An unchanged declaration keeps its meaning in
another area of the same project. Move its account with it. A component
declared in `app/forma/system.json` has its account in
`app/forma/components/ID/`, and an account left behind blocks everything
that depends on it. Check `files` in both, because they now start from the
new area. An Intent `root` still starts from the project boundary.

**Finding the way.** `forma system` lists the participants, and
`forma system ID` follows one of them or an interaction to its theories.
`forma map THEORY` shows the models and their experiments. A reader can
also enter through a Check, a changed file or a finding. Every route leads
to the same evidence.
