# Evidence and interpretation

A tool reports something. Forma keeps the report with the exact inputs
behind it, shows how far the report reaches and says when it no longer
speaks for today's files. The [conclusion](SPEC.md#scope-of-a-result)
stays with its author.

The first half of this page is what a reader of evidence needs. The second
half is for someone who maintains it or checks the records.

| To read evidence | To maintain it |
| --- | --- |
| [Answers](#answers) · what a result says and leaves out | [Confirmation](#confirmation) · a reviewed judgement |
| [Runs](#runs) · trying, saving and repeating | [One change to several experiments](#one-change-to-several-experiments) |
| [Refinement](#refinement) and [observation](#implementation) | [Selection](#selection) · which answer a reading uses |
| [Findings](#findings) · a conclusion and its basis | [Retention](#retention) · which files stay |
| [States](#states-of-an-experiment) and [review](#review) · what a change does | [Record bytes](#record-bytes) and [bases](#comparing-two-bases) |

## Answers

An **answer** is what the tool established for one experiment. Its outcome
is one word.

| Outcome | From | It means |
| --- | --- | --- |
| `no-counterexample` | `check`, `refine` | The search finished and found no violation. |
| `counterexample` | `check`, `refine`, `trace` | A named property is false. A history shows where. |
| `witness` | `check` | The named history can happen. |
| `proved` | `prove` | Every obligation was discharged, there was at least one, and nothing stayed unchecked. |
| `matches` | `trace`, `test` | The model admits everything that was observed. |
| `diverges` | `trace`, `test` | The software did something the model rules out. |
| `inconclusive` | Any | The report leaves the statement open. |

An answer is `inconclusive` in these cases.

- No property was found false, and at least one stayed unchecked.
- A required field was not observed.
- A step of a proof failed or stayed unknown. A failed step can start from a
  state the system never reaches, so it refutes nothing by itself. The state
  before it and the one after it stand below the answer, and with them how
  far the tool looked for a history that leads there.
- The constants do not satisfy an assumption of the model, or no state is
  left to search.
- A `refine` found a violation of something other than its mapping.
- Every reply of a `test` agreed, and its calls missed an action or a field of
  the model. The tool asks for all of them unless the test block says
  `coverage = partial`.

One false property is enough for a `counterexample`, whatever else the tool
left unchecked. The other properties stay open. A `check` that breaks
another property than the one its author named is a counterexample all the
same, and an unexpected one.

**A property about everything that can follow.** Some properties say that
something stays possible from every state, or how likely it is. When such a
property is false, no single history breaks it. The report ends at the state
from which it fails, and the reading says so.

### The exact properties

A favourable word says nothing until a reader knows what it is about. Each
answer to a `check`, `prove` or `refine` therefore records four lists. A
report without one of them is refused, an empty list has to be reported as
empty, and a saved answer that lacks one counts as
[stale](#states-of-an-experiment).

| List | It holds |
| --- | --- |
| `properties` | Each property the tool selected, with its kind |
| `restrictions` | Each limit the model puts on the search or on what the answer covers |
| `fairness` | Each action that is assumed to get its turn, with weak or strong fairness and the values it holds for |
| `constants` | Each value this target fixes, and the type it puts behind each trait |

Readings show the exact text of each property from the saved source. The
reading of the experiment adds its file and line, and when a binding joins the
author's words to that text, it puts the words directly above it. For a
refinement the text is the mapping, because the mapping decides what the
comparison can see. If the definition cannot be located beyond doubt, the
reading shows the name alone.

**A property the result leaves open.** A selected property is not always a
decided one. The list keeps such a property, and every reading marks it as
**Not decided**.

| How the answer came about | It leaves open |
| --- | --- |
| A search stopped at a violation | Every other property |
| A property about progress along a history was false | The others about progress, and those about what can follow. All states had been visited by then, so the rest is decided. |
| A property about everything that can follow was false | Those that the report names. The tool judges this kind one property after another. |
| No state was left to search, or the constants miss an assumption | Every property |
| A proof met a kind of property it does not take | That property |
| A step of the induction failed or stayed unknown | Every property, because each step takes all of them for granted |
| A step beside the induction failed | The one property that this step is about |

### Restrictions on the search

A search can finish without having looked everywhere it seems to. The
reading of an experiment, a trial, a comparison, a handoff and a conclusion
each name every restriction directly below the result. A list of results
shortens the first three to `restricted by` and their names.

| `kind` | Shown as | Effect |
| --- | --- | --- |
| `assumption` | Only constants that satisfy … were tried | The result covers no others. |
| `state constraint` | Where … is false, the search goes no further | That state was checked. What follows it was not. |
| `step constraint` | After a step that breaks …, the search goes no further | That step was checked. What follows it was not. |
| `symmetry` | One state stands for every renaming of … | The other names were taken to behave alike. |
| `terminal state` | The model may stop in … | Stopping there was not reported as a deadlock. |

A proof covers every state, so what cuts a search takes nothing from it. Only
an `assumption` restricts a proof.

An `assumption` that the constants of the target do not satisfy has `unmet`.
Nothing was checked then, and the line says that instead. A proof reports
only that the constants do not fit all assumptions of the target at once.
With more than one of them, `unmet` is `together` on each. No reading then
shows any other restriction, because no search took place that it could have
cut short.

Some combinations are refused, because the answer could look favourable and
be wrong.

| Refused | By | Because |
| --- | --- | --- |
| A `view` | Forma | It keeps one state for each value it computes. A violation can sit in a state that was dropped. |
| A property printed as `liveness` or `temporal` under a state or step constraint | Forma | The search ends some histories early, so it cannot judge a property of whole histories. |
| A witness under a state or step constraint, or under a symmetry | Spock | The history could lie in the part that was left out. |
| A property about progress under a symmetry | Spock | A violation could lie between two states that were merged. |

Put the bound in the model itself instead. A search that stopped early looks
exactly like a complete one until the record says where it stopped.

### Evidence that it can fail

A property that nothing can break says nothing. A reading of an experiment
lists its [controls](checks.md#controls) with what each reached or broke and
at which step. A result whose properties nothing here has broken appears as
a [gap](map.md#gaps-in-the-argument).

A witness that no history reaches comes back as a `counterexample`, because
the possibility itself was found false. Every reading then says that the
model does not reach it, so that nobody looks for a history of a failure.

## Runs

A **trial** runs experiments and saves nothing. It suits a model that is
still changing. A **run** saves a set of answers as one file, under a name
a colleague will recognise.

```text
trial           ──► answers on screen, compared with any saved run of the same inputs
run --name NAME ──► the same, sealed in runs/NAME.json
```

**What it prints.** Each answer stands with the statement, the exact
properties, whatever cut the search short and the history it found. The
scope, the assumptions and the limits follow once for all answers they
apply to. A person can compare the property with the words before anything
is saved.

**Repeating.** A trial and a run compare each answer with every saved answer
to the same inputs and say whether the evidence is the same. A seal shows that
nobody edited a record. Only a repeat shows that it was true when it was
written. Both also name an [expected failure in another
place](#states-of-an-experiment), whatever the inputs, except after a trial
with a source or a target of its own. The record of a run holds its own
facts and leaves the comparison out. With `--strict`, a trial exits with 1
when an answer is unexpected, differs from a saved run or fails in another
place, and when the saved runs cannot be read. `run` exits with 1 when an
answer is unexpected, and saves the run all the same.

A trace reads its saved file, so its answer stays the same whatever happens
to the software. `changedSince` names the watched files that have changed
since the first run with that recording. Another run of the same file, an
edited model and a moved theory leave that starting point where it is. Only
a [fresh recording](#fresh-recordings) can say what the files changed.

**Saving.** Name the experiments that belong together, once each, in the
order to run them. Leave the list out for the whole theory. `--keep TEXT`
says why a result should stay useful after a newer one replaces it. A name
belongs to one theory and is never overwritten. When these answers leave a
[property unbroken, a fault aimed at another property or an assumption
without an end](map.md#gaps-in-the-argument), `run` says so in its last line,
while the model is still in the author's mind. When they leave none of the
three, there is no such line.

**Variations.** A trial of one experiment can replace its entry source
with `--source`, given from the project root, or its target with
`--target`. Only the inputs in memory change. Another source can lack a line
that a term is [bound](checks.md#subjects-and-transitions) to, and that
binding is then left out. A drive test still has to name the target its test
block selects.

**Whole or nothing.** A failed experiment, a changed input during execution
or a drive test without permission stops the batch, and nothing is saved. A
damaged record in the folder stops a run before the first tool starts.

**What a run keeps.** The Forma build, the tool versions, the time, the
declarations, the Spock sources, the observations, the file hashes and
the full reports, sealed with a [SHA-256 digest](#record-bytes).

**The tools.** Run only trusted models, drivers and recorders. Forma uses
Spock 0.18.0 locally, and Z3 for proofs, on copies of the declared files
with a fixed source root and no project configuration. A check is an exact
explicit search of at most 1,000,000 states, in at most two minutes. The
[other limits](../docs/reference/toolchain.md#limits-of-one-execution) belong
to the installation. A search that reaches one saves nothing. Forma refuses
a missing tool, a malformed report, a report about another target, a tool
error and an interrupted command. Spock's own `expect` cannot turn a
violation into a success. Reading a project never installs or starts a tool.

**Histories.** Steps keep their action, arguments and state, with integers
exact. Several witnesses, loops and partly observed states stay as the tool
reported them. When a model checks several properties, Spock stops at the
first violation. What that leaves open depends on [the kind of
property](#the-exact-properties).

## Refinement

A **refinement** asks whether everything a detailed model does, seen
through a mapping, is allowed by a simpler specification.

`refine` checks a target with a `refines` clause. The obligations the
tool selected must contain the named specification and mapping, and both
sources are saved with the answer. The result covers that mapping and that
scope.

A mapping is judged in parts, which are its initial states, its steps and
each fairness the specification asks for. A violation of any part refutes
the mapping. A violation of some other property in the same search is no
evidence against it, so the answer is `inconclusive`.

Two refinements that meet in the middle need one more look. The
specification at the end of the first can differ from the model at the
start of the second in its initial states, its actions or its constants.
A reading marks that [boundary](map.md#one-argument).

## Implementation

A model can be right about the wrong program. These operations compare it
with software. They differ in what runs.

| Operation | Runs project code | Uses a model | Saves |
| --- | --- | --- | --- |
| `observe` | The recorder | No | Nothing |
| `trace` | Nothing | Yes | An answer, in a run |
| `test` | The driver | Yes | An answer, in a run |
| `replay` | The driver | No | Nothing |

Each command that runs project code needs `--allow-exec`. The program starts
in the folder that contains the `forma/` folder of its area, or at the
project root for a `project:` entry, with a temporary home, a restricted
search path and no shell. That is no sandbox. A recorder or a driver can
still write files and call other systems.

### Fresh recordings

`observe` runs one or two recorders of the same theory and compares what
they print with the saved files and, for two, with each other. It names
the first step that differs, the changed fields and any required field
missing from a line. The output must be UTF-8 with at least one line, and on
each line one JSON object with a `state` object. A missing or damaged saved
file leaves the fresh comparison available. No model takes part.

### A saved recording

`trace` checks one recorded history. Each line needs a `state` object. The
fields that were recorded stay separate from the path the model supplies. A
line that cannot be read exactly is refused by its number.

| In the answer | It lists |
| --- | --- |
| `missing` | Required fields absent from at least one line. Any entry makes the answer `inconclusive`, even when a path fits. |
| `native.coverage.missing_fields` | Model fields the recording never supplied. A distinction that depends on one stays open. |
| `native.most` | The largest number of model states that fit at one step, shown as `peakCandidates`. It says neither which step nor how many histories fit. |

A step the model cannot follow gives `diverges`, with the input line and the
reason. Either the model does not allow the action there, or it allows it
only with other arguments, or a recorded field has another value than the
model gives it. A step it can follow, on a path that breaks a property, gives
`counterexample` with the property and the input line. That line follows the
matched part and belongs to the model's path. Later lines have no inferred
state. A generated history comes from the model and is evidence about
nothing else.

**Steps nobody recorded.** A model can take steps that the software cannot
log. Its `model` block lists their actions in `hidden`. Any number of them
can then stand between two lines of the recording, and without the list the
recording diverges there. In `native.behavior` the `line` of such a step is
`null`, and the answer names its action. It comes from the model alone.

### A driven program

`test` lets Spock choose the calls, sends them to the driver and compares
the replies. The transcript keeps every request and reply in order,
including the attempts to shorten a failure. The answer keeps the
configuration, the seeds, the coverage and Spock's own report. A
reading opens the original failing episode first.

With every required field present, `ok` gives `matches`, and `diverges` or
`refused_enabled` gives `diverges`. Anything else gives `inconclusive`. A
property can fail on a path that the driver and the model share. Check the
model by itself before blaming the program.

`violation` names a property that failed on a trace or a test, with the
line for a trace. An experiment that expects a `counterexample` from a
trace is satisfied by any of them, so read which one it was.

A finite set of matches establishes no general agreement. The observation
ends at the fields the driver returned.

### Replaying requests

`replay` sends saved requests to today's driver. It uses the recorded
runtime and arguments and never consults Spock. Choose all exchanges, the
original failure with `--failure` or one attempt with `--episode N`.
`--failure` needs an answer that recorded its failing episode.

Replay requires the same test name and driver path as the saved test. It
reports the run and how it was chosen, the launch settings, the current
path and hash of the driver beside the recorded hash, the fields the
recording required, the saved outcome and the inputs that changed. An
unchanged driver file says nothing about what it loads. Forma builds
nothing.

Identical replies can reproduce a disagreement exactly. They renew no run
and settle no finding. A seed alone need not reproduce the order of the
calls.

## Findings

A **finding** is a conclusion that somebody can challenge. It holds the
conclusion, the reasoning, the answers it rests on and what would reopen
it.

**The basis.** Each cited answer is pinned by its experiment, its run, the
digest of that run and its outcome. A missing run, another digest, another
outcome or a missing answer makes the citation unavailable and reopens the
finding. A different run with the same name never stands in for it. An
answer that today's reader [reads differently](#review), or that does not say
what it checked, stays readable and reopens the finding too. A finding
reserves the names it cites, even after a file is lost.

**What can be cited.** A new finding needs a selected answer in the
`current` or `unexpected` [state](#states-of-an-experiment) for each
experiment. An inconclusive answer can explain why something stays open.
The citation keeps that outcome, and the experiment still needs attention.

**A position.** `supports` and `challenges` name the [properties and
assumptions of a component](accounts.md#investigation-and-evidence) the
finding takes a position on, each as `COMPONENT/ID`. A term that only the
theory states cannot be named. Each must have been examined by a cited
experiment. One entry gets one position in a finding. An experiment that
took an entry for granted cannot support it. Forma never infers a position
from a result, a match or an expectation, and a finding can take none.

On a replacement, giving either list replaces both. Omitting both keeps
them, and `--clear-judgements` removes them. A confirmation keeps them.

**Afterwards.** A later run never renews a finding. Its author can replace
it after reading the new evidence. A replacement that cites fewer
experiments names the ones it leaves out. A finding stays readable after its
experiments change. It is no requirement, and it says nothing about software
that nobody observed.

**Withdrawal.** No command removes a finding. To withdraw one, delete its
file in `findings/`. Version control keeps the words. Every finding that
cites it reopens, and a run that only it used becomes [eligible for
removal](#retention).

An Intent link differs. It can exist before any run, so it stores its
basis directly.

## Citing another finding

A conclusion can rest on another conclusion, including one in another
area. `--on` names local experiments. `--from` names findings, each as
`THEORY#FINDING`, separated by commas. The theory is looked up across the
whole project even when `--area` narrows the work.

| Written | Selects |
| --- | --- |
| `delivery#retention` | The only theory called `delivery` |
| `./delivery#retention` | The one at the project root |
| `api/delivery#retention` or `api/forma/delivery#retention` | The one in `api/forma` |

Forma saves the full address, the conclusion and the digest of a finding
that is current. It refuses an ambiguous name, two names for one finding
and a circle of citations. A stored address is read literally afterwards,
so another theory that takes over a short name changes nothing.

A replacement keeps its citations unless the author gives new ones or
`--clear-from`. When a cited finding changes, is judged again, needs review
or disappears, every finding that depends on it reopens, and the earlier
words stay visible. `review` says whether the conclusion is still the same.
If not, it prints the one that was cited and the one of today. A citation
carries no experiments, observations, proofs or authority from Intent with
it.

## States of an experiment

Forma compares each experiment with today's files whenever it reads them.
The first exit that applies gives the state.

```text
      current declaration
               │
      resolve the inputs ─────────── missing or invalid ───► blocked
               │
         select evidence ─────────── no saved result ─────► unanswered
               │
      match the execution ────────── no match ────────────► stale
               │
   check the matching facts ──────── conflict or a report
               │                     read differently ───► stale
               │
     compare interpretations ─────── needs judgement ─────► review
               │
     apply the expectation ───────── different outcome ───► unexpected
               │
               └─────────────────────────────────────────► current
```

| State | A reader sees | What to do |
| --- | --- | --- |
| `blocked` | The broken input and, for a file, the declaration that names it. Everything else that the declaration says stays. | Repair the reference or restore the file. |
| `unanswered` | The statement and its scope | Try the experiment. Save an answer worth keeping. |
| `stale` | What no longer matches, with the earlier result as history | Examine the change, then run it again. |
| `review` | The result, the earlier meaning and the changes | Decide whether the evidence still applies. Confirm it only then. |
| `unexpected` | The expected and the actual outcome | Look at the property, the history and the program. |
| `current` | The result, its conditions and its limits | Rely on it within those limits. |

`current` means that the evidence matches today's inputs and came out as
its author expected. When the words around it have changed since the run,
somebody has [confirmed](#confirmation) that it still applies. A
counterexample can be current.

**A blocked experiment** still says what it examines and what it takes for
granted, with every word that can be read. An entry that has gone keeps its
address there. When an import or a name leads nowhere, or two lists
contradict each other, nobody can tell what else belongs to these lists. The
experiment then has `incomplete`, and every reading of today's declaration
says so. The reading of an earlier answer shows the lists of its run and
names the part that is broken.

An experiment can need review and be unexpected too. Both reasons stay
visible. A confirmation settles the interpretation and leaves the
expectation to apply again. A missing run never means that an experiment
passed.

**An edited expectation.** One edited word can turn an unwelcome answer
into an expected one. When a saved answer was unexpected under an earlier
expectation, the reading keeps saying so in `expectedBefore`, with the run,
the expectation and what it found. A blocked experiment keeps it too. The run
stays with the reading for that reason, until its author [releases
it](#retention).

**Another outcome for the same inputs.** A drive test can answer differently
although nothing it declares has changed. The program may not be steady, or
something nobody declared has moved. The last answer is the one in use, and
`disagreements` names every earlier run that found something else. The state
stays what the last answer makes it. These runs stay with the reading in the
same way.

**An expected failure in another place.** An expectation names an outcome.
One defect can give way to another and leave the outcome as it was. When an
answer is the expected `counterexample` or `diverges`, the reading compares
it with the earlier ones that met the same expectation on the same target.
`moved` names the last run that failed on something else, with `was` and
`now`. That is the false property of a search or a recording, and the step
at which a program or a detailed model left the simpler one. The state stays
`current`, because only a person can say whether the statement still speaks
about this failure. A finding that cites the earlier answer reopens. The run
stays with the reading in the same way.

Findings and Check links have states of their own.

```text
    edited assumption ──► experiment in review ──► reconsider evidence
          │
          └────────────► dependent finding reopens
                               │
               confirm the reason or revise the finding

    changed Check ─────► link in review ────────► interpret the new words
                               │
                   renew or replace the link

    changed view ──────► new routes to the same evidence
```

A finding is `current` or `reopen`. A link is `current` or `review`. The
state of an experiment settles neither. A broken seal stops the theory from
being read at all, and the issue is reported there.

## Review

Two different things can change under an answer, and they call for
different work.

| What changed | It covers | It calls for |
| --- | --- | --- |
| **Execution** | The operation, target, sources, mapping, required fields, recording, name of the test, driver, the watched files of a drive test, the Spock version | Running it again |
| **Interpretation** | A statement, scope or limit, the expectation, any field of an assumption or a property it uses, a model's description, what a refinement `preserves` and `hides`, a participant or an interaction in scope, the arguments of a recorder, a watched file of any other experiment | Reading it again |

A new Forma build is neither. When nothing matches, the previous answer
stays visible as history, and restoring the inputs can restore the match.

A changed program leaves a model proof intact. A new run leaves a Check
link to be renewed by hand. A changed Check leaves a counterexample
standing. A changed interpretation, or different evidence for the same
inputs, reopens a finding, and an identical repeat does not. A later match
never erases an earlier disagreement. On a finding, `disagreements` names
the experiment and the run of each.

**Reading an old report by today's rules.** Forma interprets the saved report
again on every reading. If the outcome, the missing fields or the failing
episode comes out differently, the answer is stale. Two answers are compared
by their versions, properties, restrictions, fairness, constants, reported
facts, test configuration, episodes and coverage. Elapsed time, test rate,
Spock's own replay command and rendered diagnostics are left out of that
comparison and kept in the report. A different Z3 version in a later proof is
a change in the evidence. Reading needs no installed tool.

**A changed set of observed fields.** For a trace, Forma compares the
recorded fields with the most recent different set. If they changed while
the scope, the limits and the assumptions stayed the same, the experiment
needs review, and repeating the recording does not clear it. A
[confirmation](#confirmation) does. It covers every later recording with the
same fields, under the same scope, limits and assumptions, and appears there
as `fieldReview`. A confirmation from before the change was about something
else and covers none of it.

**A moved component.** Forma compares today's inputs under the address in
the saved basis. Only the owning folder may differ, and whether the theory
lies in `forma/` or in `forma/theories/`. The theory's name, the relative
names, the contents and the meanings have to be the same. Full
addresses of imported models, `project:` paths, citations and Intent
collections stay as written. The reading shows the old address in
`recordedAt`, and sealed records stay untouched.

**Finding the edit.** A reading names each declared part that changed, and
for an edited experiment its fields as well. For a sentence it gives both
versions, the one that was run and the one that stands today. A field that
holds no sentence is named alone. For a stale experiment the reading shows
the first line that differs in each changed source, beside the run that used
it. A comparison of text extends no earlier answer to a new model.

**After an earlier review.** A review settles the changes that were in
front of the person who made it. When something changes again, the
experiment asks only about what came later, and `settled` names what the
review covered, with its time and reason. The next confirmation covers both.
A part that returns to the words of the run needs no judgement at all.

A file outside the declared dependencies can still matter. A hash cannot
notice a provider that changes its behaviour or decide whether a model is
faithful. Those boundaries need a person.

## Confirmation

`forma confirm THEORY KIND ID --because TEXT` records one judgement that
still holds after a change. `--by NAME` adds who made it. A confirmation
runs nothing, changes no report and settles nothing else.

| Kind | It needs | It keeps |
| --- | --- | --- |
| `experiment` | A changed interpretation and a matching execution | The reviewed statement, scope, assumptions and limits, the reason, every change since the run, the run and its digest, and in `basis` the [fingerprints](#comparing-two-bases) of what was judged. It goes to `reviews/ID.json`. |
| `finding` | An open finding whose citations are available and whose experiments have been reviewed | The same conclusion, reasoning, reopening condition and positions, with the earlier pins and digest beside the note |
| `link` | A link in review, while the Check, its record, the tie to its tests and the records it relies on are unchanged | The same scope, dependencies and reason, with the earlier digest beside the note |

An experiment's review applies to that run and that interpretation. It
replaces an earlier one. An unmet expectation is no change, so the review
leaves it out and the result stays unexpected.

A finding whose cited outcome or cited conclusion changed cannot be
confirmed. Revise it with `find --replace`. Review the findings it cites
first.

A pin of a reviewed answer keeps a copy of the review without its `basis`,
and the copy survives after the review itself is gone. Beside it stands the
pin's own `basis`, the [fingerprints](#comparing-two-bases) of what the
author of the finding read. Today's words can be partly those of the run and
partly those of the review, and the next review takes the place of this one.
A later reading compares today's files with that basis, so a finding asks
only about what has changed since it was written.

A link whose Check changed needs a new reading of the Check. Use
[`link --renew`](checks.md#keeping-a-link-current) if the reason survives
and `link --because` if it does not. When several links share an ID,
`--intent-root` names one.

**Comparisons.** When a review settles changed fields or a disagreement,
`compared` lists the experiment, run, digest and outcome of each answer it
considered. The next review of the same observed fields carries that list
on. Those names stay reserved while the judgement exists. A run that is only
mentioned in prose is not.

A second confirmation of a finding replaces the note of the first. To keep
an older exchange, keep its run. Version control holds earlier revisions of
a judgement, so commit reviewed records together with their inputs. A
refused confirmation writes nothing.

## One change to several experiments

One edited sentence can put several experiments into review. A person who
has read each of them can confirm them together.

`review` groups such experiments under `shared`. A group requires that all
their open changes are the same, with the same versions before and after
for each model, component entry, system entry and watched file, and for each
term together with the lines it is bound to. A shared path or explanation is
not enough. In a reading, experiments with the same `change` belong
together. Each experiment must have one matching result that meets its
expectation. An edit to its own fields, a move, changed observed fields and
a choice between parallel runs keep an experiment out of the group.

`confirm THEORY experiment ID ID… --because TEXT` checks every named
experiment before it writes. A refusal leaves all reviews alone. The
reviews are then installed one by one, so an interruption can leave some of
them saved. Read `review` before resuming. Experiments that were not named,
findings and links keep their own open work.

## Selection

A theory can hold several answers to one experiment. A reading uses one,
chosen by a rule that never depends on which outcome is preferred.

1. Take the answers whose execution inputs match today's. If none does,
   take all of them.
2. Set aside every answer whose run was already there when another
   candidate's run was made.
3. If one remains, it is the selected answer, or the previous result when
   nothing matches.
4. If several remain, they are **parallel**. They were saved independently,
   usually on two branches.

Parallel answers that agree can be read through one of them. When they
match today's inputs and disagree in facts or interpretation, the
experiment is stale and needs a fresh run. `parallel` lists their names.

`compare` and `replay` follow the same rule and ask for a name when several
answers remain. No driver runs while that choice is open. A name given
explicitly always selects that result. Reverting an edit can bring an
earlier answer back.

Two branches can save different runs under one name. The records then
conflict in Git even when the results agree. Keep one intact file at that
address and follow the [recovery guide](../docs/how-to/recover.md).

## Retention

Evidence stays while something uses it. Forma decides for a whole run at a
time, and removes nothing by itself.

```text
  trial ─────────────────────────────────────► no saved record
  run --name ───► saved ─────► retained in the reading
                     │              │              ▲
                     │              │ no remaining │ inputs revert
                     │              │ use          │ or a use returns
                     └──────────────▼──────────────┘
                            eligible for removal
                                    │
                            prune --apply PLAN
                                    ▼
                              file removed
```

`forma runs THEORY` lists the runs that stay, each with every reason.
`forma prune THEORY` lists the others.

| A run stays while | Until |
| --- | --- |
| It holds the selected, previous or a parallel answer to an experiment | Another run takes that place |
| It holds an answer to a blocked experiment | The experiment can be read again |
| A finding cites it, or it disagrees with a citation | The finding is replaced or the disagreement is confirmed |
| It answers an experiment whose cited run is lost | The cited run is restored or the finding is replaced |
| It is the earlier basis of a confirmed finding and its facts differ | The next confirmation or replacement |
| A review applies to it | A later run that lists it as a predecessor gives the one current answer, and no reading needs the review for its [observed fields](#review) |
| It explains a change of observed fields | That change is reviewed |
| It surprised its author under an earlier expectation | `prune --release NAME` |
| It gave another outcome for the inputs of the answer in use | `prune --release NAME` |
| It failed as expected on another step or property than the answer in use | `prune --release NAME` |
| Somebody gave a reason to keep it | `prune --release NAME` |

**A contrast** is a run kept for what it teaches. `--keep TEXT` gives the
reason when saving. `forma keep THEORY NAME --because TEXT` gives it later,
while the file still exists, and leaves the run, the selected answers and
every finding as they were. A run can have one such reason. A contrast stays
visible even after its experiment is removed.

**Out of the reading.** A run without a use disappears from ordinary
readings, live and exported. The CLI can still read the file by its exact
name until someone removes it.

**Removal in two steps.** `forma prune THEORY` lists eligible files under
`removable` and writes nothing. It names each run with its digest and
results, a separate reason file and any reviews that would go with it.
`plan` identifies exactly that set, for this checkout, theory and choice of
`--release`. `prune --apply PLAN` computes the set again under the writer
lock and refuses when anything differs, before it removes the first file.
Check first that Git holds the history worth having. Forma commits nothing.

**One run at a time.** `--release NAME` sets aside the reason somebody gave
for keeping that run, the notes about an edited expectation, another
outcome and a failure in another place, and the reviews of experiments that
no longer exist. Every
other use still protects it. Three marks in the preview deserve a second
look.

- `released` lists the notes that would go with the run. No later reading
  can give them again.
- `experimentRemoved: true` means that the experiment has no declaration
  here. It may have moved.
- `previousStatement` gives the words that were reviewed, when the
  experiment now says something else.

An experiment keeps its identity through its ID. Using the ID again in the
same theory counts as a revision, even after an absence. Give a different
statement an ID of its own.

Before a file leaves the reading, Forma computes the reading without it. If
any experiment, finding or link would change, the run stays. A removal can
be interrupted between two files. Compare what remains with the preview
before trying again.

## Record bytes

This section is for a tool that reads or checks the records without Forma.

**Encoding.** A record is one UTF-8 JSON object without a byte-order mark.
Duplicate keys are refused before anything else is read.

**The seal.** Put the empty string in the top-level `digest`, at its place.
Serialise with ECMAScript `JSON.stringify(value, null, 2)`, including its
key order, escaping and number spellings. Append one LF. The SHA-256 of
those bytes, as 64 lower-case hexadecimal digits, replaces the empty
string, and the record is serialised again in the same way. A reader
compares the whole file, white space and final LF included. An intact seal
says that the bytes are unchanged. It says nothing about who wrote them.

**Common fields.** `format` is 1. `theory` holds the local name of the
theory, `kind` the folder, `id` the file name without `.json` and `at` the
UTC time.

| Record | `id` |
| --- | --- |
| Run, finding | The author's name. It starts with a lower-case ASCII letter and has at most 64 lower-case ASCII letters, digits and hyphens. |
| Review | The experiment it judges |
| Contrast | The run it keeps |
| Link | SHA-256 over the UTF-8 collection root, one zero byte and the UTF-8 Check ID |

**Order of runs.** `after` lists the digests of every run present when
execution began, sorted and distinct. A digest whose file is gone may have
been removed on purpose. Available runs are listed in the order these
dependencies allow, taking the first ready name in UTF-8 order at each
step. That order is stable for display and gives independent runs no order
in time.

**A reason to keep a run** is its own `keep` field, or a sealed
`contrasts/NAME.json` with the run's name as `id`, its digest as
`runDigest` and the reason as `because`. A contrast whose run is missing or
different blocks the theory and reserves the name. Restore the two
together. When a merge kept the other run, take the unmatched reason out of
the merge and leave it with its own run in the history of that branch.

**A review** names its run, digest and experiment. When the run is missing
or different, the theory stays readable, `review` reports the review as
blocked and `runs` and `prune` list the pair under `unmatched`. Forma
refuses to release that run or to confirm that experiment until the pair is
restored or separated in Git.

## Comparing two bases

A **basis** records what an answer depended on, in a form that can be
compared without the sources.

A **fingerprint** is the SHA-256 of a compact ECMAScript JSON encoding, with
the members of every object sorted by the UTF-8 bytes of their names and
arrays in their own order, without a final LF. Integer-like keys keep
ECMAScript's order. A fingerprint never replaces a seal.

An answer keeps its resolved inputs in `input`, including the declaration
as `input.experiment`. Its `basis` has four members.

- **`run`** holds what the tool executed. It has the execution `protocol`,
  which is 1, `spock` with its version, `solver` as `z3` for a proof only,
  the operation, the target and the entry file. `sources` lists each
  path within the theory in UTF-8 order with the SHA-256 of its contents.
  The mapping, test name, required fields, recording digest, driver path
  and driver digest appear when there are any. For a driver, the watched
  files appear as `implementation`. Absent members are omitted.
- **`execution`** is the fingerprint of `run`. A change here prevents a
  match even when the tool would print the same result.
- **`meaning`** holds the parts of the interpretation. `experiment` is the
  fingerprint of `input.experiment`. `models` and `subjects` hold one
  fingerprint each, in the order of `input`, without the source text.
  `watched` lists the watched files by the UTF-8 order of their project
  paths, with their digests. `structure` lists the participants and
  interactions by ID, with endpoints and enclosing components. `account`
  lists the [component entries](accounts.md#investigation-and-evidence).
- **`interpretation`** is the fingerprint of an object with `execution` and
  every member of `meaning` at the same level. A change here alone calls
  for a fresh reading of the existing answer.

Each record in `input.account` has a `kind`, which is `behaviour`,
`property`, `assumption` or `subject`, and a `ref` with its address. A
property and an assumption also have a `role`, `examines` or `assumes`. The
entry's local ID, file locations, Intent references and the support of an
assumption are left out. The list is in the UTF-8 order of the kind, a
space and the address, and each fingerprint covers the whole record. An
empty `account` or `structure` is omitted.

A [finding](#findings) finds this basis in the run it names, and keeps one of
its own only where somebody had [reviewed](#confirmation) the answer. A Check
link always stores its basis, because the experiment may not have run yet.

**The fields of a declaration.** An answer keeps the whole declaration, so a
reading can always say which field of it has changed. A review, a link and
the pin of a reviewed answer keep only fingerprints. Their `basis` therefore
has a fifth member, `fields`.
It holds one fingerprint for each declared field except `id`, in the UTF-8
order of the names. A `refinement`, a `control` and a `recorder` have one for
each of their parts, with both names joined by a dot. `fields` only names an
edit. It never decides whether anything matches.
