# A late write to the search catalogue

One catalogue entry selects the index that serves queries. Workers A and B
each check their lease before requesting a change. Once B takes over, the
store must reject any delayed request from A and leave the entry unchanged.

From the example project, compare the two revisions.

```sh
forma read lease --revision 1
forma read lease --revision 2
forma subject claim:reject-stale
```

## Where the first design fails

In revision 1 the store trusts the sender’s check. Spock finds a reachable
counterexample in `stale-write`. A sends its request with token 1. A’s lease
expires. B acquires the lease with token 2. The store applies A’s request
before B has even sent one.

The separate proof attempt is `inconclusive`. Its failed obligation starts
with B’s request marked `Rejected`, a state this design never produces.
The search supplies the path from the initial state.

## What the fence changes

The store keeps the latest grant number as a **fence**. Revision 2 changes
only `deliver` in the model. The store compares the queued token with the
fence and updates the pointer on a match, all in one transaction.

Spock checks 20 reachable states without a counterexample. Spock and Z3
prove all 38 obligations for `safety`. Rejecting every write would also
satisfy the claim. Compare the last two steps of `late-delivery`. B publishes
`IndexB` in both revisions. A’s late request replaces it with `IndexA` in
revision 1. In revision 2 the store rejects A’s request and keeps `IndexB`.

## When protection begins

In both revisions `expiry-gap` shows A publishing after expiry while the
fence is still 1. Protection begins when B’s grant installs fence 2.
Waiting for B’s first write to advance the fence would allow the original
failure.

The model covers one handover and at most one request per worker. Verify
that the application grants the lease and advances the fence together,
keeps tokens strictly increasing across recovery, and compares and writes
atomically on every publication path. Replay the delayed request against
the store and check both A’s rejection and the index readers see.
