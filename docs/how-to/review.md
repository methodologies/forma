# Review a change

Use this guide when you are about to edit software that somebody has
reasoned about, or when `forma review` lists work after an edit. You find
what the change puts in doubt and settle it, one judgement at a time.

[Before the edit](#before-the-edit) · [After the edit](#after-the-edit) ·
[Settle each item](#settle-each-item) ·
[Several at once](#settle-one-change-in-several-experiments) ·
[In CI](#check-in-continuous-integration)

## Before the edit

1. Name every file you plan to change.

   ```sh
   forma impact FILE FILE
   ```

2. Open the findings it lists and read what would reopen each.
3. Open the component entries it lists. Compare your change with the event
   under **Fails when** of each assumption.
4. Read `issues`, `unresolved` and `unused` in `--json` before you trust an
   empty answer. Then look in the code for callers and senders that nobody
   declared.
5. If the project uses Intent, read what it says about the file. A record
   there can give the reason for the line you change.

   ```sh
   forma intent fetch FILE
   ```

Leave out `--area`. A theory in another `forma/` folder can import the model
or cite the finding.

## After the edit

```sh
forma impact
forma review
```

`impact` without paths covers the changes since HEAD in a Git worktree. It
shows what could be affected. `review` shows what no longer matches the
record.

## Settle each item

Work from the top. Findings and links come last, because they depend on
the experiments.

| State | What to do |
| --- | --- |
| `open` | The theory has no experiment, or one lies in the wrong folder. Add the first, or move the one that is named. |
| `unanswered` | Read the scope, then run it. |
| `blocked` | Repair the file, name or binding the message gives. |
| `stale` | Read what changed. Run the experiment again, or restore the input. |
| `review` | Decide whether the recorded answer still applies. |
| `unexpected` | Read the history. Decide whether the design, the model or the program is wrong. |
| `reopen` | Read the finding with the new evidence beside it. |

**To see what changed**, read the lines under each reason. A changed
sentence stands there as it was run and as it is now. For a changed model,
read the experiment. It shows the first line that differs from the source
that ran.

**A line that begins with Settled** names changes that somebody has already
judged. Only the reasons above it are new. Your confirmation covers both,
so read that earlier review before you add yours.

**To keep an answer whose meaning changed**, confirm it. Say why the old
evidence still applies.

```sh
forma confirm THEORY experiment ID --because "TEXT"
```

**To keep a conclusion**, confirm the finding after its experiments. This
works only while the cited outcomes are unchanged.

```sh
forma confirm THEORY finding ID --because "TEXT"
```

**To revise a conclusion**, replace it. Give every part again.

```sh
forma find THEORY ID --replace --on ID,ID \
  --conclusion "TEXT" --because "TEXT" --reopen "TEXT"
```

**To withdraw a conclusion** that nobody needs any more, delete its file in
`findings/` and commit. Git keeps the words. A finding that cited it
reopens.

**An expected failure can move.** The software changes, one defect gives way
to another, and the outcome is still the one the experiment expects. A trial
and the reading then say **The failure moved**. Read both histories. If the
statement has become true of the software, change the expectation. If the new
failure is another matter, give it an experiment of its own.

**For a recording or a test**, a rerun of the saved file proves nothing
about changed software. [Collect fresh observations](observe.md) or
[repeat the test](test-a-program.md).

**For a Check link**, follow [the Intent guide](intent.md#renew-a-link-after-a-change).
Intent can also describe the code itself. `forma intent drift` lists the
descriptions whose files have changed.

Never change an expectation to make an item go away. Forma keeps the answer
that surprised its author, and the next reader will see both.

## Settle one change in several experiments

One edited sentence can put several experiments into review. `forma review`
shows them together under **Shared change**.

1. Read each experiment. Ask whether the same reason really covers all of
   them.
2. Name the ones it covers.

   ```sh
   forma confirm THEORY experiment ID ID --because "TEXT"
   ```

3. Review the findings and links by themselves.

Forma refuses the group when the experiments do not share exactly the same
change, and then writes nothing.

## Check in continuous integration

```sh
forma review --strict
```

This exits with 1 on outstanding work and when it finds no theory. It runs
no model. To repeat the evidence as well, run
`forma trial THEORY --strict`. It exits with 1 when an answer is unexpected,
differs from a saved run or cannot be compared with one, and when an
expected failure has moved.

Gaps never fail either command. Read them with `forma gaps`.

## Next

| To | Go to |
| --- | --- |
| Keep a result or remove one nobody uses | [Keep evidence](keep-evidence.md) |
| Repair something Forma refuses to read | [Recover](recover.md) |
| Move a theory with its code | [Move a theory](move-a-theory.md) |

## Example of an edit to the scheduler

Somebody wants to add a field to the requests in Reminders. Work in
`examples/reminders`.

```sh
forma --project . impact src/scheduler/scheduler.js
```

The scheduler reaches seven experiments and four findings. Two experiments
drive the app and would have to run again. The other five read models or
recordings and would need another look. Two Check links depend on those
experiments.

```sh
forma --project . read attempts --finding same-requests
```

This finding ruled out a filter, because two requests looked the same. It
reopens when the request gains something that tells them apart. The edit
does exactly that, or seems to. The recordings behind the finding do not
contain the field, so [a fresh pair](observe.md#example-of-a-new-field-in-reminders)
has to decide.

```sh
forma --project . review
```

Nothing is outstanding, because nothing has been edited yet.
