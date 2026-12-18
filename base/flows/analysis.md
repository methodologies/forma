# Analysis challenges a property within a model

**Decision.** A proposed receipt protocol keeps one acceptance even
when a reply is lost. The team still needs the queue to finish.

**Read.** In `forma/occurrences/` inspect `theory.json`, the premises
in `vocabulary.json` and the send, interrupt and mark actions in
`designs/receipt.spock`. Compare the two progress experiments.

```sh
forma --project . read occurrences interrupted --run interrupted-retries
forma --project . read occurrences progress --run interrupted-retries
forma --project . read occurrences --finding progress-needs-an-opening
```

Both models assume weak fairness for sending. In `interrupted`, a
stop can repeatedly interrupt marking. Marking becomes possible again
and again but never stays enabled. Weak fairness allows that loop.
In `progress`, strong fairness for marking rules it out. The designer
still has to explain how the worker gets a chance to finish.

**Write with authority.** Add one `analysis/ID.json` per experiment.
Declare the property and scope and state each assumption. Use `check`
to search or `prove` for the stated proof obligations. Show the risky
state is reachable. Remove a protection and check that the property
detects the fault. Use `forma trial THEORY ID` before keeping evidence.
An expected counterexample is still a counterexample to the statement.

**Stop.** Report the first violating step or the repeating cycle. For
a successful search state its bounds. For a proof inspect the actual
obligations and exclusions. Keep a useful contrast in a named run and
record the dependency on fairness in the finding. Eventual progress
alone gives no latest delivery time.

See `forma guide model` and `forma guide evidence`.
