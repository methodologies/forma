# Describe a component

Use this guide to write down what a component does, what must be true of it
and what it takes for granted. The account stays with the component when
the design or the model changes.

One sentence about one behaviour is a complete account. Stop as soon as the
team has what it needs. Every file is a small JSON file, and each section
shows one.

## Declare the component

1. Look for it first.

   ```sh
   forma system
   ```

2. If it is missing, add it to `forma/system.json`, or create that file next
   to the code. A **participant** is somebody or something that takes part.
   Its `kind` is `component` for software of yours, `actor` for a person and
   `external` for a system you do not control.
3. Add an **interaction** for each exchange you will want to name, with the
   two participants it runs between.
4. Run `forma component ID`. It shows what the component already says about
   itself.

**Example.** A component that takes payments, a shopper and a card network.

```json
{
  "format": 1,
  "participants": [
    { "id": "shopper", "kind": "actor", "name": "Shopper" },
    { "id": "payments", "kind": "component", "name": "Payments" },
    { "id": "card-network", "kind": "external", "name": "Card network" }
  ],
  "interactions": [
    { "id": "pay", "from": "shopper", "to": "payments", "title": "The browser asks for a payment" },
    { "id": "charge", "from": "payments", "to": "card-network", "title": "Payments charges the card" }
  ]
}
```

## Describe what it does

1. Create `forma/components/ID/behaviours/NAME.json` next to that
   `system.json`.
2. Give it a `title` and a `description`. State the event, the condition
   that matters and what someone outside can observe.
3. Name the `participants` or `interactions` it involves, by their IDs in
   `system.json`. A reader who starts at the other end then finds it too.
4. Add [`transitions`](../../spec/accounts.md#behaviours) only when the
   order or the alternatives are hard to follow in prose.

```sh
forma behaviour ID/NAME
```

**Example.** `forma/components/payments/behaviours/repeat.json`

```json
{
  "title": "A repeated payment",
  "description": "The browser sends a payment again when the reply is lost. Payments recognises the key of the first request, charges nothing and sends the first reply again.",
  "interactions": ["pay", "charge"]
}
```

## State what must be true

1. Create `forma/components/ID/properties/NAME.json`.
2. Write the `statement` so that a reader can picture the history that would
   break it. Name the `behaviours` it is about.
3. Say in `origin` whose statement it is. A `requirement` comes from the
   person responsible, a `constraint` from the design and an `observation`
   from the software. Leave it out while you are guessing, since
   `hypothesis` is the default.
4. List what it rests on in `assumes`. You write those entries next. Several
   properties can list the same assumption, also one of another component. They
   come along with every experiment on the property except a fault, so leave
   out what only one design takes for granted. Name that in the
   [experiment](start-a-theory.md#test-it).

Keep a property here only if someone would still care about it after the
model is gone. Put it on the smallest component that owns the outcome.

**Example.** `forma/components/payments/properties/no-double-charge.json`

```json
{
  "title": "One charge for one payment",
  "statement": "A payment is charged at most once, even if the reply is lost and the browser sends it again.",
  "behaviours": ["repeat"],
  "assumes": ["key-returns"],
  "origin": "requirement"
}
```

## Name what it takes for granted

1. Create `forma/components/ID/assumptions/NAME.json`.
2. Write the `statement`, and in `failsWhen` the event that would make it
   false. Choose an event somebody could notice.
3. Name who has to keep it true in `participants` or `interactions`.
4. If another component has a property that would settle it, name that
   property in `properties`.

```sh
forma assumptions ID
```

If another component takes something for granted about this one, you see
that too, under **Expected by others**.

**Example.** `forma/components/payments/assumptions/key-returns.json`

```json
{
  "title": "The browser repeats the key",
  "statement": "A repeated request carries the key of the first one.",
  "failsWhen": "The page is loaded again and makes a new key, or another device finishes the order.",
  "participants": ["shopper"],
  "interactions": ["pay"]
}
```

To find these sentences, go through the design and ask what happens if a
write is lost, a message arrives twice, two actors overlap, a clock moves
or a provider changes its mind. Where the honest answer is *that cannot
happen*, you have found one.

## Test it

1. In an [experiment](start-a-theory.md#test-it), name the property in
   `examines` as `ID/NAME`. What it assumes comes along.
2. If the model checks less than the property says, give the narrower
   version a [term of its own](start-a-theory.md#say-what-must-be-true) in
   the theory, with `refersTo`. The experiment then names the term, by its
   short name or through a binding. What the wide property assumes still
   comes along.
3. Record a finding with `--supports ID/NAME` or `--challenges ID/NAME`. It
   always names the entry of the component.

```sh
forma property ID/NAME
```

You see the statement, the text each experiment checked, what broke it and
the findings for and against it.

## Refer to a commitment in Intent

1. Leave `forma/` out of the code that Intent covers, as in [Connect
   Intent](intent.md#prepare-the-collection).
2. Add an `intent` list to the entry, with the `record`, the `relationship`
   and the name of the `check`. A behaviour `realises` a commitment, and a
   property `formalises` it. An assumption can only be `described-by` a
   record.
3. Read the current and the saved words side by side, then keep them.

   ```sh
   forma context ID
   forma context ID --save
   ```

4. Commit the `intent.json` that this writes.

To relate particular experiments to a Check, [link them](intent.md) as
well.

## Keep it true

Run `forma impact FILE` before you change the code, and open the entries it
lists. Run `forma review` afterwards. An edit to an entry puts the
experiments that use it into review and runs nothing.

## Remove an entry

Remove the references first. Until they are gone, each property that rests on
the entry is unavailable and each experiment that uses it is blocked. Saved
runs stay as they are.

Deleting a theory leaves every entry of the component in place. The findings
of that theory disappear from the pages of the entries.

## If something is missing

| You see | Do this |
| --- | --- |
| `Declare ID as a component` | The `system.json` in the same `forma/` folder does not declare a component with this ID. Add it there. If another `forma/` folder declares it, move one of the two. |
| `The ID NAME names … and …` | Two files share a name across the three folders. Rename one. |
| `Forma does not read …` | A folder or file name is misspelled. |
| `No property or assumption at …` | An entry in `assumes` does not exist. The property stays unavailable until it does. |
| `A component cannot vouch for its own assumption` | Name a property of a different component, or leave `properties` out. |

`forma review` shows the file for each of these.

## Example of an account in Reminders

The scheduler in [Reminders](../../examples/reminders/README.md) sends a
request before it records the send. Run these commands in
`examples/reminders`.

```sh
forma --project . component scheduler
forma --project . behaviour scheduler/retry
forma --project . property scheduler/one-request
forma --project . assumption scheduler/saved-entries-remain
```

The behaviour explains how a second request can happen. The property says
that it should not, and its author marked it as a hypothesis. A finding
challenges it, because a test drove the app and the app sent twice. The
property stays, since the next design has to meet it.

Its exact text covers a reminder due at 09:00 only. The local term in
`forma/attempts/vocabulary.json` says so and refers to the property. One
repeated request is enough to refute the wide statement.

The assumption names the queue. Follow it there with
`forma --project . component queue`, and you reach a property that would
settle it and that nobody has tested.
