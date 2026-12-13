# Settings and allowances

Set the [design allowance](../../spec/decisions.md#intake) and display
settings with `forma decide intake`. Use `forma decide allow` to add
resources or change settings. In `forma missing --json`, check
`here.answers` and `here.runs` for `allowed`, `spent` and `left`, and
`here.engines` for the limits per run. Native examinations have their own
[limits](native-questions.md#inputs-and-limits).

## Situations

At intake, choose one value for `--situation`. Quote it as one argument.

- `document a known system`
- `showcase a fixed bug`
- `localize a live bug`
- `understand an unfamiliar system`
- `change against a new requirement`
- `design new`

Give the exclusions and reasons in `--words`. The situation forms part of
the [recorded showing](../../spec/decisions.md#recording) and therefore
the intake’s pin. It selects no work and changes no rule for standing.

## The allowance

Each value is a non-negative whole number in decimal digits. Omitted
values add zero. Before intake the allowance is zero. Forma adds each
`allow` to the intake in force, including the limits for a single run.

| Option | Row | What it limits |
| --- | --- | --- |
| `--answers N` | Answers | Agent submissions in this copy |
| `--runs N` | Runs | Chargeable design runs in this copy |
| `--tlc-seconds N`, `--tlc-megabytes N` | TLC seconds, TLC megabytes | Time and Java heap per TLC run |
| `--alloy-seconds N`, `--alloy-megabytes N` | Alloy seconds, Alloy megabytes | Time and Java heap per Alloy run |
| `--lifecycle-seconds N` | Lifecycle seconds | Time per lifecycle run. The engine shares Forma’s memory. |

Every engine needs a positive time limit. TLC and Alloy also need a
positive heap limit. If TLC already has 300 seconds per run, this command
raises the limit to 600. Run it at a terminal in the project.

```bash
forma decide allow --tlc-seconds 300 --by "Your Name"
```

Any allowance or settings option [suppresses prompts](decisions.md#tokens-and-prompts),
as does `--situation` or `--words` at intake. Supply `--by NAME` with
these options. An agent acting as developer always supplies
`--provider NAME --model NAME --session ID`. Everyone must supply all
three if either standard input or standard output is not a terminal.

### What counts

Forma tracks [spending](../../spec/door.md#spent) in `work/spent.json`
in each project copy. A fresh clone starts with nothing spent.

- [`forma answer`](../../spec/door.md#forma-answer) spends one answer
  after the initial argument, directory, clock and allowance checks.
  A missing directory costs nothing. A later refusal, including one for
  a directory inside the project, costs one answer.
- [`forma run`](../../spec/evidence.md#forma-run) counts each chargeable
  start, including reductions, weaker forms and retries, even if the run
  writes no evidence. A run due only to a [version or build change](toolchain.md#versions-in-the-evidence)
  spends nothing. Explain replay by `forma give` also spends nothing.

### Unanswered questions

For an [ordinary question still asked](../../spec/evidence.md#runs-due)
with current `unanswered` evidence and no open surprise, raise the engine’s
time limit or, for TLC or Alloy, its heap limit above the recorded value.
`unanswered:` becomes `run:` with `why` set to `larger-limits`. Adding
`--runs` alone leaves the item unchanged.

A [concurrent timeout](../../spec/evidence.md#limits) writes no evidence.
Forma retries once in a separate batch if the question is still due and
can run. A recorded reduction or weaker form is complete even when
`unanswered`.

## The settings

Each setting takes its value from the latest intake or allowance that
specifies it. It affects only how `forma missing` and the account display
work at each [developer checkpoint](../../spec/account.md#waits).

| Option | Effect |
| --- | --- |
| `--cadence span` (default) | Show project items first, then group by part, span or model in name order. |
| `--cadence question` | Show items individually in [command order](../../spec/account.md#commands). |
| `--cadence session` | Use the latest receipt line with a session among the files the subject depends on. Order groups by session, with `none` last. |
| `--inbox-cap N` | Show the first `N` items in full **per checkpoint** and the rest by name and count. Use a non-negative whole number. The default is `7`. |

With `--inbox-cap 0`, the text shows only names and counts at each
checkpoint. All items still wait. [`forma missing --json`](../../spec/presentation.md#missing-output)
gives every item in full.
