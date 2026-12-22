# Discovery finds what tells two explanations apart

## Decision

Discovery leads from an investigation to a possible commitment. It shows a
case that no commitment covers, and the owner decides about it.

It begins when somebody wants to act on what they see, and two different
histories could have produced it. Acting on the wrong one would harm a
legitimate case.

## Read

1. Follow the code on both sides of the boundary where the decision would
   be made.
2. Read the component that causes the event and the one that has to decide,
   with `forma component ID` and `forma system ID`.
3. Look for a finding that already compares the two.
4. List what the deciding participant receives. Leave out what only the
   code or a model knows.

## Write, with authority

- Describe each response once, in the behaviours of the component that
  gives it.
- Add a property when the team will rely on it after this investigation.
  Leave its origin at `hypothesis`.
- Record the two histories in `conformance/`, and what the participant can
  see as an assumption with `failsWhen`.
- Try them with `forma trial`. If the comparison explains the decision,
  save it and record a finding that names both explanations.

## Stop

Stop when one observation separates the two, or when you can show that
nothing the participant receives does. Return the choice of what to count
to the owner. `forma propose` drafts it, even before an Intent collection
exists. A broken reference in Intent calls for repair and is no decision.

Continue with `forma guide investigate`, or with
`forma guide flows conformance`.

## Example in Reminders

A developer wants to discard the second request for a reminder. Run these in
`examples/reminders` of the Forma source.

```sh
forma --project . component notifier
forma --project . behaviour scheduler/retry
forma --project . read attempts --finding same-requests
forma --project . read attempts after-snooze --run same-requests
```

Each time a reminder is due is one **occurrence**. A retry repeats an old
one, and a snooze creates a new one. The two recordings are the same, at
09:00 and at 09:13. The model numbers the occurrences, and the notifier
never receives the number. The pair defeats every filter over these fields.
