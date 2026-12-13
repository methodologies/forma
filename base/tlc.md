# TLC as Forma runs it

For [TLC `check`](examine.md#choose-the-operation) in a named examination,
start with the supplied configuration. Read its `INVARIANT` and constant
assignments. Follow its `SPECIFICATION` into the standalone TLA+ module
to find the initial states and next-state relation. A reported deadlock
or a search with no initial states leaves the invariant `inconclusive`.

A design run (`forma run`) gives TLC 2.19 a generated module and
configuration. The rows, slots and questions below belong to the design
argument. A limit that appears only in your own `Next` can disappear
entirely from this search.

## 1. What Forma composes

A library limits the total number of books on loan to two. A member
can borrow more than one. Suppose `Next` checks `count < 2` before
calling `Borrow(m)`, which simply issues the loan. A design run can
issue a third loan because Forma calls `Borrow` directly. If the lender
checks the limit, put the test inside `Borrow`. If the brief gives the
lender no such check, adding one would hide the failure.

`FormaExam.tla` extends the entry module. The entry defines `Init` and
`vars`, the tuple of all the model's variables, each once. For a base
question, Forma includes the encoding, then one definition per row of
the Actions table and per unstruck row of the Misbehaviours table.
For a library with just two actions, Forma could generate these rows.

```tla
FormaRow1 == \E m \in Members : TRUE /\ Borrow(m)
FormaRow2 == \E m \in Members : TRUE /\ Return(m)
FormaNext == FormaRow1 \/ FormaRow2
```

TLC starts at `Init` and follows `FormaNext` (engines contract §tlc).
Compare these definitions with your [model](model.md).

- Give each operator the whole step, including what stays unchanged.
  Anything confined to `Next`, such as a frame condition, an extra
  disjunct or two actions taken together, drops out.
- The Parameters cell supplies the domain. It can depend on state, as
  in `i \in 1..Len(chan)`. A domain TLC cannot enumerate, such as `Nat`,
  leaves the question `unanswered` when TLC tries to enumerate it.
- The encoding cannot refer to `FormaRow1` or `FormaNext` because they
  come later. A reference to `Borrow` still means the original operator
  [when you introduce a fault](#5-a-fault-as-tlc-sees-it).
- Reserve names beginning with `Forma` or `forma` for generated files and
  definitions. Keep those prefixes off parameters and the variable in
  each Over cell too. Slots reserve `Invariant`, `Property`, `Fairness`,
  `Target`, `Fault` and `End` (engines contract §model-fields).

`FormaExam.cfg` sets the constants, any applicable `constraint` and the
question. It includes no `SYMMETRY`, `VIEW` or `ACTION_CONSTRAINT`.
A model value such as `b` in `{a, b}` exists in the configuration. A
slot that writes `holder # b` without a definition of `b` gets
`Unknown operator`. Bind the value through the constant set that holds it.

Some values in Bounds can parse and still leave TLC unable to answer.
Examples include a set mixing strings and integers such as `{"s", 1}`,
a model value alongside a range or negative integer as in `{a, 1..2}`,
and an integer of 2³¹ or more. To write `-1` in an operator or slot,
extend `Integers`. `Naturals` alone lacks unary minus.

For a journey with a start table, the `start` question looks for a state
where the schedule's start predicate and the required phases hold
together. TLC can reach it by ordinary steps. Without a start table the
journey must start at `Init` with its starting conditions met. The `path`
search tracks the scheduled steps in order with a step variable. So
does the `refusal` search for a must-not journey. A refusal at step one
still needs a valid start.

Suppose the `Borrow` row now binds `m \in Eligible`. A member drops
out of `Eligible` when a loan falls overdue. The ordinary row can no
longer offer that member a loan. A scheduled step calls `Borrow` with
the supplied argument, bypassing the quantifier. If `Borrow` checks
only the count, the path can still show that member borrowing. Check
eligibility just before the loan. It may have lapsed since the start.

### Deadlock checking is off

With `CHECK_DEADLOCK FALSE`, TLC can reach a state where no row is
enabled and end that branch without reporting a deadlock. An invariant
exposes the stop only if it rejects the state. A row enabled elsewhere
can satisfy its `enabled` question. A witness, a misbehaviour target or a
path can likewise succeed on a different branch.

Stopping after every loan has been returned may be intended. Stopping
because a counter hit its cap with a return still due breaks a promise.
A liveness property can distinguish these cases on the behaviour that
repeats the last state for ever. When all the actions named by fairness
are disabled, that behaviour is fair.

In a copy of the base question, try `CHECK_DEADLOCK TRUE`. Read the
first `Deadlock reached` state against the brief. Identify the work
still due and the guard preventing it. If a modelling limit alone
caused the stop, revise the representation or report the effect of that
limit on the liveness claim.

### The type invariant first, and the shortest traces

Every TLC design question checks the type invariant first in each state.
If a fault permits a third loan and `TypeOK` says `count \in 0..2`,
TLC can stop on `TypeOK` before `Invariant == count <= 2` gets to
reject it. The fault then fails to count as `caught`. Where the model
represents up to three loans, `count \in 0..3` admits the state needed
to test the limit of two.

Specify the values each variable can represent. Too narrow a type
interrupts other questions. Too broad a type lets an impossible value
supply an answer. If you must approximate, prefer a reported type
violation to accepting an impossible state and explain the restriction.
The predicate must evaluate in every state the search can reach.

Forma runs TLC breadth first with one worker. An invariant violation
gives a shortest trace through the states TLC explores. This includes
a witness, enabled row or path found by violating a generated invariant.
A temporal counterexample can be longer than necessary. Before
shortening one for a response claim, check that the shorter prefix
still reaches the loop, the loop is fair and the response remains due.

TLC recognises a state it has seen by its 64-bit
[fingerprint](https://tla.msr-inria.inria.fr/tlatoolbox/doc/model/tlc-options-page.html).
Two distinct states can share one, hiding the second state and paths
through it. Forma uses `-fp 0`. In a [local check](#7-running-tlc-yourself),
change only the fingerprint index. If two completed searches of the
same graph report different distinct state counts, at least one had
a collision. Equal counts cannot rule one out.

## 2. How TLC evaluates an action

When generating successors, TLC processes conjuncts from left to right.
The first `x' = e` or `x' \in S` supplies a value for `x'`. Each
disjunct must supply every next value, including the ones it leaves
unchanged. An evaluation error leaves a design question `unanswered`.

| Expression or omission | Effect |
| --- | --- |
| `y' = x' + 1 /\ x' = x + 1` or `x' > 2 /\ x' = 3` | TLC tries to read `x'` before assigning it. |
| A disjunct that leaves `y'` unspecified | `Successor state is not completely specified` |
| `UNCHANGED vars` alone | The row is enabled. The step adds no distinct state. |
| `x' \in S` or `\E v \in S : x' = v` | TLC tries every member of `S`. |
| `x' = CHOOSE v \in S : P(v)` | For a nonempty set of matches, TLC picks one matching value. |

Suppose the first customer can take either free seat and the second
needs the aisle seat. For a given set and predicate, `CHOOSE` selects
one value. If it picks the window seat for the first customer, the
search misses the booking that leaves the second unable to travel.
Use `\E` or a row parameter to explore both bookings. Keep `CHOOSE` for
a selection the design fixes and check that the predicate fixes the
right one.

Record each operator whose definition uses `CHOOSE` in Bounds as
`choose <Operator>` with Value `-`. Explain the alternatives left out in
Meaning and name each use in your report. Forma checks that the operator
exists. It cannot detect an omitted trade (engines contract §bounds).

| Set | As a row domain, `\E` bound or source of `x' \in S` | As a membership test |
| --- | --- | --- |
| `0..3`, `SUBSET S` or `[S -> T]` with finite, enumerable sets | Enumerable | Yes |
| `Nat` or `Int` | Not enumerable | Yes |
| `Seq(S)` | Not enumerable | TLC can test a sequence. An integer gives an error and an untyped model value gives `FALSE`. |

The diagnostic depends on the operation. A quantifier can give
`non-enumerable quantifier bound`. For `x' \in S`, TLC must enumerate
`S` if it still needs a value for `x'`. It can report that the right
side is `not enumerable`. If an earlier conjunct supplied the value,
the same expression tests membership.

Use the Bounds constants to keep enumerations finite. Even small sets
can give many successors. With two members, `[Members -> SUBSET {1, 2}]`
gives each member four choices, hence sixteen functions.

Keep the kinds of values comparable. Untyped model values such as `a`
compare unequal to integers and strings. A name beginning with one
letter and an underscore, such as `p_a`, denotes a typed model value.
Comparing that with an integer or string gives an error. Model values
have no numerical order. Even equality between a string and an integer
can fail, as in a test against `{"none"} \cup 0..3`.

## 3. What makes the state space large

Two orders of booking can leave the same people in the same seats.
They lead to one state if the model keeps only the assignments and
two if it also keeps the order. Count the distinctions the model
retains. The figures below give the possible states if every combination
described here is reachable and nothing else varies.

| What varies | Smaller case | Larger cases |
| --- | --- | --- |
| Partial one-to-one assignments of people to seats | 3 of each give 34 states | 5 of each give 1,546 and 6 give 13,327 |
| Independent workers taking three steps each | 6 workers give 4,096 states | 8 give 65,536 and 10 give 1,048,576 |
| Active assignments and a booking log for two people and two seats | Up to 3 entries give 217 states | Up to 6 give 14,545 and up to 8 give 232,993 |
| Distinct messages sent at most once, with those in flight in a sequence or a set | 5 messages give 872 or 243 states | 7 give 37,200 or 2,187 |
| An independent clock added to a model with seven states | Ticks 0 to 3 give 28 states | Ticks 0 to 6 give 49 |

Each worker can be at the start or after any of three steps, giving
`4^n` states for `n` workers. A clock with limit `L` gives `7 × (L + 1)`
states only if each of the seven states can occur at every tick.

**Assignments and messages.** Write `C(n,k)` for the number of ways
to choose `k` of `n` items. For `n` people and `n` seats, choose the
`k` people with bookings, choose `k` seats and pair them up. That
gives `C(n,k)² × k!` assignments. Sum over `k` from zero to `n`,
including the empty assignment.

Each message can be unsent, in flight or delivered. Keeping the
messages in flight as a set gives `3^n` states if the model also
distinguishes unsent from delivered. A sequence records the order
too. Choose the `k` messages in flight, order them and decide which
of the rest have been delivered. Sum `C(n,k) × k! × 2^(n−k)` over the
same range.

**The booking log.** Start with no bookings and an empty log. A person
can book only if they hold no seat and the seat they want is free.
Append the pair to the log only on success. Cancellation frees both
for rebooking and leaves the log intact. At the limit the model still
permits cancellation but no further booking.

Any of the four pairs can follow any other if we cancel as needed.
For a non-empty log the last booking can be active or cancelled.
Only one other booking can still be active, the one for the other
person in the other seat. It must be the last entry different from
the final pair. Any intervening booking of its person or seat would
have required its cancellation.

For example, let `A` and `B` be disjoint pairs. With the log `B, A, A`,
the first `A` had to be cancelled, but `B` could have survived. Four
sets of active bookings fit that log, from neither pair to both. With
`B, C, A`, where `C` uses the person from `B` and the seat from `A`,
only two sets fit. Either `A` is active or the seats are empty.

At length `k` greater than zero, each of the `4^k` logs gives two
possibilities for the final booking. Count two more for each log
where the disjoint booking can survive. Choose the final pair in four
ways. Put its disjoint partner at position `j` from 1 to `k − 1`.
There are `4^(j−1)` possible prefixes and all later entries repeat
the final pair. Adding these extra cases to `2 × 4^k` gives
`8 × (4^k − 1) / 3` states at length `k`. Through length three the
count is `1 + 8 + 40 + 168 = 217`, including the empty log.

Compare your estimate with TLC's `distinct states found` on a completed
search. Several steps can generate the same state. For liveness TLC
must also look for loops that meet the fairness terms and break the
promise. A state count alone cannot predict that work. Time the
hardest liveness question early, with the intended fairness and
without a state constraint.

Before making a cut, check every claim, journey, witness, fault and
unstruck misbehaviour that uses the model. Describe the effect in the
Bounds table's Meaning column.

| Proposed cut | Case to try before relying on it |
| --- | --- |
| Fewer entities | A cycle needing three parties may disappear with only two. |
| Classes of values | Try equality, values either side of a limit and a sum that crosses it. Include the values the schedule supplies. |
| A set in place of a sequence | Try a duplicate and two different messages arriving in reverse order. Keep counts or delivery identities for copies and a sequence if any step reads the order. |
| One message in flight | Try a retry before the original arrives, a second request, a duplicate and a reordering. |

A `constraint` row limits expansion. TLC still checks invariants in the
first successor outside the constraint. If `x` starts at zero and only
increments by one, `x <= 1` as a constraint lets TLC detect a violation
at two. It never expands two to find a violation at three.

At the boundary an action can remain enabled while its successor is cut
off. Fairness can then exclude the remaining behaviour and hide a broken
promise. Forma omits the constraint from **every question of a liveness
claim**, including its witnesses, faults, reductions and weaker forms.
Other questions on the model still carry the constraint. Make the model
finite through its constants and the state it keeps. An invented guard
at the limit can create the very deadlock you are trying to diagnose.

## 4. Properties under Forma

A safety encoding defines `Invariant` or `Property`. TLC checks it from
`Init` with `FormaNext` and no fairness assumption. For a named state
predicate `P` with no parameters, prefer `Invariant == P`. With
`Property == []P`, TLC can [report a violation of `P`](https://github.com/tlaplus/tlaplus/blob/v1.7.4/tlatools/org.lamport.tlatools/src/tlc2/tool/impl/SpecProcessor.java#L1362-L1369).
Forma expects `Property`, so the fault can go uncaught even with a
trace of the forbidden state. Check the name in the violation report.

For a step property such as `[][A]_vars`, inspect the last pair of
states. A changing step between them must satisfy `A`. SANY rejects
`[](x' # x)` with `[] followed by action not of form [A]_v`.

A liveness encoding defines `Property` and `Fairness`. Forma asks
whether `Property` holds under the following specification.

```tla
FormaSpec == Init /\ [][FormaNext]_vars /\ Fairness
```

Locate the state that creates the obligation, possibly an initial
state. Check which actions remain enabled through the loop. Fairness
can exclude a behaviour that repeats a state indefinitely. An
eventuality in a safety encoding has no such protection.

Consider a library with two members. Compare these two terms.

```tla
\A m \in Members : WF_vars(Borrow(m))
WF_vars(\E m \in Members : Borrow(m))
```

The first applies weak fairness to each member. The second applies it
to the row as a whole. Suppose one member keeps borrowing and returning
a book while another copy stays free. The other member remains eligible
and never gets a turn. This satisfies the second term and violates the
first.

Now let eligibility alternate between the members while neither borrows.
Somebody can always borrow, but nobody stays eligible. The first term
permits this behaviour and the second excludes it.

With a single book, the second member can borrow only in the gaps
between the first member returning it and borrowing it again.
Weak fairness requires a non-stuttering action that stays enabled to
occur. Strong fairness (`SF_vars`) also requires one enabled infinitely
often to occur again and again. Strong fairness for each member excludes
the loop in which one keeps taking the only book. Use it only when
the premise promises service even with intermittent opportunities. A
search under that premise cannot tell you whether the real scheduler
honours it.

Match each term to the [fairness premise](slot.md#liveness-and-its-fairness)
and the Actions row (engines contract §slot-forms).

- Conjoin terms of the form `WF_vars` or `SF_vars` applied to one
  Actions operator. Use the row's parameter names in order and bind
  each once over its written domain. A parameterless action needs no
  quantifier.
- Use at most one outer `\A` and one `\E` at the head of the action
  inside the term. They can bind different parameters of the same
  action. A state-dependent domain requires the inner `\E`. TLC
  requires a constant set for the outer temporal quantifier.
- To restrict the promise to certain bindings, conjoin a constant-level
  condition on the parameters inside the action. For a set of member
  names written as strings, one example is
  `\A m \in Members : WF_vars(m = "ann" /\ Borrow(m))`.

Suppose the row now binds `m \in Members` and `b \in Free`, where the
set of free books changes as loans begin and end.

```tla
\A m \in Members : WF_vars(\E b \in Free : Borrow(m, b))
```

Each member who can continuously borrow some book must eventually
borrow one. The available book can change from step to step. The term
promises no member a particular copy.

Forma refuses a wider domain. An extra member could remain eligible to
borrow while no row ever offers that step. Fairness for that member
would exclude the behaviour that exposes the broken promise.

TLC accepts `P ~> Q`, `[]<>P`, `<>[]P` and `<>[][A]_vars`. A state
predicate can use `ENABLED`. TLC cannot check `\EE` or
`\A m \in S : <>P` with `S` depending on state.

**Remembering a revocation.** The history property
`[](Revoked => [](~Granted))` forbids a grant in the state where
revocation first holds and in every later state. To check it as an
invariant, add a Boolean `everRevoked` to the model and include it in
`vars`. A slot cannot add a variable. Set `everRevoked = Revoked` in
`Init`. In every step, assign the next values that determine `Revoked'`
before evaluating `everRevoked' = everRevoked \/ Revoked'`. Then check
`Invariant == (everRevoked => ~Granted)`.

Try a grant on the very step that revokes access and a later grant
after `Revoked` becomes false. Both encodings should reject each
history. Updating the flag from `Revoked` instead of `Revoked'` can
miss the first violation. The invariant tests one state at a time,
but the flag can distinguish histories that used to reach the same
state. Compare the distinct state counts and elapsed times at the
same bounds before choosing the representation.

## 5. A fault as TLC sees it

For a fault in `Borrow`, the generated row calls `Fault`. Everywhere
else `Borrow` still denotes the original action. This applies to the
encoding, to `Fairness` and to other operators. For example, a fault
in `Return` leaves `Lose(m) == Return(m)` unchanged.

Suppose the original `Borrow` refuses a third loan. The fault changes
`count < 2` to `count <= 2`. Compare these encodings.

```tla
[][\A m \in Members : Borrow(m) => count' <= 2]_vars
[][count' = count \/ \E m \in Members : Borrow(m)]_vars
```

In the first, the original `Borrow(m)` is false for every member on
the step that issues the third loan. The implication holds. The second
rejects **any** change to the count that fails to match an original
borrow, even a legitimate return. The state predicate `count <= 2`
tests the limit directly. Where an encoding must name an action, show
which part of the claim the fault breaks and why the reference to the
action did not decide the result.

The same distinction matters for progress. Suppose `Return(m)` clears
the debt and `Fault(m)` leaves it outstanding. On a loop where the real
return stays enabled but never happens, `WF_vars(Return(m))` excludes
the loop. A search can find no violation because the fault has removed
the fair behaviour needed to expose it.

Where the mechanism allows, fault an action outside `Fairness` or make a
change that retains every original step. Dropping a guard, widening a
membership test or replacing `UNCHANGED x` with `x' \in S` for a finite
set containing every old value can do that. Skipping an effect or
leaving an input in place can remove original steps. Check which steps
still satisfy the real action and whether the resulting loop is fair.

## 6. Reading TLC's output

Start at `<Initial predicate>`. In the raw output `<FormaRow3 ...>`
names the row that led into the state. Count from one through Actions,
then through unstruck Misbehaviours. On a scheduled path `FormaStep3`
names the third scheduled step. A refusal question tests whether the
next step is enabled after the prefix. Its trace can end before that
step. Model values print bare and strings in quotes. TLC prints state
values without the row's parameter bindings.

For a should-happen path without a start table, `not reached` at a
search depth of `n + 1` for `n` steps means some behaviour took all the
steps and none finished with `End` true. With a start table, ordinary
steps can precede the schedule. Depth alone no longer distinguishes
a missing step from a wrong end.

A temporal counterexample can be a lasso, a prefix followed by a loop.
In Forma's `-tool` output, `N: Stuttering` repeats the last state for
ever and `N: Back to state: <label>` takes the labelled step back to
state N. The [command in section 7](#7-running-tlc-yourself) prints
`Back to state N: <label>`. Check the prefix before explaining the
loop. A step the design would refuse may be the only way to reach it.

When Forma keeps a trace and the model has Phases rows, a replay can
supply phases and bindings within the time left. If the replay fails,
the reason travels with the trace. With no Phases rows there is no
replay. When several tuples fit the step, Forma keeps the first one
TLC prints. If the only change is an increase in the loan count,
several members might fit. Look for a change to a particular member's
loans before attributing the step to that member. Replay answers no
new question.

## 7. Running TLC yourself

To check your work before submitting a design answer, use a folder of
your own with copies of the model files. Reproduce the relevant design
question. A local run gives no standing.

For a safety invariant, write a module `FormaExam.tla` that extends the
entry. Include the encoding, the rows and `FormaNext` as in section 1.
The `TRUE /\` in each row helps TLC label the step by its row. This
example of `FormaExam.cfg` uses `Members` as its only constant and
`TypeOK` as its type invariant.

```text
CONSTANTS
  Members = {a, b}
INIT Init
NEXT FormaNext
INVARIANT TypeOK
INVARIANT Invariant
CHECK_DEADLOCK FALSE
```

Use the actual Bounds constants. For a `constraint` row, define
`FormaConstraint` as the given predicate and include
`CONSTRAINT FormaConstraint` when the question uses it. Forma supplies
ranges, negative integers and strings with escapes through definitions
when the value contains no model value. For example, to give `K` the
range `1..3`, write `FormaIntegers == INSTANCE Integers` and
`FormaConstantK == FormaIntegers!..(1, 3)` in the module and
`K <- FormaConstantK` under `CONSTANTS`.

| Design question | Change in the module | Change in the configuration |
| --- | --- | --- |
| Safety `Property` | Use the temporal encoding. | Replace `INVARIANT Invariant` with `PROPERTY Property`. |
| Liveness property | Include `Property`, `Fairness` and `FormaSpec` from section 4. | Replace `INIT` and `NEXT` with `SPECIFICATION FormaSpec`. Check `PROPERTY Property` after the type invariant. Omit the constraint. |
| State witness | Use `Target` and define `FormaUnreached == ~Target`. | Replace `INVARIANT Invariant` with `INVARIANT FormaUnreached`. A violation of this invariant means `reached`. Omit the constraint for a liveness claim's witness. |
| Fault | Keep the encoding, add `Fault` and call it only in the faulted row. | Keep the base question's configuration. |

If `Invariant` is constant-level, Forma gives TLC a state predicate
`FormaInvariant == vars = vars /\ Invariant` and checks `INVARIANT FormaInvariant`.
For a constant-level `Target`, use `FormaUnreached == vars = vars /\ ~Target`.
The extra equality leaves the truth of the test unchanged.

With `TOOLCHAIN` set to the supplied toolchain folder, run the parser
and checker from your working folder. Set `-Xmx1024m` to the actual
memory allowance. Each Java process needs its own temporary folder.

```sh
J="$TOOLCHAIN/jdk-21.0.13+9-jre/Contents/Home/bin/java"
T="$TOOLCHAIN/tla2tools-1.7.4.jar"
mkdir -p jtmp-parse jtmp-check
"$J" -Djava.io.tmpdir="$PWD/jtmp-parse" -cp "$T" tla2sany.SANY FormaExam.tla
"$J" -Xmx1024m -XX:+UseParallelGC -Djava.io.tmpdir="$PWD/jtmp-check" \
  -cp "$T" tlc2.TLC -workers 1 -fp 0 -metadir "$PWD/states" \
  -config FormaExam.cfg FormaExam.tla
```

SANY can exit zero on errors. Look for `*** Errors:`, `Semantic errors`
or `Fatal errors`. The TLC command omits Forma's `-tool` so you can read
the messages directly. Typical exits are 0 with `No error has been found.`,
12 for an invariant violation, 13 for an action or temporal property
violation and 11 for `Deadlock reached`. Check which property TLC named
before interpreting the result. See the [slot checks](slot.md#before-you-submit)
for the other cases to try.
