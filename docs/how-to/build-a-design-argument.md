# Build a design argument

Use a design argument when you want a claim to depend on a reviewed
description of the design, controls on the model and decisions about its
assumptions. You can start directly from a brief in an existing folder.
An examination and an Intent project are both optional.

## Write the brief

Give each design concern a heading. Describe the effects people rely on,
what other participants can observe and what survives interruption. Identify
decisions that are still open. An agent needs to know where a guarantee
ends before it can model a failure.

In an empty project folder, write a Markdown file under `design/brief/`.

```bash
mkdir -p design/brief
cat > design/brief/orders.md <<'EOF'
# Payments

The client sends the order number to the provider. The provider
charges the customer before it sends the reply. If the reply is
lost, the client retries with the same order number. The client
must refuse a second retry for that order.

The customer must pay exactly once for a successful order.
We have yet to establish whether the provider remembers the
first charge across requests.
EOF
```

Forma reads Markdown files under `design/brief/`. Transcribe relevant
material from images and other formats. Each heading outside a list or
quotation starts a [passage](../../spec/design.md#passages). Text before
the first heading forms the opening passage. An agent must cite or account
for every passage, including a title immediately followed by a subheading.

Place a document from another author in `design/brief/sources/`. Supply
its provenance in YAML front matter.

```markdown
---
title: "Payments API reference"
author: "Example Payments Ltd"
date: "2026-03"
origin: "https://example.com/docs/api, saved by the developer"
---
```

Quote each value as a string. The date can be `YYYY-MM-DD`, `YYYY-MM`,
`YYYY` or `unknown`. A source missing required provenance cannot be cited.
If you leave it in the brief, account for its passages as omissions.

## Set the allowance

The intake records the scope of the work and the resources you authorise.
Run this command at a terminal with your own name and limits.

```bash
forma decide intake --situation "design new" \
  --answers 300 --runs 1500 \
  --tlc-seconds 300 --tlc-megabytes 2048 \
  --alloy-seconds 300 --alloy-megabytes 2048 --lifecycle-seconds 60 \
  --words "The brief covers lost replies. It leaves fees and exchange rates to a separate design." \
  --by "Your Name"
```

Each allowance row you omit defaults to zero. A missing time or memory
limit can leave work visible that the engine cannot start. Inspect the
skipped reasons after `forma run`. Use `forma decide allow` if you decide
to grant more resources.

The [situation](../reference/settings.md) records the context you
considered at intake. The settings govern how Forma presents the
work. Put constraints the agent must follow in the brief. The agent's
packet omits the intake words.

At a terminal use `forma decide intake` to answer prompts. Supplying
the situation, words, an allowance or a setting selects non-interactive
intake. Include every required value in that command. A name, a session
declaration or `--json` alone still allows prompting at a terminal.

If either input or output is outside a terminal, include your name,
`--provider`, `--model` and `--session`. An agent acting as developer
must declare its session on every decision.

## Assign the work

```bash
forma missing
forma missing --json
```

Look for a `passage:` item for each uncovered passage. Use the actual
addresses in the reading. In this brief the first passage is
`design/brief/orders.md#payments`. In a brief with repeated headings or
punctuation the [slug rules](../../spec/design.md#passages) determine the
address.

[Assign those items](run-agents.md#assign-a-design-item) to an agent to
restate the design. [Confirm the restatement](confirm-the-restatement.md)
against your brief. Install the [toolchain](set-up.md#the-toolchain) before
anyone submits TLA+ or Alloy text. A missing parser can cost an answer.

Keep a copy or commit the project before you change the brief. Forma leaves
version control to you. Use `forma diff` to compare the design account with
a commit or another folder.

## Relate other evidence

An examination can [cite a design page](../reference/native-questions.md).
Read its handoff beside the [account and box](read-the-account-and-the-box.md).
A result from `forma examine` can identify a missing case or a questionable
assumption. Only the questions generated for `forma run` contribute evidence
to design standing. If you also use Intent, [review the relevant
Checks](review-a-check.md) separately.
