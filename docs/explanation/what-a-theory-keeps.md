# The decision that outlives the bug

A bug report ends when the code is fixed. The reasoning that led to the fix
can end with it. A year later somebody proposes the design that was ruled
out, and nothing in the repository says why it was.

A theory keeps the reason. This page explains what has to be kept with it, what
a change does to it and when it is worth keeping.

## The edge of a passing test

A test starts from one state and follows one order of events. It says that
this history ends well. Another failure can need an interruption between two
operations that the test performs together. No further run of the same test
can find it.

A model gives the values the system remembers, the states it can start in and
every step, each with the condition under which it can happen. A model checker
then follows every sequence of steps that these conditions allow. When one of
them breaks the property, the tool prints it step by step, with the values
after each step. The reader decides which operation has to change.

**Example.** The [restart test in
Reminders](../../examples/reminders/tests/scheduler/restart.test.js) starts
the app three times and expects one request, then none, then none. It
passes. It begins with a reminder the app had never sent. In the reported
crash the app had already sent it and stopped before the queue recorded
the send. Both times the scheduler finds a pending entry. Only one of them
has already reached the notifier.

## A reason and its evidence

A sentence that says *we tried that* helps nobody after a year. The reader
cannot tell what was tried, or whether the reason still applies.

A reason can still be judged when four things stay together.

| Kept | It lets the reader |
| --- | --- |
| The order of the operations | See the failure happen again |
| What each participant could observe | Judge whether it could have acted differently |
| What was taken for granted | Notice that it no longer holds |
| The event that would reopen the matter | Know when to stop believing it |

A theory holds the first three in its models and experiments. A finding
holds the fourth, with the conclusion somebody drew. A colleague can change
one assumption, run the same experiment and see whether the reason still
holds.

## Two edits of the same size

Evidence depends on files that change for many reasons. Most of those
changes leave a conclusion alone, and one of them ends it. The size of the
edit gives no hint which.

Forma therefore brings a finding back for review when a file it depends on
has changed, and leaves the conclusion to a person. An automatic verdict
would be wrong in one direction or the other.

**Example.** A reminder in Reminders is due at 09:00, and the app starts again
at 09:13. In one history it had already sent the reminder and now repeats it.
In the other the person had snoozed it until 09:12. The notifier gets the same
request in both. Two proposals each add one field to it.

| Added field | Second request after a stop | Second request after a snooze |
| --- | --- | --- |
| Time of the attempt | 09:13 | 09:13 |
| Time the reminder was due | 09:00 | 09:12 |

Both proposals change the same line of the same file. Only the second
separates the two histories. Even then the app lets someone complete the
reminder and set it again for 09:00, and that request looks like a retry
once more.

## Properties, experiments and conclusions

A property, a test of it and a conclusion about it change at different
times. If they were one record, every change would touch all of them.

- **The words of a property change.** The experiments that examine it ask for a
  review. They still show what they showed.
- **The code changes.** The experiments that ran it have to run again, and
  those that only watch it ask for a review. The property is as it was.
- **A new history appears.** Start from the finding. It may call for a new
  commitment, and an owner decides that.

A finding cites a particular answer, down to its bytes. A newer answer can
make its reasoning more or less persuasive and never rewrites it. That is
why a reader can still see what somebody knew at the time.

## Forma beside Spock and beside ordinary tests

Spock does all the searching for Forma. Forma therefore finds no failure that
Spock would miss. It keeps what a search leaves behind.

| With Spock alone | Forma adds |
| --- | --- |
| A search that a restriction cut short also ends in `ok`, and only `spock lint` warns of it. | The result names each restriction beside the exact property. |
| Nothing says whether the property could have failed. | A fault stands beside the result, or a gap says that none does. |
| The answer is in the terminal. | A run keeps it with the exact files behind it. |
| The model and the source files are not connected. | An experiment names the files it depends on, and `forma impact FILE` finds it. |
| Assumptions stand in comments. | Each has an entry of its own with the event that would end it. |
| The answer is no decision yet. | A finding states the conclusion, its reasons and what would reopen it. |

For a question that is asked once, Spock alone is enough. The files of a
theory cost work, and they repay it when others rely on the answer or when the
code keeps changing.

An ordinary test stays necessary beside both. It runs the program itself on
one history. A search covers every history of a model and never touches the
program.

## The smallest account worth keeping

Most code needs no theory. A rule about one input is clear from a test and
a line of code. A pure function over many inputs is better served by
generated tests, and a question of speed by a measurement.

A theory earns its place when the answer depends on an order of events, a
stop between two steps, what somebody is able to observe or a condition
that another team controls. Two histories can give a participant exactly the
same information and call for different decisions. Begin with the shortest
such pair. Stop when another detail would change no decision.

## Further reading

- [A first theory](../tutorials/first-theory.md) builds one in an empty
  folder.
- [Review a change](../how-to/review.md) shows a finding at work when the
  code moves.
- [The limits of a favourable result](favourable-results.md) looks at the
  other way evidence can mislead.
