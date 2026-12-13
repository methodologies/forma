# Decision kinds

As the developer, inspect the [decision](../../spec/decisions.md#kinds)
with `forma show KIND [ON]`. Use the same kind and [subject](items.md)
with `forma decide KIND [ON]`. For `intake` and `allow`, omit the subject
or repeat the kind. Neither takes a token. Supply `ON` for every other kind,
even when [answering prompts](#tokens-and-prompts).

| Kind | Subject (`ON`) | Options and effects |
| --- | --- | --- |
| `intake` | Project, once, before other decisions | Give `--situation`, `--words` explaining what you exclude and why, and the initial [allowance and settings](settings.md). |
| `allow` | Project | Specify the resources to add or settings to change. |
| `confirm` | One [unit](../../spec/design.md#units) | Confirm `parts` first. Resolve any lifecycle findings blocking the unit. |
| `decline` | One unit | Give the reason in `--words`. You can decline before confirming `parts` or despite a finding. Picked and kept journeys need no repair. |
| `pick` | `<part>/choices/<choice>` | Select a permitted alternative with `--choice a` or `--choice b`. A pick fills cells, confirms its journeys and carries the choice premise. |
| `rule` | One or more waiting decisions | Give `--verdict`, `--level` and repair directions in `--words`. See [targets and outside evidence](#verdicts-and-levels). |
| `carry` | One or more [premises](#carries-and-withdrawals) | Use `--choice carry` with a falsifier in `--words`, or `--choice withdraw` without words. Strikes can keep their defaults. |
| `accept` | `<part or span>/claims/<claim>` | Use `--choice accept` with the reason for taking the risk in `--words`, or `--choice withdraw` without words. Acceptance supplies no evidence. |
| `redirect` | Existing `<part or span>/claims/<claim>` or new `<part or span>/journeys/<key>` | Give both commands the new sentence in `--words` or the complete journey page in `--from FILE`. The redirect confirms the entire resulting unit. |
| `brief` | `<ruling>/<model>` after a real finding’s model repair | For `--choice stated`, give both commands the passage addresses in `--words`. For `--choice accepted`, give `--words` only to `decide`, explaining why you accept the difference. |

Supply text or a file to [`forma show`](../../spec/decisions.md#forma-show)
only for a [redirect](../../spec/decisions.md#redirect) or a `stated` brief
decision. Give one nonblank line for a claim. For a journey, include
citations and choose an unused, unreserved key in an existing part or span.
For `stated`, give distinct citable addresses in the same order each time,
one per line without blank lines or surrounding whitespace. `<ruling>`
is the ruling’s filename without `.md`.

During a [lifecycle freeze](../../spec/models.md#freeze), you cannot
confirm or decline any lifecycle of the part or pick a choice its cells
pose, even if a previous pick filled them.

## Tokens and prompts

Pass the value after `shown:` (`token` in JSON) to `forma decide` with
`--shown TOKEN`. If the showing or pins change, Forma refuses without
writing. Review the new showing and use its token. On success Forma
lists the paths recorded, written and removed.

Supply every required value, including `--by NAME`, when using any
[option that suppresses prompts](../../spec/decisions.md#forma-decide).

- `--shown` for any decision that takes a token
- `--situation` or `--words` for `intake`
- Any allowance or settings option for `intake` or `allow`

Otherwise both standard input and standard output must be terminals.
Forma shows the decision and asks for missing choices, words and name.
`--by`, session options and `--json` alone still allow prompts. Supply
a redirect’s proposed change up front even at a terminal. For `stated`,
end the list at the prompt with a blank line and review the passages.

Declare a [session](../../spec/decisions.md#who-decides) with all three
options together, `--provider NAME --model NAME --session ID`. An agent
acting as developer must always declare its session. A person may omit
it only when both streams are terminals. Forma [refuses a session](../../spec/door.md#sessions)
named as a submitter or author on any valid receipt line or recorded
locally for a counted submission, including a counted refusal.

## Carries and withdrawals

Use a [carry subject](../../spec/decisions.md#carry) in one of these forms.

| Premise | Subject |
| --- | --- |
| Premise page | `<part>/premises/<premise>` |
| Store | `store:<part>/<row>` |
| Bounds | `bound:<model>/<part or span>/<claim>` |
| Strike | `strike:<part>/<row>/<item>` |
| Shared surface | `span:<part>+<part>` in key order |

Use `pick` for a choice premise. Pass multiple names as one comma-separated
argument to both commands. `bound:<model>` expands only to bounds waiting
for a carry on that model. An empty expansion fails. To withdraw a
bounds carry, name the specific bound.

Use one choice and basis throughout. Give one falsifier for all carries
unless every premise is a strike and you omit `--words` to keep each
default. Forma shows the distinct premises in name order under **one
token** and records **one decision per premise**. If any member fails,
it records none.

If you supply `--basis <part or span>/claims/<claim>`, the claim must exist
and share no part with any premise in the command, even on withdrawal.
Forma can record the carry before that claim is established. The carry
counts only while the claim is [independently established](../../spec/account.md#standing).
A strike still excludes its item on TLC and Alloy if only that support lapses.

## Verdicts and levels

Forma [groups surprises](../../spec/decisions.md#rulings) when their
claims name a common premise or their traces take misbehaviours on the
same world row. These links can form chains. Each surprise needs an
accepted explanation and all required reductions. Pending weaker forms
do not delay a ruling.

Pass the `on` values from one or more `rule:` items to both commands
as one comma-separated argument. Forma records **one ruling** for all
surprises in the selected groups.

Use `--level implementation`, `--level specification` or
`--level requirement`. For outside evidence, give `--basis` a reference
and a one-line statement of the premise.

| `--verdict` | Effect |
| --- | --- |
| `"model wrong"` | Repair each affected model, preserving the affected claim encodings. Forma keeps eligible traces as journeys. |
| `"property wrong"` | At least one surprise must concern a claim. Restate the affected claims or repair their encodings. |
| `"abstraction too coarse"` | Repair the restatement. Earlier `confirm` decisions lapse for units containing claims whose parts overlap the ruling’s affected parts. |
| `"real finding"` | Specify `--target`. At requirement level the target must be `brief`. |

For a real finding, use `brief`, an existing model key,
`premise:<carry subject>` or `choice:<part>/<choice>`. The premise or
choice must exist. A premise target revokes earlier carries at its pin.
A choice target revokes only the pick’s carry. A model target requires
repair and then a `brief` decision. If any surprise concerns a claim,
check that the model can support the [required fault](../../spec/decisions.md#expects)
for an affected claim. Omit `--target` for other verdicts.

Review the [consequences of a ruling](../how-to/rule-on-a-surprise.md)
before deciding.
