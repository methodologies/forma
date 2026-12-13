# Interpreting evidence

An examination gives a reader two accounts of a design. One describes a
behaviour in the language of the people who care about it. The other gives
a tool a precise task. The result belongs to the second account. To use it
in the first, we need to be able to move between them in both directions.

Start with a failure someone would recognise. Find the states and actions
that would represent it. Then start at a state the tool can reach and
account for each observation in the design. The two exercises catch
different mistakes. A lost update might have no representation at all.
A reachable update might require an actor to know something it can never
observe. Each mistake survives a perfectly correct proof about the model.

## The point at which the promise begins

In the Lease project a catalogue entry selects the index that serves search
queries. Two workers can publish a new index. A holds the first lease. Its
request to publish can still be travelling when B takes over. The store
must then reject A’s request and leave the entry alone.

The words *then* and *takes over* deserve as much scrutiny as *reject*.
There are at least three observable events here.

1. A’s lease expires.
2. B acquires the lease.
3. B publishes an index.

One reading forbids publication by A as soon as its lease expires. A second
protects B from the moment B acquires the lease. A third protects only
the work B has already published. They agree on a late request that
overwrites B’s index. A test that demonstrates that loss can leave all
three readings looking equally plausible.

There is a sharper test. Deliver A’s request after B acquires the lease,
before B sends anything. The second reading requires rejection. The third
still allows publication. Now move delivery into the interval between
expiry and acquisition. Only the first reading requires rejection there.

A good model lets the disputed histories be told separately. Combining
expiry and acquisition in one action removes the second interval from the
argument. Combining acquisition and publication removes the first. In
either case two different promises become indistinguishable in the model.
More work by the checker cannot recover the distinction.

## An action can be legitimate and its effect forbidden

In revision 1 A checks the lease when it sends the request. It has
permission. The store trusts that earlier check when it receives the
request. Read the counterexample in `stale-write` from the beginning.

| Event | What the store can rely on |
| --- | --- |
| A submits a request | A holds lease 1 at submission. The request carries 1. |
| The lease expires | A can no longer submit. The existing request is still in flight. |
| B acquires the lease | The latest grant is 2. B has yet to publish. |
| The store delivers A’s request | The request still carries 1. The store changes the catalogue to `IndexA`. |

The check at submission worked exactly as specified. Repeating it just
before sending moves the last observation a little later. The delivery
can still occur after the next grant. The missing decision belongs to the
party that can see the grant and control the effect at the same instant.

Revision 2 makes the store compare the queued token with the latest grant
number, called the fence. A match permits publication. The comparison and
the update form one action. This introduces two obligations for anyone
implementing the design. The grant and the fence must advance together.
The comparison must remain valid until publication takes effect. If the
store reads the fence, releases a lock and writes later, the original
race fits between the new operations.

## Two ways to find a defect

Spock’s first proof attempt discharges 37 of 38 obligations. It finds a
state in which one delivery can violate the property. B’s request already
has the value `Rejected` there. No action in revision 1 produces that
value. The proof attempt has shown that the conditions used in the argument
allow too much for this step to follow. It leaves reachability open.

That distinction matters even when the design really is faulty. If we
strengthen the induction hypothesis to exclude B’s impossible rejection,
we rule out that particular starting state. We still have the path above,
in which B has sent nothing. A sound strengthening that holds initially
and survives every step cannot exclude a reachable state. The search
therefore rules out repairing this argument by strengthening the hypothesis
alone while keeping the design and the property.

The two results support different decisions. The failed obligation directs
attention to the delivery rule. The path from the initial state justifies
changing the rule once we accept its correspondence to the design. Keep
both. A proof obligation is useful even when its starting state cannot
serve as a reproduction.

## A proof leaves room for a bad repair

For revision 2 the exact search reports 20 reachable states without a
violation. The proof discharges all 38 obligations. The property concerns
delivery of A’s request while B holds the lease. A store that rejected
every request could also protect the catalogue against that particular
loss. A useful repair must leave B able to publish.

Read `late-delivery` in both revisions. Follow the same sequence through
publication by B and the later arrival of A’s request. In both histories
B publishes `IndexB`. In the first, A overwrites it. In the second, A’s
request ends in `Rejected` and readers still see `IndexB`. The witness
establishes that a successful publication can occur under the new rule.
An argument that B always makes progress would also have to deal with
paths on which delivery waits indefinitely.

Now inspect `expiry-gap`. Both revisions admit A’s publication after
expiry and before the next grant. That witness and the successful proof
describe a consistent design. If the intended policy withdraws authority
at expiry, the witness exposes a missing requirement in the property.
The strength of the proof makes the boundary of the requirement especially
important to state.

## When two models describe one subject

The Reminders project uses two representations of `claim:one-delivery`.
TLC explores steps of a scheduler. Alloy examines a relation between
observations and recovery decisions. The two models share enough to let
one explain a result of the other. Establish that correspondence explicitly.

In the first scheduler history a crash occurs before delivery. In the
second it occurs after delivery but before the scheduler records success.
The recovering scheduler sees the same pending entry. The recipient has
seen zero notifications in the first history and one in the second.
The scheduler cannot observe the recipient’s count.

| History | Stored observation | Deliveries so far | Required recovery choice |
| --- | --- | --- | --- |
| Before sending | Pending | 0 | Retry |
| After sending | Pending | 1 | Skip |

The last column follows only if retry produces one further delivery and
skipping produces none. Those are substantial assumptions. Derive the
column again if the provider remembers a key, if a request can still be
in flight or if retry itself can be interrupted.

The scheduler traces demonstrate a failure of each fixed choice. Together
they still leave open the possibility of a cleverer rule. The Alloy model
makes the information available to that rule explicit. It assigns one
choice to each observation. The row pair requires both choices for the
same observation. The `blind` search finds no such assignment in the
given scope. The contradiction in the table explains the result and
identifies exactly which assumption a repair has to change.

The `receipt` search gives the two histories different observations. A
suitable rule now exists. Its witness says nothing about the availability
of that observation in a running service. A receipt lookup can return
empty while the original request is still on its way. A retry followed by
both deliveries restores the failure. A design that relies on this lookup
owes a reason that a negative answer settles the original request, or a
mechanism that makes both sends have one effect.

## Drawing a conclusion across examinations

Read `forma subject claim:one-delivery` in Reminders. The current
definitions, dependencies and bound operations show where the meaning
changes. One formulation counts deliveries at completion. The other
requires the right choice for two histories. To carry a conclusion between
them, specify the observation each history supplies, how each choice
changes the count and when the count is measured. A shared name makes it
possible to find this work. The correspondence is an argument a reader
must be able to check.

The unbound subject `claim:recovery-completes` matters here. A scheduler
can satisfy a condition on every completed recovery by leaving a troubled
entry pending forever. Nothing in the displayed bindings settles that
possibility. Add a progress argument with explicit assumptions about the
world, or leave completion open. Adding a line to a diagram cannot supply
the missing evidence.

When handing on an examination, give the strongest conclusion that survives
this reading. Identify the model and revision, the observation that connects
it to the design, the operation that supports the conclusion and the
nearest case it leaves undecided. Name the change that would invalidate
that reasoning. The next reader can then judge the result again when any
part of the design moves.
