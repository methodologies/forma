# Investigate a difference that matters

At 09:00 a reminder app asks the notifier to send reminder 7.
At 09:13 it asks again. The second request carries a late flag.
A filter could discard it to spare someone a duplicate alert.
Before adopting that rule, try to make it discard a reminder
someone wanted.

## Put two histories on the table

In the first history, the notifier accepts the 09:00 request.
The app stops before marking the entry as fired. At 09:13 it
restarts, reads the still-pending entry and tries again.

In the second, the app records the send. The person presses Snooze
at 09:02 for ten minutes and closes the app. At 09:13 it restarts
and sends the reminder due at 09:12.

Each scheduled reminder is an **occurrence**. A retry makes another
attempt at the first occurrence. A snooze creates a new one.

The notifier receives the ID, time of attempt and late flag. The
recorder expresses the time in minutes and counts calls. Both
histories produce the same recording.

```jsonl
{"state":{"id":7,"minute":540,"late":false,"calls":1}}
{"state":{"id":7,"minute":553,"late":true,"calls":2}}
```

At 09:13 even the full requests agree. A deterministic filter using
only those requests must make the same decision in both histories.

Now move just the restart to 09:12. The original reminder is late.
The snoozed reminder is on time. The flag works here, but the single
pair at 09:13 already rules out a policy that must work every time.

## Try two changes of the same size

Return to 09:13. Suppose the sender adds a timestamp. Let it be the
time of the attempt in milliseconds. Both second calls still say
09:13. Now let it be the scheduled due time. The second calls say
09:00 and 09:12. A recorder that kept only the four old fields would
miss both changes. Inspect a complete request.

The due time separates this pair. Now complete reminder 7 after the
first send and set it again for 09:00. On the next start the new
reminder has the same ID and due time as a retry. If the app permits
this sequence, a filter that drops the pair can still lose a reminder.

Use `forma guide observe` to compare fresh recordings. Look for the
difference between the two **fresh** requests. A difference from an
old file can mean only that the sender added the field.

## Find the smallest useful change

Try a key for each scheduled occurrence. Keep it across retries.
Give a snooze a fresh key. Try a crash that changes the first key
or loses the new one. Specify how long the receiver keeps a receipt.
Test a retry that arrives after the receipt expires.

Ask Spock, the model checker, for a *witness* to each history.
A witness shows a path that reaches a particular situation. A search
for duplicate calls might stop at the retry. Also ask for a path
where the second occurrence reaches the notifier. If the candidate
fix prevents a snooze, keep that counterexample as evidence of the cost.

Write a finding after examining the histories. Name the observer and
the distinction it cannot make. Keep the proposed remedy separate.
A richer observer, a different product promise or a different point
of decision could all change the conclusion.

## Decide where the discovery belongs

A missing distinction may expose an unresolved product decision.
Take a [proposal to Intent](intent.md). A settled promise may need
a more precise design. Check its [refinement](refinement.md).
For a disagreement with the program, inspect the
[adapter and the model](implementation.md). To start an investigation
in your own project, use `forma guide model`.
