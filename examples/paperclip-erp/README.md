# A receipt after invoice issue

A warehouse collects a shipment. Stock moves once and Finance gets
one obligation to invoice. The warehouse loses its reply and retries
after Finance has already invoiced the shipment.

The [Behavior](intent/behavior/collect-shipment.md) covers both effects.
The [model](forma/collection-retry/designs/collection.spock) keeps a durable
collection receipt and separate pending work.

```sh
forma --project . system finance
forma --project . read collection-retry --run receipt-after-issue
forma --project . handoff behavior:collect-shipment:one-obligation
forma --project . trial collection-retry before-and-after-issue
forma --project . trial collection-retry forget-issued-work
forma --project . trial collection-retry prove-collection-receipts
```

The witness reaches a retry on either side of issue. In the fault
variant, removing invoiced work also removes the only way to recognise
a replay. Inspect the resulting obligation count. The proof requires
Z3 and concerns the durable design.

The [vocabulary](forma/collection-retry/vocabulary.json) names the premises
that matter across teams. If Dispatch and Finance start committing
independently, revisit the atomic step and the model built on it.

This example contains a design and an Intent collection. It has no
warehouse application. `forma --project . intent validate` reports
`CODE_ROOTS_EMPTY` because there are no implementation files to tie
to the Check.
