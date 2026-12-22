# Explorer

The Explorer lets someone follow an argument in a browser and keep their
place while they look something up. It shows the [map](map.md) and the
[evidence](evidence.md) of one reading at a time. The [live service and the
exported page](project.md#explore) give the same meanings and say which of
the two they are. An exported page can report what needed review when it
was made. It cannot look at today's files.

[Ways in](#find-the-argument) · [The system](#follow-a-part-of-the-system) ·
[A component](#from-a-behaviour-to-a-decision) ·
[Exact text](#the-words-and-the-exact-text) ·
[Evidence](#resolve-the-evidence) · [Observations](#inspect-the-observation) ·
[Lists](#filter-the-reading) · [Return](#return)

## Find the argument

A visit without an address opens on **System** when the project declares
[participants](system.md), and on **Theories** otherwise. An address always
wins. A reader can begin with a part of the software, a theory, a term, a
file, an Intent Check or the work that needs attention.

```text
System ─── participant ─── interaction ─── other endpoint
                │               │
                └─ theories ────┘
                      │
Theories ─ branch ─ theory Map ── experiments ◀── Check link ── Intent
                      │                │
                    finding ────▶ answer in a named run
                      │                ├── model and scope as run
               reopen condition        ├── recorded observations
                                       └── driver requests and replies
```

Each route has a direction of its own. A Check link selects experiments. A
finding cites particular answers. A file leads to everything that depends
on it, through the same connections as [`impact`](map.md#from-a-changed-file),
and to the places that name it. A finding opens inside the **Map** of its
theory. Experiments, models, Intent connections, comparisons and review can
all be opened directly.

**A lost address is explained.** When a saved selection no longer resolves,
the reader learns what is gone and gets a way back. The Explorer never
puts a different theory or answer in its place.

**What cannot be read stays in sight.** An address that leads nowhere is
marked **Unavailable** where its words would stand. An experiment or a model
whose declaration needs a repair says that something may be missing. Every
page that looks through the project says when records could not be read, and
names each [folder that nobody could open](project.md#tree).

**The project's words come first,** with the qualification that belongs to
them. The source of a model today and the source that ran can differ, and
both can be opened. A binding locates a term on a line. Without one, a term
leads to the models that list it, and never to a line. When the model and
the term in an address have lost their connection, the page says so and
keeps the term in reach. A declared transition is shown as the author's
account, apart from a recorded one.

**A linked Check** keeps its record, its section, its tests and its method
beside the claim. When Intent is unavailable the saved words are shown.
When they changed, both versions can be compared. Its record and test paths
lead to those [files](map.md#from-a-changed-file) in the project.

**Review** shows outstanding work first and [gaps](map.md#gaps-in-the-argument)
below it. Gaps with one explanation are grouped, and each leads to its
model, experiment, term or link. An assumption that comes with an imported
model leads to the theory that states it. A gap leaves the count of work
unchanged. What nobody examined follows on a complete reading. Any other
reading says that this part is left out.

## Follow a part of the system

The first screen shows components and what they contain. Actors, external
systems and interactions are offered when there are some. A component with
an [account](accounts.md) opens on what it does. A part without one opens
on its children. Equal names are told apart by their IDs. A direction names
who acts and who can observe it. The order of a list says nothing about the
order of events.

A part leads to its theories, its direct interactions and the files and
Intent records in its declaration. A finding appears here only when a cited
experiment connects it to this part. A named program is preferred to a
model that refers to the part, and contained components and their
interactions count too. The page says which connection it used. A theory
without such a finding still leads to its map. A part without a theory
stays visible with what its declaration says.

Today's declarations guide the way. A cited answer keeps the program and
the role of the model that were recorded with it. A changed name can call
for review. It never rewrites the account of what ran.

## From a behaviour to a decision

A component page gives the responsibility in a sentence, then three lists.

```text
Component ──▶ Behaviour ────▶ States and transitions
   │              │
   │              ├─────────▶ Related finding ─────────────┐
   │              │                                        │
   ├─────────▶ Property ────▶ Supports or challenges ────▶ Finding
   │              │                                        │
   │              ├─────────▶ As checked, and broken by    └─▶ Cited answer
   │              │
   │              └─────────▶ Assumes
   │                             │
   └─────────▶ Assumption ◀──────┘
                  │
                  └─────────▶ Fails when · Would follow from · Assumed by
```

Each property in a list says who stands behind it and what its findings
amount to, in words. A colour would turn a hypothesis into a result. Each
assumption shows the event that would make it false. When a sole component
gives the system its name, its children stay on the first screen beside its
own entries.

**Entries of other components.** A participant finds **Related behaviours**
and **Expected by others** on its own page, after its own entries of that
kind. The owner is named beside each. An empty section is left out.

A reader can open a property directly. Its behaviours stay in reach, and
what it assumes stands with the statement, each with the event that would
end it. An assumption page adds who depends on it, the properties of other
components it would follow from and whether anything here examined it.

What a page can show grows with the work.

```text
Behaviour alone     → description, optional steps, any related findings
Property alone      → statement, origin, what it assumes, its behaviours
Assumption alone    → statement, the event that ends it, who relies on it
Theory attached     → named investigation, its experiments when there are some
Finding attached    → the author's position and the cited evidence
Evidence changed    → review state beside the position, original citation
Selection lost      → unavailable entry and a route back
```

**Steps** are shown one state at a time. Outcomes of the same action stand
together, each with its condition. Loops, incoming paths and states without
a next step stay visible. A missing step says nothing about whether a
program stops. Following steps runs nothing, and the address keeps the
selected state.

**Intent references** lead to the Check. A changed reference shows both
wordings, and a missing one the last words reviewed. This context stays
apart from any judgement about a result.

## The words and the exact text

An author states a property in words. A tool can only refute the version
written in a model. The distance between the two is where a proof of the
wrong thing hides, so the Explorer keeps them on one page.

- A property page shows **As checked** below the findings. Each entry has
  the Spock text an experiment checked, a way to its line and the
  experiments that have broken it. When none has, the page says so.
- An experiment page shows the properties it checked and marks each one
  that the result [leaves open](evidence.md#the-exact-properties). When a
  binding joins a property of the theory to that text, the author's words
  stand directly above it.
- Restrictions, fairness and constants stand with the result, in the same
  words as the command line. A list that shows a favourable result names
  what cut its search short. Assumptions stand with the scope, each with
  the event that would make it false. A model page lists those that are
  built into the model.
- A statement that its author expects to fail says so wherever it is shown.
- A control names what it broke or reached, and at which step. A fault that
  is meant for a property the experiment does not check says so.

An answer that surprised its author under an earlier expectation is named
on the experiment page, with the run and what it found. So is a run that
gave another outcome for the same inputs. What is open today stands beside
the answers that count today, and never beside an older one.

## Resolve the evidence

```text
open a finding ──▶ reason and reopen condition
       │
       └── choose a citation
                ├── missing run or digest mismatch ──▶ explain the loss
                └── exact match ──▶ open the cited answer
                                          └── close ──▶ return to citation

open an experiment without a run
       ├── no result ──────────▶ statement and scope
       ├── several candidates ─▶ choose by name
       └── one result ─────────▶ selected or previous answer
                                             │
                        changed meaning ─────┤──▶ show the two readings
                        stale inputs ────────┘──▶ give the reason to rerun
```

A reopened finding stays readable beside its reasons. The review state of
an experiment, its outcome and what its author expected are three separate
labels. A changed description of a model can have a reviewed interpretation
while the original answer is still selected. Both descriptions are then
shown for the answer they [belong to](map.md#an-experiment), and never
for another run.

## Inspect the observation

An observation page leads with what the observer measured. Fields that only
the model supplied are named, and a reader can ask to see their values as
one possible explanation. They never enter a comparison of observations.

Whatever could change the decision stands beside the result. That covers
unobserved fields, the failed and the open steps of a proof, actions the
sample missed, a loop and the end of the executed test. A recorded fault can
meet its author's expectation.

**Comparing.** Recorded actions, arguments and observed states are
compared, with integers exact and the order of object members ignored. A
shorter side ends at its last step. The two sides can move together or
apart. Equal positions have no meaning of their own. A result shared by
both sides is recognisable as one run.

**Two drive tests** follow the [same choice of histories](map.md#two-histories)
as `forma compare`. The full requests, reset included, are compared apart
from the visible steps. A path the reader chose stays, even when another
pair would agree. The original failure and the attempts to shorten it are
marked, and a shortened report stays apart from the chosen episode.

Two histories can show the same steps and still differ in their requests, a
loop or the outcome of the experiment. Each such difference is named beside
the comparison. Agreement over the shown steps does not mean that both
experiments predicted the same thing.

**Which runs.** Only the [retained runs](evidence.md#retention) appear. A
comparison opened from an answer keeps that answer. Otherwise the
[selection rule](evidence.md#selection) of the command line applies, with
the candidates in `runChoices`. When several remain, the reader chooses by
name. The address of a comparison keeps both names.

## Filter the reading

**Theories**, **Checks**, **Subjects**, **Files** and **Review** share one
[project view](map.md#the-project-view). Its trees, path and next branches
stand above the list, one row for each level, with a count of distinct
theories. At a leaf the siblings stay in reach. A theory leads back to the
branches that hold it.

A branch or theory stays selected across these five pages. **System** has
its own hierarchy. In a list of several theories the short label narrows
the list and the title opens the map. Groups are counted within the
selection, and their names stay visible on a narrow screen. Lists show
twelve items at a time, and the address keeps the position. A shared item
still leads to all of its connections. Clearing a filter stays inside the
project.

**Files** leads from a declaration to the model, term or experiment that
names the input, or shows the declaration itself when nothing uses it. The
counts of experiments, findings and links stay apart from the number of
declarations.

**Search** covers the whole project, whatever is selected. Each result
names its kind and opens directly. A file can also lead to its experiments,
findings and Checks.

Lists use short labels, and so do commands while the label is unambiguous.
Navigation uses the full address. Inside a theory, lists are grouped by what
the work is. The address keeps the filters.

**A lost branch.** When a selection disappears, its name stays and **Reset**
is offered. A theory and a branch can both still exist and no longer belong
together. The page says so and offers the theory without the branch. An
unavailable selection has no count and no verdict. A file, term or Check
opened directly stays readable when only its branch is gone. A list never
grows wider by itself.

## Return

The part, theory, view, item, run, history and step form an address that
can be shared. `view=project` names **Theories** and `view=findings` the
findings in a **Map**. `path` gives the history and `step` the position. A
comparison keeps both sides, their positions and whether they move
together.

Moving a step adds nothing to the browser's history. Opening another item
is a new visit, and Back returns to where it began, with the same step and
reading position. The same address opens the same evidence in another
authorised reading.

**The launch address is private.** Share only the part that starts with
`#` after the page has opened. In a live session, replace that part in the
tab that already opened the launch address. The credential never appears in
a link to a reading. A tab without session storage can use it until the
page closes, and needs the launch address again after a reload.

**The keyboard reaches everything.** Supporting material opens and closes
from the keyboard and returns to the passage it came from. The connection
between the two survives a narrow screen and enlarged type.

**When the project changes**, lists follow and open pages wait.

```text
live list    ── change ──▶ refresh list and resolve saved filters
open detail  ── change ──▶ hold the earlier reading
                                ├── earlier detail lost ──▶ offer refresh
                                └── load new reading ──▶ same address
                                                         ├─ present ─▶ restore
                                                         └─ gone ────▶ explain
offline copy ────────────▶ captured reading only
```

A reader who is looking at a part, a theory, a Check, a term or a file
chooses when to load the new reading. The run, history and step are
restored when they still exist at that address. A changed grouping leaves
them alone. A theory at a new address needs a new selection.
