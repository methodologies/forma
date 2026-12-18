# Investigate a change as a coding agent

A notifier receives a new field on every request. It may now be able
to distinguish a retry from a snooze. Find the earlier decision
about filtering duplicates before you edit the software. In your
project, use the team’s words for the behaviour at risk.

A team can add this line to the repository instructions its coding
agents already read.

> Before changing behaviour, run `forma guide agent` and `forma impact` with the affected paths. Report any finding the change puts in doubt.

Choose the smallest task that can change the decision. Use
[`forma guide flows`](flows.md) to pick one. For example, use
`forma guide flows discovery` when two histories fit the same report.
Each guide names what to inspect, what to write with authority and
where to stop. A review can end with a file and a decisive step.

## Read first

Work inside the assigned project. Preserve local changes and existing
histories. For a strictly read-only assignment set `FORMA_INDEX=off`
before navigating. This leaves Forma’s ignored index alone. Delegated
`forma intent` commands can still refresh Intent’s index.

1. Confirm the project with `forma areas`. Set `--project DIR` when
   needed. If the assignment names a file, start with `forma impact FILE`.
   For the current Git change use `forma impact` or `forma impact --base REV`.
   Keep `--area` and branch selections out of a project-wide assessment.
   Read `affected[].checks` for the Checks reached through each experiment.
   `links` can be empty when no Intent record or tied test changed directly.
   Inspect `unused`, `missing`, `issues` and `unresolved` in the JSON. Check callers
   and other possible senders in the software itself.
2. If the assignment names a behaviour, look up its participants in
   `forma system`. Use `forma component ID` to find that response and
   `forma behaviour COMPONENT/ID` to read it. Follow a lasting assertion
   with `forma claim COMPONENT/ID`. Check the origin before treating it
   as an owner’s promise. Follow an exchange with `forma system ID`. If the
   team has yet to declare the system, browse `forma view --tree`.
   Use a full path when several areas have a theory of the same name.
3. Open `forma read THEORY --finding ID`. Read **Reopen** and follow
   `forma read THEORY EXPERIMENT --run NAME` to the cited result.
   Identify the first decisive step. Check which fields the program
   supplied and which the model inferred. Follow a retained contrast
   by name to distinguish an earlier failure from today's answer.
4. Read `forma handoff THEORY --json` for scope, assumptions and limits.
   For a relevant Intent Check, read `forma handoff CHECK --json` and
   the owning record. Use `forma subject TYPE:ID` if a term crosses
   components. Compare the meanings before combining results.
5. Look for changes with `forma review` and open connections with
   `forma gaps`. Pick the smallest history that would distinguish
   the competing explanations.

## Work within the assignment

For a read-only review return the relevant conclusions, uncertainty
and next discriminating experiment. For an authorised investigation
inspect the native source and use `trial` to test a variation. Make
the scenario reachable. Introduce a plausible fault and check whether
the expected property catches it.

Inspect adapters and their effects before executing them. Use
`--allow-exec` only when the assignment permits running the code.
With permission to test but no permission to save a run, use
`forma trial THEORY EXPERIMENT --allow-exec` for a drive test.
It executes the driver and leaves the evidence alone. A trace checks
a file. Use `forma observe THEORY EXPERIMENT [OTHER] --allow-exec`
for fresh observations when the experiment declares a recorder.
Compare the payload with what the recorder retains. An added field can
change both files without distinguishing the two fresh executions.
To compare a previous drive test with today's driver, use `forma replay`.
Both `observe` and `replay` leave the saved evidence alone. For an
authorised update, rebuild compiled adapters first. Inspect and replace
a recording deliberately with the project's recorder. Save new results
with `forma run THEORY EXPERIMENT --name NAME`. A drive test also
requires `--allow-exec`. See `forma guide observe`. Keep credentials, private traces and
production data out of saved inputs and exports.

## Organise the reading

Read `forma view --tree` and the project's `forma/view.json` before
choosing where a theory belongs. Use `forma guide navigation` for the
file format. If the project already names components and domains,
follow both routes. Put a new theory where a reader who knows only
the software could find it. Verify the result from a second route,
such as a related Check or file. Retire obsolete labels when a theory
moves. Leave computed memberships to Forma.

Keep an independently governed program in its own root. Describe
the host behaviour it relies on as local premises. Verify that the
platform's Checks, subjects and files stay outside the program.

## Write declaratively

Use declarative titles, headings and prose by default. Name the subject
in the project's language. State the behaviour under test, including a
condition that matters. Reserve a conclusion for a finding supported
by results. Keep uncertainty explicit. Avoid question titles, prompts
to the reader and rhetorical questions.

| Artefact | Example |
| --- | --- |
| Theory title | Duplicate changes after a lost reply |
| Context | A client can retry after the server has already applied the change. |
| Experiment statement | The server applies the change at most once across both attempts. |
| Finding | In this model, the retry applies a second change when the server never records the key. |
| Open limit | The provider’s actual retention period is unknown. |
| Reopen | A retry can outlive the key or race the first attempt. |

For a witness, state the history that can occur. For a deliberate
fault, state the property being challenged and name the expected
violation in the control. A counterexample can be the intended result.
Keep the wording of an existing Check or a recorded input intact.

## Maintain the theory

Reuse an existing participant or interaction in `about`. If the team
needs to follow a new exchange, declare it in the owning area's
`system.json`. Refer to the authoritative Intent record where
available. Use `forma read THEORY --model ID` to see which other
models rely on this one. Keep the program observed distinct from
the model's prediction. See `forma guide system`.

## Keep the component’s account useful

Give a response a declarative title and describe the event, the
conditions and what a caller can observe. Look for an existing account
in `components/ID/` beside `system.json`. A claim belongs there when
it would matter after replacing the investigation. Keep one home for
it, even when several behaviours or theories rely on it. Cite the
authoritative Intent Check when available. Without Intent, record the
local origin. Reserve `requirement` for a commitment the owner has
made. A passing test cannot turn a hypothesis into a commitment.

Let an experiment name the behaviour alone if it tests a temporary
prediction. A model can interpret a broader claim through `refersTo`.
Explain the narrower scope. Use `--supports` or `--challenges` on a
finding only after reading the evidence against that claim. An
expected counterexample can challenge a claim. A passing test of one
case leaves other cases open. See `forma guide accounts`.

## Keep the evidence reproducible

Give each experiment its own file and a declarative `statement`.
A search or proof belongs in `analysis/`, a mapping in `refinements/`
and a trace or drive test in `conformance/`. Read the declared source in `theory.json`
and the premises in `vocabulary.json`. Use `forma guide model` for
a first example. `forma guide checks` gives the fields for each
file and the `expect` values. `forma guide evidence` explains
what counts as a result. For the Spock language itself, Spock
0.18.0 prints its own reference with `spock skill`. No installation
of that text is necessary.

Use `forma run THEORY EXPERIMENT… --name NAME` for evidence worth
keeping. Group the experiments that make one point. Use a name such
as `retry-after-expiry`. Keep routine repetitions in `trial`. See
`forma runs THEORY` for the reasons each run remains. Inspect the
selected property, native answer, unchecked obligations, observations
and limits.
Record a finding with `find`. State what would reopen it. When the
argument uses another finding, cite it with `--from THEORY#FINDING`.
Use the reference from `handoff` or the full theory path from `areas`.
A bare name must be unique across the whole project. Keep the local
experiments in `--on`. Keep a useful counterexample even when it complicates the
proposed change. If the team reverts the change, inspect `forma prune THEORY`.
Use `forma keep THEORY NAME --because TEXT` to preserve an earlier
result that still explains a decision.

## Review an existing conclusion

When authorised to maintain the theory, use `forma confirm THEORY
experiment ID --because TEXT` for a reviewed change of interpretation
with matching native inputs. State the reason the saved evidence still
applies. Read affected findings and Check links separately. Only confirm
a finding or link after verifying its reasoning and scope. Leave an
open item when the evidence or your authority is insufficient.

## Return the decision to the owner

Give the theory path, experiment ID and run name, the first decisive
step, the premises and the remaining gap to the software. Report the
outcome of `forma review --strict` and any unexamined area. Distinguish
a changed observation from a changed explanation. A change to one
request can separate a pair of histories while other pairs remain
indistinguishable.

For projects that use Intent, `forma intent drift` compares recorded
source stamps. `forma intent checks --list --base HEAD` lists Checks
for uncommitted work in Git. These are delegated commands. They can
refresh Intent’s ignored index. Other Intent commands can edit records
or write a form. Use `forma intent --help` and stay within the assignment.
Forma’s own `find`, `link` and `confirm` write under `forma/`.
`unlink` removes a Check link. Use `context COMPONENT` to inspect
the current and saved wording. With authority to update the account,
review every reference before `context COMPONENT --save`. It replaces
the component’s sealed `intent.json`. Saving after removing the last
reference clears the saved words. Commit the file with the account.

Read proposed wording against the shortest counterexample. Keep the
same actor, event and moment in the model, the finding and the reply.
For example, the service may have stopped accepting payments while
it can still settle a payment it accepted earlier. Identify which
event the customer can still observe.

If the work uncovers a possible commitment, return the draft from
`forma propose`. Leave acceptance, residual risk and application of
an Intent Check with the responsible person.
