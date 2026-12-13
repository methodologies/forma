# Decisions

A design argument depends on judgements a formal tool cannot make.
The developer decides whether a restatement captures the brief, whether
to rely on a premise and how to respond to evidence that challenges
the design. Forma records the material reviewed and the decision made.

The [decision file](../../spec/decisions.md#decision-file) stays beside
its subject. Forma never edits, moves or removes it. The account works
out which decisions apply to the design you have now.

## Shown, then decided

Inspect a decision with `forma show`. Its **showing** presents the subject
in the terms of the design. For every kind except `intake` and `allow`
you also get a token. Pass it to `forma decide` as `--shown TOKEN`.
Forma reconstructs the showing and refuses a token for a different one.
Read the new material before deciding.

At a terminal you can ask `forma decide` to show the material and prompt
for the missing choices. A redirect needs its proposed words or journey
page up front. With `--shown`, or when supplying intake or allowance
options that select a [non-interactive decision](../../spec/decisions.md#supplying-choices-or-answering-prompts),
give all the required values.

If either input or output is outside a terminal, supply your name and
session as well. An agent [acting as developer](../../base/developer.md)
declares its provider, model and session ID on every decision. Use a
[separate session](the-door.md#sessions) for submitting design answers.

## Pinned to meaning

A **pin** identifies the material on which a decision depends. For a
confirmation it covers the [canonical text](../../spec/design.md#pins)
of the unit, including the entries it refers to and the hashes of the
passages it cites. Renaming the page's own title or reflowing ordinary
prose can leave this text unchanged. Changing a claim's requirement or
the words of a passage it cites changes the pin. A heading edit in the
brief can also remove the address of the cited passage.

Different decisions use different material. A pick pins the choice, a
risk acceptance the claim and a carry the premise. A carry of a model's
bounds includes their stated meaning. Intake, allowance and ruling
decisions pin the showing itself.

When a pin changes, check `forma missing` for the work due now. A lapsed
carry can create an item when a claim relies on it. A carry can also
lapse while its own pin stays the same. If it relies on an established
claim, check that claim's name and [independent support](evidence-and-standing.md#when-a-carry-depends-on-another-claim)
under **Assumed**. Re-filing the claim can remove the name on which
the carry depends.

## Which decision is in force

For most subjects Forma uses the latest eligible decision at the current
pin. Decisions are ordered by recorded time, then name. Restoring an old
pin can bring a decision back into force. A withdrawal can end a carry
or risk acceptance without erasing the earlier judgement.

The [selection rules](../../spec/decisions.md#in-force) also cover the
effects of combining project copies.

- The latest intake applies. Every allowance counts.
- Each surprise has its own latest ruling. A ruling addressing several
  surprises remains in force while it governs any one of them.
- Only the latest `brief` decision for a ruling and model can apply. Its
  pin must still match the mechanisms and, for `stated`, the passages it
  names.

## The kinds

| Decision | Your judgement |
| --- | --- |
| `intake` | Describe the situation and set the initial allowance and settings. |
| `allow` | Add resources or change settings. |
| `confirm`, `decline` | Accept a unit of the restatement as accurate or explain what needs revision. |
| `pick` | Choose between the two alternatives in a choice. |
| `rule` | Decide the verdict, level and applicable target of a surprise. |
| `carry` | Take responsibility for a premise and name what would show it false, or withdraw that commitment. |
| `accept` | Accept the risk of leaving a claim unestablished, or withdraw that acceptance. |
| `redirect` | Replace a claim's sentence with your own words or supply a new journey. |
| `brief` | Cite where the brief states a mechanism added by a repair or explain why you accept the difference. |

See the [decision reference](../reference/decisions.md) for subjects,
options and required words.

## Rulings

Read the evidence and the agent's explanation together. The agent makes
a recommendation. Forma preselects no verdict. A [ruling](../how-to/rule-on-a-surprise.md)
determines which part of the argument needs attention.

- **Model wrong.** Repair the model's representation of the design.
  An [eligible base violation](../../spec/decisions.md#kept-journeys)
  becomes a journey the repaired model must refuse.
- **Property wrong.** Restate the affected claims or repair their
  encodings. Check that the property now distinguishes the behaviours
  the claim distinguishes.
- **Abstraction too coarse.** Restate the affected parts. Strictly
  earlier `confirm` decisions lapse on units holding a claim whose parts
  overlap those in the ruling. This rule applies specifically to `confirm`.
  A redirect can still confirm a unit.
- **Real finding.** Direct the change to the brief, a model or a premise.
  You edit the brief yourself. A model repair can add a mechanism that
  you must then reconcile with the brief. A premise ruling revokes
  earlier carries at the target pin. For a choice, the pick still supplies
  its journeys and cell values.

After a ruling, read the [account and the box](../how-to/read-the-account-and-the-box.md)
again. The decision explains what the developer judged. The repair
receipts and subsequent evidence show how far the work has progressed.
