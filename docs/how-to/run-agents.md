# Work with a coding agent

Give an agent one decision to inform and enough material to challenge
the argument. Specify what the agent may read, prepare, save or run.
For a design argument, choose an item from `forma missing`. For a named
examination, choose a revision and the questions that matter to you.

## Prepare a session

Start in the project directory with [Forma installed](set-up.md).
Choose a fresh session name. These commands create the agent’s working
folder outside the project and give it a wrapper called `./forma`.
Use a different parent folder if your project contains `~/agents`.

```bash
project="$(pwd -P)"
session=w01
work="$HOME/agents/$session"
mkdir -p "$HOME/agents"
mkdir "$work" &&
  ln -s "$(command -v forma)" "$work/installed-forma" &&
  printf '%s\n' "$project" > "$work/project-root" &&
  cat > "$work/forma" <<'EOF'
#!/bin/sh
set -eu
exec ./installed-forma --project "$(cat project-root)" "$@"
EOF
chmod +x "$work/forma"
```

Run the wrapper from the agent’s working folder. It selects the project.
Enforce [write permissions](../../spec/door.md#door) separately before
you give the agent access. Permit the assigned Forma operations and
writes to the working folder. Block direct writes to the project and
to Forma itself. Keep private material out of reach. A model can execute
code. Run only trusted inputs.

For an installation from npm, locate the contracts and guides as follows.

```bash
source_root="$(npm root --global)/@methodologies/forma"
```

For a checkout use its absolute path instead, such as `source_root="$HOME/forma"`.
Read [the instructions for an agent session](../../base/session.md).
Copy the text between its two horizontal rules. Fill all five placeholders.

| Placeholder | Value |
| --- | --- |
| `PROVIDER`, `MODEL` | The agent’s provider and model names |
| `SESSION` | A unique session name such as `w01` |
| `TOOLCHAIN` | `none` for a reading, otherwise the tools and absolute paths available |
| `SCOPE` | The work, inputs, permitted writes and executions, and stopping point |

A reading needs no engine. Supply the [toolchain](../reference/toolchain.md)
before an agent submits a design answer containing TLA+ or Alloy. Parser
failures can cost an answer. If you use a custom `FORMA_TOOLCHAIN`, set it
in the agent’s environment as well. For other operations supply only the
required executable paths.

## Assign a native question

For an examination, copy the contract and Base into the session folder.

```bash
mkdir "$work/spec"
cp "$source_root/spec/checks.md" "$work/spec/"
cp -R "$source_root/base" "$work/base"
```

After [the payment walkthrough](start-a-project.md), you could give this
scope to an agent.

> Read revisions 2 and 3 of `lost-reply`. Follow the provider’s decision
> at minute 15. Explain why the result changes and whether it covers a
> retry sent before the deadline but delivered later. Inspect the current
> revision for any related limit. Work from saved evidence only. Stop
> after reporting the conclusion, assumptions and cases still open.

The agent can do this work from the session folder with these commands.

```bash
./forma read lost-reply --revision 2 --json
./forma read lost-reply --revision 3 --json
./forma handoff lost-reply --json
```

Check the explanation against the record. The first model permits a
second charge at the boundary. The changed retention time covers all
arrival times in the second model. A later arrival still falls outside
that search. If the agent treats the current wording as the wording of
the original run, have it check `fromRevision`.

For a modelling assignment, add permissions explicitly. The agent can
prepare a revision privately with `./forma unpack lost-reply inputs`.
Review everything in the authoring folder before permitting a save. Use
`./forma save inputs --replace N` with the revision the agent inspected.
Check the stored inputs before authorising `./forma examine lost-reply retry`.
Omitting `retry` would run every current question in the examination.

### Include Intent when relevant

After [linking the payment Check](review-a-check.md), give the agent
its full ID and name the additional records in scope.

```bash
./forma intent read behavior:payments
./forma handoff behavior:payments:charge-once --json
```

Ask which part of the Check each examination covers, which assumptions
the Blueprint supports and which implementation tests are still needed.
A newer version of a Check can require review of one link while a model
result remains current. Verify the whole dependency list before permitting
a link renewal. Leave the [Intent report](review-a-check.md#hand-on-the-result)
to the person applying the Check.

## Assign a design item

Begin in the project with the [brief and intake](build-a-design-argument.md).
Use `forma missing --json`. Find an agent item with no outstanding
prerequisites. Use the exact item and subject in the reading. See the
[items reference](../reference/items.md).

[Prepare a fresh session](#prepare-a-session). This time the agent
receives its guidance with the packet. Choose a scope like one of these,
replacing placeholders with the actual items.

| Assignment | Scope |
| --- | --- |
| First restatement | Cover the brief in one Restate answer. Propose the parts. Report unresolved choices and omissions. |
| First model | Supply the `cover:` item with one TLC or Alloy model covering every part. Stop when the model is accepted. |
| Slots | Supply the listed ready `slot:` items, with a separate answer for each. Stop when none of those items is ready. |
| Explanation | Explain one named surprise. You may replay the model to obtain the packet. Read `differ` and any `cannot` in the JSON response before interpreting it. Submit only the assigned Explain answer. |
| Repair | Supply `repair:<ruling>/<model>` in a Repair answer. Follow the ruling and check the freeze before submission. |

A session with these instructions works outside the project. If you want
help drafting the brief, ask for the draft in the session folder. Read it
and put the approved text in `design/brief/` yourself.

### Request and answer an item

In the [orders brief](build-a-design-argument.md#write-the-brief) the
first uncovered passage has the following address. From the new session
folder the agent requests a packet.

```bash
item='passage:design/brief/orders.md#payments'
./forma give "$item" "$PWD/packet" --json
```

`give` requires a new or empty folder. The packet contains `item.json`,
available inputs under their project paths, the relevant contracts under
`forma/` and guidance under `base/`. A single Restate answer can cover
several passages.

Review the [Restate inputs](../../spec/door.md#project-inputs) before
sharing a packet. The packet copies regular files in the brief, including
material the brief reader ignores. If the reader follows a link to an
external document, the packet can omit that document. Supply required
text as regular Markdown files. Check refusal reasons for private details.

The agent prepares a separate `answer` folder using the
[paths for its kind](../../spec/door.md#answer-holds). Use the provider,
model and unique session name from the assignment in place of `PROVIDER`,
`MODEL` and `SESSION`.

```bash
./forma answer "$item" "$PWD/answer" \
  --provider "PROVIDER" --model "MODEL" --session "SESSION"
```

For an Explain item, `give` can replay a trusted model when a local run's
name or basis is missing, unreadable or different. Missing output alone
does not trigger replay. Authorise replay before the request. Check the
command's `--json` output for changed inputs in `differ` and any problem
reported in `cannot`. An unavailable run can leave the packet incomplete.
Replay spends no allowance and records no new evidence. See [ruling on a surprise](rule-on-a-surprise.md).

### Handle refusals

A refusal changes no tracked design record. The agent should address every
reason before resubmitting. Forma checks the submission conditions first,
then the answer’s contents. Correcting an earlier error can reveal another
one. A repaired environment can make unchanged files valid.

The [answer rules](../../spec/door.md#forma-answer) distinguish failures
before counting from a counted refusal. An existing folder in the wrong
location or with invalid contents can cost an answer. For a counted
refusal the JSON gives `accepted: false` and `reasons`. An early refusal
gives `refused`.

Forma keeps reasons locally only for an item then missing with an
agent supplier. Look in `forma missing` or the next packet's `refused`
field. An extra witness or fault submitted without a listed item can
cost an answer while leaving no refusal history for that item.

### Run and review

Review the whole project before authorising execution. `forma run`
has no question selector. It can start newly eligible work as earlier
runs finish, including reductions and eligible retries. A chargeable
run spends allowance when it starts, even if it writes no evidence.
From the project directory, run the following commands.

```bash
forma run
forma missing
forma account
```

Inspect skipped work as well as completed results. The
[question table](../../spec/evidence.md#questions) gives the prerequisites.
Only eligible rows produce enabled questions. A phases question requires
a Phases row. Forma derives a lifecycle model from confirmed lifecycle
pages. That model needs no Model answer.

When more allowance is justified, use `forma decide allow`. A refusal or
an incomplete model can also require correction before more runs would
help. An agent may run design questions only with permission to use the
allowance.

## Keep the design work independent

- Give each agent its own session identity. Keep the developer’s decisions
  separate from answers. A session that has written a model cannot explain
  its surprises. For lifecycle models check the authors of the confirmed
  lifecycle pages.
- Give a model and its repair to one writer at a time. Split independent
  items by path and part. The writer lock serialises submissions and
  leaves responsibility for agreeing the design with you.
- Begin with one TLC or Alloy model covering all parts. A smaller successor
  needs the circumstances in [the splitting rule](../../spec/models.md#one-model-first).
- Check the account and box after each round. Use [Running sessions](../../base/running.md)
  to plan explanations, rulings, repairs and any further work.
