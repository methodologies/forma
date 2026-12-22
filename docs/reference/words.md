# Words in the output

The words Forma prints, in the order you are likely to meet them. What a
command prints about your project, or the Explorer shows, is a **reading**.
Look a word up when a reading uses it. The
[specification](../../spec/SPEC.md) gives the rules behind them.

[The parts of a project](#the-parts-of-a-project) ·
[Reading a line](#reading-a-line) · [The sentence](#the-sentence) ·
[Outcomes](#outcomes) · [The properties](#the-properties) ·
[The search](#the-search) · [Histories](#histories) · [Models](#models) ·
[Witnesses and faults](#witnesses-and-faults) ·
[Recordings and drive tests](#recordings-and-drive-tests) ·
[States](#states) · [Changes](#changes) · [Reviews](#reviews) ·
[Parts that cannot be read](#parts-that-cannot-be-read) ·
[Left open](#left-open) · [Components](#components) ·
[Positions and origins](#positions-and-origins) ·
[The reach of an edit](#the-reach-of-an-edit) · [Kept runs](#kept-runs)

## The parts of a project

A component keeps behaviours, properties and assumptions. A theory names the
ones it uses and tests them with experiments on its models. It keeps the
answers in runs. A finding says what the answers mean for the component.

| Word | It is |
| --- | --- |
| **Component** | A part of your software that the project declares under a name |
| **Behaviour** | An entry of a component that describes one response somebody outside can observe |
| **Property** | A statement about the histories of a component that can turn out to be false |
| **Assumption** | A statement about the surroundings that a property rests on and that the component cannot make true by itself |
| **Theory** | The folder of one investigation, with its models, experiments, runs and findings |
| **Model** | A file that gives the states a system can start in and the steps that change them |
| **Experiment** | A file that puts one statement to the test. It searches a model, proves a property, compares two models, checks a recording or tests a program. |
| **Answer** | What the tool established for one experiment. Its **outcome** is one word. |
| **Run** | A set of answers saved under one name, with the exact files behind them |
| **Finding** | A conclusion somebody drew from saved answers, with the reasons and the event that would reopen it |

## Reading a line

A **binding** ties a term of a theory to a line of a model. The signs below
stand in most lines.

| Sign | It means |
| --- | --- |
| `·` | Separates one fact from the next. |
| `[…]` | The state of the item today, or its result with the run that gave it. |
| `once @ lost-reply` | The answer to the experiment `once` in the run `lost-reply`. |
| `delivery#retention` | The item `retention` of the theory `delivery`. |
| `queue/entry-kept` | The entry `entry-kept` of the component `queue`. |
| A label before a command | What the command shows. |
| `…` | Something was left out. The line says where the rest is. |
| `[["Ana",1],["Ben",2]]` | A map of the model, one pair for each key with its value. |
| `\u001b` | A control character in somebody's text. It is shown and has no effect. |

## The sentence

| Word | It introduces |
| --- | --- |
| **Under test** | The statement of the experiment. The result can go either way. |
| **Expected to fail** | A statement whose author expects to see it refuted. The result says the opposite of the sentence. |
| **Scope** | What the result covers. |
| **Limit** | What the author left out. |
| **Examines** | An entry of a component that the result can speak about. |
| **Assumes** | Something the experiment took for granted. The result cannot show that it is true. |
| **Fails when** | The event that would end the assumption above it. |
| **Stands for** | The entry of a component that a term of the theory expresses. |
| **Meanings** | The terms of the theory that the result was read with. |
| **About** | The components and interactions a theory concerns. |
| **as run** | The words as they were when the result was made. The reading of an experiment marks a line in this way only when today's are others. |
| **Preserves**, **Hides** | What a comparison of two models keeps in sight, and what it leaves out. |
| **Reopen** | The event that calls for another look at a conclusion. |
| **Cited results**, **Evidence** | The answers that a conclusion rests on. |
| **Cited by** | A finding that rests on this answer. |
| **From** | Another conclusion that this one builds on, often one of another theory. **Now** below it gives what that one says today. |

Several results can share a condition. **All answers here**, **All
experiments here** and **All cited results** stand over the ones that hold
for each of them, and a heading with names over those that hold for these
alone. **Look first at** ends a trial or a run and names the answers that
need attention. A **trial** saves none of them.

A **Check** is one statement in Intent that an observation can refute.
Experiments bear on it and do not decide it.

| Word | It introduces |
| --- | --- |
| **Intent Check**, **Linked Check** | The Check that a link names. **Linked experiments** are the ones the link counts on. |
| **Holds when**, **Fails when**, **Limits** | What would establish the Check, what would refute it, and what it leaves open. |
| **at linking** | The words of a Check as they were when somebody linked it. Today's can differ. |
| **Saved claim** | The words of a Check as a component last kept them, where it can no longer be read. |
| **Relies on** | Another record in Intent that the reason for a link depends on. |
| `realises`, `formalises`, `described-by` | An entry of a component refers to a commitment. A behaviour carries it out, a property makes it exact and an assumption is only described there. |
| **Tests named by Intent** | The tests tied to the Check. Their results are elsewhere. |

## Outcomes

An outcome is one word about one experiment. The operation says what the
experiment does.

| Operation | It |
| --- | --- |
| `check` | Searches the states a model can reach. |
| `prove` | Shows step by step that a property is kept. |
| `refine` | Compares a detailed model with a simpler one. |
| `trace` | Checks a recording against a model. |
| `test` | Lets a model choose the calls to a program. |

| Outcome | It means |
| --- | --- |
| `no-counterexample` | The search finished and found no history that breaks a property. |
| `counterexample` | The named property is false in the model. In most cases a history shows where. |
| `witness` | The history that was asked for can happen. |
| `proved` | The property holds in every state the model can reach, under the assumptions of the model. |
| `matches` | The model allows everything that was observed. |
| `diverges` | From the step that is named, no history of the model fits the observation. The software, the model or the observer can be wrong. |
| `inconclusive` | The statement is neither shown nor refuted. The line below says why. |

| After an outcome | It means |
| --- | --- |
| `as expected` | The author wanted this outcome. A list says so only where the word sounds like a failure. |
| `expected …` | The outcome that did not come, with the property or the witness it was about. |
| `does not reach …` | The experiment looked for a witness, and from at least one first state no history gets there. Nothing else is refuted. |
| `violates …` | A property that the history breaks on the way. |
| `restricted by …` | The search was [cut short](#the-search). |

## The properties

Each property has a kind, which says what would break it.

| Kind | It is broken by |
| --- | --- |
| `invariant` | One reachable state in which it is false |
| `inductive` | A first state in which it is false, or a step from any state in which it is true to one in which it is false |
| `step property` | One step that it forbids |
| `initial state` | A first state in which it is false |
| `safety · always` | One history in which it stops being true |
| `reachability` | A first state from which no history gets there |
| `liveness · eventually` | A history that can go on forever without getting there |
| `liveness · always eventually` | A history that from some point on never gets there |
| `temporal` | A history that contradicts the formula shown. If the formula is about all that can follow, a state from which it fails. |
| `refinement` | A first state or a step of the detailed model that the simpler one does not allow, or a turn that the simpler one demands and the detailed one can miss |
| `deadlock` | A state from which nothing can happen |

| Word | It means |
| --- | --- |
| **Checked** | The exact property the tool was given, with the file and line. `the same properties as once` points to the experiment `once` above. |
| **Not decided** | A property the tool was given and did not settle. The result says nothing about it. |
| **Checked as** | The exact property, below the words of a component's property. |
| **In** | The experiments whose result says this. |
| Checked for …, not for these words | The experiment checked the words of another entry only. |
| Not decided for …, not for these words | The experiment asked about the words of another entry only, and left them open. |
| **Broken by** | The experiments whose result shows this property false today. |
| **With** | The values this run fixed for the constants of the model. |
| **weak fairness** | An action that stays possible is assumed to happen in the end. |
| **strong fairness** | An action that keeps becoming possible is assumed to happen in the end. |
| `… for all p: Proc` | The turn is assumed for each value of that type. |

## The search

| Word | It means |
| --- | --- |
| `distinct states` | How many different states the search reached. |
| `generated` | How many it reached in all, with repeats. |
| `depth` | The most states on the shortest way to any of them. |
| `obligations` | The parts of a proof, each settled by itself. All have to succeed. |
| **Failed** | An obligation that does not hold, with the state before the step and the one after it. The system may never reach the first. **At the start** stands over a first state that lacks the property, and **In this state** over one that the inductive properties allow and another property forbids. |
| `unchecked requirements` | Properties the tool did not get to. They stand under **Not decided**, with every other one the result leaves open. |

Some models tell the search to stop early. Then a clean result says less
than it seems, and one of these lines stands below it.

| Line | What it leaves open |
| --- | --- |
| Only constants that satisfy … were tried | Every other value |
| Where … is false, the search goes no further | Everything that follows such a state |
| After a step that breaks …, the search goes no further | Everything that follows such a step |
| One state stands for every renaming of … | A difference between the names |
| The model may stop in … | Nothing about its properties. Stopping there was not reported. |
| The constants do not satisfy …, so nothing was checked | Everything |
| The constants do not satisfy … together with the other assumptions, so nothing was checked | Everything. The proof does not say which of them is missed. |

A list shortens the first three to `restricted by …`.

## Histories

The **state** of a model is the value of everything it remembers, at one
moment. A **step** leads from one state to the next. A **history** is a
sequence of states that begins in a first state, each following from the one
before by one step.

A reading prints each step with its action and the values after it, and the
first state counts as step 1. One answer can hold several histories. The
tool's own line calls a history a run, as in `found a run in model forget`.
TLA+ calls it a `behavior`.

| Line | It means |
| --- | --- |
| `Trace`, above the steps | The history that breaks a property, or the state from which something cannot be reached. The operation `trace` is another matter. |
| `Witness`, above the steps | The history that reaches what was looked for. |
| `Recorded events`, above the steps | The lines of a recording. |
| `Path 1 of 2` | The first of two histories. `--path` chooses one. |
| `Loop to step 2` | The history goes on forever. It returns to step 2 and repeats from there. |
| `The last state stutters`, `via stuttering` | Nothing more happens. The history stays in that state forever. |
| First difference at step 2 | Two histories agree up to the step before. |

## Models

| Word | The model or its target stands for |
| --- | --- |
| `existing` | Software as it runs today |
| `proposal` | A design somebody wants to build |
| `prototype` | Software written to try the design |
| `alternative` | Another explanation or design, kept for comparison |
| `fault` | A design with one protection taken away on purpose |

`specification`, `design` and `implementation` say which folder holds the
file. A **model** is one entry in `theory.json`. A **target** is one `model`
block inside its file, so that several designs can share the same steps. The
tool's own line calls the target a model, as in `for model delivery`.
**Spock** is the model checker, the tool that searches a model. Its files
end in `.spock`.

**Built into the model** lists what a model takes for granted, with what an
imported model brings along. Every experiment on it rests on these too.

## Witnesses and faults

| Line | It means |
| --- | --- |
| **Witness for**, **Fault for**, **Control for** | The experiment this one supports. |
| `reaches … at step N` | The interesting history happens, and at which step. |
| `breaks … at step N` | The property failed once its protection was gone. |
| `looks for …`, `is expected to break …` | No result counts today. |
| `does not reach …` | The search ended without the interesting history. |
| `breaks nothing, expected …` | The property held although its protection was gone. |
| `…, not X` | It found something else than its author was after. |
| This experiment does not check … | The fault is meant for a property that the result beside it is not about. |

## Recordings and drive tests

A **recording** holds what a program did. In a **drive test** the model
chooses the calls, a driver passes them on and the replies are compared.

| Word | It means |
| --- | --- |
| **Observes** | The fields that every observation has to contain. |
| **Recording from**, **Program** | The component whose software was recorded or driven. |
| **Recorder**, **Declared recorder** | The project's program that makes such a recording, with its arguments. Only `forma observe` runs it. |
| **Driver settings** | The project's program that ran in a test, with its arguments. |
| **Recorded file** | The recording that the model was checked against. |
| **Watched at run** | The files the experiment follows, as they were when it ran. |
| `N of M observations match` | How far the model could follow the recording. |
| The model fills in steps that nobody recorded | The model needs these steps between two lines. Nobody saw them happen. |
| First divergence at line … | From this line on the model cannot follow. The next sentence says why, and what the model has where the recording has something else. |
| At most one model state fits a step | The recording says exactly where the model was. |
| Up to N model states fit the same step | The recording cannot tell these cases apart. |
| **Missing required fields** | Fields the experiment asked for and did not get. |
| **Unobserved model fields** | Fields the model has and the recording does not. Their values come from the model. |
| `seed` | The number that starts the random choice of calls in one episode. The same seed need not bring the same calls back. |
| `episode` | One series of calls after a reset. |
| `original failure` | The episode in which the disagreement was first seen. |
| `reduction attempt` | A shorter episode, tried to find the smallest one that still fails. |
| `Covered A/B actions` | How many of the model's actions had a reply that agreed. |
| **Actions outside coverage**, **Fields outside coverage** | The ones that no call used and no reply held. |
| **Requested without agreement**, **No recorded request** | In the Explorer, an action that was called although no reply to it agreed, and one that no call used. |
| `coverage gate failed` | Every reply agreed, and a part of the model is missing. More seeds or steps can reach an action. Only the driver can supply a field. `coverage = partial` in the test block accepts either. |
| **Spock report** | The tool's own words about a disagreement. |
| **Saved**, **Fresh** | The recording on disk and the one just made. |
| **Fresh recordings** | Two recordings just made, compared with each other. |
| **Changed since recording** | In a replay, an input that is no longer what it was. |

## States

The state of an experiment says whether its saved result can still be used. It
says nothing about whether the result was welcome. The state of a model is
[another matter](#histories).

| Of an experiment | It means |
| --- | --- |
| `current` | The outcome is the expected one. Nothing the experiment uses has changed since, or somebody has confirmed it after the change. |
| `review` | The result still belongs to these inputs. Something it was read with has changed. |
| `stale` | The inputs have changed since the run, or the saved answers cannot settle the matter. The line below says which. The answer need not be wrong. |
| `unexpected` | The outcome is not the one its author expected. |
| `unanswered` | It has no saved result. |
| `blocked` | Something it needs is missing or cannot be read. |

| Of another item | It means |
| --- | --- |
| `reopen` | A conclusion rests on something that has changed. |
| `review`, on a link to a Check | The Check, its record, a tied test, a record it relies on or an experiment has changed. |
| `changed`, `unsaved`, `unavailable` | The words in Intent are different, were never saved or cannot be found. The same goes for a conclusion after **From**. |
| `open` | A theory has no experiment yet, or one lies in a folder that Forma does not read. |

| Of a result among the runs | It is |
| --- | --- |
| `selected` | The one in use |
| `previous` | The latest, although it no longer counts |
| `parallel` | One of several that were made apart. A reader has to choose. |
| `historical` | Any other |

## Changes

A review names what changed. Below it stand both versions of the words, the
earlier one and the one of `now`. An experiment has the earlier one
`as run`, a linked Check `at linking` and a finding `as cited`.

| Reason | What changed |
| --- | --- |
| `source` | A file of the model |
| `experiment` | The experiment's own file. The names after it are the fields. |
| `model`, `subject` | The description of a model, or a term of the vocabulary |
| `component` | A behaviour, property or assumption of a component |
| `system` | A participant or an interaction |
| `watched file` | A file the experiment follows |
| `observation`, `driver`, `observed fields` | The recording, the driver, or the fields that have to be there |
| `Spock target`, `entry file`, `refinement mapping`, `test selection`, `operation` | What the experiment asks the tool to do |
| `Spock version`, `solver`, `execution protocol` | The tools |
| `dependency order` | The order in which the terms are declared |
| `Check text`, `owning record`, `section` | The Check in Intent, the record it stands in, or the part of that record around it |
| `method` | How the owner applies the Check |
| `test ties` | The tests that Intent ties to the Check |
| `relied-on records` | Another record in Intent that the reason for the link depends on, or one of its Checks |

| Line | It means |
| --- | --- |
| **Shared change** | One edit put several experiments into review. |
| `… changed` | This field changed and holds no sentence to compare. |
| **First source change** | The first line of the model that is not what it was when the run was made. |
| **Changed since run** | The program changed after this recording was first judged. |
| **Changed since this run** | What the run used or was read with and is no longer the same. |
| **Selected today** | The run in use. You are reading another one. |
| **Current declaration** | The file of the experiment as it is today. |
| Same result as run …, Differs from run … | A trial or a new run compared with a saved one. |
| The expectation changed | That run surprised its author. The expectation was edited afterwards. |
| Run … found … for the same inputs | An earlier run of the same inputs found something else. |
| The failure moved | Two answers failed as their author expected, on different steps or properties. Ask whether this is still the failure the statement is about. |
| `… was judged again, with the same conclusion` | Somebody confirmed or rewrote the cited finding. What it concludes has stayed. |
| **Recorded at** | Where the theory was when this result was made. The result still applies. |
| `assumed fairness` | In a comparison, the two answers assume different turns. |
| **Positions removed** | Properties or assumptions that the new version of a finding no longer judges. |
| **Experiments no longer cited** | Experiments that the new version of a finding no longer rests on. |
| **Previous limit**, **Experiments no longer linked**, **Dependencies removed** | What a Check link held before it was replaced. |

## Reviews

Somebody read an item again after a change, kept it and gave a reason.

| Line | It means |
| --- | --- |
| **Confirmed** | The item stands as it is, for the reason given. |
| **Previously confirmed** | It was confirmed once, and something has changed again since. |
| **Settled on** | An earlier review already covered these changes. |
| **Reviewed interpretation**, **Reviewed** | The reason, the day and the changes of a review that came with a cited answer. |
| **Same review note** | One reason that covers several cited answers. |
| **Earlier judgement** | A review that an earlier version of the finding rested on. |
| **Observed fields reviewed in** | The run in which somebody judged that a recording has other fields than before. |
| **Recorded comparison** | An answer that the review weighed, with its run, its outcome and the start of its digest. |

## Parts that cannot be read

Something can be out of reach without anybody having changed it. These lines
keep that apart from something that does not exist.

| Line | It means |
| --- | --- |
| Not searched, because it cannot be opened | A folder of the project that this reader may not open. A theory or a component that seems to be missing can be there. |
| its words cannot be read here, or **Unavailable** in the Explorer | The entry has gone or is damaged. Its address is all that is left. |
| The declaration needs a repair, so something may be missing here. | An import or a name leads nowhere, or two lists contradict each other. The lines above hold what can still be read. |
| **Incomplete** | A connection that could not be followed. Whatever it leads to is missing here. |
| No dependency was found. A part below could not be read, and it may lead here. | Nothing that can be read names the file. The part named below might. |
| findings outside this selection | The entry belongs to a `forma/` folder that `--area` left out. Nobody looked there for a finding. |
| This record is not in today’s form. Assumptions it names may be missing here. | An earlier release made the record and named its assumptions in another place. The record itself still holds them. |

## Left open

A gap is something the argument does not show. It can be intended.
`forma gaps` lists them, and other commands count them.

| Kind | Counted as | It means |
| --- | --- | --- |
| `fault` | 1 result nothing has broken | No result that counts today shows that the property can fail. |
| `control` | 1 fault aimed at another property | A fault is meant for a property that the main experiment does not check. |
| `assumption` | 1 assumption that nothing could end | A term says nothing about what would make it false. |
| `property` | 1 property nobody examined | A theory states a property for itself and has no experiment on it. |
| `boundary` | 1 comparison that ends at another | Two comparisons meet in one file. Nothing shows that the models on the two sides behave alike. |
| `check` | 1 linked Check without a result | No experiment linked to the Check has a result that counts. |
| `conformance` | 1 model nobody observed | A model stands for software, and no recording or test answers for it. |
| `refinement` | 1 model without a comparison | No comparison with a simpler model has a result that counts. |

| Heading | Counted as | It lists |
| --- | --- | --- |
| Stated, and examined nowhere here | 1 property nobody examined | Properties of a component without an experiment or a judgement |
| Taken for granted, and examined nowhere here | 1 assumption nobody examined | Assumptions of a component that something relies on and nobody tested |
| Each of these rests on the next | 1 circle of reasons | Entries that support each other in a ring |
| Outside the declared theories | 1 part no theory mentions | Participants and interactions. A theory names the ones it concerns in `about`. |

**Part of this project cannot be read.** This line stands in place of the
second table. What cannot be read could hold the missing experiment. A
request for one theory or one `forma/` folder leaves the table out as well,
and says that it shows only in the whole project.

**Left open** also introduces a doubt about one answer. The answer does not
say what it checked, or Forma now reads its report differently. In the
Explorer the same words stand over the limits of a result or a link.

## Components

A component has a responsibility and three kinds of entry. A **behaviour**
says what it does, a **property** what must be true of that, and an
**assumption** what it takes for granted.

| Word | It introduces |
| --- | --- |
| **Related behaviours** | Behaviours of other components that name this one. |
| **Expected by others** | Assumptions of other components that name this one. |
| **Would follow from** | A property of another component that would make the assumption true. |
| **Assumed by** | The properties and experiments that rest on the entry. |
| **Related finding** | A finding that takes no position on the entry. |
| **Cites** | The kinds of evidence behind a finding, with the software observed. |
| **Stated in** | A theory with properties or assumptions of its own. |
| **Component entry** | The entry that a term of a theory stands for. |
| **Used in** | Another theory whose experiments use the term. |
| **Through** | The parts of the component that a theory is about. |

## Positions and origins

A finding can take a position on a property or an assumption.

| Words | They mean |
| --- | --- |
| supported by 1 finding | A current conclusion speaks for it. |
| challenged by 1 finding | A current conclusion speaks against it. |
| 1 finding to reconsider | The conclusion is open again. |
| no finding yet | Nobody has concluded anything about it. |

The origin of a property says whose sentence it is.

| Origin | Shown as | It is |
| --- | --- | --- |
| `requirement` | Owner requirement | What the person responsible asked for |
| `constraint` | Design constraint | A rule the design has adopted |
| `observation` | Observation | An inference from the software as it works today |
| `hypothesis` | Hypothesis | A sentence nobody stands behind yet |

## The reach of an edit

`forma impact` lists what depends on the files you name.

| Line | It means |
| --- | --- |
| **Taken for granted about these files** | Assumptions that rest on one of the files. |
| **Check links** | How many Checks an edit can reach, through an experiment or directly. |
| **Component accounts to reconsider** | Entries that an edit can make false. |
| asks for a new run, asks for a review | What an edit to the file would call for. |
| reconsider via … | The finding rests on another one that the edit reaches. |
| **Declared inputs** | The places that name the files. |

## Kept runs

`forma runs` gives under each run the reasons for which it stays. The rule
behind each is under [Retention](../../spec/evidence.md#retention).

| Line | It means |
| --- | --- |
| **Contrast** | A saved run kept because its difference is worth seeing. **Also in this run** names its other experiments. |
| **Goes with it** | What a reader can no longer see once this run is removed. |
| **Earlier statement** | The words that a removed review was about, where the experiment now says something else. |
