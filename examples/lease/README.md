# A late write to the search catalogue

Worker A asks to publish a new search index. Its lease on the catalogue
runs out while the request is still on its way. Worker B may take the lease
before the request arrives.

This project asks which late writes the catalogue has to refuse. The store
keeps a number, the **fence**, that grows with every new lease. A request
carries the number of the lease it was made under, and the store compares
the two at the moment of delivery.

Run every command from `examples/lease`. The first two sections read saved
evidence and need [the command](../../docs/how-to/set-up.md) alone.

## Two late writes

Both histories below deliver A's request after A's lease has run out. They
differ in one thing.

```sh
forma --project . compare lease late-delivery lease expiry-gap
```

In `late-delivery` B already holds the lease. The fence has grown, and the
store refuses A. In `expiry-gap` nobody has taken over. A's number still
matches, and the store accepts the write.

The design protects B from A. It does not make a lease end on time. Whether
the second write is harmless is a decision about the product.

```sh
forma --project . read lease --finding grant-boundary
```

## The check that can fail

A store that ignores the number would accept everything. The experiment
`accept-stale` removes the comparison, and the same property breaks.

```sh
forma --project . read lease stale-write
```

```text
Fault · accept-stale · breaks State::reject_stale at step 5
```

## The limits of the proof

`induction` proves the property for every step the model can take. Three
assumptions carry it, and `forma --project . read lease induction` prints
them. One is easy to lose. The store compares the number and writes the
index in a single action, and nothing can come between the two.

```sh
forma --project . subject assumption:atomic-publication
```

```text
    Fails when · A delivery reads the fence, pauses and writes after another grant has committed.
```

A real store that compares in one transaction and writes in another does
exactly that. The model has no such step, so the proof would go on
passing.

## Run the models

These commands need Spock, and the second needs Z3 as well. They save
nothing.

```sh
forma --project . trial lease late-delivery expiry-gap accept-stale
forma --project . trial lease induction
```
