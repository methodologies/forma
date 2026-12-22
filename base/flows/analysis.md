# Analysis tests a property of a design

## Decision

A design is about to be chosen because of something it is said to
guarantee.

## Read

1. Read the model's actions and what each step contains.
2. Read the assumptions of the model and of the property.
3. Read the experiments that exist, with their witnesses and faults.

## Write, with authority

- Go through each step. Ask what happens if two actors overlap, one stops
  between two writes, a message is lost, repeated or reordered, a clock
  moves or another writer exists. Put each answer into the model, an
  assumption or a limit.
- Write one experiment for each point in `analysis/`. Use `check` to
  search, or `prove` for an induction.
- Show with a witness that the risky state is reached.
- Take each protection away and check that the same property notices.
- Try it with `forma trial` before you keep anything.

An expected counterexample is still a counterexample to the statement.

## Stop

Return the first step that breaks the property or the cycle that never
finishes. For a favourable search, give its bounds, every line that cut it
short, what it assumed and the fault that broke it. For a proof, give the
obligations and what stayed open.

The result is about the design. Name the observation of the program that is
still missing, and continue with `forma guide flows conformance` when the
decision needs it. `forma guide model` develops the judgement.

## Example in Reminders

A receipt keeps one acceptance even when a reply is lost. The queue still
has to finish. Run these in `examples/reminders` of the Forma source.

```sh
forma --project . read occurrences interrupted --run interrupted-retries
forma --project . read occurrences progress --run interrupted-retries
forma --project . read occurrences --finding progress-needs-an-opening
```

Both models assume that a send that stays possible happens in the end. In
`interrupted`, a stop keeps coming before the queue is marked, and the two
can loop forever. `progress` assumes more about marking and finishes. The
designer has to say what gives the worker its turn. Even then, nothing here
says how long it takes.