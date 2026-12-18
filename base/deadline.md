# Eventual delivery can miss a deadline

A team promises to send a reminder ten minutes after a snooze. The
Check allows up to five seconds of delay. A worker polls periodically,
then takes one second to send to the notifier.

With five seconds between polls, the longest wait in whole seconds
is four. The worker can finish at second 605. Add one second between
polls. A request can still arrive eventually, yet miss the window.
The deadline and progress need separate experiments.

## Set the boundary

Start the clock one second before the reminder is due. At second
600, choose how many seconds remain until the next poll. Zero means
the poll catches the reminder immediately. A poll starts one second
of work. The request reaches the notifier at the end of that second.
Stop measuring at the first send.

The equality at second 600 matters. A queue that accepts work only
*after* the due time can skip a poll exactly at 600. Even with
five-second polls, the next poll then starts at 605 and the request
arrives at 606. Check the queue's comparison before relying on the
bound.

We assume the app stays open, one worker is available and the
scheduler polls exactly on time. A second is one `tick`. Other steps
leave the model unchanged and consume no time. A real queue can delay
a job, so the team needs separate evidence for this clock and the cost
of a send. Early sends, later duplicates and the trip from notifier to
phone are outside this model.

## Make the clock visible

Run `forma init window` in an empty directory. Under `forma/window/`,
replace the header and add the following files. Use Spock 0.18.0.

`theory.json`

```json
{
  "format": 3,
  "title": "Snooze delivery within five seconds of the due time",
  "context": "The app is open. A poll starts one second of work before sending to the notifier.",
  "models": [
    {
      "id": "timer",
      "file": "designs/timer.spock",
      "meaning": "One due reminder and every whole-second offset to the next poll."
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

The phase choices cover periods of five and six seconds. Extend
the set before trying a longer period. Choosing the phase on the
first tick gives the witness one starting state. With a separate
initial state per phase, the same branching property would require
a path to second 605 from each phase.

## Find the boundary and cross it

`by_deadline` is an invariant. At second 605 an unsent request already
refutes it. Check the boundary itself and change just the poll period
to see whether this experiment can fail.

`analysis/deadline.json`

```json
{
  "statement": "With five-second polls, the notifier receives the request by second 605.",
  "operation": "check", "model": "timer", "target": "deadline",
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
  "scope": "One reminder from second 600, polls every 6 seconds, one second of work.",
  "limits": ["No app closure, duplicate request or phone delivery."],
  "control": {"kind": "fault", "for": "deadline", "name": "Timer::by_deadline"}
}
```

## Establish progress separately

If the clock can stay still forever, the deadline can remain ahead
of us forever too. Weak fairness here means a continuously enabled
tick must eventually occur. The assumption concerns the clock. It
gives the worker no extra time.

`analysis/progress.json`

```json
{
  "statement": "With five-second polls and a clock that advances, the notifier eventually receives the request.",
  "operation": "check", "model": "timer", "target": "progress",
  "scope": "One reminder from second 600, polls every 5 seconds, one second of work.",
  "assumptions": ["Weak fairness for the clock tick."],
  "limits": ["No app closure, duplicate request or phone delivery."]
}
```

`analysis/stopped.json`

```json
{
  "statement": "Even if time can stop, the notifier eventually receives the request.",
  "operation": "check", "model": "timer", "target": "stopped",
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
  "scope": "One reminder from second 600, polls every 6 seconds, one second of work.",
  "assumptions": ["Weak fairness for the clock tick."],
  "limits": ["No app closure, duplicate request or phone delivery."]
}
```

## Read the decisive second

```sh
forma trial window
forma run window --name polling-edge
forma compare window edge window slower
```

The paths first differ at second 600. The wait until the poll is
four seconds in `edge` and five in `slower`. At 605 both counters
read zero. In `edge` the request has arrived. In `slower` the worker has only
just begun its second of work. The clock can keep advancing and
the send can finish at 606. Even the fair clock permits this miss.
In the Explorer, open **Compare**. Select those experiments, link
the steps and move to the end. Compare the two `sent` values.

| Experiment | Reading |
| --- | --- |
| `deadline` | No missed deadline in 21 distinct states. |
| `edge` | A witness reaches second 605 with the request sent. |
| `slower` | A counterexample reaches second 605 without a send. |
| `progress` | The fair clock leads to a send with five-second polls. |
| `stopped` | Time can stay at 599 forever without fairness. |
| `late-progress` | Eventual delivery still holds with six-second polls. |

Keep the distinction with the decision.

```sh
forma find window poll-period --on deadline,edge,slower,progress,stopped,late-progress \
  --conclusion "Six-second polls can miss the deadline even when the worker eventually sends." \
  --because "The last poll can start at 605. The send takes another second. With five-second polls it finishes by 605 if the clock advances." \
  --reopen "The clock resolution, poll schedule, work duration or meaning of delivery changes."
```

If an [Intent Check](intent.md#from-a-check-to-evidence) gains a time
limit, inspect its original wording and the clock at the observation
point. Keep any existing progress evidence. Name the missing bound
when renewing a narrower connection. An owner still has to decide
whether a request at the notifier counts as delivery.
