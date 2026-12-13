# Confirm the restatement

After Forma accepts an agent’s Restate answer, check it against your
brief. In [Payments](build-a-design-argument.md#write-the-brief), the
provider charges the customer **before** the reply is lost. A journey
that loses the request before the charge misses the risk of paying twice.

Work as the developer in the project directory after intake. The
examples show one possible restatement. Use your project’s subjects.

## Find a decision you can make

```bash
forma missing
forma missing --json
```

In the JSON `items` list, look for `confirm:` with `developer` in
`supply`. Follow `waits` first. Forma omits it when the item has no
prerequisites. Use **`on`** with `show` and `decide`.

| Item | `on` | `waits` |
| --- | --- | --- |
| `confirm:parts` | `parts` | Absent |
| `confirm:orders/stated` | `orders/stated` | `["confirm:parts"]` |

Here only the part list is ready for confirmation. Compare each
purpose with its cited passages. Which part handles the retry?

```bash
forma show confirm parts
```

If the division is wrong, [decline the list](#decline-a-unit).
Otherwise replace `TOKEN` with the value after `shown:` and give
your name.

```bash
forma decide confirm parts --shown TOKEN --by "Your Name"
forma missing --json
```

A **pin** identifies the [content](../../spec/design.md#pins) you
confirm. A **token** covers a particular showing and its pins. Use
the token from the matching command each time. If anything it covers
changes, Forma refuses the old token and records nothing. Show the
decision again and review the change.

At a terminal you can also use `forma decide confirm parts` alone
to see the material and answer the prompt.

[Declare your session](../../spec/decisions.md#who-decides) with
`--provider`, `--model` and `--session` on every decision if you are an
agent or either input or output is outside a terminal. A session that
submits answers cannot decide.

## Review the whole unit

A [unit](../../spec/design.md#units) is everything one confirmation
covers. After confirming `parts`, find a ready unit such as `orders/stated`.

```bash
forma show confirm orders/stated
```

This unit groups a part’s stated actions, claims, premises, boundary
rows and surface rows. A span groups only its stated claims.
Compare each entry with its citations.

- Does the client send the **same order number** on the retry?
- Would the claim allow a successful order with **no charge**? “At most
  once” would. The brief requires exactly once.
- Does the restatement assume that the provider remembers the first
  charge? The brief leaves that question open.

If only a claim’s sentence is wrong, you can
[redirect it](#say-it-in-your-own-words). For a wider correction,
[decline the unit](#decline-a-unit). Confirm the group only if every
entry is right.

```bash
forma decide confirm orders/stated --shown TOKEN --by "Your Name"
```

A claim in `orders/stated` cannot be confirmed separately. An entry
citing only [supplied sources](../../spec/design.md#coverage) counts
as an addition even if its page says `stated`.

| Separate unit | Subject in `on` |
| --- | --- |
| One added action, claim, premise or boundary row | `<part or span>/<kind>/<key>`, with `actions`, `claims`, `premises` or `boundary` as the kind |
| One added surface row | `<part>/surface/<direction>/<name>` |
| One omission, with the reason for leaving out a passage | `<part>/omissions/<address>` |
| One lifecycle or journey, whatever its origin | `<part>/lifecycles/<key>` or `<part or span>/journeys/<key>` |

## Check the lifecycle and its journeys

Review each ready subject with its own token.

```bash
forma show confirm orders/lifecycles/payment
forma show confirm orders/journeys/lost-reply
```

Follow the charge, loss and retry through the lifecycle table. Check
the start rows and whether an action creates the entity. A phase in
a cell gives the next phase. `None.` refuses the action. An empty cell
leaves it unspecified. For a `should happen` journey, check the arguments
and expected end. For `must not`, identify the exact step to refuse.

The showing includes phases, moves and diagram data. To see the path,
run [Explorer](explore-a-project.md#read-the-brief) in a second terminal
in the project directory.

```bash
forma-explorer serve --project .
```

Open **Brief** and select the journey, called a *scenario* there.
The [lifecycle tool](../../spec/lifecycle-tool.md#stepping) follows the
steps without evaluating guards. A move on this path does not establish
a claim. Stop Explorer with Control-C.

### If a finding blocks confirmation

Read `found` on the [`findings:` item](../../spec/lifecycle-tool.md#findings).
An unreachable start or an unexpected refusal can block both the
journey and the lifecycle, even before you confirm the journey.
If the lifecycle admits the step a `must not` journey designates for
refusal, that alone produces no finding. A guard could still prevent
the step. Check the model’s evidence for the refusal.

For a conflict or empty cell, [assign the item](run-agents.md#assign-a-design-item)
for a Restate answer. For `unchecked`, follow the reason given.
A cell awaiting a [pick](#pick-an-alternative) can stop a journey
while leaving the lifecycle itself open to confirmation.

## Decline a unit

If the journey puts loss before the charge, get a **decline** token
and tell the agent which events to preserve.

```bash
forma show decline orders/journeys/lost-reply
forma decide decline orders/journeys/lost-reply --shown TOKEN --by "Your Name" \
  --words "Charge before losing the reply. Retry with the same order number."
forma missing --json
```

You can decline a confirmed unit or one waiting for the part list or
a finding. A [freeze](../../spec/models.md#freeze) takes precedence.
While a surprise is open on a part’s lifecycle model,
[rule on it](rule-on-a-surprise.md) before confirming or declining
any lifecycle of that part or picking a choice its cells pose.

For an authored unit, look for `repair:<decision>` using the printed
decision filename without `.md`. [Assign the item](run-agents.md#assign-a-design-item)
for a Repair answer. The packet includes your reason.

### If work still waits

- A decline leaves the page in place. The journey can still block the
  lifecycle under `findings:orders`. If `journey:orders` waits for the
  repair, a model still needs a confirmed should-happen journey for
  that part.
- Check `waits` for a ruling on a frozen file and `refused` for a
  rejected repair. The agent must change the unit’s pin or remove
  the unit. Rewrapping a paragraph leaves the pin and decline intact.
- Run `forma missing` after the answer. A revised unit can have a new
  pin and still wait for the conflict to clear. If you declined `parts`,
  other confirmations wait for its repair and then its confirmation.

## Recognise a journey Forma offers

After you confirm a lifecycle, Forma can offer a shortest
`should happen` journey to each phase the part’s lifecycles together
can reach, except the initial phase.
A confirmed journey from a page, pick or ruling already covers every
phase it reaches, even when filed elsewhere. Forma skips those phases.

For example, `confirm:orders/journeys/reach-payment--charged` can wait
for `confirm:orders/journeys/lost-reply`. That authored journey reaches
`charged` on its way to the retry. Confirming it clears the pending
offer. Inspect any remaining offers before deciding. A short path to
completion can omit the loss entirely.

```bash
forma account orders/journeys/reach-payment--complete
```

An offer has no page for an agent to edit. Confirming it saves its steps
and citations in the decision. Declining it releases the key for a fresh
offer. If the same pin returns, the decline still applies. To
[meet the repair](../../spec/decisions.md#expects) while that pin remains,
the agent must change the lifecycle’s pin and its receipt must name
the decline.

Declining a journey generated by a pick or kept by a ruling requires
no agent repair. The pick or ruling still applies to its own subject.

## Pick an alternative

For a `pick:` item, choose between two alternatives. A choice has
no confirmation unit. Suppose you need to decide whether the client
retries automatically or waits for the customer. Compare the cells
each alternative fills and the journeys it would confirm.

```bash
forma show pick orders/choices/retry-trigger
```

The agent’s recommendation is only a proposal. If `a` is available
and gives the behaviour you intend, record it.

```bash
forma decide pick orders/choices/retry-trigger --choice a --shown TOKEN --by "Your Name"
```

The pick confirms `retry-trigger-a`. If the two should-happen journeys
[differ only in the action or case at one step](../../spec/forms.md#choices),
it also confirms `retry-trigger-not-b`, which must be refused there.
The pick fills the cells and carries the choice premise for claims that
rely on it. The lifecycle’s pin and confirmation survive. Its showing
now includes the pick, so get a fresh token for any further decision
on that lifecycle.

Forma [excludes an alternative](../../spec/decisions.md#pick) that
introduces a blocking finding on a journey it adds or a lifecycle
whose cells it fills. If neither is available, use the refusal to
locate the conflict.

## Say it in your own words

A [redirect](../../spec/decisions.md#redirect) lets you change an
existing claim’s sentence or add a journey. You initiate it yourself.
It never appears in `forma missing`.

To correct “at most once”, use the claim’s name even when its unit
is `orders/stated`. Give the same sentence to both commands.

```bash
sentence='The customer pays exactly once for each successful order, including after a retry with the same order number.'
forma show redirect orders/claims/one-charge --words "$sentence"
```

Read **every entry** shown. Recording the redirect confirms the entire
resulting unit, including the other stated entries. It leaves the
claim’s other fields unchanged.

```bash
forma decide redirect orders/claims/one-charge --words "$sentence" \
  --shown TOKEN --by "Your Name"
```

### Add a journey

The brief allows one retry. To require refusal of a second, prepare
a [journey page](../../spec/forms.md#journeys) in a new file such as
`../no-second-retry.md`. Use action keys, cases and citations from
your project. In this example each action has no cases and all five
steps concern the same order.

```markdown
# No second retry

| Field | Value |
| --- | --- |
| Polarity | must not |
| Expected end | - |
| Refused step | 5 |
| Origin | stated |
| Cites | design/brief/orders.md#payments |

| Step | Actor | Action | Arguments | Entity | Case |
| --- | --- | --- | --- | --- | --- |
| 1 | Client | send | order 41 | - | - |
| 2 | Provider | charge | order 41 | - | - |
| 3 | Provider | lose-reply | order 41 | - | - |
| 4 | Client | retry | order 41 | - | - |
| 5 | Client | retry | order 41 | - | - |
```

Choose an unused key in an existing part or span. Forma
[reserves](../../spec/forms.md#journeys) the prefixes `reach-` and
`kept-` and the keys `<choice>-a`, `<choice>-b`, `<choice>-not-a` and
`<choice>-not-b` for each choice in the part. Check that the showing
requires refusal at step 5, after the first retry at step 4.

```bash
forma show redirect orders/journeys/no-second-retry --from ../no-second-retry.md
forma decide redirect orders/journeys/no-second-retry --from ../no-second-retry.md \
  --shown TOKEN --by "Your Name"
```

For either redirect, Forma writes the page and receipt and confirms
the resulting unit. If a hand edit blocks the write,
[recover the page](recover-from-a-change-item.md). For a new claim,
[edit the brief](respond-to-a-brief-change.md) and have an agent
restate it.

Run `forma missing` again. Confirmation records your interpretation.
[Carrying premises](carry-premises-and-accept-risk.md) and
[establishing a claim](read-the-account-and-the-box.md) require separate
work. Independent examinations and optional Intent links confer no
design standing.
