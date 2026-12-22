# Work on a theory as an agent

This guide is for a coding agent, and for whoever gives one an assignment.
It says what to read, what needs permission, how to judge evidence and what
to return.

An agent can produce a convincing argument faster than anyone can check it.
Everything here serves one aim. The person who receives your work should be
able to see, in a minute, what was really shown.

[Authority](#know-your-authority) · [Read first](#read-first) ·
[Judge](#judge-the-evidence) · [Write](#write-what-the-assignment-allows) ·
[Maintain](#maintain-a-conclusion) · [Return](#return-the-decision) ·
[Example](#example-of-a-return)

For one bounded task, choose from [`forma guide flows`](flows.md) instead.
Each names its inputs and its stopping point.

## Know your authority

| Action | Needs |
| --- | --- |
| Read anything, run `generate`, run `trial` on a search, a proof or a recording | The assignment |
| Leave the disk untouched while reading | `FORMA_INDEX=off` on every lookup. `forma intent` can still refresh Intent's own index. |
| Run a driver or a recorder | Permission to execute project code, isolated data and `--allow-exec`. Read the program first. |
| Edit definitions, save runs, findings or links | Permission to maintain the theory |
| Remove files with `prune --apply` | Permission to remove exactly those files |
| Edit Intent, decide a requirement, accept a proposal | The owner. Return a draft. |

If the assignment does not settle one of these, do the part it does settle
and say what is missing. Keep other people's edits and all saved histories.
Never edit a sealed record. Keep credentials, private traces and production
data out of saved inputs.

## Read first

1. Confirm the project with `forma areas`. Use `--project DIR` when the
   answer surprises you.
2. Find what the work touches. For files, use `forma impact FILE FILE` with
   all of them. For uncommitted edits in Git, use `forma impact`. Leave out
   `--area`, because a theory elsewhere in the project can depend on them.
3. In `forma impact --json`, read `affected[].checks` for Checks reached
   through experiments. An empty `links` only means that no Intent record
   or tied test is named directly. Read `unused`, `missing`, `issues` and
   `unresolved` before you call a list empty. Then search the code for
   callers and senders that nobody declared.
4. For a component, read `forma component ID`. Read each assumption with
   `forma assumptions ID`, and compare the change with what would make it
   false.
5. For a finding, read `forma read THEORY --finding ID`, then the command
   it prints for the result that bears on your change.
6. Read `forma handoff THEORY --json` for scope, assumptions and limits. For
   a Check, read `forma handoff CHECK --json` and the whole Intent record.
7. Read `forma review` for outstanding work and `forma gaps` for what the
   argument leaves open.

When two theories use one word, compare its meanings with
`forma subject TYPE:ID` before you combine anything.

## Judge the evidence

Do this for every favourable result you are about to rely on or report,
your own included.

1. **Read the exact property.** `forma read THEORY EXPERIMENT` prints it
   under **Checked**, below the author's words. If the two differ, say how.
   What stands under **Not decided** is open, whatever the outcome says.
2. **Read what cut the search short.** Every such line stands under the
   result.
3. **Read what was assumed.** Separate what the tool assumed, in fairness
   and constants, from what the author assumed, in words. No result
   supports an assumption of its own experiment.
4. **Find what broke it.** The result names its witness and its faults. If
   nothing here breaks the property today, try to. A property that you
   cannot break may be saying nothing.
5. **Ask what was observed.** A model is evidence about a model. Look for a
   recording or a test of the program the decision is about, and for the
   fields only the model supplied.

Never call a design verified, proved or safe. Say which property of which
model holds, within which limits and under which assumptions.

## Write what the assignment allows

**Choose the home of each sentence.**

| Sentence | Home |
| --- | --- |
| What a component does | `components/ID/behaviours/NAME.json` |
| What must be true of it, and would matter without this model | `components/ID/properties/NAME.json` |
| What it takes for granted, with `failsWhen` | `components/ID/assumptions/NAME.json` |
| A prediction about one experiment | The `statement` of that experiment |
| What you concluded | A finding |

Look for an existing entry before you add one. Leave `origin` out, or say
`hypothesis`, unless an owner has made the commitment. A passing test
changes no origin. Cite an Intent Check where one exists. The fields are
in `forma guide accounts`.

**Build the smallest experiment that could prove you wrong.** Give the
property a definition of its own and bind it. Put what the design relies on
into `assumes`, not into a comment. Add a witness for the case that matters
and a fault for each protection. `forma guide model` and
`forma guide checks` give the method and the fields.
`"$FORMA_SPOCK" skill` prints the reference of the modelling language.

**Try before you save.** `forma trial` compares its answers with saved ones
and records nothing. With permission to save, group the experiments that
make one point under one name. If the design fails and the change is
undone, keep the failure with `forma keep THEORY NAME --because TEXT`.

**Never bend the record.** Do not change an expectation to make an
unwelcome answer expected. Forma keeps the surprise beside the answer, and
the next person sees both.

**Put a theory where somebody will find it.** Read `forma view --tree` and
place it where a reader who knows only the software would look. Keep an
independently governed program in its own root.

## Maintain a conclusion

- After a change in meaning with the same execution, confirm the experiment
  only if the evidence still applies. Give the reason.
- Look at findings and Check links one by one, after their experiments.
- After a change to the program, a rerun of a saved recording proves
  nothing. Use `forma observe` or a drive test.
- An expected failure can change its cause and keep its outcome. Read the
  step that failed again before you confirm anything that rests on it.
- Leave an item open when the evidence or your authority does not settle
  it. An open item is a result.

## Return the decision

Give the owner these, in this order. Leave none of them out because it is
unwelcome. For somebody who wants a short answer, give the first, the second,
the fourth and the last, and say that the others are ready.

1. The decision, and what your work says about it in one sentence.
2. The decisive step, with the theory, the experiment and the run.
3. The property as it was checked, beside the statement in words, and who
   wrote each.
4. What was assumed, and what would end each assumption.
5. The bounds of the model, and each line that cut the search short.
6. The fault that broke the property, or that you found none.
7. What was observed of the program, or that nothing was.
8. The outcome of `forma review --strict` and of `forma gaps`.
9. What you did not look at.

If the work uncovered a possible commitment, add the draft from
`forma propose`. Acceptance, the remaining risk and the application of a
Check stay with the responsible person.

## Words

State the subject in titles, and what must hold in statements. Use the
project's own words. Keep an unknown visible, with its object. Leave the
wording of a Check or a recorded input alone.

| Artefact | Wording |
| --- | --- |
| Theory title | Duplicate changes after a lost reply |
| Property | One request changes the server at most once, however often it arrives. |
| Assumption | The server can recognise the request throughout the retry window. |
| Fails when | A retry can arrive after the key expires or after the server loses its store. |
| Experiment statement | The server applies the change at most once across both attempts. |
| Finding | In this model, the retry applies a second change when the server never records the key. |
| Open limit | The provider's actual retention period is unknown. |

## One line for a repository

Add this to the instructions your agents already read.

> Before changing behaviour, run `forma guide agent` and `forma impact` with the affected paths. Report any finding the change puts in doubt.

## Example of a return

An agent was asked whether keys can expire after one hour.

> **Not on this evidence.** The finding `delivery#retention` says that
> recording the key with the change prevents a second change. It rests on
> `once`, `retry` and `forget` in run `lost-reply`.
>
> `once` checked `self.changes <= 1` over four states. In words, one request
> changes the server at most once. The author of the theory wrote both.
>
> It assumes that the server can recognise the request throughout the retry
> window. That ends when a retry arrives after the key expires, which is
> what the proposal would allow.
>
> The model covers one client and two attempts, and it has no clock. No
> line cut the search short. `forget` breaks the property at step 4 by
> never recording the key. No program was observed.
>
> `forma review --strict` is clear. `forma gaps` lists one missing
> refinement. I did not look at how late clients retry. The logs of the
> gateway could settle it.
