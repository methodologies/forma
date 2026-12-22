# A first model

One seat is left for tonight's concert. Ana and Ben both have the page
open. Both see that the seat is free, and both press **Book**.

In this tutorial you write a small model of that evening and let a tool
search it. Your first version misses the problem, the second finds it and
the third solves it. At the end you know what the solution depends on.

You need Forma, Spock 0.18.0 and an empty folder outside any other project.
[A first theory](first-theory.md) shows how to install Spock, and what a
search is good for. You need no experience with formal models. The language
is explained as it comes.

## Give the question a home

```sh
forma init last-seat "One seat sold twice"
```

```text
Created forma/last-seat
  theory.json
Created forma/view.json, which marks the root of this project
```

The new folder is your **theory**. It holds one question and what you find
out about it. Tell it about the model you are going to write.

Save this as `forma/last-seat/theory.json`.

```json
{
  "format": 4,
  "title": "One seat sold twice",
  "context": "One seat is left, and two people open the page at the same time.",
  "models": [
    {
      "id": "sale",
      "file": "designs/sale.spock",
      "represents": "proposal",
      "meaning": "Two people want the last seat. Time passes between seeing it and booking it."
    }
  ]
}
```

`context` keeps the situation for a colleague who reads this next year. The
model stands for a design, so it `represents` a proposal.

## Write the smallest model

A model says what there is to remember, how it begins, what can happen next
and what must stay true.

Save this as `forma/last-seat/designs/sale.spock`.

```spock
// One seat, and two people who want it.
type Person = | Ana | Ben

struct Sale {
    sold_to: Set<Person>,
}

impl Sale {
    action open() -> Sale {
        Sale { sold_to: {} }
    }

    action book(self, who: Person) -> Sale {
        require self.sold_to == {};
        Self { sold_to: {who} }
    }

    action next(self) -> Sale {
        any who: Person { self.book(who) }
    }

    fn one_buyer(self) -> Bool {
        self.sold_to.len() <= 1
    }
}

model sale {
    init = Sale::open;
    next = Sale::next;
    invariants = [Sale::one_buyer];
    deadlock = false;
}
```

Read it from the top.

- `type Person` names everyone who can act. Two are enough, because the
  trouble starts with two.
- `struct Sale` is what the model remembers. `sold_to` is a set, and a set
  has room for two people. With room for one name it could never show the
  mistake.
- `open` gives the first state, in which nobody has the seat.
- `book` is a step. `require` says when it can happen. The line below it
  gives the state that follows.
- `next` lists every step that can come next, for each person.
- `one_buyer` says what must stay true.

The last block tells Spock what to run. It names the first state, the steps
and the **invariant**, which is a property that must hold in every state.
`deadlock = false` lets the evening end. Without that line, Spock would
report a state that has no next step.

## Ask the question

An **experiment** puts one sentence to the test.

Save this as `forma/last-seat/analysis/one-buyer.json`.

```json
{
  "statement": "The last seat is sold to one person at most.",
  "operation": "check",
  "model": "sale",
  "target": "sale",
  "scope": "One seat, two people and one booking each.",
  "limits": ["No payment, refund or booking that expires."]
}
```

`model` is the entry in `theory.json`. `target` is the `model` block inside
that file, since one file can hold several. `scope` says what the answer
covers, and `limits` what it leaves out.

```sh
forma trial last-seat
```

```text
one-buyer  no-counterexample
…
Spock check returned ok for model sale. 3 distinct states, 3 generated, depth 2.
```

Spock found three states, and you can count them. Nobody has the seat, Ana
has it, or Ben has it. That is everything this model can do.

## Find the missing step

A first model that finds nothing has usually left something out. Look for
what it made impossible.

`book` looks at the seat and sells it in one step. A step happens as a
whole, and nothing can come between its parts. On the real page, looking
and booking are two requests with a minute between them. The model has
assumed the problem away.

Save this as `forma/last-seat/designs/sale.spock`.

```spock
// One seat, and two people who want it.
type Person = | Ana | Ben

struct Sale {
    sees_free: Set<Person>,
    sold_to: Set<Person>,
}

impl Sale {
    action open() -> Sale {
        Sale { sees_free: {}, sold_to: {} }
    }

    action look(self, who: Person) -> Sale {
        require self.sold_to == {};
        Self { ..self, sees_free: self.sees_free | {who} }
    }

    action book(self, who: Person) -> Sale {
        require who in self.sees_free;
        Self { ..self, sold_to: self.sold_to | {who} }
    }

    action next(self) -> Sale {
        any who: Person { self.look(who), self.book(who) }
    }

    fn one_buyer(self) -> Bool {
        self.sold_to.len() <= 1
    }
}

model sale {
    init = Sale::open;
    next = Sale::next;
    invariants = [Sale::one_buyer];
    deadlock = false;
}
```

`look` is new. It adds the person to those who have seen a free seat, and
`..self` keeps everything else as it was. `book` now trusts what the page
has shown.

```sh
forma trial last-seat
```

```text
one-buyer  counterexample Sale::one_buyer · expected no-counterexample
…
    1  Initial state  {"sees_free":[],"sold_to":[]}
    2  Sale::look ["Ana"]  {"sees_free":["Ana"],"sold_to":[]}
    3  Sale::look ["Ben"]  {"sees_free":["Ana","Ben"],"sold_to":[]}
    4  Sale::book ["Ana"]  {"sees_free":["Ana","Ben"],"sold_to":["Ana"]}
    5  Sale::book ["Ben"]  {"sees_free":["Ana","Ben"],"sold_to":["Ana","Ben"]}
```

This is a **counterexample**, the shortest history that contradicts your
sentence. Read it from the top. Ben still sees a free seat in step 3,
because Ana has only looked. In step 5 the same seat is sold again.

Every single step does what it should. The mistake is between two of them,
and nobody finds it by reading one function at a time.

## Change the design

The seat has to be tested again at the moment it is sold.

Save this as `forma/last-seat/designs/sale.spock`.

```spock
// One seat, and two people who want it.
type Person = | Ana | Ben

const TEST_AGAIN: Bool;

struct Sale {
    sees_free: Set<Person>,
    sold_to: Set<Person>,
}

impl Sale {
    action open() -> Sale {
        Sale { sees_free: {}, sold_to: {} }
    }

    action look(self, who: Person) -> Sale {
        require self.sold_to == {};
        Self { ..self, sees_free: self.sees_free | {who} }
    }

    action book(self, who: Person) -> Sale {
        require who in self.sees_free;
        require self.sold_to == {} || !TEST_AGAIN;
        Self { ..self, sold_to: self.sold_to | {who} }
    }

    action next(self) -> Sale {
        any who: Person { self.look(who), self.book(who) }
    }

    fn one_buyer(self) -> Bool {
        self.sold_to.len() <= 1
    }

    fn both_saw_it() -> Temporal {
        possibly(fn(s: Sale) { s.sees_free == {Ana, Ben} && s.sold_to == {Ana} })
    }
}

model sale {
    const TEST_AGAIN = true;
    init = Sale::open;
    next = Sale::next;
    invariants = [Sale::one_buyer];
    deadlock = false;
}

model both_looked {
    ..sale;
    properties = [Sale::both_saw_it];
}

model no_second_test {
    ..sale;
    const TEST_AGAIN = false;
}
```

`book` has a second `require`, and the constant `TEST_AGAIN` switches it on
or off. The ordinary target `sale` has it on. The two targets below it
start from the same design and change one line each. You need them in a
moment.

```sh
forma trial last-seat one-buyer
```

```text
one-buyer  no-counterexample
```

## Show that the answer could have been different

You saw this design fail before you repaired it. A colleague sees only the
clean answer, and a clean answer can mean that nothing ever happened. Two
more experiments keep what you saw.

The first is a **witness**. It asks for a history in which both people see
the free seat, so that the danger is really there.

Save this as `forma/last-seat/analysis/both-looked.json`.

```json
{
  "statement": "Both people see the seat free before one of them books it.",
  "operation": "check",
  "model": "sale",
  "target": "both_looked",
  "control": { "for": "one-buyer", "kind": "witness", "name": "Sale::both_saw_it" },
  "scope": "One seat, two people and one booking each.",
  "limits": ["No payment, refund or booking that expires."]
}
```

The second is a **fault**. It takes the protection away and expects your
property to notice.

Save this as `forma/last-seat/analysis/no-second-test.json`.

```json
{
  "statement": "The last seat is sold to one person at most, even if the booking does not test the seat again.",
  "operation": "check",
  "model": "sale",
  "target": "no_second_test",
  "control": { "for": "one-buyer", "kind": "fault", "name": "Sale::one_buyer" },
  "scope": "One seat, two people and one booking each.",
  "limits": ["No payment, refund or booking that expires."]
}
```

```sh
forma trial last-seat
```

```text
one-buyer  no-counterexample
…
both-looked  witness
…
no-second-test  counterexample · as expected
```

## Say what the design takes for granted

The solution has a condition. In the model, testing the seat and selling it
are one step. The database has to do the same, and no search of this model
can doubt it. Write that down, together with the event that would end it.

Save this as `forma/last-seat/vocabulary.json`.

```json
{
  "subjects": [
    {
      "id": "property:one-buyer",
      "meaning": "The last seat is never sold to a second person.",
      "bindings": [
        { "file": "designs/sale.spock", "term": "fn one_buyer(self)", "experiments": ["one-buyer", "no-second-test"] }
      ]
    },
    {
      "id": "assumption:one-piece",
      "meaning": "The database tests the seat and writes the buyer in one piece.",
      "failsWhen": "The test and the write become two calls, or a second database starts to take bookings.",
      "bindings": [
        { "file": "designs/sale.spock", "term": "const TEST_AGAIN = true;", "experiments": ["one-buyer", "both-looked"] }
      ]
    }
  ]
}
```

A **binding** ties your words to the line of the model that stands for them.
`term` is a piece of that line, long enough to be found. Every experiment it
names then examines the property or relies on the assumption.

Save the three answers under a name and read the first one.

```sh
forma run last-seat --name test-in-the-booking
forma read last-seat one-buyer
```

```text
Checked
  invariant · Sale::one_buyer · forma/last-seat/designs/sale.spock:31
    property:one-buyer · The last seat is never sold to a second person.
      fn one_buyer(self) -> Bool {
          self.sold_to.len() <= 1
      }
  With · TEST_AGAIN = true
Witness · both-looked · reaches Sale::both_saw_it at step 4
Fault · no-second-test · breaks Sale::one_buyer at step 5
…
Assumes · one-piece · The database tests the seat and writes the buyer in one piece.
    Fails when · The test and the write become two calls, or a second database starts to take bookings.
Limit · No payment, refund or booking that expires.
```

Everything a colleague needs is in one place. Your sentence stands above
the exact property. The witness and the fault show what the answer is
worth. The last lines say when it stops being true.

## Your next model

Your model has fewer than sixty lines, and it settled something that a
careful look at the code would have missed. The next one will go wrong in
the same places first. Ask it three things.

1. What happens here as a whole, and is that so in the real system?
2. What does the state have room for? A mistake it cannot hold stays
   invisible.
3. What does the design rely on that this model can never doubt?

| Next | Read |
| --- | --- |
| Write a theory about your own software | `forma guide operating` |
| Judge what to model and what to leave out | `forma guide model` |
| Look up a word in the output | `forma guide words` |
| Look up Spock's language | `"$FORMA_SPOCK" skill` |
