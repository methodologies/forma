# Decide what a change does to a conclusion

A change to the software can leave a conclusion standing, weaken it or end
it. The size of the edit gives no hint. Most conclusions fall to something
nobody edited at all, because a condition they relied on stopped being
true.

This page is about telling these apart, and about keeping what is still
worth keeping.

## Start from the reasons

A favourable result has two parts that a change can reach.

| The change touches | Then |
| --- | --- |
| What was executed, in the model, the mapping, the recording or the driver | The answer is about something else now. Get a new one. |
| What was meant, in the words, an assumption or a watched file | The answer still stands. Ask whether it still says what you need. |

The second is easy to miss. The search would pass again, and passing again
would prove nothing. Repeating it is a way of not reading the sentence that
changed.

Go through the assumptions first. Each names the event that would end it.
Read your change against those events, and then read the rest of the week's
changes against them too.

## Let the machine find the dependants

```sh
forma impact FILE
forma review
```

`impact` follows declared connections from a file, before you edit it.
`review` compares today's files with the recorded ones, after you did. The
two answer different questions, and an empty answer to either has limits.
A file nobody declared stays invisible.

## Judge one thing at a time

Work from the experiments outwards. A finding depends on its experiments,
and another finding may depend on that one.

**An experiment in review** asks whether the old evidence still applies to
the new words. If it does, confirm it and say why. If it does not, change
the experiment, or say that the matter is open again. Leaving it open is a
respectable result.

**A finding** asks whether you would still write it. The same verdict can
rest on a different history now. Read the history. A failure you expected
can have moved to another step, and then the sentence below it may have
become true.

**A link to a Check** asks whether the experiments still bear on the
promise as it reads today.

One edit can put several experiments into review for one reason. Confirm
them together only when you have read each and the same reason covers all
of them.

## Watch the conditions nobody can hash

A file has a fingerprint. A provider's retention policy has none. For each
assumption about something outside the project, write down who controls it
and how you would find out that it changed. Try the design once with the
assumption broken. You then know what the day looks like when it is.

## Keep the failure that explains the design

After a change is undone, the evidence against it has no user left, and it
is the first to be cleared away. It is also what the next person needs.
Keep it with a reason, and name the distinction they should look for.

A result can be removed when nothing uses it and Git holds it. A review can
keep the name and the outcome of a run after the run is gone. If the next
reader needs the replies themselves, keep the run.

Give a different statement a new ID. An old ID with new words replaces the
review of the old ones.

## Carry a decision to another theory

A later theory can start from an earlier conclusion. It should cite it,
and keep its own evidence apart. When the first conclusion falls, the
second loses its motive and may keep its results. Review them in that
order.

## Example of a key that lasts one hour

A team shortens the time it remembers request keys to one hour. A client
can resume the next morning.

Work on a copy of the theory `delivery` with the run `lost-reply` and the
finding that `forma guide first` saves. In `forma/delivery/vocabulary.json`
change the `meaning` of `assumption:retention` to “The server can recognise
the request for one hour.” Leave the model alone.

```sh
forma review
```

Under **Shared change**, `once` and `retry` both depend on that sentence.
Their executions still match, and a repeat would pass, because the model
has no clock. The finding reopens as well, and its own words had said when
it would. *A retry can arrive after the server has forgotten the key.*

If the sentence had only been made clearer, one reason could cover both.

```sh
forma confirm delivery experiment once retry --because TEXT
```

It was not. The change is real, and the model cannot say how late a retry
may come.

```sh
forma trial delivery once --target forget
```

This runs the statement against a server that never records the key. At step
4 it has applied the change twice. That is what a late retry would do. It
says nothing about how likely one is.

## Test to apply elsewhere

For each conclusion a change touches, finish one sentence. *It still holds,
because …* If the only ending you have is that the tool agrees, you have not
read what changed.

`forma guide flows change` gives this work as a bounded task, and
`forma guide recover` helps after a merge or a refusal. The [review
rules](../spec/evidence.md#review) say exactly what reopens what.
