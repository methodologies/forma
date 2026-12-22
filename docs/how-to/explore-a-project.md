# Explore a project

Use the Explorer to follow an argument in a browser. Reading runs no model
and no program. If you have never opened it, [a first
reading](../tutorials/first-reading.md) walks through one decision.

[Open](#open-it) · [Find a way in](#find-a-way-in) ·
[Follow evidence](#follow-a-conclusion-to-its-evidence) ·
[Check a property](#check-what-a-property-really-says) ·
[Compare](#compare-two-histories) · [Narrow a list](#narrow-a-list) ·
[Share](#share-what-you-see) · [After a change](#after-the-project-changes)

## Open it

```sh
forma-explorer serve --project DIR
```

Open the printed address and keep it private. It lets its holder read the
project on this machine. The Explorer removes the credential from the
address bar. Press Ctrl+C to stop the server.

To leave the project folder completely untouched, set `FORMA_INDEX=off`
before the command.

## Find a way in

| You have | Open |
| --- | --- |
| A part of the software | **System**, then the component. A project has this page once it [declares who takes part](../../spec/system.md). |
| A Check that a theory is linked to | **Checks**, then the Check. `forma checks --all` lists the others too. |
| A file you are about to change | **Files**, then the file |
| A word from a theory | **Subjects**, then the term |
| A word from a component | **Vocabulary**, on each of its entries |
| A topic or a team's own grouping | **Theories**, then a branch |
| Anything else | **Search**, which covers the whole project |

A component that somebody has described opens on what it does. Its page
shows one section at a time, and a row of links leads to the others.
**Properties** says what must be true of it, **Assumptions** what it takes
for granted, and **Related theories** lists the theories about it.

## Follow a conclusion to its evidence

1. Open the finding. Read its reasoning and the **Reopen condition**.
2. Under **Evidence**, open the answer that bears on your question. It
   opens below the finding.
3. Step through its history. Under a recording, **Unobserved fields** names
   what only the model supplied.
4. Choose **Open experiment** for everything about it, or **Close** to
   return to the passage you left.

A label beside each answer says whether its author expected it. A
counterexample can be exactly what the experiment was for.

## Check what a property really says

1. Open the property and read the statement.
2. Read the text under **As checked**. It is what the tool was given.
3. Look at **Broken by**. If nothing has broken the property, ask whether
   anything could.
4. Read **Assumes**, and when each assumption fails.

On an experiment page, the same facts stand under the result, with any line
that says where the search stopped. **Not decided** marks a property that
the result leaves open. A model page lists what is **built into the model**
and holds for every experiment on it.

## Compare two histories

1. Open an experiment and choose **Compare run**.
2. Choose the other experiment, its run and its history.
3. Read the first difference. Leave **Link steps** on to move both sides
   together, or turn it off to line up two events by hand.

For two drive tests, check first that both histories have the same
requests. The page says so. Different requests explain different replies.

When several runs answer the same experiment, choose one by name. To repeat
a comparison in a terminal, use `forma compare` with `--left-run` and
`--right-run`.

## Narrow a list

Theories, Checks, Subjects, Files and Review share one selection. Choose a
branch, and it stays while you move between them. The short label of a
theory narrows the list to it, and its title opens the **Map**.

**Reset** clears the selection. If something you selected is gone, its name
stays with a way back. A list never grows wider by itself.

## Share what you see

**A step.** Once the page has opened, the part of the address after `#`
holds the run, the history and the step, and no secret. Copy it from the
address bar. A colleague opens their own copy of the project and replaces
that part in the same tab. For another tab of your own, open the launch
address there first. Never send the launch address itself.

**A page.** Write one file that opens without a server. Choose a new or
empty folder outside the project.

```sh
forma-explorer export --project DIR OUT
```

The page contains the models, histories, observations and linked text. Read
it before you send it. It cannot refresh, and it says when it was made. If
a page would contain the absolute path of the project, the export stops.
Find that path in the material and prepare another copy.

**A proposal.** On a finding, open **Prepare an Intent proposal**, choose
the layer and copy the draft. It changes nothing in Intent. The [Intent
guide](intent.md#propose-a-change) covers the wording.

## After the project changes

Lists follow the files. An open page waits, so that it cannot change under
you. Choose **Load new reading** when you are ready. The run, history and
step come back if they still exist.

| You see | It means |
| --- | --- |
| **Load new reading** | The files have changed, or the server no longer holds the version this page came from. |
| **Refresh** | A request failed. Check that the server is still running. |
| **Open the launch URL** | The tab has no valid credential. It is a new tab, the server was started again, or the browser keeps nothing for the tab. Open the address the running server printed, then restore the part after `#`. |
| A selection that is unavailable or outside its branch | The branch, the theory or the run is gone, or the theory belongs to another branch now. A way back is offered. |
| **Unavailable**, or **Some records could not be read** | Something that the page refers to is missing or damaged. **Review** names it and says how to repair it. |
| **Not searched** | A folder could not be opened. Whatever seems to be missing may lie there. |

## Example of two predictions about one program

In [Reminders](../../examples/reminders/README.md), the experiments `driver`
and `one-call` drive the same scheduler. Open **one-call** in the theory
`attempts` and compare it with **driver**. **Driver episode 1 · seed 0 ·
original failure** opens beside **Driver episode 1 · seed 0**.

The page says that both histories have the same requests, reset included.
The replies agree at every step. The second call appears at step 3 on both
sides. Yet one experiment matches and the other diverges, because the
models predict different things. `driver` allows the second call.
`one-call` predicted that the scheduler would suppress it.

Now choose **Driver episode 3 · seed 2** for `driver`. The steps still
agree, and the requests no longer do, because a reset carries its seed.
Equal steps after different requests settle nothing.
