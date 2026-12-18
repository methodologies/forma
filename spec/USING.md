# Using a theory during a change

A scheduler now sends one more field with a reminder. An earlier
decision ruled out a filter that would drop a retry but keep a snooze.
Before changing the filter, find out whether the new field lets the
notifier tell those two requests apart.

## Locate the risk

Start at the project root. For a review that must leave the disk
untouched, set `FORMA_INDEX=off` before using Forma’s navigation
commands. A separate `forma intent` command can still update Intent’s
own index.

| What you have | Where to start |
| --- | --- |
| A file you plan to change | `forma impact FILE` shows the experiments, findings and links that depend on it. |
| A finding someone cited | `forma read THEORY --finding ID` gives the conclusion and the reason to reopen it. |
| A component | Use `forma system` to find its ID. Read `forma component ID` and choose a behaviour. |
| A claim | `forma claim COMPONENT/ID` shows the assertion and the findings that support or challenge it. Use `--details` for the experiments and limits. |
| An exchange | `forma system ID` leads to its models and observations. |
| A commitment in Intent | `forma handoff CHECK` gathers the evidence linked to that Check. Use `--intent-root PATH` to select a collection. |

Replace the capitals with your own paths or IDs. If you know only
the product area, browse `forma view --tree` and choose a branch with
`forma view files --under PATH`. The same selection works for `checks`,
`subjects` and `review`. See `forma guide navigation` for project roots.

For the whole change, omit branch and area selections. Give `impact`
several paths to see their combined effects. It resolves files from
your directory, or from `--project DIR` if supplied. In Git, `forma impact`
reads the changes since HEAD. Use `--base REV` for an earlier commit.

A Check can depend on an experiment that watches a source file.
In `impact --json`, read `affected[].checks` across the experiments.
The separate `links` list covers direct references through Intent
records and named tests. An empty `links` list can still leave several
Checks to revisit.

A file can appear in `impact` before you edit it, while `forma review`
still shows no outstanding work. `impact` follows declared dependencies.
`review` checks the record against the files it can read today.
Before trusting an empty list, inspect `issues`, `unresolved` and `unused`
in the impact JSON. Check the callers too. A new sender can bypass every
file the team chose to watch.

## Reconstruct the argument

Open the finding with `forma read THEORY --finding ID`.
Under **Cited results**, follow the printed command for the experiment
that bears on the change. It names the run the author used.

```sh
forma read THEORY EXPERIMENT --run NAME
```

Identify what the software showed, what Spock supplied to explain it
and what the team assumed. For example, a model can number the scheduled
reminders even when the request contains no such number. A match means
the model can explain the recording. The notifier still has to decide
from the fields it receives.

Use `forma read THEORY --model ID` for the model’s role and tests.
Use `forma map THEORY` to follow the wider argument. Where two theories
use the same word, compare their definitions with `forma subject TYPE:ID`.

## Choose the next observation

Recorders and drivers execute project code. Inspect them and their
effects first. Use `--allow-exec` only with permission and isolated
test data. Without that permission, report the observation you need.
Running a trace experiment again just checks its saved file.

- **The sender changed.** Inspect the raw messages and the recorder.
  If both trace experiments declare recorders, compare the fresh pair
  with `forma observe THEORY EXPERIMENT OTHER --allow-exec`. Both
  recordings can differ from their saved files and still agree with
  each other. See `forma guide observe`.
- **The receiver changed.** For a saved drive test, `forma replay THEORY EXPERIMENT --run NAME --allow-exec`
  sends the earlier requests to the current driver. For new sequences
  use `forma trial THEORY EXPERIMENT --allow-exec`. Both commands
  leave the saved results alone.
- **The model changed.** Read the first source difference and the
  property that ran. Check each refinement at its own target and
  mapping. A change to the description alone can still change which
  conclusions apply.
- **The commitment changed.** Compare the saved and current Check,
  including its conditions and test ties. Decide which experiments
  still address it. Applying the Check and accepting a proposal in
  Intent remain separate decisions.

## Report or maintain

For a review, give the finding, theory, experiment, run and decisive
step. Explain which premise changed and what would settle any remaining
doubt. `forma review --strict` signals outstanding work or a missing
theory collection. A clean review covers declared dependencies only.

With authority to maintain the theory, try the variation before saving
it. Update the declarations and collect any new observations. Keep the
results that explain the decision in a named run, for example
`forma run THEORY EXPERIMENT --name due-time-on-retry` for a trace.
A drive test also requires `--allow-exec`. Review the finding and
each Check link separately. Run `forma review` again.

If a discarded design explains the decision, keep its run with
`forma keep THEORY NAME --because TEXT` while the file exists.
`forma runs THEORY` explains what remains. `forma prune THEORY`
previews superseded files. Only apply a reviewed plan with permission
to remove the files and after checking that Git holds the history
you need. A changed selection needs a fresh preview.

Use `forma guide change` for a worked change, `forma guide` to write
a theory and `forma help COMMAND` for a particular operation.
