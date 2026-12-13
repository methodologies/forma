# Items of missing work

Run `forma missing` in the project to list
[outstanding design work](../../spec/account.md#items). Before intake,
only `intake` and any `change:` items appear. For [native questions](native-questions.md),
use `forma read`.

`forma missing --json` gives the local allowance in `here` and the full
list in `items`, even beyond the inbox cap. Each [item](../../spec/account.md#items-in-json)
names its suppliers in `supply` and any [prerequisites](../../spec/account.md#waiting)
in `waits`. The [allowance](settings.md) and [freeze](../../spec/models.md#freeze)
rules apply even when `waits` is absent. Look for reasons in `why`,
details in `found` and local refusal history in `refused`.

- For an agent answer, pass the full `item` to `forma give` and `forma answer`.
- For a [developer decision](decisions.md), use `on` as the subject for `confirm:`,
  `pick:`, `rule:`, `carry:`, `brief:` and `express:` (decision `accept`).
  To carry a span, use the full item, such as `span:orders+payments`.
  Omit the subject for `intake` and `allow`, including an allowance for
  `unanswered:`.
- `forma run` takes no item name. It runs eligible questions across the project.

## Brief and restatement

| Item | When it appears | Answer or decision |
| --- | --- | --- |
| `intake` | No intake is in force. | `intake` |
| `passage:<address>` | A passage lacks [coverage](../../spec/design.md#coverage) (`uncovered`), a citation names no citable passage (`unresolved`), or both. A source without valid provenance needs omissions. | Restate |
| `restate:parts` | The part list fails a [resolution or placement check](../../spec/design.md#at-read) (`unresolved`). | Restate |
| `restate:<part or span>` | A page fails a resolution or placement check (`unresolved`), or the lifecycle engine flags the part (`flagged`). Broken citations go to `passage:` and posed cells to `pick:`. | Restate |
| `findings:<part or span>` | A lifecycle finding blocks confirmation of a unit that remains unconfirmed. | Restate |
| `confirm:<unit>` | The [unit](../../spec/design.md#units) has neither confirmation nor decline in force (`unconfirmed` or `lapsed`). | `confirm` or `decline` |
| `pick:<part>/choices/<choice>` | No pick is in force (`unpicked`), or a ruling revoked the pick’s carry (`revoked`). A [revocation](../../spec/decisions.md#in-force) leaves the pick in force for cells and journeys. | `pick` |
| `journey:<part>` | A model covers the part and no confirmed should-happen journey includes it. | Restate |

## Models, slots and premises

| Item | When it appears | Answer or decision |
| --- | --- | --- |
| `cover:<parts>` | Until a TLC or Alloy model exists, one item names all listed parts, if any. After that, a part lacks [coverage](../../spec/models.md#owed) or no single model covers all parts of a claim or confirmed journey. | Model |
| `model:<model>` | With all model files counted, a TLC or Alloy model fails a [check on reading](../../spec/models.md#parts-change) or a strike recorded when Forma accepted the TLC model no longer applies. | Model |
| `slot:<path>` | A required slot on a usable model is empty (`unfilled`) or fails a [pin or validity check](../../spec/models.md#slot-currency) (`owed-again`). | Fill a slot |
| `express:<part or span>/claims/<claim>` | At least one model covers the claim. All covering models, including lifecycle models, are usable and have filled encodings explaining why their engines cannot express it. No risk acceptance is in force. | Model on another engine or `accept` |
| `carry:<premise>` | A claim depends on a premise with no carry that counts. The reason is `uncarried` or, after lapse or revocation, `lapsed`. A choice premise requires `pick:`. | `carry` |
| `span:<part>+<part>` | Two parts [share a declared surface](../../spec/forms.md#surface) and have neither a span carry that counts nor the required joint evidence. | Restate, Model or `carry` |

A [slot path](../../spec/models.md#slots) starts below `models/` and omits
the extension, as in `slot:<model>/parts/<part>/claims/<claim>/encoding`.
For a current property on a usable model, Forma lists `/witness` or
`/fault` in place of `/encoding` while no slot of that kind is filled.
For [additional witnesses or faults](../../spec/door.md#forma-give),
use the same generic item even when unlisted. The same conditions on
the model and property apply. The agent supplies an unused key for
that kind, claim and model. A freeze can block the answer.

For a span, `why` gives the first applicable reason.

1. `no-entry` means no claim or journey involves both parts.
2. `no-model` means no model covers both parts.
3. `unexamined` means no such model has the [required current answers](../../spec/account.md#spans)
   for a joint claim or journey. A claim needs its base answer. A journey
   needs its path and, for a must-not journey, its refusal. A contrary
   answer counts. `unanswered` leaves the gap open.

## Runs, surprises and repairs

`run:<question>` and `unanswered:<question>` apply only to ordinary
[questions still asked](../../spec/evidence.md#questions) with no open
surprise on that question.

| Item | When it appears | Action |
| --- | --- | --- |
| `run:<question>` | No evidence counts (`none`), the evidence is stale (`not-current`), an engine limit exceeds its value in current `unanswered` evidence (`larger-limits`), or a current mismatch has neither a surprise file nor a ruling (`lost-surprise`). | `forma run` |
| `unanswered:<question>` | Current evidence is `unanswered` and the engine has no larger limits. | `allow` or Model |
| `run:<surprise>/reduction` | An open surprise has another reduction due. | `forma run` |
| `run:<surprise>/weaker-<key>` | A weaker form in an open surprise’s accepted explanation has yet to run. | `forma run` |
| `explain:<surprise>` | An open surprise has no accepted explanation. | Explain by an independent agent |
| `rule:<decision>` | One or more open surprises form a [waiting decision](../../spec/decisions.md#rulings). All explanations and required reductions must be complete before you rule. Weaker forms can still be pending. | `rule` |
| `repair:<decision>`, `repair:<decision>/<model>` | A [repair](../../spec/decisions.md#expects) required by a current decline or ruling remains outstanding. Model repairs include `/<model>` even for one model. | Repair |
| `brief:<ruling>/<model>` | A real finding’s model repair is complete and the ruling still applies. The mechanism needs a first decision (`unstated`) or a fresh one (`lapsed`). | `brief` |

To retry an `unanswered:` item, [increase the engine’s time limit](settings.md#unanswered-questions)
or, for TLC or Alloy, its heap limit. Adding only `--runs` leaves the item
in place. A concurrent timeout writes no evidence. A [reduction or weaker
form](../../spec/evidence.md#runs-due) with recorded evidence is complete
even when `unanswered`.

For `repair:` and `brief:`, the decision name is its filename without `.md`.

## Local allowance and changes

`allow` appears when an agent can supply an item and no answers remain
(`answers`), a chargeable run is due and no runs remain (`runs`), or a
run needs an engine with a zero time or heap limit (`engine`). No item
lists `allow` in `waits`.

`change:<path>` identifies a [file that fails a check](../../spec/door.md#change)
by its path from the project root. This includes missing files held by a
freeze and receipts with invalid lines. Valid lines remain available.
Check `found` and `supply` before [restoring the file or assigning an
answer](../how-to/recover-from-a-change-item.md). An answer cannot replace
a frozen file.
