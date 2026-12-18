# Formalisation gives a commitment a precise meaning

**Decision.** The team wants one notification after restart. Count
requests, provider acceptances and alerts seen by a person separately.

**Read.** In Reminders, read the whole Behavior in
`intent/behavior/reminder-fires-time-once-even.md` including edge
cases and the tied test. Compare it with the statement in
`forma/components/scheduler/claims/one-request.json`.

```sh
forma --project . handoff behavior:reminder-fires-time-once-even:fires-once-after-restart
forma --project . claim scheduler/one-request
forma --project . read attempts duplicate --run retry-after-stop
```

The Check starts with a reminder that fell due while the app was
closed. The counterexample starts with a send before a stop. Intent
leaves that interruption undecided. Two requests challenge the local
hypothesis. Neither request tells us what a person saw.

**Write with authority.** Keep a durable claim in the owning component’s
`claims/ID.json`. Give its origin even without Intent. Only an owner
can supply a requirement. Define the unit, start and end events and
observer in the theory’s `vocabulary.json`. Declare the model in
`theory.json`. Put the property in its Spock source. Split “exactly
once” into at most one and eventual delivery. A deadline needs a
clock too. Explain any difference between the measured event and
the promised one.

**Stop.** Give a history that would break each part. For an existing
Check, use `forma link THEORY CHECK --on IDS --because TEXT --limits TEXT`
only for the overlap. Choose the collection with `--intent-root DIR`
when several share the ID. Intent owns applying the Check. A link alone
cannot settle it. Leave a disputed interpretation with the owner.

See `forma guide accounts`, `forma guide intent` and `forma guide deadline`.
