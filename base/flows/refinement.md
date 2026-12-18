# Refinement compares the behaviour of two models

**Decision.** A worker splits delivery into several steps. The provider
may receive the same request again. The simpler contract counts each
occurrence accepted.

**Read.** In `forma/occurrences/` compare `specifications/promise.spock`,
`designs/receipt.spock` and `implementations/worker.spock`. Follow
the imports and their constants. Read the claim and the direct mapping.

```sh
forma --project . claim prototype/one-acceptance
forma --project . read occurrences end-to-end --run worker-restart
forma --project . read occurrences expired --run receipt-lifetime
```

`Worker::visible` keeps the occurrence number, the acceptance count
and the completion flag. Local preparation can leave them unchanged.
In a separate provider variant, losing a receipt permits a repeated
acceptance. That step breaks the contract.

**Write with authority.** Define the projection on the more detailed
state in Spock. In `refinements/ID.json` name both models, the target
and the mapping. State what it preserves and what it hides.
Check the initial states and steps.
Include a fault that should fail. For two adjacent mappings compare
the middle model’s initial states, actions, constants and assumptions.
Prefer a direct check when relying on the whole chain.

**Stop.** In the finding, name the precise visible guarantee and
what remains hidden. Cite the result for each mapping you rely on.
Test progress separately. The worker here is a model of a prototype.
Connecting that model to code requires observations of that program.

See `forma guide refinement` or `forma guide flows conformance`.
