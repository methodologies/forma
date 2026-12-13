# One claim across two models

**Deleted tasks never reappear.** In a todo app that works offline, the
server can honour that promise while the person who deleted a task sees
it come back.

The [Todos project](../../examples/todos/README.md) records a proof about
the server and a counterexample on the device. Both results are correct.
The difference lies in when deletion takes effect and where someone
observes the result.

## Follow the claim

An **examination** follows a design concern over time. The author can
revise it, try several models and run each one many times. A **model**
represents selected parts of the system precisely enough for a formal
tool to examine them.

In Todos, one examination follows writes to the server. The other follows
the contents of a device’s list as it goes offline and reconnects. A
**subject** lets you follow the same idea through both examinations.
A **claim** is a subject that states what should hold.

Open **Subjects** in Explorer and choose **Claims**, then
`claim:never-reappears`. Both definitions depend on `state:deleted`.
Follow that dependency to see where the two interpretations begin to
differ.

| | Server deletion | Offline deletion |
| --- | --- | --- |
| Deletion takes effect | The server commits the deletion. | The user deletes the task on the device. |
| Reappearance means | The same task ID becomes live on the server again. | The task becomes visible on that device again. |
| The model requires | While `committed` is true, `server_live` stays false. | While `local_deleted` is true, `visible` stays false. |

The full subject ID identifies the same subject across the project.
Its **meaning** belongs to one revision of an examination. A **binding**
points to the term in the model that represents that meaning and can
connect it to the questions put to the tool. Read the surrounding
definition to judge how faithfully it expresses the claim.

## Read the proof beside the counterexample

The server model starts with one live task. Committing a deletion removes
the task and sets a permanent marker in one action. Every later write
checks that marker. The model permits neither undo nor reuse of the ID.

In `server-deletion`, the `server-safety` question asks Spock to prove
the server property. A **run** is one execution of that operation. Spock
and Z3 discharged all six proof obligations, including preservation of
the marker. A separate run, `later-write`, shows that a write can reach
the server after deletion and leave the task absent.

The server model has no screen or pending replies. The device model
includes both. In `offline-deletion`, open `replace-list` and step
through the counterexample.

| Event | Live on server | Visible on device |
| --- | --- | --- |
| The task exists on both sides. | Yes | Yes |
| The device requests the list. The reply contains the task but is delayed. | Yes | Yes |
| The user deletes the task offline. | Yes | No |
| The device reconnects and the server commits the deletion. | No | No |
| The old reply replaces the list on the device. | No | **Yes** |

The last step changes what the person sees without issuing a write.
Even perfect enforcement of the server rule leaves that step possible.

## Connect the two conclusions

To protect the user’s expectation, the device must account for deletions
from the moment it hides the task. It must also handle replies that were
already in flight when the server committed the deletion.

Both device models keep the local deletion marker after commit. Only
the second checks it before displaying a task from an incoming list.
In `filter-list`, Spock searched all
12 reachable states without finding a violation. The `late-delivery`
witness shows that the old reply can still arrive. Compare that witness
with `replace-list` using [the two recorded histories](../../examples/todos/README.md).
The same four actions occur in the same order.
Only the unfiltered list shows the task again.

These runs cover one device, one task, at most one request and one
offline deletion. They leave repeated requests, other devices and the
safe expiry of deletion markers open. An implementation review still
needs to establish that every way of updating the list respects the rule.

## Decide what carries across models

Forma groups definitions by ID and flags differences in wording. Authors
can cite the same design page from both definitions. If the page changes,
Forma calls for review. Each examination keeps its own interpretation,
and the authors judge whether those interpretations agree.

Before using one result to support another claim, identify the event
that starts each guarantee, the effect it protects and the assumptions
it needs. Explain how the design connects those facts. Here the server
proof covers later writes. Extending the argument to the screen requires
separate evidence about old replies.

The [evidence and standing guide](evidence-and-standing.md) explains how
Forma assesses a design argument. A shared subject gives you a way to
find the evidence. It carries no verdict of its own.
