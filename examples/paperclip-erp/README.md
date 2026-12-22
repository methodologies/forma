# A receipt after the invoice

A warehouse collects a shipment. Stock moves once, and Finance gets one
obligation to invoice. The reply to the warehouse is lost. By the time the
warehouse reports again, Finance has already sent the invoice.

This project asks how long the system has to remember that a shipment was
collected. It holds a design and a commitment in Intent. There is no
warehouse application behind it.

Run every command from `examples/paperclip-erp`. The first three sections
read saved evidence and need [the command](../../docs/how-to/set-up.md)
alone.

## The commitment

The [Behaviour record](intent/behavior/collect-shipment.md) promises two
effects for each shipment, one movement of stock and one obligation. Its
Check covers a repeated report.

```sh
forma --project . handoff behavior:collect-shipment:one-obligation
```

Two components share the work. Dispatch records the collection, and Finance
bills it. Each has a property of its own.

```sh
forma --project . properties
```

```text
Dispatch
  One movement and one obligation per shipment · Owner requirement · supported by 1 finding · forma --project . property dispatch/one-posting

Finance
  Every collected shipment can be billed · Design constraint · supported by 1 finding · forma --project . property finance/traceable-debt
```

## The easy clean-up

Finance keeps a list of work to invoice. Finished work can leave the list,
and it looks natural to recognise a repeated report by looking there. The
[model](forma/collection-retry/designs/collection.spock) tries both designs.

```sh
forma --project . read collection-retry before-and-after-issue
forma --project . read collection-retry forget-issued-work
```

The first shows that a report can arrive again on either side of the
invoice. In the second, Finance looks for a repeat among its open work
alone. The invoice has taken the shipment off that list, so the late report
creates a second obligation, although Dispatch still holds a receipt. In the
design that survives, Finance looks at the receipt as well.

## The assumptions behind the answer

The result holds for every reachable state of the design. It rests on four
assumptions, and nobody has examined any of them here. Three belong to
Dispatch.

```sh
forma --project . assumptions dispatch
```

```text
  Dispatch and Finance commit together · no finding yet · forma --project . assumption dispatch/one-commit
    Fails when · Finance keeps its records in another store, or a reader can see one of the three before the others.
  The receipt outlives every report · no finding yet · forma --project . assumption dispatch/receipt-lasts
    Fails when · A clean-up or an archive removes the receipt while a report is still outstanding.
  A repeated report names the same shipment · no finding yet · forma --project . assumption dispatch/same-shipment
    Fails when · The same handoff can be reported under a new shipment identity.
```

The first is the one to watch. If Finance moves to a store of its own, the
model describes a step that no longer exists, and the proof goes on
passing.

The theory adds the fourth for itself. The carrier takes exactly the cartons
that Dispatch authorised. The reading of a result names all four, each with
the event that would end it.

```sh
forma --project . read collection-retry prove-collection-receipts
forma --project . gaps
```

The gaps add a property that the theory states and never examines. Nothing
here shows that Finance ever sends the invoice.

## Run the models

These commands need Spock, and the last one needs Z3 as well. They save
nothing.

```sh
forma --project . trial collection-retry before-and-after-issue
forma --project . trial collection-retry forget-issued-work
forma --project . trial collection-retry prove-collection-receipts
```

`forma --project . intent validate` reports `CODE_ROOTS_EMPTY`, because no
implementation is here to tie to the Check.
