# Respond to a change in the brief

Suppose you change the [payment brief](build-a-design-argument.md#write-the-brief)
to allow **two retries** after a lost reply. The original journey can
still describe the first retry correctly. Review the retry limit and
check that the model prevents another charge on the second retry.

Work from the project directory after intake. Use `forma missing` to
find work on the design argument and `forma diff` to see what lost
support.

## Keep the earlier design

If you are about to edit, commit the project and save the commit ID.
This keeps the comparison fixed as you make further commits.

```bash
before=$(git rev-parse HEAD)
```

Alternatively, keep a copy in a separate folder and set `before` to its
path, for example `before=../orders-before`. If you have already made
the change, use a commit or copy from before the edit. Without either,
skip the comparisons and use the current account.

Edit the Markdown under `design/brief/` directly. Leave the restatement
pages to [answers and redirects](confirm-the-restatement.md). Give a
new concern its own distinct heading.

```bash
forma missing
forma missing --json
forma diff "$before"
```

Read **Went stale** for lapsed decisions, changes to slots and evidence,
and claims that lost standing on a model. Check **Opened** and **Closed**
for items and surprises. A decision can appear under both a passage and
an entry that cites it. **Waits for the developer** includes decisions
already due and those that still have prerequisites.

Without an argument, [`forma diff`](../../spec/account.md#diff) uses
the most recent commit in the current history that added your project’s
latest decision file. If there is no such commit, name a commit or
folder. The comparison uses recorded versions and omits local spending
and refusals. It cannot reconstruct the order of events between copies.

## Check the passage and its citations

A passage has an **address** and a **hash** of its text. The address
tells you which passage a citation resolves to. The hash contributes
to the **pin** that identifies the content you decided on.

Changing “refuse a second retry” to “refuse a third retry” leaves the address
`design/brief/orders.md#payments` intact. If that passage was covered,
**no `passage:` item appears for it**. The new hash changes the pins
of entries citing it and omissions naming it. If your confirmed part
list cites it, look for `confirm:parts` with `why` set to `lapsed`.

| Edit | What to look for |
| --- | --- |
| Rewrap a paragraph without changing its blocks | The passage hash and design pins survive. Inside fenced code, line breaks and indentation matter. |
| Change `# Payments` to `# PAYMENTS` | The address survives. The hash changes because the heading belongs to the passage. |
| Add a distinct heading | Look for `passage:` with `why` set to `uncovered`. Inserting the heading partway through a passage also shortens that passage and changes its hash. |
| Rename `# Payments` to `# Billing` | Expect `unresolved` for the missing `#payments` while cited and `uncovered` for the new `#billing`. Deleting the passage leaves only the old citation to resolve. |
| Insert another `# Payments` before the original | The new passage takes `#payments`. Existing citations now point to it without an unresolved warning. Look for the original under `#payments-1` and check both texts. |

An unresolved citation contributes `missing` and the old address to
the [pin](../../spec/design.md#pins). Correcting it can change the pin
again. Check [duplicate headings](../../spec/design.md#passages) in
file order.

## Correct the restatement

In `forma missing --json`, follow `waits` first. Use the full `item`
when [assigning work](run-agents.md#assign-a-design-item). For a
confirmation, pick, ruling, ordinary carry, acceptance or brief decision
use the corresponding `on` value. For a span carry keep the full
`span:` prefix. If an `unanswered:` item warrants more time or memory,
`forma decide allow` changes project limits and takes no question name.

**If a passage needs coverage or an authored citation broke**, give
the agent a ready `passage:` item. Ask for one Restate answer covering
the new material and correcting the affected pages, including the
part list, omissions and choices. Wait for the answer before deciding
on those pages.

**If the address still resolves**, check whether the lifecycle ends
after one retry. If so, [decline it](confirm-the-restatement.md#decline-a-unit)
and ask for a Repair that permits the second retry. Request a journey
that takes it with the same order number. If only a claim’s sentence
needs correction, [redirect it](confirm-the-restatement.md#say-it-in-your-own-words).

If you [added the journey](confirm-the-restatement.md#add-a-journey)
`orders/journeys/no-second-retry`, step 5 still requires refusal of
the second retry. Decline that journey too. Ask the agent to move the
refusal to the third retry. A journey you added by redirect has an
ordinary page the agent can revise.

### If a journey still cites the old heading

Check `forma missing` again. If every authored page now cites the right
passages and `unresolved` remains, inspect the journeys. Use your own
names from `forma account`.

```bash
forma account orders/journeys/lost-reply
forma account orders/journeys/reach-payment--complete
```

Under **Page**, an authored journey has a file path. For a
[generated journey](../../spec/design.md#code-journeys), check the
source. In JSON, `thing.page.path` is `null` and `thing.page.added`
identifies the source.

- A confirmed **offer** retains the steps and citations in its decision
  even when the confirmation lapses. If it still cites `#payments`
  after the rename, [decline the saved journey](confirm-the-restatement.md#decline-a-unit)
  to release its key. With the revised lifecycle confirmed, review any
  fresh offer. It can have the same name and a different pin.
- A **picked journey** comes from its choice. Review the revised choice
  and the journeys the new pick would confirm.
- A **kept journey** comes from a `model wrong` ruling. An answer cannot
  rewrite its citations. Preserve the cited address or restore it with
  the passage it identifies. The ruling survives even if the journey
  loses its confirmation.

## Review the decisions that changed

If `confirm:orders/stated` waits for `confirm:parts`, [review the part
list](confirm-the-restatement.md#find-a-decision-you-can-make) first.
When the group is ready, use its `on` value.

```bash
forma show confirm orders/stated
```

For a lapsed confirmation, find the earlier decision, the lines lost
and gained and the count of unchanged blocks. Read the whole unit.

If you previously declined it, check the reason. A paragraph reflow
preserves the decline and leaves its outstanding repair due. A change
to the unit’s pin can clear the repair **without correcting the
mistake**.

If the unit now says what you mean, use the fresh `shown:` value for
`TOKEN` and your own name at the terminal.

```bash
forma decide confirm orders/stated --shown TOKEN --by "Your Name"
forma missing --json
```

The intake, allowances and rulings never lapse. Check
[which other decisions still apply](../../spec/decisions.md#in-force).
A change to a single entry can require a fresh confirmation of the
whole `stated` unit while decisions on unchanged entries still hold.

| What changed | Your next decision |
| --- | --- |
| A choice | Review `pick:` and the effects on journeys and lifecycle cells. |
| A premise or the claim whose bounds you carried | Check `carry:` and the [falsifier](carry-premises-and-accept-risk.md) at the new pin. |
| A claim supporting a carry | The carry stops counting if the claim loses independent support. Restoring support can make the same carry count again. |
| A claim whose risk you accepted | [Reconsider the risk](carry-premises-and-accept-risk.md#accept-a-claims-risk) even if no item asks you to. `express:` appears only if models cover the claim, every one says it cannot express it and no acceptance applies. |
| A passage named in a `stated` brief decision | Look for `brief:<ruling>/<model>`. [Check whether the brief still states the repair mechanism](rule-on-a-surprise.md#7-check-whether-the-brief-states-the-mechanism). |

## Check the evidence again

Assign ready `model:` and `slot:` items. A [slot](../../spec/models.md#slot-currency)
can be `owed-again` because an entry it pins changed. An agent can
resubmit the same text if it still fits.

A file can also stay on disk without an item. For example, a journey’s
schedule becomes inactive when the journey’s confirmation lapses.
Check again when the journey is confirmed and its model usable.
The schedule can regain currency or need a new answer.

With the [tools and allowance](build-a-design-argument.md#set-the-allowance)
in place, run the outstanding design questions on trusted models.

```bash
forma run
forma missing
forma account
forma box
forma diff "$before"
```

Read the reasons for skipped work and check **Changed outcome**.
A stale result can have no `run:` item while a prerequisite prevents
Forma from asking the question. Check the
[account and box](read-the-account-and-the-box.md) for the current
claim, bounds and premises.

For Payments, look for a witness that reaches the second retry.
Check that the property counts charges for that order and catches a
fault that allows another charge on that retry. A search limited to
one retry leaves the new case open.

## Review independent examinations

If you have independent examinations, run `forma read`. An
[examination subject](../reference/native-questions.md#subjects-and-transitions)
can cite a design file. The citation records a hash of the entire
file’s bytes. Even a paragraph reflow can produce a review warning
while design confirmations stand. Review the source and save a
revision to renew the citation.

If you use Intent,
[review affected Check links](review-a-check.md#decide-what-needs-doing)
separately. A warning leaves design work available. Neither a native
answer nor a link gives a claim design standing.
