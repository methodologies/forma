# Read an investigation in Explorer

A reminder goes out at 09:00 and again at 09:13. Suppressing the
second request would stop a duplicate. It could also silence a
reminder the person snoozed. Start where the proposed filter would
run, at the notifier.

From the checkout root, open [Reminders](../../examples/reminders/README.md)
with the installed command or its [source equivalent](set-up.md#run-from-source).

```sh
forma-explorer serve --project examples/reminders
```

Open the URL it prints. Keep that launch URL private. It permits
reading the project on loopback. Explorer removes the credential from
the address. Stop the server with Ctrl+C. Opening a reading runs
neither the application nor Spock, the tool that checks the models.

## Begin with the decision

1. In **System**, open **Notifier** under **Reminders app**. Under
   **Related theories**, follow the finding that begins “The notifier
   cannot distinguish a retry”. It opens in the **Map** of `attempts`,
   the theory about the app. Read the **Reopen condition**. A new
   field that distinguishes the requests could change this conclusion.
2. Open **after-snooze · run same-requests**. The experiment checked a
   saved recording. Move the slider to step 2. **Recorded · line 2**
   gives reminder 7, minute 553 (09:13), a late flag of `true` and
   two calls. The script snoozed the reminder at 09:02, making the
   new occurrence due at 09:12. The request carries no due time.
3. Under **Unobserved fields at this step**, expand **One possible
   explanation**. Spock supplies `occurrence = 1`, a retry of the
   original occurrence. Even the snooze recording fits that explanation.
   The notifier never received that number.
4. Open **Changed model description · requests**. The wording now
   makes the source of that number explicit. **Reviewed interpretation**
   beside the citation gives the reason for accepting the recorded
   result with that reading. **No review pending** refers to that
   judgement. It gives the notifier no new information.

**Close** or Escape returns to the citation. Back takes you to the
part of the app you came from. To continue into the experiment, use
**Open experiment** in the evidence panel.

## Compare the histories

In the `attempts` theory, open **Experiments** and select **after-snooze**.
Choose **Compare run** and put **after-stop** on the other side. Both
recordings belong to the run `same-requests`. Compare step 1 on both
sides, then step 2. The times change between steps. At each step the
two histories agree, so a filter using only that request history must
make the same decision for both.

In **Experiments**, open **possibilities**, then **Compare run**.
Now the two sides are paths through a model. At step 2 the occurrence
numbers differ. These paths explain how two different events could
give the notifier the same inputs. To test a changed scheduler,
[compare fresh executions](observe.md#compare-fresh-executions).

To see what the app did after a stop, compare **driver** and
**one-call** in run `retry-after-stop`. In each history selector
choose **Driver episode 1 · seed 0**. Check for **Both histories have the
same requests, including reset.** Both experiments used one driver.
Here step 1 resets the session. The second
call appears at step 3. Both tests saw it. The `measured` target in
**driver** allows that call. The `just_once` target in **one-call**
predicts suppression, so the second call contradicts it.

Change only the **driver** side to **Driver episode 3 · seed 2**.
The displayed steps still agree. The request at step 1 differs
because reset includes the seed shown in the selector. Restore
episode 1 before comparing the predictions.

Open **one-call** for the detail. The original failing episode
includes the request `Queue::start_late` even though Spock left it
outside action coverage. The next two episodes are attempts to
shorten the failure and can pass. The Spock report still concerns
the original failure.

With **Link steps** on, both sides move together by position. Check
the actions before drawing a conclusion. The shorter side can end
first. Turn linking off to choose a different event on each side.

**Compare run** keeps the open answer. For a new selection without
a run name, Explorer and `forma compare` use the same rule. After
a revert an earlier run can match today's inputs again. Choose among
parallel answers by name. To repeat the comparison in the CLI, use
`--left-run` and `--right-run`.

## Follow a claim into the app

In **System**, open **Scheduler** under **Reminders app**. Open **A retry after a stop**.
Follow **States and transitions** from **Due** to **Requested**.
Recording the send leads to **Recorded**. Restarting before that mark
leads back to **Due**. These steps describe the author’s account.

Return to the behaviour. **One request per occurrence** is labelled
as a hypothesis. Open the finding under **Challenges this claim**.
Its drive test `one-call` cites the app. The model predicted that
the scheduler would suppress the retry. The app requested it again.

For the model’s interpretation return to the claim and expand
**In the model**. Follow the numbered line beside
`Queue::one_call_per_occurrence`. Line 51 in `queue.spock` selects
the invariant. Scroll up to the definition at lines 32–33. It checks
only the original due time of 540 minutes. One repeated request at
that time refutes a claim about every occurrence.

From **Scheduler**, follow **A second request after a snooze**.
Two findings use this behaviour. Choose **The notifier cannot
distinguish a retry from a snoozed reminder using the fields it receives.**
The run `same-requests` pairs the `after-stop` and `after-snooze`
recordings with the two model histories in `possibilities`. Return
to the behaviour and expand **Intent** for the promise about the
ten-minute interval. A request after a late start leaves the exact
timing at the phone open.

## Find the limits of a proposed fix

In **System**, open **Delivery worker** under **Receipt prototype**.
Follow **A durable receipt for each occurrence**. The theory `occurrences`
covers a proposed design and a separate program. Its worker retries
with the same key. A snooze gets another key.

In **Map**, follow **stable** and **worker**. They check two steps
of the design, from provider to promise and from worker to provider.
Compare the provider each step assumes. Open **end-to-end** for a
direct check of the worker model against the promise. Only **drive**
ran the prototype. **restart** checked a saved recording. None of
these results establishes that the app's scheduler uses this design.

In **Experiments**, choose **interrupted**. Step 3 leads back to
step 2. The worker can keep retrying without ever marking the queue.
Compare the scheduling assumption in **progress** before promising
completion. [Follow the refinement](refine.md) for the limits of each
model and the observations that reach the prototype.

Use **Models** to read a term beside its binding. A line reference
opens the current source at that term. **Source as run** on a saved
answer shows the file that Spock used.

## Follow a branch

**System** shows the parts and interactions the project declares.
**Theories** offers the team's ways of organising the work. A
project without a declared system opens on **Theories**. Choose a
theory’s short label in a directory with several theories to narrow
the list. Choose its title to open the **Map**. **Theory paths** leads
back to related parts and branches.

In **Theories**, choose **Components**, then **Scheduler**. Under
**Files**, choose **Models** and open `requests.spock`. Under
**Declared in Forma**, follow **requests**. The notifier receives
`reminderId`, `at` and `late`. The recorder expresses the attempt time in
minutes and counts calls. The model adds a possible occurrence number.
Follow **premise:observer** in **Vocabulary** for the assumption behind
this choice. The model uses the premise without binding it to a line of
source. Follow **queue** from `queue.spock` for the send and mark steps.

Return to **Theories**. Select **Domains**, then **Delivery** and
**Retries** on successive rows. Both `attempts` and `occurrences`
concern retries. Choose **Progress** alongside **Retries** and only
`occurrences` remains.

To compare the routes in the terminal, run these commands from
`examples/reminders`.

```sh
forma --project . view files --under Components/Scheduler --group Models
forma --project . view --under Domains/Delivery/Retries
forma --project . view --under Domains/Delivery/Progress
forma --project . view files --under Domains/Delivery/Progress --group Models
```

Open **Checks**, **Subjects** or **Files**. The path follows you.
Choose **Models** on the Files page. **Progress** has one theory
and five model files. Three belong to `occurrences` and two reach
it through findings in the app theory.

| File | Connection to the proposal |
| --- | --- |
| `promise.spock` | The promise the design must preserve |
| `receipt.spock` | The provider design |
| `worker.spock` | The model of the worker |
| `requests.spock` | `key-lifetime` cites the app's `same-requests` finding |
| `queue.spock` | `worker-restart` cites the app's `retry-window` finding |

Open either app file to follow its connections. Select **Reset**,
then **Theories**, to see the default classification.

The [view file](../../examples/reminders/forma/view.json) names these
routes. Run `forma --project . view --tree` inside `examples/reminders`
to see them in the CLI. See [Organise a project](../../base/navigation.md) to name
different routes in your own project.

## Enter from another direction

- **Checks** gathers the theories linked to one Intent Check. Read
  the limit beside each connection. **Intent** inside a theory shows
  the owning record, surrounding paragraph, conditions and test ties.
  On **once-after-ten-minutes**, read what happens if the app is
  closed at the deadline. Follow the test path to see which theories
  use it. If the wording has changed, open **Check at the time of
  linking** to compare the earlier account.
- **Subjects** compares local meanings. Try `entity:occurrence`.
  The notifier model can only infer the number the provider stores.
- **Files** starts with the code. Select **Watched files** and
  open `src/scheduler/scheduler.js`. Expand **Declared in Forma**.
  Follow **premise:observer** to the meaning that depends on the
  request format. Return to the scheduler file.
  Four experiments watch the scheduler directly. Two premises in
  `vocabulary.json` watch it too. A change here means rerunning
  **driver** and **one-call**, which actually call this code. It
  also means reconsidering five readings of models or recordings.
  Four distinct findings depend on that work. Two belong to the
  proposal and cite findings about the app. Follow a citation
  from **key-lifetime** to **same-requests** to read the reason.
  Rerunning a trace alone would read the old observations again.
  The recorder shown on the experiment lets you [compare fresh
  executions](observe.md#compare-fresh-executions) in the CLI.
  Compare a direct tie such as `tests/reminders/snooze.test.js`.
  Back restores the filter and your place.
- **Search** in the header reaches the whole project. Try
  `prototype/delivery.mjs`. Open the file directly or follow one
  of the related experiments. Escape closes the dialog.
- The top **Review** covers the project. A theory's **Review**
  isolates the work in that theory. On a long list select a branch,
  a theory or a kind of work. Check for unreadable theories before concluding
  that nothing else depends on a term.
- Below the work, **Gaps in the argument** groups the connections
  that need judgement. Even with **No outstanding review**, follow
  `occurrences · worker` to see where two refinements meet.
  Compare the middle models before relying on both results together.

## Prepare a proposal

In **System**, open **Notifier** and follow the finding about a retry
and a snooze. In **Map**, under **same-requests**,
expand **Prepare an Intent proposal**. Choose an Intent layer. Read
the draft down to the conditions for reopening the finding. Choose
**Select draft**, then copy the selected Markdown into a discussion.
Changing the layer alters the heading and the example command. The
owner still has to decide what to require.

The preview uses the evidence in this reading. Run the printed
command from the project's root. Its `--project .` keeps the same
boundary even inside a larger checkout. It reads the current files.
If the two drafts disagree, check the run names and any warning about
changed evidence. See
[the proposal guide](intent.md#start-from-a-finding) to supply different
wording. Preparing a draft makes no edit to Intent.

## Return to a live reading

Copy the address while inspecting a step. It includes the run,
history (`path`) and position (`step`), and both sides of a comparison.

To share the step, copy only the part beginning with `#` after the
page opens. Keep the printed launch URL private. Your colleague opens
their own copy of the project using their launch URL. Once the page
loads, they replace the fragment in that same tab with yours. An
offline copy with the same evidence can also open the step.

If the browser blocks session storage, the live page works until you
reload it. If you see **Open the launch URL**, reopen your own launch
URL and restore the saved fragment in that tab.

In an address, `view` names the Explorer section. For example,
`#view=system&part=notifier` opens **Notifier**. `view=project` opens
**Theories**, and `under` names a branch. `view=findings` opens the
findings within **Map**.
A saved result can still open after its inputs change. A missing
run is reported as unavailable.

Live project lists refresh as files change. An open component,
actor, external system, interaction, theory, Check, subject or file
stays on its earlier reading. When ready, choose
**Load new reading**. Loading it or reloading the tab returns to
the saved run, history and step if that address still resolves.
A detail request belongs to one generation. If the reader no longer
holds that generation, choose **Load new reading** or **Refresh**.
Check the selection again.

A model file can change names while the theory keeps its address.
**Source as run** shows the file saved with the answer.
**Current model** follows the model ID in today's experiment. Check
that its declaration points to the renamed file. If the whole theory
moved, locate its new address with `forma areas` and choose
the saved run there. Check the [dependencies of the moved
theory](move-a-theory.md).

Back restores the earlier branch, group and page. If the branch
disappeared, its name stays in the address. **Reset** clears the
selection. If a theory filter and a branch survive but the theory
has left that branch, Explorer names both. Follow the link to show
the theory across the project. An unavailable selection has no count
or review verdict. A direct link to a file, subject or Check can still
work if only its branch disappeared.

## Send a self-contained reading

From the checkout root, choose a new or empty folder outside the
Reminders project.

```sh
forma-explorer export --project examples/reminders dist/reminders
```

Export reads the project files afresh. A live tab can still show an
earlier reading. Set `FORMA_INDEX=off` before either Explorer command
for [read-only navigation](../../base/navigation.md#read-only-navigation).
The export still writes its page.

Open `dist/reminders/index.html` without a network connection. The page
embeds source, answers, historical observations, findings and linked
Check text. Review all of them before distributing the file. An offline
reading cannot refresh. If the page would contain the absolute
project path, export stops before writing it. Inspect the material
behind the path before preparing another copy. Keep sealed evidence
unchanged.

Without the viewer, run `forma --project examples/reminders map`.
Use `forma --project examples/reminders runs attempts` to see why
each record stays. Use `read attempts --run same-requests --json`
for the two recordings or `read attempts --run retry-after-stop --json`
for the drive tests. Keep the same `--project` option on each command.
