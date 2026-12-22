# Find the difference that decides

Two explanations can fit everything you have seen. Collecting more of the
same evidence then makes you surer and no wiser. The work is to find the
one observation on which they disagree, and to make it.

This page is for the moment before a decision, when the obvious fix looks
right and you want to know what it would cost.

## Put two histories on the table

1. Write the history everybody has in mind.
2. Write a second one that ends in the same place for a different reason.
   Look for a legitimate action that the fix would mistake for the fault.
3. Line them up from the point of view of whoever has to act. List what
   that participant receives, and nothing else.

If the two lists are identical, no rule based on them can treat the
histories differently. You have learned something about every possible
filter, without building one.

A model helps here because it knows more than the participant. It can
label which history is which. Keep that label out of the comparison. The
model may be right about something the program will never find out.

## Vary one thing

Move one event, or change one field, and see whether the two histories come
apart. Small changes of the same size can have opposite effects, so try
more than one.

Then attack the difference you found. Ask whether it is always there, or
only in this pair. A value that separates two histories today can repeat
tomorrow, and a clock that is rounded can hide what a precise one shows.

Look at the complete message. A recorder that keeps four fields will report
that a fifth made no difference.

## Look for the cost of the fix

A remedy that stops the fault may stop something else as well. Give the
model the remedy and ask for a witness of the history you want to keep.

If there is none, you have the most useful result of the day. Save it as a
counterexample to the remedy, and say in the finding what it would have
silenced.

## Write down who could not see what

A finding from this kind of work names the observer and the distinction it
lacks. Keep the proposed remedy apart from it. A richer message, a different
promise or a decision made somewhere else could each change the
conclusion, and the finding should survive to say so.

| The discovery | Goes to |
| --- | --- |
| Shows a choice nobody has made | A [proposal](intent.md) for the owner |
| Shows that a design needs another step | A [comparison](refinement.md) with the simpler specification |
| Disagrees with the program | A look at the [observer and the model](implementation.md) |

## Example of a filter that would silence a snooze

At 09:00 an app asks a notifier to send reminder 7. At 09:13 it asks again,
and the request carries a flag that says it is late. A filter could discard
the second request.

**First history.** The app stops after sending and before it records the
send. At 09:13 it starts, finds the entry still due and tries again.

**Second history.** The app records the send. The person presses Snooze at
09:02 for ten minutes and closes the app. At 09:13 it starts and sends the
reminder that was due at 09:12.

The notifier receives the same thing both times.

```jsonl
{"state":{"id":7,"minute":540,"late":false,"calls":1}}
{"state":{"id":7,"minute":553,"late":true,"calls":2}}
```

Whatever the filter does with one of these requests, it does with the
other. The first is a duplicate, and the second is a reminder somebody
asked for.

**Vary the restart.** At 09:12 the first request is late and the second is
on time, so the flag separates them. The pair at 09:13 already rules out a
rule that has to work every time.

**Add a field.** A time stamp of the attempt says 09:13 twice. The time the
reminder was due says 09:00 and 09:12. Two edits of one line, and only one
of them helps.

**Attack the difference.** The person completes reminder 7 and sets it
again for 09:00. The new request carries the same ID and the same due time
as a retry. If the app permits this, the filter can still lose a reminder.

**Look for another remedy.** Give each due occurrence a key of its own. A
retry keeps it and a snooze gets a new one. Now ask how long the receiver has to
remember the key, and let a retry arrive after it has forgotten.

## Test to apply elsewhere

Name the participant that has to decide. List what reaches it. Then name
two histories with the same list and different right answers. If you can,
the fix belongs somewhere that knows more.

`forma guide flows discovery` gives this work as a bounded task.
