# Discovery tests competing explanations

**Decision.** A developer wants to discard the second request for a
reminder. A retry can repeat an old occurrence. A snooze creates a
new one. Discarding the second request could hide a wanted alert.

**Read.** Follow `src/scheduler/scheduler.js` from sending to marking,
then `src/notify/notifier.js`. Read `forma/system.json` and the two
responses in `forma/components/scheduler/behaviours/`. Look for a
finding about the fields the recipient can see.

```sh
forma --project . component notifier
forma --project . behaviour scheduler/retry
forma --project . read attempts --finding same-requests
forma --project . read attempts after-snooze --run same-requests
```

Compare `retry.ndjson` and `snooze.ndjson` in
`forma/attempts/conformance/`. Both show calls at 09:00 and 09:13.
The model in `implementations/requests.spock` supplies an occurrence
number. The notifier never received it. A matching path cannot tell
the notifier which history happened.

**Write with authority.** Give the response one home in the owning
component’s `behaviours/`. Keep an assertion in `claims/` when the
team will still rely on it after replacing the model. Use origin
`hypothesis` for an idea still under investigation.
For this comparison, record the observer in the theory’s `vocabulary.json`
and the two recordings and their experiments in `conformance/`.
Use `trial` first. Retain the useful comparison with `run --name NAME`
and `find`. Cite the alternative explanation.

**Stop.** This pair defeats a filter based on those fields alone.
Return the choice of what to count to the owner. Use `propose` to print
a draft for Intent, even before a collection exists. A broken test
reference alone calls for repairing the reference. It supplies no
new product decision.

Continue with `forma guide investigate` or `forma guide flows conformance`.
