# A late write to the search catalogue

Worker A submits a request to publish an index. Its lease expires.
Worker B may acquire the lease before A’s request reaches the store.
The store checks a number on the queued request against its current
fence at the moment of delivery.

Read the [theory](forma/lease/theory.json) and
[model](forma/lease/designs/lease.spock), or compare two witnesses.

```sh
forma --project . system catalogue
forma --project . read lease --run late-writes
forma --project . compare lease late-delivery lease expiry-gap
forma --project . trial lease induction
```

The proof requires Z3. It establishes the step property of the selected
model after B acquires the lease. The two witnesses put A’s delivery
on opposite sides of that grant. In the gap after expiry, A’s token
still matches. Once B acquires the lease, A’s old token fails.

In **Models** in Explorer, follow `premise:atomic-publication` to
the guarded delivery. Reopen the finding if a store compares the token
in a separate transaction or if expiry itself advances the fence.
