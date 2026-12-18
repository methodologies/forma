# Start a theory

A client sends a request. The server applies the change, but the
reply never reaches the client. If the client tries again, the
server could apply the same change twice.

Use the starter to test one protection and save the reason to keep
it. Both attempts belong to one logical request and carry the same
key. The model leaves a second deliberate request, a real database
and concurrent clients for later.

[Set up Forma and Spock 0.18.0](set-up.md#run-a-model). Start in an
empty directory outside any existing project. To write about your
own system straight away, [start with a blank theory](#start-with-a-blank-theory).

## Give it a model

```sh
forma init delivery --example
forma read delivery --model service
```

In `forma/delivery/`, the [definition](../../base/starter/theory.json)
calls this model `service`. The [Spock file](../../base/starter/designs/delivery.spock)
defines how the server behaves. In `Server::apply` it makes a change
only when `seen` is false. The switch `REMEMBER` determines whether
the server records the key during that step.

Before running the model, predict what happens if the server
**never records** the key. The reply can still be lost and the
client can still try again.

```sh
forma trial delivery
```

Each **experiment** pairs a statement with a test. The line **Under test**
gives the claim to challenge. The outcome tells you what Spock found.

| Experiment | Result in this trial | Reason to include it |
| --- | --- | --- |
| [once](../../base/starter/analysis/once.json) | `no-counterexample` | With the key recorded, no state in the search has more than one change. |
| [retry](../../base/starter/analysis/retry.json) | `witness` | The client really can try again after losing the reply. |
| [forget](../../base/starter/analysis/forget.json) | `counterexample` | Without the record, the retry violates `Server::at_most_once`. |

`retry` and `forget` are **controls** for `once`. The witness
rules out an easy way to pass by making a second attempt impossible.
The counterexample shows that removing the protection breaks the
specific property we meant to test.

## Compare the control

A trial saves nothing. To keep the comparison, run the experiments
again under a name a colleague will recognise. If you already saved
`lost-reply` in this directory, start at `compare`.

```sh
forma run delivery --name lost-reply
forma compare delivery retry delivery forget
```

`compare` stops at the first difference. At step 2 both versions
have applied the change once. Only `retry` has set `seen` to true.
Follow both histories through the loss of the reply to the retry.

```sh
forma read delivery retry --run lost-reply --step 4
forma read delivery forget --run lost-reply --step 4
```

At step 4, `attempts` is 2 in both. In `retry` the number of
`changes` stays at 1. In `forget` it reaches 2. The fault is an
absent record from the start. The model has no clock or expiry rule.

For a different use of the same failure, try

```sh
forma trial delivery once --target forget
```

Now `once` expects the property to hold against the faulty target.
The counterexample is unexpected for `once` and expected for `forget`.
The trial leaves `lost-reply` intact.

## Save the part that will matter later

A **finding** records the conclusion, its reasoning and the change
that would bring it back into review. Cite both controls so that a
reader can see the protection fail.

```sh
forma find delivery retention --on once,retry,forget \
  --conclusion "For one request, recording its key with the change prevents a retry from applying the change twice." \
  --because "Both versions reach the retry. Only the server that never recorded the key makes a second change." \
  --reopen "A retry can outlive the key, race the first attempt or arrive after a change whose key was never recorded."
forma read delivery --finding retention
forma review --strict
```

Expect no outstanding review and **one gap**. `forma gaps` reports
that the design has no refinement to a simpler specification. That
connection is optional. A clean review here means the saved results
and finding are current, including the deliberate failure. Nothing
in this exercise ran an application.

Six months later, a shorter retention period may look like a small
storage saving. A colleague can use `forma handoff delivery` to find
the assumption it puts at risk. Deciding how long a key must survive
will take evidence about actual retry delays.

## Start with a blank theory

In the repository that owns the decision, run `forma areas` and check
the project root. This is a separate project from the starter. For an
[independent application inside a larger project](../../base/navigation.md),
create its root before using `init`.

```sh
forma init retries "Duplicate charges after a lost reply"
forma read retries
forma review retries
```

Look for `forma/retries/theory.json`. Projects with
[component accounts](describe-a-component.md) or a `theories/` folder
use `forma/theories/retries/theory.json` for new work. Use the path
printed by `init`. The new theory appears in review until you give it
an experiment. `init` also creates [`forma/view.json`](../../base/navigation.md)
if the project lacks one. Use `forma view --tree` to check the routes
into the theory. This read can create the ignored `forma/.index/`.

1. In `context` explain where a retry could cause a second charge.
   A payment provider might commit a charge before the server records
   its receipt. The starter combines those steps. Separate them in
   your model if a failure can come between them.
2. Put the proposed design under `designs/` and list its ID, file and
   meaning under `models` in `theory.json`. You can also
   [import a model](../../spec/checks.md) from a neighbouring area.
3. Write a [complete experiment](../../base/model.md#give-each-experiment-a-home)
   in `analysis/NAME.json`. The filename supplies its ID. `forma review retries`
   identifies an unresolved file or term. Once the experiment is
   readable, use `forma trial retries` to challenge its claim.

For another owner, use `forma --area checkout/forma init receipts`.
Use [project-relative IDs](../reference/project-tree.md) to compare
theories across areas. Check captured data before sharing. Commit the
editable sources and view with the relevant run and finding.

## Put the theory in the path of ordinary work

A team can add one line to its existing repository instructions for
contributors or coding agents.

> Before changing behaviour, run `forma guide agent` and `forma impact` with the affected paths. Report any finding the change puts in doubt.

Use the paths while planning an edit. In a Git worktree, omit them
after the edit to see the combined change. The guide ships with the
CLI. The project needs no extra installation for agent instructions.
A reader can report a problem without permission to run a driver or
revise a conclusion.
