# Separate a deadline from progress

*It will arrive* and *it will arrive in time* are two promises. A design can
keep the first and break the second, and a model that counts attempts
instead of seconds cannot tell you which.

Progress is about whether something ever happens. A deadline is about a
moment. Once that moment has passed without it, the promise is broken, and
no later success repairs it. The two need separate experiments, and a
result about one is no evidence for the other.

## Put time in the state

1. **Choose the unit.** It has to be fine enough to show the difference
   that matters. A model in minutes cannot see five seconds.
2. **Choose where the clock starts and where you stop measuring.** Name the
   event at each end. A request that leaves on time can still arrive late.
3. **Say which steps take time.** All others happen in the same moment.
4. **Look at the edges.** *At* the deadline and *after* it are different
   conditions, and so are *due* and *overdue*. Most defects of this kind
   live on one of these lines.
5. **Let the clock move by itself, and say so.** If nothing makes the clock
   advance, no deadline ever arrives and the promise holds for the worst
   reason. For a promise that something happens, the moving clock is an
   assumption. For a promise that something never happens you need none,
   since a clock that stands still breaks nothing. The assumption gives
   nobody extra time.

## Find the boundary, then cross it

A deadline that holds is worth little until you know how close it came.

- Ask for a witness that finishes exactly at the last permitted moment.
  Without one, your design has slack you have not explained, or your model
  never comes near the edge.
- Change one number until the property breaks. The value just before it is
  the real limit of the design.

Then check progress on both sides of that limit. A design that is too slow
usually still finishes. Seeing both results together is what keeps the next
person from accepting one for the other.

## Example of a reminder within five seconds

A team promises a reminder ten minutes after a snooze, with at most five
seconds of delay. A worker looks for due reminders every few seconds and
then takes one second to send.

Count the seconds from the snooze, so the reminder is due at second 600.
With five seconds between looks, the longest wait is four, and the send ends
at second 605. One more second between looks, and it can end at 606. It still
arrives.

Two things are taken for granted. The worker looks exactly on time and
sends in one second. And the clock never stops for good. Early sends, later
duplicates, a closed app and the way from the notifier to the phone are
left out.

Run `forma init window` in an empty directory. Replace `theory.json` in
`forma/window/` and add the other files beside it. You need Spock 0.18.0.

`theory.json`

```json
{
  "format": 4,
  "title": "Snooze delivery within five seconds of the due time",
  "context": "The app is open. A poll starts one second of work before sending to the notifier.",
  "models": [
    {
      "id": "timer",
      "file": "designs/timer.spock",
      "represents": "proposal",
      "meaning": "One due reminder and every whole-second offset to the next poll.",
      "assumes": ["exact-polls"]
    }
  ]
}
```

`vocabulary.json`

```json
{
  "subjects": [
    {
      "id": "property:on-time",
      "meaning": "The notifier receives the request by second 605.",
      "bindings": [
        { "file": "designs/timer.spock", "term": "fn by_deadline(self) -> Bool {", "experiments": ["deadline", "slower"] }
      ]
    },
    {
      "id": "property:sent-eventually",
      "meaning": "The notifier receives the request sooner or later.",
      "bindings": [
        { "file": "designs/timer.spock", "term": "fn delivered() -> Temporal {", "experiments": ["progress", "stopped", "late-progress"] }
      ]
    },
    {
      "id": "assumption:exact-polls",
      "meaning": "The worker polls exactly on time, and a send takes one second.",
      "failsWhen": "Another job delays a poll, or a slow network makes a send take longer."
    },
    {
      "id": "assumption:clock-advances",
      "meaning": "The clock never stops for good.",
      "failsWhen": "The device suspends the app and never resumes it.",
      "bindings": [
        { "file": "designs/timer.spock", "term": "fairness = [weakly_fair(Timer::tick)];", "experiments": ["progress", "late-progress"] }
      ]
    }
  ]
}
```

`designs/timer.spock`

```spock
const PERIOD: Nat;

struct Timer {
    second: Nat,
    until_poll: Nat,
    sent: Bool,
}

impl Timer {
    action start() -> Timer {
        Timer { second: 599, until_poll: 0, sent: false }
    }
    action tick(self) -> Timer {
        require !self.sent;
        if self.second == 599 {
            let phase = one_of({0, 1, 2, 3, 4, 5});
            require phase < PERIOD;
            Self { ..self, second: 600, until_poll: phase }
        } else {
            Self {
                second: self.second + 1,
                until_poll: if self.until_poll == 0 { 0 } else { self.until_poll - 1 },
                sent: self.until_poll == 0,
            }
        }
    }
    action next(self) -> Timer {
        any { self.tick(), self }
    }
    fn by_deadline(self) -> Bool {
        self.second < 605 || (self.sent && self.second == 605)
    }
    fn at_edge() -> Temporal {
        possibly(fn(s: Timer) { s.sent && s.second == 605 })
    }
    fn delivered() -> Temporal {
        eventually(fn(s: Timer) { s.sent })
    }
}

model timer {
    const PERIOD = 5;
    init = Timer::start;
    next = Timer::next;
    deadlock = false;
}
model deadline {
    ..timer;
    invariants = [Timer::by_deadline];
}
model edge {
    ..timer;
    properties = [Timer::at_edge];
}
model slower {
    ..deadline;
    const PERIOD = 6;
}
model stopped {
    ..timer;
    properties = [Timer::delivered];
}
model progress {
    ..stopped;
    fairness = [weakly_fair(Timer::tick)];
}
model late_progress {
    ..progress;
    const PERIOD = 6;
}
```

The clock starts one second before the due time and chooses, at second 600,
how long the worker still has to wait. Zero means that it looks at once.
Extend the set of waits before you try a longer period.

Five things in this file may be new to you.

- `one_of` takes one value from a set, and Spock tries every one.
- `any { self.tick(), self }` offers two next states, and one of them is the
  present one. The clock may stand still.
- `weakly_fair(Timer::tick)` is **fairness**. An action that stays possible
  has to happen in the end, so the clock cannot stand still for ever.
- `possibly` asks for one history that gets there. `eventually` asks it of
  every history.
- `..timer` takes over all lines of another target. The lines below it
  replace or add to them.

The two assumptions stand in different places for a reason. Every experiment
relies on exact polls, so the model itself assumes them in `theory.json`.
Only two rely on the moving clock, and those two name it.

### The deadline and its edge

`analysis/deadline.json`

```json
{
  "statement": "With five-second polls, the notifier receives the request by second 605.",
  "operation": "check", "model": "timer", "target": "deadline",
  "examines": ["on-time"],
  "scope": "One reminder from second 600, polls every 5 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."]
}
```

`analysis/edge.json`

```json
{
  "statement": "A request can reach the notifier at exactly second 605.",
  "operation": "check", "model": "timer", "target": "edge",
  "scope": "One reminder from second 600, polls every 5 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."],
  "control": {"kind": "witness", "for": "deadline", "name": "Timer::at_edge"}
}
```

`analysis/slower.json`

```json
{
  "statement": "Even with six-second polls, the notifier receives the request by second 605.",
  "operation": "check", "model": "timer", "target": "slower",
  "examines": ["on-time"],
  "scope": "One reminder from second 600, polls every 6 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."],
  "control": {"kind": "fault", "for": "deadline", "name": "Timer::by_deadline"}
}
```

### Progress on both sides

`analysis/progress.json`

```json
{
  "statement": "With five-second polls and a clock that advances, the notifier eventually receives the request.",
  "operation": "check", "model": "timer", "target": "progress",
  "examines": ["sent-eventually"],
  "assumes": ["clock-advances"],
  "scope": "One reminder from second 600, polls every 5 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."]
}
```

`analysis/stopped.json`

```json
{
  "statement": "Even if time can stop, the notifier eventually receives the request.",
  "operation": "check", "model": "timer", "target": "stopped",
  "examines": ["sent-eventually"],
  "scope": "One reminder from second 600, polls every 5 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."],
  "control": {"kind": "fault", "for": "progress", "name": "Timer::delivered"}
}
```

`analysis/late-progress.json`

```json
{
  "statement": "With six-second polls and a clock that advances, the notifier eventually receives the request.",
  "operation": "check", "model": "timer", "target": "late_progress",
  "examines": ["sent-eventually"],
  "assumes": ["clock-advances"],
  "scope": "One reminder from second 600, polls every 6 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."]
}
```

### The decisive second

```sh
forma trial window
forma run window --name polling-edge
forma compare window edge window slower
```

| Experiment | What happens |
| --- | --- |
| `deadline` | No missed deadline in 21 distinct states |
| `edge` | A request arrives at second 605 exactly |
| `slower` | Second 605 comes, and the request has not arrived |
| `progress` | With five-second polls, the request arrives |
| `stopped` | If time may stop, it can stay at 599 forever |
| `late-progress` | With six-second polls, the request still arrives |

The two histories in the comparison part at second 600. One worker has four
seconds to wait and the other five. At 605 both counters read zero. One
request has arrived, and the other worker has only just begun to send.

`slower` and `late-progress` use the same period. One is refuted, and the
other holds. That pair is the reason to keep them apart.

```sh
forma find window poll-period --on deadline,edge,slower,progress,stopped,late-progress \
  --conclusion "Six-second polls can miss the deadline even when the worker eventually sends." \
  --because "The last poll can start at 605. The send takes another second. With five-second polls it finishes by 605 if the clock advances." \
  --reopen "The clock resolution, poll schedule, work duration or meaning of delivery changes."
```

## Test to apply elsewhere

Ask what your model would say if the system were ten times slower. If
nothing changes, it is a model of progress, and it has no opinion about the
deadline.

When a [Check in Intent](intent.md) gains a time limit, keep the evidence
for progress and add the new bound beside it. Its owner decides whether a
request at the notifier counts as delivery.
