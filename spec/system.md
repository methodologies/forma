# The system under study

A system describes the participants in a decision and what crosses
between them. It gives an author a way to say where a theory applies
before any model or executable software exists.

## Structure

Each [area](project.md#tree) can contribute a `system.json` directly
under its `forma/` folder. One project combines these files. A nested
project has a separate system, even if it gives a participant the same
ID. An area can describe a participant before it has a theory. A
standalone theory can start without any system file.

```text
project/
  forma/
    system.json             Participants and their interactions
    view.json               The team's routes through the project
    components/scheduler/
      behaviours/           Responses of the scheduler
      claims/               Durable statements about those responses
    attempts/
      theory.json           The behaviour being studied
      vocabulary.json       Local meanings, premises and transitions
      implementations/      Spock sources
      analysis/             Properties, witnesses and faults
      conformance/          Observations and tests
      runs/                 Named results worth keeping
      findings/             Conclusions with their basis
      links/                Interpretations of Intent Checks
      reviews/              Reconsidered interpretations
  service/
    forma/
      system.json           More participants or interactions
      theories/delivery/
        theory.json
        specifications/     Allowed effects
        designs/            Mechanisms that could produce them
        refinements/        Mappings to simpler behaviour
```

This project keeps its first investigation in `forma/attempts/`.
Adding [component accounts](accounts.md) puts new investigations in
[`theories/`](project.md#tree). Existing addresses still work.

Write one UTF-8 JSON object per area in `system.json`. Set `format` to 1. Omit empty
lists. Use the same [ID rules](checks.md) as a theory. Participant and
interaction IDs share one namespace in the project. A duplicate has no
winner. Declare a participant once in the area that owns it. Use its ID
in any area. Each file can occupy up to 1 MiB.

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

A participant has an `id`, a one-line `name` and a `kind`.

- A **component** belongs to the software under study. Its optional
  `within` names a parent component. Containment is acyclic.
- An **actor** is a person or role that interacts with the software.
- An **external** participant is another system whose internals lie
  outside this project. A hosted application can describe its host
  here and state what it assumes about the host in a local premise.

An interaction has an `id`, a one-line `title` describing the effect,
and two participant IDs, `from` and `to`. The direction identifies who
acts and who can observe the effect. A reply can deserve its own entry.
Two adjacent interactions supply no ordering or delivery guarantee.
Express order, failure and interference in a model.

### Sources of context

Either kind of declaration can include `files` and `intent`. Use
[application paths](checks.md#experiments) for files. Use an explicit
project-relative collection root and a Blueprint or Description ID for
each Intent reference, for example
`"intent": [{"root": ".", "record": "blueprint:only-scheduler-fires-reminders"}]`.
Forma resolves the record title and path through Intent. Keep the
architectural decision or implementation description there.

These references help a reader locate the software. A missing reference
needs attention. A content edit alone has no effect on an experiment.
Use a [watch](checks.md#subjects-and-transitions) to make particular
bytes matter to an experiment. Use [a Check link](checks.md#intent)
and its dependencies when the argument rests on a commitment.

## Behaviour

A component can have a [behavioural account](accounts.md) in its own
area. A behaviour describes the component’s response. A claim
states something about it that someone could challenge. Both can
precede the first investigation and survive a change of model.

A theory can name one or more participants or interactions in `about`.
A model can narrow the scope or supply its own `about`. If omitted,
the model takes the theory's scope. A theory appears under the union
of its declarations and its models. An interaction also places work
at its two endpoints and their containing components. This helps
readers find the work. To identify a specific response or claim,
use [`behaviours` or `claims`](accounts.md#investigation-and-evidence).
Shared scope alone gives no reason to combine results.

Model role and design choice are independent. The [folder](checks.md#definition)
gives the level of abstraction. Optional `represents` identifies the
author's interpretation of the behaviour as `existing`, `proposal`,
`prototype`, `alternative` or `fault`. An omitted interpretation
remains unspecified. A Spock source can contain several target models.
Use `variants` to override the interpretation for a native target,
for example `"variants": {"just_once": "alternative"}`. A deliberate
fault control always tests a fault. A rejected design can still have
a working prototype.

A conformance experiment can identify the component observed in
`program`. For example, a test can drive the existing scheduler
against `just_once`, a prediction about a different scheduler. The
program and the prediction remain separate even when all sampled
replies agree. A trace examines a recording. A test executes a driver.

## Relationships and change

An account can grow in either direction. An owner may supply a
commitment or an investigation may expose an unanticipated failure.
The owner decides whether a proposed commitment belongs in Intent.

```text
Component ───► behaviour ◄──── claim
                 ▲               ▲
                 │               ├── Intent context, if relevant
                 └── experiment ─┘
                          │
                    cited answer
                          │
                       finding ───► supports or challenges a claim
                          │
                          └───────► can inform an Intent proposal
```

An experiment can name a behaviour directly. An investigation
can also work from a model before any component account exists.

```text
 actor ── interaction ──► component ── interaction ──► external
              │              │
              └── about ─────┘
                    │
                  theory ──────► vocabulary and declared transitions
                    │
                  model ───────► imported models and their premises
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

An experiment uses the selected model, target and assumptions.
Keep the resolved structural meanings for the model and program
with the answer. A change of endpoint, containment, name, title or
selected representation changes the [interpretation](evidence.md#review).
It need not repeat execution. A missing endpoint blocks a dependent
experiment. An unrelated component, unused variant or changed view
leaves the interpretation intact. Within a project an unchanged
declaration keeps its meaning across areas. Move its
[account](accounts.md#the-smallest-account) with it. A component
declared in `app/forma/system.json` must keep its account in
`app/forma/components/ID/`. Leaving the account behind blocks its
dependants. Check `files` in both places against the new area owner.
An Intent `root` still resolves from the project boundary.

Use `forma system` to start with the participants and `forma system ID`
to follow a participant or interaction to the relevant theories.
Use `forma map THEORY` for the models and their experiments. A reader
can also enter through a Check, a changed file or a finding. All
routes lead to the same evidence. A component can still describe
a response and an unexamined claim without a theory.
