# Worked projects

Each directory is a Forma project. The records include the evidence you
need to follow the argument. You can read them without running a checker
or installing a solver.

| Project | Start here | What to follow |
| --- | --- | --- |
| [Todos](todos/README.md) | `forma subject claim:never-reappears` | Two examinations interpret deletion differently. A server proof and a device counterexample both hold. |
| [Lease](lease/README.md) | `forma read lease --revision 1` | A late write breaks a safety property. Compare the reachable failure, the failed proof step and the change to the store in revision 2. |
| [Reminders](reminders/README.md) | `forma subject claim:one-delivery` | A state machine and a relational model describe the same recovery problem. Follow both into an Intent Check and its implementation test. |
| [Paperclip ERP](paperclip-erp/README.md) | `forma read collection-retry` | A shipment receipt connects dispatch to invoicing. Compare the evidence for retrying collection with the separate design argument for the business. |
| [Export Ticket](export-ticket/README.md) | `forma account` | A design starts from a brief alone. Its recorded paths answer narrower questions than the unfinished search. |

Run each command from the corresponding project directory with
[Forma installed](../docs/how-to/set-up.md). Open the same project with
`forma-explorer serve`. The [Explorer guide](../docs/how-to/explore-a-project.md)
explains how to compare the histories and follow a claim to its sources.

To change a model, rerun a tool or make a decision, work in a copy of
the project. Include the hidden `.forma/` directory where present.
Inspect the inputs first. Run only models you trust.
