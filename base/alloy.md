# Alloy as Forma runs it

In a named examination, [Alloy `run` or `check`](examine.md#choose-the-operation)
selects a labelled command in a standalone module without `open`. An
instance of `run` witnesses the predicate. An instance of `check` breaks
the assertion. The corresponding negative results, `no-witness` and
`no-counterexample`, apply within the command's bounds.

In a design run (`forma run`), Forma writes `FormaExam.als`. This
wrapper opens the entry module, includes the relevant slot text and
observers, and asks one question at the model's bounds. The examples
below use Alloy 6.2.0.

## 1. What Forma composes, and what follows for what you write

The model's own facts give its behaviour. [TLC](tlc.md#1-what-forma-composes)
uses the tables to construct its next-state relation. The Alloy wrapper
uses them to observe steps. A step the facts allow can occur without a
row. A row's observer records every binding in the row's domains for
which its predicate holds on that step, even if a different predicate
allowed the step.

Consider a seller who issues a ticket on the strength of an earlier
availability check. In this model `seenFree` records customers' outstanding
offers and `issued` records the tickets they hold. Each relation pairs a
person with a seat.

```alloy
module Booking

sig Seat {}
sig Person {
  var seenFree: set Seat,
  var issued: set Seat
}

pred Look[p: Person, s: Seat] {
  no issued.s
  seenFree' = seenFree + (p -> s)
  issued' = issued
}

pred Issue[p: Person, s: Seat] {
  (p -> s) in seenFree
  issued' = issued + (p -> s)
  seenFree' = seenFree - (p -> s)
}

pred Idle {
  seenFree' = seenFree
  issued' = issued
}

fact Behaviour {
  no seenFree
  no issued
  always (Idle or (some p: Person, s: Seat | Look[p, s] or Issue[p, s]))
}
```

Two people can see a seat free before either buys it. The first sale
removes only the first customer's offer. The second customer's `Issue`
still succeeds. Put `no issued.s` in `Issue` only if the brief says
the seller checks again and issues the ticket in one indivisible step.

Keep each guard in its action predicate. Use facts for the initial
state, the step relation and restrictions on relations that the
signature types cannot express. A fact that rules out a behaviour
removes it from every search without reporting a violation.

**Struck misbehaviours.** The wrapper excludes a step when a struck
misbehaviour's row holds and no Actions row holds. A step matching
both remains possible. Leave the struck alternative out of the step
relation when writing the model. You can retain its predicate and
row. A strike alone need not make a new Model answer due. If an
existing model still depends on the excluded step, report which
behaviours the wrapper can lose.

**Definitions.** Reserve the prefixes `Forma` and `forma` for generated
files and definitions. Keep them off table parameters, including the
one in each Over cell. The model must leave `Claim`, `Target`, `Fault`
and `End` available for slots (engines contract §model-fields).

The native text in a slot supplies one definition. Write `assert Claim`,
`pred Target`, `pred Fault` with its action's parameters or, for a
should-happen schedule, `pred End`. Helpers belong in a Model answer.
A fact, `open`, second definition or `private` modifier in the slot
causes refusal. Keep `Target` and `End` predicates of a state. Alloy's
parser cannot enforce that distinction. Use `Cannot express` with the
reason if the model cannot express the whole claim.

**Faults.** Forma copies the file defining the action. In the copy it
replaces the predicate with `pred Fault` and a predicate of the original
name that passes its parameters to `Fault`. Forma checks the unchanged
assertion on this copy (engines contract §alloy).

- If the step relation calls `Issue`, the fault changes that step. If
  the fact spells out the body of `Issue`, those lines stay unchanged.
- Every caller now uses the fault. This includes a misbehaviour that
  duplicates a sale by calling `Issue` and an assertion that refers to
  `Issue`. Give the duplicate its own body. A violation through a
  second changed predicate may say little about the mechanism.
- Write `Fault` with names visible in the defining file. The entry may
  see names a module it opens cannot see.

## 2. Facts, predicates and the empty pass

For the sale, put the assertion in the encoding and the target in a
separate [witness slot](slot.md#witness).

```alloy
assert Claim { always (all s: Seat | lone issued.s) }
```

```alloy
pred Target { some s: Seat | not lone seenFree.s }
```

The assertion forbids two people holding tickets for one seat. It
allows one person to hold several seats. Two tickets for the same
person and seat would give just one pair in `issued`. To detect that
kind of duplicate, give each ticket an identity. The witness requires
two people to have outstanding offers for one seat. Forma asks
`check Claim` and `run { eventually Target }` separately.

Suppose someone adds `fact { always (all s: Seat | lone seenFree.s) }`.
The seller can now offer the seat to only one person at a time. After
the sale, `Look` refuses a new offer. A check can find no violation
because the fact has removed the race.

| What over-constrains the search | What exposes it |
| --- | --- |
| No instance satisfies the facts within the bounds. | The `facts` question, `run {}`, gives `not reached`. This blocks claims on the model. |
| No behaviour can take an action. | Its `enabled` question gives `not reached`. |
| No behaviour reaches a particular situation. | A witness or path that requires that situation gives `not reached`. |
| A fact enforces the assertion even after the mechanism is removed. | The property's fault goes uncaught. |
| A fact excludes the trigger, a weaker witness still succeeds and a fault breaks the claim another way. | All these controls can match. Inspect the fact and ask for the missing trigger itself. |

The last case can occur here. A witness to a single offer succeeds.
The fault “take without looking” removes the need for an offer and
lets both customers buy. The assertion catches it. Only the witness
to **both** offers tests the restriction that hid the race. Give each
fact a reason in the brief. If the argument depends on narrowing what
the world can do, state the bound or premise for the developer to carry.

## 3. Time in Alloy 6

Alloy represents an infinite behaviour by a **lasso**, a finite list
of states whose last step returns to one of them. A single state
looping to itself can satisfy `run {}`. That result leaves open whether
any particular action can occur and whether every intended state has
a continuation.

Return to the model in section 1. Allow two customers and one seat.
Remove `Idle` from `Behaviour`. While the seat is free, `Look` can
repeat. Once both customers have bought it and no offers remain,
neither `Look` nor `Issue` can occur. No infinite trace can include
that final state. The double sale disappears from the check even
though the four actions leading to it still make sense one by one.
Restore `Idle` so a completed sale can persist. Seek a witness to the
intended end state and check the effect of idle steps on progress.

**Steps.** `N steps` allows at most N transitions, counting the step
back to the loop's start. That leaves room for N states. The default
maximum is ten. The first double sale needs five distinct states.

| State | Last action | Outstanding offers | Ticket holders |
| --- | --- | --- | --- |
| 1 | Initial state | None | None |
| 2 | First customer looks | First | None |
| 3 | Second customer looks | Both | None |
| 4 | First customer buys | Second | First |
| 5 | Second customer buys | None | Both |

`Idle` can loop at state 5. At `4 steps` the witness in section 2 can
succeed while the assertion has no counterexample. At `1 steps` every
transition must return to the same state. Forma flags `tiny-trace` on
a base result of `no violation` with fewer than two steps. There is no
flag for the missing fifth state. Allow room for the whole failure,
including the loop and any extra states the observers need.

**Frame conditions.** Remove `issued' = issued` from `Look`. The step
can now change the ticket relation within the other constraints. A
single look could issue both tickets, or supply a witness to a sale
nobody made. Inspect what changed before accepting a trace. Give each
action and misbehaviour a condition for every variable relation,
including those that stay unchanged. A predicate with only a guard
can match every step from a state in which the guard holds.

## 4. Scope

The required `scope` row in Bounds gives what follows `for`. Use a
default number, signature bounds alone, or both as in
`2 but exactly 1 Seat`. The optional `steps` row takes a number or a
range such as `1..5`. The optional `int` row gives the integer bitwidth,
at least one.

The default caps top-level type signatures without an explicit or
inferred bound. `exactly 2 Person` requires two people and `2 Person`
allows fewer. A `one` signature requires one atom.

Suppose `Staff` extends the non-abstract `Person` of section 1.
With `for 1 but 2 Staff`, the default limits `Person` to one atom.
Every staff member is a person, so there can be at most one. Now make
`Person` abstract with `Staff` its only child. Alloy infers the parent's
bound from the sum of its children's bounds before applying the
default. The same command can now admit two staff members. In a local
copy, try `run { not lone Staff } for 1 but 2 Staff` in each version.

In a design model that opens `util/ordering` for a signature, the
scope of that signature becomes exact. At `for 3` a population of two
then goes unexamined. If it matters, check it separately and report
the gap.

Choose a scope large enough for competing actors, a second arrival of
the same request and a value beyond each limit. On a `base` result of
`no violation`, Forma flags `tiny-scope` if it calculates that a
signature allows fewer than two atoms, except for signatures declared
`one`, `lone` or `abstract`. This calculation uses the written bounds
and the top-level ancestors in the command summary. It can miss an
intermediate parent's bound or use the default where Alloy inferred a
bound. It cannot tell that a `one` signature stands for people who can
compete.

**Integer overflow.** At bitwidth `b` the signed range runs from
`−2^(b−1)` to `2^(b−1)−1`. The default of four bits gives −8 to 7.
Forma runs Alloy without `-n`. At `3 Int` an increment from 3 wraps
to −4. A counter can appear to go backwards, and a shelf holding four
books can satisfy `#books <= 3` because the count appears as −4.
Allow for intermediate results as well as the first forbidden value.
Each extra bit doubles the integer atoms. Use atoms for identity or
order where the design needs no arithmetic.

**Reductions.** When a `base` or `fault` surprise reports a violation,
Forma can lower the default scope by one at a time, down to one, with
at most six attempts. It keeps a reduction only if the same property
fails. Signature bounds, steps and bitwidth stay fixed. A scope made
up of signature bounds alone has no default to reduce.

## 5. What the observers cost

Forma adds `one sig FormaSteps in Int`. Its fields use an existing
integer atom. For a row without parameters, the field contains that
atom when the predicate holds and is empty otherwise. For a row with
`k` parameters, reading the field on that atom gives a relation of
`k` columns. Each column ranges over `univ`, including all the integers
at the chosen bitwidth. In a universe of `u` atoms there are `u^k`
tuples to index, even if the row's domains admit few bindings.

Take three people, one seat and the sixteen integers at `4 Int`.
There are only three ways to bind a person and a seat for `Look`,
but two columns over twenty atoms allow `20² = 400` pairs. Now
consider a row with eight parameters. Its `20⁸ = 25,600,000,000`
possible tuples exceed the
[limit of 2,147,483,647 tuples](https://github.com/AlloyTools/org.alloytools.alloy/blob/v6.2.0/org.alloytools.pardinus.core/src/main/java/kodkod/instance/TupleFactory.java#L258-L267)
in Kodkod, Alloy's relational solver. Every question includes that
observer, even `run {}`. At those bounds every question on the model
is `unanswered`. More heap cannot raise the index limit.

Four parameters give `20⁴ = 160,000` possible tuples. That count alone
cannot tell you whether the search will fit in memory. Try the
`enabled` and `base` questions locally with all the observers and the
intended heap. Record the bounds, elapsed time and any failure. Vary
one bound at a time and repeat the witness for the behaviour you need.
At `1 steps` no sale can change the state. A smaller bitwidth reduces
the universe but can also [change the arithmetic](#4-scope).

**Past time.** Two visits to the same model state can give different
answers to `once`, `before` or `historically`. A counter cycling through
0, 1, 2 needs three states. An observer recording whether the counter
has ever been 2 must distinguish the first 0 and 1 from their later
visits. The lasso now needs 0, 1, 2, 0, 1 before looping to 2. A step
bound of three loses the behaviour. Prefer row predicates determined
by the current state and its successor. If the action depends on
history, record that history in a `var` relation the actions update.

**Domains and phases.** Each parameter domain, Over domain and Phases
expression must form one whole expression. Forma refuses a cell that
ends its definition or adds another. A parameter ranges over a set of
atoms without `set`, `lone` or an arrow in the domain. It can depend on
earlier parameters. Match the row's domains to the bindings the model
uses. If `Behaviour` allows any person to buy but the `Issue` row ranges
only over `Staff`, a sale to another customer can satisfy the facts
without appearing in that row's observer.

Each Phases expression must give one atom of exactly one phase
signature for each entity in Over in every reachable state. Read the
`phases` question. A trace can show one phase even when the expression
gave two atoms of that signature.

**Scheduled entities and arguments.** A [schedule](slot.md#schedule)
gives a constant-level value for each entity. Forma requires exactly
one atom in the first state and fixes that choice even for a journey
that starts later. A `var` relation empty initially gives no atom.
Using `Seat` as the value silently restricts the search to instances
with one seat. Use a `one` signature or an atom singled out by fixed
relations.

The same protection does not apply to step arguments. Forma defines
each as a function returning `set univ`. When the wrapper calls
`Issue[p, s]`, Alloy checks the types but does not impose the
declaration constraints of `p: Person` and `s: Seat`. The facts and
explicit guards still apply.

Suppose there is one seat and a schedule supplies `p = seenFree.Seat`
and `s = Seat`. With no offers, `p` is empty. The empty product
`p -> s` is a subset of `seenFree`, so the guard passes. Adding and
removing the empty product changes nothing. `Idle` permits the step
and an `End` that asks only for `no seenFree` succeeds. The observer
finds no `Issue` binding and nobody receives a ticket. Bind the
intended customer and require that customer's ticket in `End`.

The wrapper joins scheduled steps with Alloy's sequence operator `;`.
Without a start table the sequence begins in the first state. With
one it can begin later, where the start predicate and the required
phases hold together. A should-happen path ends with `; End`. A result
of `not reached` can mean that a step was impossible or that no
completion satisfied `End`. In a local copy, try the same sequence
without `; End` to distinguish the two.

## 6. Properties

For safety over changing relations, put the condition under `always`
as in section 2. With no temporal operator the state formula checks
only the initial state. There are no tickets then, even in the faulted
model. For a claim about a step, compare the current and primed
relations under `always`. A property of fixed relations needs no
temporal operator.

For a structural claim, start with the configurations the design
admits. A procedure for building them may reach only a subset. Search
the fixed relations directly when the route is immaterial. Show the
developer the relevant pairs in the instance and identify the rule
that permits or excludes them. Declaring `issued` so that each seat
can have only one holder would settle the example by construction.
No fault in `Issue` could then expose two holders.

For liveness, locate the trigger and follow the loop. An idle loop
breaks a promise only if a response is still due and the loop meets
the stated fairness condition. Put [fairness](slot.md#liveness-and-its-fairness)
in the assertion's antecedent. As a fact it would also constrain
every witness, journey and other claim.

If no behaviour satisfies the antecedent, the assertion holds even
when the seller never replies. A state witness for the trigger alone
cannot resolve this. In a separate copy at the same bounds, try
`run { Fair }` and `run { Fair and eventually Pending }`, with `Fair`
and `Pending` representing the actual premise and trigger. If either
search finds no instance, report which condition you could not reach.
Keep the premise and claim intact.

## 7. Reading an instance

In a local run of the design wrapper, `exec` writes the command summary
to `out/receipt.json`. This is Alloy's report. Forma keeps its own
receipts for accepted answers. Check the command `type`, overall scope
(`overall`), signature bounds (`scopes`), least and most steps
(`minprefix` and `maxprefix`) and `bitwidth`. A value of −1 indicates
an unspecified bound.

When Alloy finds an instance, the summary includes `solution` with the
states in `instances`. It also writes `out/FormaQuestion-solution-0.xml`.
Numbering states from one, the last state steps back to
`tracelength − looplength + 1`. Forma's stored trace numbers from zero,
so its loop returns to `tracelength − looplength`. Forma shortens
`Booking/Seat$0` to `Seat$0` and drops the number for a `one` atom unless
the names would clash.

Look for the observers' fields on a single integer atom, such as `-8`.
Their values in state `i` describe the step **out of** that state.
Forma shows those rows on the step into the next state. The final
state's rows describe the loop back.

- **Several rows match.** A guard alone can match another action's
  step. Two complete predicates can also agree. When a customer
  already holds an offer and the seat is still free, `Look` and `Idle`
  both hold on the same unchanged pair of states. Compare the bindings
  and frame conditions. For a `model wrong` ruling to keep a journey,
  each step between recorded states needs exactly one Actions binding
  and no other matching row. Two bindings of `Look` alone can prevent
  this. So can a misbehaviour matching the same step, even though it
  counts as taken only when no Actions row matches.
- **No row matches.** Check for an idle step, an alternative without
  a row or a binding outside the row's domain.
- **A relation changes unexpectedly.** Trace the change to the
  predicate that permitted it. Two tickets appearing during `Look`
  point to its missing frame condition. A second ticket appearing
  during `Issue` after two offers points to the missing recheck.

## 8. Running Alloy yourself as Forma does

Use copies of the model files in your own folder. On a file system
that ignores case, `q.als` and `Q.als` name the same file. Write a
module `FormaExam` that opens the entry, includes the slot text and
reproduces the observers for every row and phase (engines contract
§alloy). Include the strike restrictions and scheduled entities where
applicable. For a fault, replace the predicate in the copy as in
section 1. End with one labelled command at the actual bounds, such as
`FormaQuestion: check Claim for 3 but 8 steps, 4 Int`.

Set `TOOLCHAIN` to the supplied folder and the heap to the developer's
allowance. The example uses `-Xmx1024m`. Give each Java process its own
temporary folder. Use a fresh working folder because `exec -f` replaces
`out/`.

```sh
J="$TOOLCHAIN/jdk-21.0.13+9-jre/Contents/Home/bin/java"
A="$TOOLCHAIN/org.alloytools.alloy.dist-6.2.0.jar"
mkdir -p jtmp-parse jtmp-check
"$J" -Xmx1024m -Djava.io.tmpdir="$PWD/jtmp-parse" -jar "$A" \
  commands FormaExam.als
"$J" -Xmx1024m -Djava.io.tmpdir="$PWD/jtmp-check" -jar "$A" \
  exec -q -f -c FormaQuestion -t xml -o out FormaExam.als
```

`commands` type-checks the file and the modules it opens and lists
the commands. Read any error by file, line and column. `exec` solves
the selected command with the default solver, SAT4J.

Before submitting a Model answer, try `facts`, the required `enabled`
questions, `phases` where applicable and the base questions you expect.
Report the longest run. For an encoding, try the assertion, fault and
witness in separate runs at the same bounds. Local results give no
standing.

## Sources

The Alloy team's [Alloy 6](https://alloytools.org/alloy6.html) describes
mutable relations and temporal traces. The
[language specification](https://alloytools.org/spec.html#command-section)
explains how commands determine scope and when argument declarations
constrain a predicate. The engines contract §alloy specifies the wrapper
and observers. The evidence contract §outcomes, §measures and §flags
gives the rules for reading a design run.
