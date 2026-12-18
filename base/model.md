# Make a claim falsifiable

Start from the observation that would change a decision. “Retries are
safe” is difficult to test. “A retry of this request cannot increase the
number of accepted changes above one” gives you an identity, an effect
and a way to recognise failure.

## Choose the boundary of a step

Read [delivery.spock](starter/designs/delivery.spock). Both attempts
belong to one logical request. The server applies a change and records
the request key in one action. Losing the reply is a separate action
that enables the retry. The integer `attempts` counts calls, `changes`
counts effects and `seen` records whether the server recognises the
request. Collapsing the first two counts would decide the result by
construction.

A database transaction might make the effect and receipt indivisible.
A queue consumer that performs the two writes separately admits another
history. Split the step and allow a stop between writes. If a second
worker can overlap the first, let both check for an absent key before
either writes. Ask the storage owner which ordering the transaction
actually excludes. Record the dependency as a premise with a falsifier.

## State a claim and its test

| Statement under test | Evidence to seek |
| --- | --- |
| The client can try the same request again. | A witness with `attempts == 2`. |
| A retry applies the change at most once. | A reachable state with `changes > 1` would refute it. |
| Only the owner can publish. | A step where someone else publishes would refute it. |
| Each accepted request eventually finishes. | A reachable loop that leaves an obligation outstanding under the stated scheduling assumptions would refute it. |

One history with two attempts establishes **possibility**. The retry
and publication rules concern **safety**. A single extra change or
unauthorised publication is enough to refute them. Eventual completion
concerns **liveness**. A long delay alone cannot distinguish slow
completion from starvation. A loop that the scheduling assumptions
allow to repeat forever can demonstrate starvation in the model.

A deadline changes the test. The end of a five-second window with
the job still waiting can refute the promise in a finite history.
Make time a part of the state and show separately that the clock
can keep moving. See [the deadline exercise](deadline.md) or run
`forma guide deadline`.

## Give each experiment a home

In a fresh project run `forma init delivery --example`. If you already
created the starter, keep using it. Begin with four of its files.

```text
forma/delivery/
  theory.json                 The situation and the models
  vocabulary.json             The assumption that a key survives a retry
  designs/delivery.spock      The actions and three candidate targets
  analysis/once.json          The experiment for the ordinary target
```

The header declares a local model, `service`, with
`"file": "designs/delivery.spock"` and a meaning. In that Spock
file the target called `delivery` selects the actions and invariant.
The [experiment](starter/analysis/once.json) selects both names.

```json
{
  "statement": "The server applies the change at most once across both attempts.",
  "operation": "check",
  "model": "service",
  "target": "delivery",
  "scope": "One request, one lost reply and at most two attempts.",
  "limits": [
    "No distinct client requests, timeouts or concurrent writers."
  ]
}
```

The filename supplies `once`. The same source also declares the
targets `retry` and `forget`. Each has a separate experiment in
`analysis/`. Run `forma map delivery` to see the selected targets.
Use `forma trial delivery` while editing. If you have yet to save the
three answers, use `forma run delivery --name lost-reply`. To see
the set as recorded, use `forma read delivery --run lost-reply`.

When writing your own theory, replace the server with the component
that owns the effect. Keep a premise in `vocabulary.json` when two
experiments depend on it. Reference it in `uses` or give it a binding
to the term in the source. The [starter binding](starter/vocabulary.json)
names the two targets that need the key to survive. The fault
deliberately omits that protection.

## A change of scope

Use a disposable copy of the starter with `lost-reply` saved and
no findings yet. Run `forma review --strict`. It reports no
outstanding work. The one gap is the absence of a refinement to a
simpler specification.

In the `scope` field of `forma/delivery/analysis/once.json`, replace
“at most two attempts” with “exactly two attempts”. Leave the model
alone. The narrower wording excludes histories with a single attempt.
The original search still covers those histories.

Run `forma review`. The experiment `once` needs review because the
scope you want the result to cover has changed. Plain `review` reports
the work and exits successfully. With this edit `forma review --strict`
exits with 1. Restore “at most two attempts” and run it again. The
work clears and the gap remains.

## Test the argument

One model can satisfy a safety property by rejecting every attempt.
Add a reachability experiment to demonstrate the intended use. Then break
the proposed mechanism and look for the named violation. In the starter,
`retry` and `forget` are controls for `once`. A crash in the tool or an
unrelated deadlock cannot establish the desired sensitivity.

```sh
forma trial delivery once --target forget
forma compare delivery retry delivery forget
```

The trial puts the original claim against a target that never
records a key. Its counterexample is unexpected for `once`. The
saved `forget` control expects that exact violation. The comparison
shows where `seen` first differs. Follow both histories to
[step 4](README.md#try-it) to see when the counts diverge.

For a branching property such as `possibly`, Spock 0.18.0 needs
the complete graph. It refuses a model with `constraints` or
`step_constraints`. Give the witness a finite model. For example,
the starter stops offering `apply` after two attempts. That guard
changes the allowed behaviour. State the bound and check that the
lost reply and retry are still possible inside it.

A trial changes no saved answer. To keep a useful variation, name the
experiment in the [definition](../spec/checks.md#experiments), state its
limits and run it. A control's expected result explains the experiment.
It cannot repair a violation.

## Account for what the tool did

An exact search investigates a selected model within its bounds.
A successful induction discharges the reported obligations. A failed
induction step might start from a state the system cannot reach.
Look for a reachable counterexample or strengthen the inductive argument.
A proof can establish the wrong property perfectly. Check the premise,
the observation and the scope again before using it.

Give each independent claim a focused experiment where possible. A model
with several properties can stop at the first violation. The names in
the selection identify the intended checks. Read the actual report and any
unchecked properties before attributing an answer.
