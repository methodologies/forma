# Refinement compares a design with a simpler specification

## Decision

A detailed design is about to be accepted because it stays within a simpler
specification.

## Read

1. Read the specification first. List what somebody outside needs in order to
   judge the design.
2. Read the detailed model and its mapping. List what the mapping hides.
3. Read the property of the component that the specification serves.
4. Look for the places where two comparisons meet. `forma gaps` names one
   when both use the same file, and no other.

## Write, with authority

- Write the mapping as a function in the detailed model.
- Add an experiment to `refinements/` that names both models, the target
  and the mapping. State what it preserves and what it hides.
- Prepare one fault that does too much and one that does too little. Both
  should break this comparison.
- Where two comparisons meet, compare initial states, actions, constants
  and assumptions. When the top specification matters, compare the most
  detailed model with it directly.

## Stop

Return the visible effect that is kept and what stays hidden, with the
result for each mapping you rely on. A comparison judges finishing
only when the specification states a fairness. Otherwise say that finishing
was not checked, unless a separate experiment did.

A comparison of two models says nothing about a program. Continue with
`forma guide refinement`, or with `forma guide flows conformance`.

## Example in Reminders

A worker splits a delivery into several steps, and the provider can receive
the same request twice. Run these in `examples/reminders` of the Forma
source.

```sh
forma --project . property prototype/one-acceptance
forma --project . read occurrences end-to-end --run worker-restart
forma --project . read occurrences expired --run receipt-lifetime
```

`Worker::visible` keeps the occurrence, the number of acceptances and
whether it is finished. Preparing a request leaves all three alone. In
`expired`, losing the receipt permits a second acceptance, and that step
leaves the specification. The worker here is a model of a prototype.
