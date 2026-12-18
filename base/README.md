# The Forma Base

A retry should preserve a purchase. A new order should create another one.

Suppose a shopper presses **Pay**. The browser times out. The server
may already have accepted the purchase. A second request may be a retry,
or the shopper may really want another order. A test that counts two
HTTP calls tells you little about how many orders belong on the bill.

A **theory** explains the design choices behind a promise.
It gives names to the distinctions the team depends on, describes the
histories the software can admit and gives you a way to challenge that
account. Keep one near the code whose changes would make you worry about
it. Let the theory outlive the incident or feature that prompted it.

## Try it

For now, assume both attempts belong to **one purchase** and carry
the same key. A second deliberate order needs a different key. Put
that decision aside so we can isolate what the server must remember.

Use Forma and Spock 0.18.0 in an empty project folder. Inside a larger
project, run `forma root` here first to keep this example separate.
Otherwise `init` can add an area to the enclosing project. The example
creates a theory called `delivery`. Its [model](starter/designs/delivery.spock)
counts attempts and changes separately.

```sh
forma init delivery --example
forma trial delivery
```

[once](starter/analysis/once.json) finds no second change. That
result would be easy to obtain if the model never let the client
retry. [retry](starter/analysis/retry.json) supplies a witness, a
history where the client makes both attempts. Now remove the
protection. In [forget](starter/analysis/forget.json) the server
never records the key. The same retry produces a counterexample.
The model’s proposed design keeps the key. The fault shows what
happens when that protection is missing at retry time. The model
has no clock to tell us when a key can expire.

A trial saves nothing. Execute the three experiments again to keep
the evidence together in a named run.

```sh
forma run delivery --name lost-reply
forma compare delivery retry delivery forget
```

Both servers have made one change at step 2. Only one has set
`seen` to true. The comparison stops at that first difference.
Follow it through the lost reply.

```sh
forma read delivery retry --run lost-reply --step 4
forma read delivery forget --run lost-reply --step 4
```

At step 4 both clients have made two attempts. The server that
recorded the key still shows one change. The other shows two.
If the database could commit the purchase **before** recording the
key, a stop between those writes could have the same consequence.
The model deliberately combines both writes into one action.

Keep the judgement in a finding. Point to the evidence for the
conclusion and name the change that would make you revisit it.

```sh
forma find delivery retention --on once,retry,forget \
  --conclusion "One request causes at most one change when the server records its key with the change." \
  --because "A retry is reachable. The server that never records the key applies the change twice." \
  --reopen "A retry can outlive the key, race the first attempt or follow a change recorded without its key."
forma read delivery --finding retention
```

Six months later, a shorter retention period may look like an
innocent storage optimisation. A developer can now find the assumption
at risk. Choosing a safe duration still requires a bound on the last
possible retry. This model has no clock.

Use [the client and server exercise](navigation.md#the-client-and-server)
to place the model in a system. [Project views](navigation.md) give
readers several routes through the theories. Run `forma view --tree`
to see those routes in an existing project.

## Choose a starting point

Run [`forma guide flows`](flows.md) to choose a task. For a single
worked route, try `forma guide flows discovery`. The same example
also shows how to follow a commitment into a model, compare designs
and return to the software.

| Situation | Read with `forma guide TOPIC` |
| --- | --- |
| A response needs a home beyond one investigation | [accounts](../spec/accounts.md) |
| A change crosses several components | [system](../spec/system.md) and [navigation](navigation.md) |
| Two plausible explanations fit the same events | [investigate](investigate.md) |
| An edit changes the fields a program sends | [observe](observe.md) |
| A claim needs precise state, a property and a way to falsify it | [model](model.md) |
| A promise has a time limit | [deadline](deadline.md) |
| A more detailed design must preserve a simpler promise | [refinement](refinement.md) |
| A test or implementation can tell you something the model cannot | [implementation](implementation.md) |
| A discovery may change a commitment, or a Check needs evidence | [intent](intent.md) |
| An edit may invalidate a conclusion | [change](change.md) |
| A coding agent needs an assignment and stopping conditions | [agent](agent.md) |

Use `forma guide` when [writing](../spec/OPERATING.md) and
`forma guide using` when [reviewing a change](../spec/USING.md).

The [specification](../spec/SPEC.md) defines the records. Start small.
One vulnerable promise can justify a theory. Most ordinary edits need
no new model.
