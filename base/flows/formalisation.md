# Formalisation makes a commitment exact

## Decision

A commitment is about to be relied on or changed, and two people read it
differently.

## Read

1. Read the whole Intent record, with its edge cases and tied tests.
2. List the words that could mean two things. Look for what is counted, who
   observes it, when it starts and when it ends.
3. Read the properties the component already has.

## Write, with authority

- Write a property for the component in `properties/`. Name the behaviours
  it is about and what it rests on. Let it refer to the Check with
  `formalises`.
- Split it where the parts fail in different ways. *Exactly once* is *at
  most once* and *eventually*. A time limit also needs a clock.
- Say in the theory's `vocabulary.json` where the model measures something
  narrower than the promise, and refer to the property with `refersTo`.
- Put the property in the Spock source under a name of its own.
- Link the experiments with `forma link`, for the part they cover. State
  the rest in `--limits`.

Only an owner can supply a requirement.

## Stop

Stop when you can give one history that would break each part. Return any
word that the owner still has to settle. A link gives no verdict on the
Check.

Continue with `forma guide accounts`, `forma guide intent` or
`forma guide deadline`.

## Example in Reminders

A Check promises one notification after a restart. Run these in
`examples/reminders` of the Forma source.

```sh
forma --project . handoff behavior:reminder-fires-time-once-even:fires-once-after-restart
forma --project . property scheduler/one-request
forma --project . read attempts duplicate --run retry-after-stop
```

The Check starts from a reminder that fell due while the app was closed.
The counterexample starts from a send that was interrupted, which the
record leaves open. The property counts requests of the scheduler. Two
requests refute it, and neither says what a person saw.
