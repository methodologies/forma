# Judge a change in what a program sends

A conclusion can rest on what a message contained. When the message
changes, the old recordings still match the model, and they are about a
message nobody sends any more. The evidence is intact and beside the
point.

This page is about the comparison that decides whether the conclusion
survives.

## Two comparisons with different answers

| Compare | It tells you |
| --- | --- |
| A fresh recording with its file | Whether the message changed |
| Two fresh recordings of two cases with each other | Whether the change tells the cases apart |

The first is easy to produce and usually beside the question. Any added
field makes every file differ. The second is the one the decision needs.

```sh
forma observe THEORY EXPERIMENT OTHER --allow-exec
```

It prints both. **Saved** and **Fresh** show the first difference from each
file. **Fresh recordings** compares the two new executions. The command
runs your project's code, so read it first and use data you can lose. It
saves nothing, and it exits with 0 whenever it could make the comparison.

## Reasons to distrust an agreement

- **The recorder dropped the difference.** Look at the message where the
  recipient receives it.
- **A value was rounded.** Two times in one hour look the same when only
  the hour is kept.
- **A required field is missing.** Then nothing was compared.
- **The histories were not the ones you meant.** Check that both reached
  the event in question.

## Reasons to distrust a difference

A difference in one pair is a difference in one pair. Ask what would have
to happen for the two values to coincide, and whether the product permits
it. If it does, the rule you were about to adopt works until that day.

## The model after the message

A fresh observation leaves the model behind. If the message has a new field
that matters, the model needs to know about it, the experiment needs to
require it and the assumption about what the recipient sees needs new
words. Until then, a match describes the old message.

Review every finding that relied on the old fields. Some will survive, and
their authors can say why. A confirmation with a reason is worth more than
a repeat of the old recording.

## Example of two time stamps

A team ruled out a filter because a retry and a snooze produced the same
two requests. The scheduler then gains a time stamp.

If the stamp repeats the time of the attempt, both second requests say
09:13. The files changed, and the finding stands. If it carries the time
the reminder was due, one says 09:00 and the other 09:12. The finding has
lost its ground.

Now somebody completes the reminder and sets it again for 09:00. The new
request is a legitimate one with the due time of the retry. And a recorder
that keeps only the hour shows 9 in every case.

## Test to apply elsewhere

Before you compare anything, write down which answer would change the
decision. If neither answer would, you are comparing the wrong pair.

`forma guide investigate` builds such a pair from nothing.
`forma guide implementation` covers recorders and drivers, and
`forma guide change` decides what to do with the old evidence. The
[contract](../spec/evidence.md#fresh-recordings) says exactly what is
compared.
