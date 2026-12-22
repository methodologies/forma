# Give a project its boundary and its ways in

People come to the same theory with different words. One is changing the
scheduler, another is worried about duplicates and a third has a Check in
hand. If each has to know how the folders are named, most of them will not
arrive.

Two decisions shape this. A **boundary** says which theories belong
together. A **view** gives readers their own ways to them.

## Draw the boundary around shared evidence

Keep two components in one project when a change to one should put the
other's conclusions in doubt. They can then import models, cite findings
and be reviewed together.

Give a program its own root when somebody else governs it, or when it only
uses another one from outside. What it needs from its host becomes an
[assumption](../spec/accounts.md#assumptions), with the event that would
end it. A word that both projects use is no shared promise.

```sh
forma root
```

Run this in the inner program before you create theories there. Otherwise
the first one joins the project around it. Read the root in every output
until you are sure.

Before you split an existing project, save what `forma map`, `forma impact`
and `forma handoff` say today. Imports, citations, watches and links to
Intent can all cross the new line. Sealed records stay as they are.

## Name what crosses between components

When a decision lies between two participants, neither side can own the
whole story. Name them and the effect that passes between them in
`forma/system.json`, and let the theory say that it is `about` that
effect. A reader then arrives from either end.

Declare only what matters to a decision. A drawing of the whole system is
out of date the day it is finished.

## Give readers their own words

A project already has ways to its theories, by topic, folder, level of model
and participant.

```sh
forma view --tree
```

Add a view of your own when a reader would look for something the default
does not name. Use the words people say when something goes wrong.

- A good branch narrows the next choice. A level that repeats the one above
  it only costs a step.
- One theory can stand in several branches. That is the point of having
  more than one view.
- A second view earns its place with a second kind of reader.
- Anything new without a place appears under **Other theories**, so it
  cannot be lost.

The rules are in `forma/view.json`, and the file belongs in Git. Forma
works out the members itself.

## Trust the map as far as it goes

The connections are the ones somebody declared. Before you conclude that an
edit has no consequences, run `forma impact` across the whole project and
look at what it could not resolve. Then look in the code for the caller
that nobody mentioned.

Lookups keep a small local index in `forma/.index/`. Git ignores it, and it
can be deleted at any time. Set `FORMA_INDEX=off` for a reading that leaves
the folder untouched.

## Example of a client and a server

A client sends an order again after losing the reply. The team wonders how
long the server has to remember the key. In a new directory, run
`forma root Checkout`. Then name the exchange.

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

```sh
forma init delivery --example --about submit
forma system checkout
forma system submit
forma view files --under "Participants/Checkout/Order server" --group Models
```

`checkout` leads to the server inside it. `submit` leads to the model from
the client's side and from the server's. The last command arrives at the
same file through a view.

## Example of a file with three views

An app has a scheduler, and a separate prototype tries a different design.
Developers reach both through retries. The prototype also has an argument
about finishing.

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
    "Models": { "by": ["stage"] }
  }
}
```

Someone who knows the code opens **Components**. Someone who has seen a
duplicate opens **Domains**, then **Delivery**. **Delivery** counts the
prototype once, although it stands in both of its branches.

Grouping the two together says nothing about their evidence. The app runs
without the prototype's design.

## Test to apply elsewhere

Ask a colleague to find the conclusion that matters to their next change,
starting from the words they would use. Watch where they stop. That is
where a branch is missing or has the wrong name.

The [exact rules](../spec/map.md#the-project-view) cover every kind of
tree, and `forma guide system` covers participants.
