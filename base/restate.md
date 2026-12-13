# Restating a brief

The library asks a provider to collect a late fee. By closing time the desk
has had no reply. Perhaps the request never arrived. Perhaps the provider
charged the member and the reply went astray. The desk has exactly the same
information in both cases. Trying again could collect an unpaid fee or
charge a member twice.

A useful restatement gives the developer a way to judge both histories.
It says whose money is at risk, what the desk can know when it acts and
which outcomes the brief requires. These distinctions determine what every
[model](model.md) of the design can show.

## Read for stakes first

Start the design argument with the brief. Cite the passages behind each
entry so the developer can read them together.

A named [examination](examine.md) can suggest a journey. If the project
uses Intent, a Check may draw attention to a loss the brief overlooks.
Report the gap to the developer. The design argument can proceed without
either. Neither a Check nor a native result supplies a design decision
or evidence for standing. Applying the Check to the software takes
separate evidence.

Before writing actions, list the people outside the machine who could lose
money, access, time, privacy, a record or something promised. Write claims
from those losses. In `Stake` name the person and what they stand to lose.
A queue can hold two copies of a request without anyone losing money. A
member loses money when the provider collects the same fee twice, even if
the desk records only one payment.

Follow the identity the person cares about. A rule of one charge per
request still allows two charges for one fee if a retry uses a new request.
A rule of at most one charge per fee allows the library to collect nothing.
If the brief requires collection as well, give that obligation its own
claim. Keep an internal rule the brief states, such as one renewal at a
time, alongside the claim it protects. If the brief leaves its application
to another actor open, pose a choice.

Read each obligation against the time at which someone could show it had
been broken.

- A second charge breaks a `safety` claim the moment it occurs. A refund
  tomorrow leaves that violation in the history.
- A rule about who can hold a loan in a valid configuration can be a
  `structure` claim. A rule about who may approve a loan applies at the
  decision, even if the approver's rights later change.
- An obligation to settle each fee eventually is a `liveness` claim. Name
  at least one `fairness` premise in `Rests on`. Write a journey showing
  settlement can happen. One successful settlement leaves open whether a
  different fee can wait for ever.
- A deadline such as fourteen business days gives a safety claim if the
  model counts the days. Give the clock a boundary row and an action that
  marks a day. A history in which the clock stops can miss the deadline
  failure altogether. Say what the argument assumes about that clock.

Across two parts, distinguish a rule that both records change together
from a rule that the second follows the first. The first needs a single
change to both. With an event between them, ordinary delivery takes time.
If the second record need only agree eventually, write a liveness claim.
If the brief sets a deadline, test the delay against it. Identify who
resolves the disagreement and by which action. Report any missing means
of recovery.

Where the world can break a claim whatever the machine does, look for the
recovery the brief gives. A provider can fail for ever. The brief might
require that “every late fee is collected, or written off and the member
told, within thirty days”. Keep the failures the recovery must withstand.
If the brief requires collection unconditionally, retain that claim. If it
supports both readings, put them to the developer as a choice. Never write
a premise that repeats a menu item. Only the developer can strike the item,
and Forma supplies the corresponding premise (forms contract §struck).

## Draw the boundary by control

The machine consists of what the team deploys and can change. A service
whose owners will not change it for this team belongs to the world, even
if both teams work for the library. A design can rely on the provider's
behaviour through a premise. A claim about the library cannot compel the
provider to act.

Give each actor, service, store, queue, clock and entity a boundary row.
Look for those implied by the work, including the people on either side
of a form, the clock behind a nightly job, the queue carrying an event,
each part's store and the support or migration tool that can write it.
Two people working at the desk are two actors in one role.

- A `world` actor, service, queue or clock has the whole
  [misbehaviour menu](world.md). Its seam, `request-response`, `webhook`,
  `queue`, `clock` or `person`, helps locate each failure. It removes none.
  A `machine` row has no menu. If control is unclear, use `world`, mark
  the row `added` and report the uncertainty. Ownership alone supplies
  no pair of journeys for a choice.
- Give a world party actions for its ordinary work and for behaviour
  outside the menu that matters to the brief, such as reversing a charge
  later. Keep menu items out of the actions. A strike would leave an
  action called “lose the reply” in every model.
- A store's Isolation is one of the names in the forms contract
  §store-premises. Use `unknown` unless a citable passage of the brief
  names the level. The developer can specify it by changing the brief.
  A product name or “default settings” still leaves every listed anomaly
  possible. Report the vendor's documented default separately. A claim
  that relies on what the store permits or prevents names `store:<row>`
  in `Rests on`.
  [Stores](stores.md) explains how those anomalies arise.
- In `Reads` and `Writes` for each store and entity, list the rows that
  read and write it, including world rows and writers in other parts.
  An omitted writer can invalidate every conclusion about a race.
- In each part's surface, list the events it emits and consumes, stores
  and entities it reads and writes, and world actors and services it
  calls. Forma derives spans from those declarations alone.

## Set the grain of the actions

One action in a journey takes one step in a model. Decide here where
another actor can intervene, where a message can go astray and where a
stop could leave an effect behind. A Model answer cannot split an action.

For the fee, write `request-fee`, `charge-card` and `record-fee-answer`.
The provider performs the middle action. Place it in the calling part's
lifecycles like any other action of that part. With all three in one step,
losing the reply after the charge is impossible. With the steps separate,
the model can keep the charge on the provider's side while the desk waits.

Now consider “the desk checks that the copy is on the shelf and lends it”.
Two desks can each see the last copy free. Follow one of them through the
other's loan.

1. The first desk takes `check-copy` and sees the copy free. Keep that
   observation for this attempt. A check that leaves the copy's phase
   unchanged can lead back to the same phase.
2. The second desk checks and lends the copy while the first is waiting.
3. The first desk takes `lend-copy` on the strength of its earlier check.
   Writing “if the copy is free” into the completion tests it afresh.
   Refusing the completion because the other desk got there first would
   require a mechanism such as a conditional write. Name that consequence
   in the choice's `Question` if the brief leaves it open.

“Immediately” allows this history. Where the brief gives no reason to
exclude it, write the start and completion separately. Mark a step the
brief leaves implicit `added`. Check the completion's cell in every phase
another writer could have reached in between.

Where the brief makes the work indivisible, state how in the `Sentence`
or `Guard`. Check the mechanism against the particular interference.

- Check that one transaction covers both operations at an isolation that
  excludes the anomaly. Two transactions leave a gap. So does relying on
  an isolation that permits the race, including `unknown`.
- A lock protects the interval only if every relevant writer respects it
  and the holder keeps it until completion. A lease can lapse earlier.
- Check what a conditional write tests. A condition on the borrower alone
  cannot tell that someone else took the copy.
- A single writer can serialise the work provided it finishes one
  operation before beginning the next.

List `store:<row>` on the claims that rely on the store's isolation.
For any further indivisibility they need, use an `atomicity` premise.
Name both operations, the interference excluded, the provider and an
observable falsifier, such as two accepted loans of the same copy at once.
If the brief requires the work to be atomic without naming a mechanism,
state that requirement in the single action and name the implementing
team as provider. A fault can remove a test in the action. It cannot turn
one step into two.

If the choice itself concerns atomicity, one alternative can have a single
step and the other a start and a completion. Both sets of actions remain
in the part and in the models' tables. On TLC and Alloy, Forma omits the
`enabled` question for an action taken only by an alternative rejected by
a pick in force. Check the other journeys and alternatives too. A must-not
journey takes only the steps before its refused step for this purpose
(account contract §journey-rules).

Apply the same test to a receiver. Separate receipt and application when
another delivery, a repeat or a stop after acknowledgement can intervene.
If the brief leaves the order of acknowledgement and application open,
pose it. An immediate application that stores nothing first and exposes
no interval can be one action.

The team's own services can stop too. Separate two writes, or a write and
a call, if the first can survive alone. A history with no second step can
still retain the worker's memory and locks. To show a restart, retry or
takeover, give it an action in the phase left by the first attempt and
describe what survives. The next worker can use only what it can recover.
Identify who finishes or undoes the work. If the brief gives two readings,
pose them. If the argument assumes the silence is harmless, record an
`omission` premise on the affected claims.

Each split adds an action to place in every lifecycle of the part. Keep
work together where no other actor, including a second holder of the
same role, can intervene, no stop can leave a decision, message or stored
effect that matters, and the menu already accounts for what can happen
inside a world party's step. A transaction can protect both local writes
without protecting a call out to the provider.

## Between the steps

Try the [seven questions](principles.md) on each action, world row,
shared store or entity, and event between parts. Look for concurrency,
repetition, delay or absence, a stop midway, reversed order, a decision
on an old value and two rules that fail in combination. Compare the
[failure patterns](shapes.md) with each part. Trace the information a
guard needs back to the actor. A desk that can look up the provider's
record needs a way to ask and receive the answer.

For each risk to a stake, let the brief determine how you present it.

- If the brief rules out the loss, write a claim.
- To put a concrete prohibition to the developer for review, propose an
  `added` journey of polarity `must not`. Locate the step that causes
  the loss.
- If two readings change the behaviour, pose a choice.
- If the brief is silent and a claim assumes the gap makes no difference,
  put an `omission` premise in its `Rests on`. A row in `omissions.md`
  names a passage you deliberately left out and records why.

These readings often differ in just one observable case.

| Look at | Case that separates the readings |
| --- | --- |
| every "eventually" | The job settles one fee every day and always skips the same member. Distinguish progress overall from progress for each fee. Establish whether a business deadline applies. |
| one step or two | The second desk lends the copy after the first checks it. Identify what could exclude that interval. |
| what the actor sees | A cancellation has reached the provider while the desk still holds the old reply. Identify the record used to decide. |
| replacement or addition | The same amount arrives twice. Setting a balance to that amount and adding it twice give different totals. |
| the counting window | Twenty requests arrive just before a minute ends and twenty just after. A rule per calendar minute admits all forty. A limit of twenty in any sixty seconds does not. |
| what the store permits | Two writers commit from the same earlier count. Check the named isolation against this lost update. An unnamed level remains `unknown`. |
| never or only briefly | A payment appears on one side of the exchange before the other. Locate the step or deadline at which disagreement breaks the rule. |
| two values of one kind | Both arguments name the same copy, account or key. Check whether the rule assumes they differ. |
| gaps in a conditional rule | Two conditions hold together for the first time. Check whether the brief gives one outcome, several or none. |

Where the brief supports two readings, pose the choice before writing
either reading into the design. State the difference in `Question` and
give a `Recommendation` of `a: <reason>` or `b: <reason>`. Cite the
passages that support the readings. Write a journey for each reading,
under `## a` and `## b`. Keep them short enough to show the difference.
Give each alternative's effects for exactly the cells and cases the choice
poses. The developer picks. A dependent claim names `choice:<key>` in
`Rests on`.

A pick confirms the chosen journey as written. Forma also adds a
`must not` journey for the other reading **only** when both alternatives
are `should happen`, have the same start rows in any order and the same
number of steps, and differ solely in one step's action or case. That
step is the one to refuse. A change of actor, argument or expected end
breaks the condition. Comparing one step with two, or comparing opposite
polarities, adds only the chosen journey (forms contract §choices, design
contract §code-journeys).

## Rules with several conditions

“A member may renew if nobody has reserved the copy, the loan is current
and the member has renewed fewer than twice.” The sentence gives a clear
answer when all three tests pass. Read the rest of the brief for the
other seven combinations. A staff exception for overdue loans might
also apply to a reserved copy.

In your own working table, write all 2ⁿ combinations of n yes-or-no
conditions and put the brief's outcomes beside them. Use `-` there only
when changing the condition makes no difference. Look for a row with no
answer or two incompatible answers. Pose each gap or conflict as a choice.
If more than two outcomes are plausible, give the two the brief best
supports, mention the others in `Question` and report that the developer
can settle another reading in the brief. A cell cannot be posed in stages.

Put conditions on phases in the lifecycle cells and conditions on data
in the action's `Guard`. Use cases when different inputs lead to different
phases. For outcomes differing only in data, describe the effect in the
`Sentence` and write the claim that tests it. Two renewals can both
leave a loan current while giving different due dates.

<a id="lifecycles-every-cell"></a>

## Filling every lifecycle cell

Give each entity whose phase the part's actions change a lifecycle of
flat phases in the brief's words. Name its `Initial` phase and `Ends`.
Use `<phase>, entered by <action>` when an action creates the entity.
Until entry it is absent.

A lifecycle names its own part's actions only. Give each action that
reads or changes the phase a column. List the rest in `Unaffected`.
A check that can be made only while a copy is available needs a column
even though the copy stays available.

In each cell put the phase reached, `None.` for refusal or `choice:<key>`
for an open reading. For an action with cases, give every `<case>: <outcome>`
in the cell, separated by `<br>`. Refuse an action where its guard cannot
hold. An empty cell or case records an unspecified transition. If the brief
leaves the outcome open, pose it before assuming the action can proceed.

Where another part writes the same entity through a store, show that
store in both surfaces. Write a claim or journey across the parts. An
invented event between them would conceal the shared write.

The lifecycle tool checks the restatement before any design run. Its
findings block confirmation of the units they bear on. Even an
unconfirmed journey can reveal a conflict. The findings themselves never
cause refusal of a Restate answer. An empty cell blocks confirmation of
its lifecycle. A posed cell can await a pick, though a journey whose walk
stops there is `unchecked`. If the lifecycles admit a `must not` journey's
refused step, the tool leaves the refusal to a model (lifecycle tool
contract §findings).

Check the lifecycles together. A loan may admit renewal in one phase
while the copy refuses it in every combination that can occur with that
phase. The lifecycle engine explores the confirmed lifecycles together,
trying every case without evaluating guards. It can flag an unreachable
phase, an untaken action or case, or an empty or posed cell it encounters.
Such a flag on current base evidence blocks establishment of every claim
on that model. A witness or fault cannot clear it (account contract
§journey-rules, `explored`).

<a id="journeys-whole-from-the-start"></a>

## Journeys from the start

Take the two desks through the whole loan. Have each check the same copy
for a different member, then have the second lend it. If the first desk
must now be refused, put `Refused step` on its attempt to lend. A refusal
at the first check would test a different rule.

Write the actor, action, arguments and case for each numbered step.
Distinguish two holders of one role in `Actor`. Use `Entity` to identify
which of several named entities of a lifecycle the step acts on, and
`-` where no such distinction is needed (lifecycle tool contract
§stepping). Start from the initial phases unless a start table specifies
otherwise. Even if one loan has a start row, another loan created by
an entering action remains absent until it enters.

For a journey that should happen, describe what the person can observe
at the end. If a second request returns a saved receipt, write that
successful repeat with its `Expected end`. The prohibited effect is a
second charge. Refusing the request itself would exclude the useful
repeat. Journey steps name actions. To test a reply lost between them,
use the model and a [witness](slot.md#witness) that can show the loss.

Write a positive journey for each good outcome that matters to a stake.
Once a lifecycle is confirmed, Forma can offer a shortest journey to
each reachable phase beyond the initial one. It does so for phases no
confirmed journey reaches, ignoring other offered journeys. The shortest
route can miss the two desks competing for the last copy.

For each part a TLC or Alloy model covers, find at least one confirmed
`should happen` journey that uses an action of that part and reaches its
expected end on that model. This meets `progress`. A lifecycle model needs
one for its part alone. It checks that the phases admit the steps, without
testing the expected end.

Write a journey across each span and a claim covering both parts where
their rules could combine to cause a loss. To meet the span rule on one
model covering both parts, obtain a current answer for a claim's `base`
or a journey's `path` across the parts. A `must not` journey needs its
`refusal` answered too. A violation still counts as an answer for the
span. The developer can instead carry it (account contract §journey-rules).

## Claims and journeys of several parts

A claim covers the parts in `Parts`. A journey covers the parts of the
actions in its steps. Filing either in a part or a span changes neither
its parts nor its pin (design contract §filing).

File a claim about the interaction itself in a span folder with the other
work on that seam. The developer confirms the span's stated claims together.
A journey that uses another part's action only to set up a loan may be
easier to find under lending. It still counts across the parts. The folder
also determines where new decisions and model folders go and how references
resolve. In a span, qualify every reference as `<part>/<key>`.

To move a thing, remove it and supply it in its new folder in **one**
answer. Adjust references so they still resolve to the same entries.
Forma recognises a move by a unique match of kind, key and pin. Its model
folders move with it. Earlier decisions stay where filed. Moving a stated
claim changes both folders' stated units and lapses their confirmations.
A journey has its own unit. Removing a thing now and adding it in a later
answer creates a new thing, with fresh slots and runs (design contract
§removal).

## Premises

A premise gives the developer an assumption to judge. Write it once and
name it in every dependent claim's `Rests on`. Include each boundary row
the claim relies on. Name who outside the machine must keep the premise,
except for a `promise`, where the provider is another part. The forms
contract §premises gives six classes for premise pages.

| Class | What the argument relies on | Provider |
| --- | --- | --- |
| `world` | A guarantee beyond the menu, such as the provider never charging more than requested | The outside party, with its documentation |
| `promise` | Another part keeping a rule, such as the catalogue never listing a withdrawn copy | The other part's key |
| `fairness` | An actor taking an action that stays possible or keeps becoming possible | Whoever runs the actor |
| `atomicity` | A particular interruption being impossible between two operations | The implementing team or the provider of the store or lock |
| `bound` | A reason the small cases suffice for this claim, beyond the actual bounds of the model | The developer |
| `omission` | Something the brief leaves unsaid making no difference to the claim | The developer |

No run discharges a promise. Give the promising part its own claim.
The developer may cite that claim as the basis for carrying the premise
if the claim covers no part the premise belongs to. The carry then counts
only while the claim is established without it (decisions contract §carry).

A `fairness` premise names the actor, action and opportunity. A reminder
job might run for each loan that stays overdue. A worker that must serve
a loan even when it becomes eligible only intermittently needs a stronger
promise. Name each action the obligation needs and the unit of service,
especially where the job can keep serving other loans.

For `Why not examined` use `impossible`, `not worth the cost` or
`not verifiable here`, optionally followed by `: ` and the reason. Name
the observation or tool that would settle the question where possible.
Give a concrete `Falsifier`. Two accepted writes against the same version
would contradict a promise that only one can commit.

Forma supplies the `store:` and `choice:` premises, and those for strikes,
spans and each claim's bounds on a model (`strike:`, `span:` and `bound:`).
A pick carries its choice premise unless that carry is revoked. A written
`bound` premise explaining why a limit suffices still leaves the actual
bounds for the developer to carry (forms contract §code-premises).

## Before you submit

- **Coverage.** Check every passage of every document and supplied source.
  Cite it in an entry or the part list, or name it in an omission with
  the reason. Until a source has all its provenance, cover its passages
  by omissions (design contract §brief and §coverage).
- **Origin.** Use `stated` only when the cited documents say it outright.
  Use `added` when in doubt, including an implicit step, a rule extended to
  other actors, a proposed hazard journey or an assumption about a gap.
  An entry citing only supplied sources counts as added whatever its
  field says. Surface rows have no `Origin` and count as stated unless
  they cite only sources.
- **Review.** After the part list, the developer confirms a part's stated
  actions, claims, premises, boundary and surface rows together, and a
  span's stated claims together. Each added entry of those kinds, each
  lifecycle, journey and omission has its own unit. Choices go to a pick.
  Make each sentence intelligible beside its citations (design contract
  §units).
- **Files.** Use the forms contract §page-rules through §thing-pages.
  Place pages at their project paths under `design/` outside the brief.
  List removals in `removed.md` at the answer's top, one existing thing,
  part or span path per line without a final slash. An omitted page stays
  as it was unless removed. An empty file removes nothing.
- **Resolution.** Check the resulting restatement as a whole. Supply
  mutually dependent new parts in the same answer. Check the part list,
  references, citations, action placement and choice effects. A failed
  form or reference check on the answer costs an answer and leaves the
  record unchanged (design contract §restate-checks).
- **Freeze.** While a surprise is open, remove or re-file nothing it rests
  on. Omit the lifecycle pages held by a surprise on a lifecycle model,
  even if their bytes would be identical.

## Repairing a restatement

Read `decision` in `item.json`. Follow the developer's words. A Repair
answer for the restatement takes the same pages and removals as a Restate
answer. At the top add `repair.md` with one field, `Mechanism`, saying
what changed in the developer's terms (door contract §repair-answer).

| Decision | Work on the restatement |
| --- | --- |
| Decline | Rewrite or remove the declined unit as the reason directs. For an offered journey, address its lifecycle. An answer cannot edit a journey Forma generated. Declining a pick's journey or a kept journey needs no agent repair. |
| `property wrong` | If the claim itself is wrong, restate the affected claims so none retains the pin the ruling read. If only the encoding misreads the claim, the repair belongs on the model. |
| `abstraction too coarse` | Restate the affected parts with the missing distinction, such as a case, a phase, a separate reply or a start and completion. |

Keep the keys of things that continue. A new key creates new work even
when an earlier decision still applies by kind and pin. If a corrected
brief settles a choice, replace its posed outcomes and dependencies with
what the brief now says. A split changes the units that name the changed
action and leaves each covering TLC or Alloy model needing its new row.
Read `./forma missing` after each accepted answer. An earlier repair may
already have been met. Answering it again costs an answer and results in
refusal (decisions contract §expects, door contract §forma-answer).
