# Several routes lead to one theory

A developer investigating a retry looks under **Delivery**. A
maintainer changing the scheduler starts from **Scheduler**. Put
both routes in `forma/view.json`. Keep the theory and its history
in one place.

## The client and server

A client retries a request after losing the reply. The server has
already applied the change. The team is deciding whether it can
safely discard the key. In a fresh directory run `forma root Checkout`.
This creates `forma/view.json`. Give the exchange a name beside it.

`forma/system.json`

```json
{
  "format": 1,
  "participants": [
    { "id": "client", "kind": "external", "name": "Order client" },
    { "id": "checkout", "kind": "component", "name": "Checkout" },
    { "id": "server", "kind": "component", "name": "Order server", "within": "checkout" }
  ],
  "interactions": [
    { "id": "submit", "from": "client", "to": "server",
      "title": "The client submits an order with a request key" }
  ]
}
```

Use the [starter](README.md#try-it) for the server's proposed design.

```sh
forma system
forma init delivery --example --about submit
forma system checkout
forma system submit
forma read delivery --model service
forma view --tree
forma view files --under "Participants/Checkout/Order server" --group Models
```

The system lists **Checkout** and **Order client**. The next level
inside Checkout includes **Order server**. The **submit** interaction
leads to the model through either participant. Both routes reach
the same file. Only the model describes losing a reply.

In an existing project, start with `forma system`. Declare only the
parts that matter to this behaviour. Use existing IDs where possible.
The theory's `about` list supplies a default for its models. A model
can name a narrower list. Give a trace or drive experiment a
`program` when you can identify the observed component. A design
may describe order submission long before a server implements it.
See `forma guide system` for the fields and the connection to Intent.

## A component’s response

In an existing project, use `forma component ID` after finding the
component in `forma system`. Read `forma behaviour COMPONENT/ID`
to see the response. A durable claim has its own address. Use
`forma claim COMPONENT/ID` to see the findings that support or
challenge it. Add `--details` when you need the model or its limits.

A behaviour may have a finding and no separate claim. A claim can
remain open before anyone builds a model. Use `forma guide accounts`
for the [files and optional Intent references](../spec/accounts.md).

## Give each decision a home

In a monorepo, keep a service and a worker in one project when
they share evidence. They can import models, cite findings and review
a change together. Give an independently governed customer application
its own root. Within a project marked by `forma/view.json`, adding
an Intent collection alone leaves the Forma boundary in place.

Try this in a fresh directory containing an empty `customer/` folder.
The two `--example` commands install the same small starter so you
can compare the addresses. Omit that flag when starting your own work.

```sh
forma root Dispatch
forma --area service/forma init delivery --example
forma --area worker/forma init delivery --example
forma --project customer root Customer
forma --project customer init orders
```

`forma areas` lists `service/forma/delivery` and
`worker/forma/delivery`. Only the parent needs a view file for
these two areas. Run `forma view --tree`, then
`forma view files --under Areas/worker --group Models`. The
worker's model appears under its short label. Use the full address
in model imports. For `find --from` you can also use a label such as
`worker/delivery#retention`. The bare name `delivery` is ambiguous here
even with `--area` because a citation can reach across areas.

`forma --project customer areas` lists `forma/orders`. The boundary
is `customer/forma/view.json`. Inside a hosted application, run
`forma root` before `init` to establish that boundary. Running
`init` there first can add an area to the host. Check the root in
the reply. Model the application's decisions locally. Name the
host guarantees it needs as premises, including conditions that
would break them. A shared word in two projects gives no evidence
of a shared guarantee.

Before splitting an existing project, read `forma map`, `forma impact`
for the affected files and `forma handoff` for the affected theories.
Save the original reading. Revisit cross-boundary paths, imports,
finding citations and links to Intent. A new boundary can change
what a relative address names. Keep sealed records intact. Use
`forma guide change` before renewing or replacing evidence.

## Build routes from the work

Start with `forma view --tree`. The generated views use topics,
areas and model stages. Declaring a system adds participants and
interactions and puts participants first by default. Explicit views
in `forma/view.json` keep the order you chose. A topic can come from
`theory.json` or `forma init NAME --topic TEXT`. Forma follows model
imports and finding citations to infer a missing topic when they
give a single choice. Otherwise it uses the most detailed model
stage as the topic. The **Models** view offers every stage. A reader
looking for a design can still find it after you add an implementation
model to the same theory.

Use the distinctions a new reader can recognise from the software.
Read local agreements, the component boundaries, terms in Intent
and the changes behind the findings. Name branches for objects,
events and responsibilities people work with. A useful branch
narrows the next choice. A second view earns its place when it gives
another reader a different route. Omit levels that merely repeat
their parent.

In the Reminders example, the application has a scheduler and the
proposed design has a separate receipt prototype. Developers can
reach both through retries. The prototype also has a progress
argument. This is a complete view file for those two theories.

```json
{
  "format": 1,
  "title": "Reminders",
  "views": {
    "Components": {
      "groups": {
        "Scheduler": ["attempts"],
        "Receipt prototype": ["occurrences"]
      }
    },
    "Domains": {
      "groups": {
        "Delivery": {
          "Retries": ["attempts", "occurrences"],
          "Progress": ["occurrences"]
        },
        "Observation": ["attempts"]
      }
    },
    "Models": { "by": ["stage"] },
    "Participants": { "by": ["participant"] },
    "Interactions": { "by": ["interaction"] }
  }
}
```

In **Theories**, the first view opens by default. In a list of theory names,
`attempts` identifies the theory directly under the root's
`forma/` folder. Use `worker/attempts` for
`worker/forma/attempts`. Full addresses from `forma areas` work too.
The same theory can appear under several
branches. Each branch counts every theory it contains. When branches
overlap, their parent lists each theory once under its own heading.
A newly added theory without an explicit place appears under
**Other theories**. When a
theory disappears, its entry and any empty branches disappear from
the reading. `forma view --tree` names the branch and missing label.
Correct a typo or remove the label after a permanent move. If a view
file is malformed, `forma map` and Explorer show the default views
until you fix the file. The saved work remains readable.

For a growing set of packages, try `"Packages": { "by": ["area",
"topic"] }` inside `views`. Each new folder and topic then supplies
its own branch. Keep the rules in Git. Forma recalculates membership
from the current files.

## Read a branch across the project

In the Reminders example a scheduler sends a notification twice.
Someone considering a change can start from the sender or from the
decision about retries. In **System**, open **Scheduler** to follow
its interactions. Under **Theories**, choose **Domains**, then
**Delivery**. Each level has a row. **Retries** holds the current app
and a proposed receipt protocol. **Progress** concerns the proposal
alone. Grouping work together leaves its evidence separate.

To inspect those branches from the terminal, work in
`examples/reminders` in the source checkout.

```sh
forma --project . view
forma --project . view --under Domains/Delivery
forma --project . view theories --under Domains/Delivery
```

`view` offers routes into the project. `view --under` shows the next
branches. `view theories --under` lists the theories in the branch.
The proposal appears under both **Retries** and **Progress**. Its
parent **Delivery** counts it once. Use `--tree` for all paths.
The JSON form also includes the selected page entries.

Choose **Progress** and move to **Checks** or **Files**. The path
stays selected. Under **Files**, narrow the list to **Models**. The
terminal gives the same selection.

```sh
forma --project . view checks --under Domains/Delivery/Progress
forma --project . view files --under Domains/Delivery/Progress --group Models
```

The proposal cites two findings about the app, so both of the
scheduler's model files appear alongside the proposal's three.
Follow the cited findings to see why. The app still runs without
a receipt protocol.

To return to just the application theory, choose **Reset**, then
**Theories** and the short label **attempts**. Open **Subjects**.
The CLI equivalent is `forma --project . view subjects --theory attempts`.
The title of a theory opens its **Map**. Expand **Theory paths**
there to see its other branches and the parts of the system it concerns.
**Search** in the header reaches the whole project.

Once you have a term, try `forma --project . view --filter notifier`.
It identifies the `requests` model in `attempts`. The command
`forma --project . view files --filter notifier` finds the notifier’s
source, its model, the system declaration and the linked Intent
Description. Look in **System context** for files
that locate the work. The listed dependencies tell you which edits
could affect the evidence.

A new theory can declare a model or a premise's watched files before
it has an experiment. **Files** shows these inputs straight away.
Follow **Declared in Forma** to the model or premise. A file can have
an owner and no experiment to rerun.

Before concluding that an edit has no consequences, run
`forma impact` across the project and inspect its issues, unresolved
dependencies and unused paths. With explicit paths also check
`missing`. From the parent, use `forma --project portal impact policy.md`
for the portal's policy. The directory only knows declared relationships.

## Keep the working copy disposable

`forma read` summarises the project directly from the records.
With or without a theory name it leaves the Forma and Intent
indexes alone.

`forma system`, `component`, `behaviour`, `behaviours`, `claim`, `claims`,
`view`, the full `map`, `subject`, `impact`, `explore --json`
and both Explorer commands can refresh `forma/.index/forma.sqlite`.
The service and worker above share that file.
`forma --project customer read` creates no index.
`forma --project customer view --tree` can create
`customer/forma/.index/forma.sqlite`.

A running Explorer refreshes lists automatically. While inspecting
a history, copy its address. **Load new reading** returns to that
run and step if they still exist. A removed branch stays visible
as an unavailable selection. **Reset** clears it. An offline export
stays fixed.

Use `forma index` to inspect the index and `forma index --rebuild`
to recreate its contents. `index` covers the whole project and
refuses `--area`. Keep the database private. A fresh checkout needs
only the project files. See `forma guide map` for the exact view rules.

## Read-only navigation

For a review that must leave the project untouched, set
`FORMA_INDEX=off` on each navigation command.

```sh
FORMA_INDEX=off forma view --tree
FORMA_INDEX=off forma index
FORMA_INDEX=off forma-explorer serve --project .
```

Even `index --rebuild` works in memory with this setting. The same
setting on `forma-explorer export` keeps the project untouched.
Export still writes the page to your chosen folder outside it.
`forma intent` can refresh Intent's own index. This setting controls
only Forma's navigation index.
