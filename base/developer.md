# Holding the developer’s role

A developer determines which account of the design the owner can stand
behind. An agent can hold that role within an explicit delegation. Keep
the distinction between interpreting a requirement and choosing a new
one clear, especially when the choice would make a difficult result
easier to accept.

## Choose the work

Start with the effect the owner cares about. Identify who could observe
the loss, what they would observe and when the design promises protection.
Decide how much evidence the decision needs.

Use an [examination](examine.md) to pursue a specific concern. Ask the
author to explain how it could fail and to provide the smallest model in
which the failure makes sense. Read `./forma handoff NAME`. Inspect the
assumptions, omitted cases and recorded operation. If another model
excludes a reported failure, identify the first event it excludes and
what would justify that exclusion in the design.

A design argument gives you a separate means of assessing claims together.
Supply a brief. Say what survives interruption, which steps can overlap,
whose promises matter and what remains undecided. You can begin before
writing any native examination.

### When a Check supplies the expectation

Read `./forma checks CHECK` and `./forma handoff CHECK` with the full
Intent ID. Compare the failure conditions with the loss the owner means
to prevent. Keep each link’s explanation precise. A proof about a model
can leave part of the Check outside its scope. A test can exercise a case
that the model excluded.

Review changed dependencies separately for every affected connection.
A link renewal records your new assessment of relevance. Running a tool
cannot make that assessment. Keep the application of the whole Check
with the person responsible for the software.

## What the role is

For a design decision, base your judgement on the material Forma shows.
Check it against the brief, the cited sources and the owner’s instructions.
A model may contain an extra guarantee absent from the showing. Bring the
guarantee into the design or leave the decision open. If two readings
remain plausible, give the owner both, the behaviour that separates them
and your recommendation.

Keep a note of the basis of each confirmation and pick. Those decisions
record no reason. Cite the passage, source or owner’s statement and when
you received it. Identify your own recommendation as such. A ruling has a
`--basis` field. Use it for a pointer and one line describing any premise
from outside the record.

A later decision on the same subject and pin can supersede an earlier one.
The earlier record remains readable. Restoring an earlier meaning can put
a decision back in force. Allowances add. A repair that has met a ruling
stays met. Consider what someone will see when they return to the record
after a change.

Change the brief directly. Use a redirect or a decline to change the
restatement. Never edit an accepted design page or model by hand. An
unrecognised edit can invalidate the file and leave other work waiting
for restoration or a valid answer.

## How a decision is made

Read `./forma missing` for outstanding subjects. Use `./forma show KIND ON`
to see the material, choices and token. Use the same kind and subject with
`./forma decide`, the selected values and `--shown TOKEN`. If the material
has changed, read the new showing before deciding. Intake and allowance
decisions need no token. Use `--by` to give your name. Outside a terminal
also supply `--provider`, `--model` and `--session`.

Keep a separate session for decisions. Forma refuses a decision when it
recognises the session as an author of an answer through a receipt or its
local history. Once the records meet, an answer from a session that made
a decision loses its effect. See `decisions.md`, *Who decides*, and
`door.md`, *Sessions*.

## Intake

Start once with `./forma decide intake`. Record the situation and give
the scope in your own terms. The situation describes the project. Constraints
an agent must follow belong in the brief.

Look for work where a small model can expose a consequential interaction.
Concurrent updates, distributed effects and data integrity often reward
this attention. Screen layout, a changing price list or a numerical method
may need different evidence. An apparently cheap error can still matter
if it recurs or if a person cannot correct it in time. Review proposed
omissions in the restatement rather than silently discarding those passages.

Plan the allowance from the work.

- Count each submission that reaches the counted checks, including refused
  answers. Include corrections and repeated submissions after a tool failure.
- Estimate paths, starts and refusals for confirmed journeys, enabled
  questions for eligible rows and each unstruck misbehaviour’s own witness.
  Include phases where a projection exists and facts for Alloy. Allow for
  the separate lifecycle questions.
- For each applicable property on each model, count its base question,
  witnesses and faults. Allow for up to six reductions per surprise,
  weaker forms and isolated retries. Changes to a model can require a
  fresh round. A run due solely to versions spends no allowance.
- Time and memory limits apply to individual runs. An exhausted limit
  can leave `unanswered:QUESTION`. Spending is local to each machine.
  Two machines can each spend the allowance.

Use `./forma missing` and the skipped reasons in `./forma run` to refine
the estimate. The owner sets the cost they are willing to bear.
`Cadence` groups the decisions for attention. `Inbox cap` limits how
many appear in full. A later allowance can also adjust these settings.

## Confirm

A confirmation records that a unit faithfully represents the design you
intend to examine. A faithful restatement of a flawed design is worth
confirming. A quietly improved restatement can prevent you from learning
where the design fails.

Start with the part list. Read each group of stated entries in a part or
span against the passages it cites. A single unsupported entry can add a
guarantee to the entire group. Decline with the entry name, passage and
correction in `--words`. The agent needs those words to locate the error.

Judge each addition separately. An added action, claim, premise, boundary
row or surface row needs a reason. A claim can commit every later session
to examining behaviour nobody asked for. A premise about another party
needs a source or explicit owner support. An omission needs a reason the
excluded passage contributes no unresolved promise.

Read a lifecycle cell by cell, including initial and end phases. Follow
each move in the picture. An unintended refusal hides every failure that
needs that step. An unintended move can force models to admit a history
the design excludes. Lifecycle findings can block confirmation until a
Restate answer or a pick resolves the problem.

A journey should either be possible or be refused at the specified step.
Check the reason for the refusal. A generated journey offers a shortest
route to a phase that confirmed journeys have yet to reach. The route
ignores data guards and arguments. Confirm it only if some actual inputs
can take it. Models covering the part will have to reproduce it.

When no such inputs exist, identify the cell that should refuse, the
impossible guard or the missing distinction. Declining an offered journey
sends the part for repair. The agent answers the lifecycle page. The
generated journey itself is outside the agent’s control.

## Pick

A choice sets out two readings as journeys and gives a recommendation.
Follow the consequence of each through the remainder of the journey.
Read the cells the pick will fill. A preference between outcomes is
insufficient when the choice would also forbid a behaviour the owner
wants to permit.

Picking `a` or `b` confirms that journey as written. When the two differ
at one step, the other becomes a must-not journey with refusal at that
step. The pick carries the choice premise for claims that depend on it.
A ruling can revoke that carry while leaving the journeys and cells in
place. A new pick then becomes due.

There is no decline for a choice. When neither reading represents the
owner’s intent, state the requirement in the brief and have the choice
restated. An edit to a cited passage can lapse the pick while leaving
the underlying choice unresolved.

## Strike and carry

A premise matters because a design conclusion would be unsafe if it
failed. State an observation that would reveal the failure. “A reminder
for a single loan appears twice in the recipient’s log” gives an observer
a testable event. “The mailer is unreliable” leaves them guessing.

Use `./forma show carry ID` followed by `./forma decide carry ID` with
`--choice carry`, `--words` and the showing token. Use `--choice withdraw`
to withdraw. Group comma-separated premises only if a single falsifier
fits all of them or every strike keeps its supplied falsifier. A refused
group changes none of its members.

**World.** A strike, `strike:<part>/<row>/<item>`, states that a party
cannot exhibit one of the listed behaviours. Support it with a
[source](world.md) or an explicit assumption. Omitting the words keeps
Forma’s falsifier. Every claim on a TLC or Alloy model covering the part
then relies on that exclusion. A lifecycle model works at phase level.

**Stores.** `store:<part>/<row>` concerns what the named isolation permits.
Treat `unknown` as admitting every listed anomaly. A vendor default is a
lead. Confirm the actual setting in the brief before relying on it.
See [Stores](stores.md).

**Bounds.** Review `bound:<model>/<part or span>/<claim>` against the
claim. `bound:<model>` presents all outstanding bounds on that model.
Check for competitors, repeated work, demand beyond each limit and room
for the unstruck failures. A TLC `constraint` does not bound a liveness
claim. Alloy’s `steps` limits the histories. Phase-level evidence leaves
the data and guards open. If the interactions the claim needs are missing,
withhold the carry and ask for a better model.

**Shared work.** A span connects two parts through a shared event or
boundary. Seek a joint claim or journey examined on a model that covers
both. Carrying `span:<part>+<part>` takes responsibility for leaving that
interaction unexamined. It can remove a missing item without adding any
evidence.

**Independent support.** A carry with `--basis` needs an established claim
from disjoint parts. That claim can still depend on the same strike when
a single model covers both parts. Inspect its supporting models. If it
has no independent support, the carry lapses. The strike continues to
exclude the behaviour until withdrawn, revoked or no longer selected at
the current pin. Establishing the basis independently can restore the
carry. Accepting the basis claim’s risk cannot.

## Rule

A surprise is an answered design question whose outcome differs from the
expected one. Forma groups open surprises when the claims name a shared
premise under `Rests on` or their traces show misbehaviours of the same
world row. The grouping includes indirect connections. A group can
therefore contain different symptoms. It is ready for a ruling once each
surprise has an accepted explanation and its required reductions have run.

Use `./forma show rule DECISION` with the subject from the `rule:` item.
Read the rendered result before the agent’s explanation. Follow the first
discrepancy back to the brief, the underlying assumptions and the source
that would justify each step. A shorter trace is easier to examine. Its
length says nothing about how frequently the behaviour will occur.

| Unexpected result | Where to look first |
| --- | --- |
| A base violation | For TLC, distinguish a type invariant failure from a violation of the claim. Compare the property with the claim and each step with the design. |
| An uncaught fault | Check that the fault removes the intended protection. Another guard, the bounds, a weak property or a TLC type failure can hide the effect. |
| An unreached witness or misbehaviour | Check that the situation is possible, the target describes it and the model gives the event room to happen. |
| An unreached start or path | Check the lifecycle phases, bindings and every guard. Even a complete path can miss its required end. |
| An enabled refusal step | Locate the rule that should disable it and establish whether the design actually supplies that rule. |
| An action never enabled | Look for a reachable input and state together, within these bounds. |
| A phases violation | Check for a reachable state with no valid phase or several phases. |
| Alloy facts with no instance | Resolve the conflict among the facts and bounds before relying on an empty search. |

### Choose the verdict

A verdict determines which files a repair may change. Give a direction
precise enough for another session to act on. Name the first wrong step
and what must hold there. For instance, “At step 4 the service renews
a returned loan. It must refuse renewal after return.” Name a mechanism
only if the owner requires that mechanism.

- **`model wrong`**. The model, a bound or a slot such as a witness,
  schedule or fault misrepresents the confirmed design. Repair each
  affected model and preserve the encodings of the claims in the ruling.
  State what the brief already requires. Watch for a repair that adds a
  new guarantee under cover of correcting the model.
- **`property wrong`**. The claim’s sentence or its encoding asks for the
  wrong thing. If the sentence is wrong, request a Restate repair and
  review the corrected claim. If the sentence stands, specify the error
  in the encoding and have it replaced on the affected models. This
  verdict needs a surprise on a claim.
- **`abstraction too coarse`**. The current description cannot express the
  difference that matters. Name the missing action, case or phase, or ask
  for an unresolved choice to be made explicit. A Restate repair revisits
  the affected parts. Earlier confirmations of units holding claims over
  those parts lapse.
- **`real finding`**. The design permits the behaviour and the property
  correctly expresses the loss. Select the target below. A finding at
  requirement level targets the brief.

On a violated base question, `model wrong` can retain the trace as a
must-not journey with refusal at its last step. The conditions in
`decisions.md`, *Kept journeys*, exclude liveness and traces that cannot
supply a journey. Review what would be retained. When a valid behaviour
breaks an overly restrictive type invariant, the model needs correction.
Decline an unwanted kept journey so it cannot impose the wrong refusal.

### Direct a real finding

| Target | Consequence |
| --- | --- |
| `brief` | The owner changes the brief. No agent repair is created by the ruling itself. |
| A model key | A Repair introduces a mechanism. Check the required fault where the ruling concerns a claim. Review the new mechanism against the brief. |
| `premise:ID` | The ruling revokes the applicable carries. Review every claim that depends on the premise. |
| `choice:<part>/<choice>` | The chosen journeys and cells remain. The carry is revoked and the choice needs attention again. |

See [Explaining a surprise](explain.md) for diagnosis and `decisions.md`
for the exact targets and repair conditions. Combine waiting decisions
in one ruling only when a single verdict and direction fit them all.
A repair that changes model files must wait for other open surprises on
that model. Arrange the remaining explanations and rulings promptly.

## Mechanisms a repair added

A real finding sent to a model can leave the repaired model ahead of the
brief. When the repair is met, `brief:<ruling>/<model>` asks how to
account for the mechanism. Review its [cost](mechanisms.md) with the owner,
including work it can delay or prevent. Choose between two statements.

**The brief states the mechanism.** Use `stated` only when a passage
actually gives the guarantee. If necessary, have the owner change the
brief first. Supply the supporting passage addresses, one per line, to
both commands.

```sh
./forma show brief "$subject" --words "$addresses"
./forma decide brief "$subject" --choice stated --words "$addresses" --shown "$token" --by "$name"
```

A change to a stating passage can lapse the decision.

**The owner accepts the gap.** Use `accepted` with the owner’s reason
in `--words`. This acknowledges that the brief leaves the mechanism out.
Until a decision is in force, the box identifies the missing account of
the mechanism under the claims established on the model.

A `model wrong` repair does not create this brief decision. If it adds
an unwanted restriction, redirect a journey that the design permits and
the repaired model refuses. Examine the resulting discrepancy and, when
justified, direct a correction of the model. Withdrawing a bounds carry
can withhold standing while the matter remains open. It leaves the
mechanism in the model.

## Accept, allow, redirect

**Accept.** Risk acceptance belongs to the owner. Give the claim’s full
ID and the reason for accepting the loss. While the acceptance is in force,
an unestablished claim reads `accepted`. The box includes it as accepted
without examination once its named premises are carried. Establishing the
claim on a model takes precedence over this label.

**Allow.** Add answers, runs or per-run time and memory only with authority
to spend them. Inspect the skipped work. The `allow` item records the need
for attention. Other items remain visible with their own prerequisites.
A second timeout can justify revisiting the model before granting more
resources.

**Redirect.** Put a new requirement in the brief. To replace an existing
claim sentence, use `redirect` with `--words`. To add a journey,
choose a new key and supply its complete page, including citations,
with `--from`. Give the same
words or file to `show` and `decide`. Read the full showing. The redirect
confirms the unit as it will stand after the change. A stated claim can
share its unit with every stated entry in a part or span.

A new sentence can require fresh slots. A page with an unrecognised
change cannot take a redirect until the change is resolved. See
`decisions.md`, *Redirect*.

## Reading the account and the box

Read `./forma account` for the detailed argument and `./forma box` for
the conclusions and their conditions. Select an entry with
`./forma account <part or span>/<kind>/<key>` to see its decisions.
For a changed project use `./forma diff`. The default comparison needs
the commit that added the latest decision. If that decision is uncommitted,
commit the complete record or choose an explicit comparison.

An established claim has at least one supporting model. Review every
other covering model too. The box can name the successful model while
another still has an open surprise. Show the owner any counterexample
from an independent examination. If a Check is linked, read its handoff
and identify the parts that still need implementation evidence.

## Where to spend attention

Review every addition, lifecycle cell, choice, offered journey, planted
fault, strike, bounds table and new mechanism that changes what someone
can observe. Ask the modeller to identify every TLC `CHOOSE` that limits
the search. Compare the encoding with the whole claim. Trace a changed
passage to dependencies someone may have forgotten to cite.

Keep provenance outside the model where necessary. A declared author
does not establish who wrote a brief or made a decision. Local spending
and refusals tell you nothing about another machine or a private trial.
Record the basis of decisions the owner may need to reconsider. The
next reader needs to know which conclusion to revisit when one of those
commitments changes.
