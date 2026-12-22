# Work between a commitment and its evidence

Intent holds what people have promised about the software, and a **Check** is
one statement of a promise that an observation can refute. Forma holds the
reasons for believing the promise. The two inform each other in both
directions, and the authority in each direction is different.

| Direction | It carries | Who decides |
| --- | --- | --- |
| From a Check to a property | A precise reading of the promise | The author of the property, who says which part it covers |
| From a finding to a proposal | A distinction the promise did not make | The owner of the promise |

Neither direction applies a Check. Its owner has recorded how that is done,
and the evidence in Forma can only contribute.

## From a commitment to a property

A Check is written for people. It can leave a word open that a model cannot.
Making it precise is mostly finding those words.

1. **The thing that is counted.** A request, an acceptance and an alert that
   somebody saw are three different things.
2. **The observer.** The same event can be visible to one participant and not
   to another.
3. **The beginning and the end.** Name the event at each end.
4. **The case the record leaves out.** Read its edge cases. If the
   interruption you care about is not there, you have found something to
   propose.

One Check often needs several properties, because its parts fail in
different ways. A time limit adds [a clock](deadline.md).

**Example.** *Exactly once* is *at most once* together with *eventually*.

A Check in any layer can be made precise. An Assurance often needs several
properties and keeps a part that no model can hold. A property stays a
statement about histories, whichever layer it serves.

Say which part each experiment covers and what it leaves open. A narrow
honest link is more use than a wide one that a reader has to take apart.

## From a discovery to a proposal

A counterexample can show that nobody has decided something. The code does
one thing, and whether that is right depends on a promise nobody made.

Keep the two histories in the theory. Say in the finding what you learned.
Say in the proposal what somebody has to decide, in the words of the
product. Three questions usually wait there. What counts, how often may it
happen, and for how long does it hold?

`propose` prints a draft with the evidence, the assumptions and the open
decisions. Leave the decisions open. A draft that settles them quietly has
taken something from its owner.

## After the commitment changes

A stronger Check can keep its old name. Compare the saved and the current
words, with their conditions and tests, before you look at the
experiments. Then ask which of them still speak to it.

An experiment that no longer does is still true. Move it out of the link
and keep it, or keep the link and narrow its limit.

## Example of a retry within a window

`forma guide first` creates the theory `delivery` and saves the finding
`retention`. It says that recording a key with a change prevents a second
change. An owner could promise more than that, or less.

```sh
forma propose delivery retention --layer behavior \
  --text "Retrying an accepted request within the supported window preserves its original effect."
```

The draft carries the finding, the scope, the assumption about the key and
the event that would reopen it. It leaves the length of the window open,
because the model has no clock. The owner can set one, turn the promise
down or ask for a design that needs none.

If the promise is made, the experiments bear on part of its Check.

```sh
forma link delivery CHECK --on once,retry,forget \
  --because "A lost reply leads to a second attempt with one request key." \
  --limits "One request and at most two attempts. No expiry or concurrent writers."
```

The limit says what is still missing. A Check about the length of the
window needs evidence about how late a retry can arrive.

## Test to apply elsewhere

Read the Check aloud and then the property. If somebody could agree with
one and disagree with the other, write down where.

The [rules for links](../spec/checks.md#intent) cover collections, renewals
and several links with one ID.
