# Worked theories

Begin in one of the folders below. Each example includes the native
sources, selected runs and findings. Start with `forma system` to
see who takes part, then follow one exchange. Run `forma view --tree`
for the project’s own groupings or open
`forma-explorer serve` inside an example. Its `forma/view.json` keeps
the other examples out of the reading. In Todos the device and server
share one view. In Reminders the scheduler and the proposed protocol
have distinct topics.

| Project | The decision at stake |
| --- | --- |
| [Reminders](reminders/README.md) | Distinguishing a retry from a snooze at the notifier |
| [Todos](todos/README.md) | Keeping a task hidden on a device after deletion |
| [Lease](lease/README.md) | Rejecting late writes across a lease handover |
| [Paperclip ERP](paperclip-erp/README.md) | Retaining a receipt after Finance issues an invoice |

In [Reminders](reminders/README.md), `forma system notifier` leads
to what the notifier received. `forma read attempts --finding same-requests`
explains the consequence for suppressing duplicate notifications.
`forma runs attempts` names the evidence the author kept and shows
where it matters. Try the `trial` commands in a project to repeat an
experiment without adding to that record.

See the [getting started guide](../docs/how-to/set-up.md) for Spock
and Z3. The Reminders drivers also execute code. Inspect the
[app adapter](reminders/forma/attempts/conformance/session.mjs) and
the [prototype observer](reminders/forma/occurrences/conformance/observe.mjs)
before using them.
