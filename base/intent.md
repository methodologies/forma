# Work in either direction with Intent

Intent records the commitments people make about software. Forma keeps
the executable reasoning that can change those commitments or explain
the conditions they rely on. A theory can begin before there is a
commitment. One theory can inform several Checks across the system.

## From an investigation to a proposal

A counterexample can reveal a choice. A reminder app that stops after
sending can repeat a request. Both that retry and a legitimate snooze can
look identical to the notifier. The owner must decide whether to
promise one request, one provider acceptance or one alert seen by a
person. Each commitment needs evidence at a different boundary.

Keep the competing histories in the theory. A finding should say what
was learned about the boundary. A proposal should say what someone
would have to decide about the product. For example, after the
[starter investigation](README.md#try-it), try this draft.

```sh
forma propose delivery retention --layer behavior \
  --text "Retrying an accepted request within the supported window preserves its original effect."
```

Choose the layer the owner would change. The accepted `--layer`
values are `behavior`, `assurance`, `blueprint`, `description` and
`discipline`. Use `forma help propose` to see the installed list.

The draft carries the finding, experiment scopes, properties, assumptions
and reopening condition. It leaves the length of the supported window
open. A person can specify that window, reject the proposal or change
the design. `propose` edits no Intent record.

## From a Check to evidence

Read the Check, the surrounding record, the method and the tied tests.
Distinguish “the operation completes” from “the operation never applies
another debit”. A single Check can need both safety and liveness
evidence. A Behavior can impose a safety constraint. An Assurance can
require eventual recovery. Choose properties from the actual wording.

If a Check gains a deadline, keep the progress evidence and model the
new bound separately. A fair scheduler can still send too late.
Run `forma guide deadline` for a [worked example](deadline.md).

```sh
forma checks
forma handoff CHECK --json
forma link delivery CHECK --on once,retry,forget \
  --because "A lost reply exercises a second attempt with one request key." \
  --limits "One request and at most two attempts. No expiry or concurrent writers."
forma checks --linked
```

Substitute a full Check ID from the collection. Keep the link narrow.
A retry witness, a property and a deliberate fault can bear on the same
part of a Check. If the Check also promises timely completion, name the
missing timing evidence. A current link can point to an unanswered
experiment or a counterexample.

## Changes to a commitment

A stronger Check can keep the same ID. Compare its old and current
meaning. Follow any change in the owning record, surrounding section,
relied-on records, applied method and test ties. If the model still
addresses the right part, `--renew` keeps the reason. Use `--because`
to change it. Both replace the list of experiments and the limits.
Give the full set in `--on` and the new scope in `--limits`.
If the model no longer fits, revise the experiment or retire the link.
Keep the saved collection with the Check ID. Use
`--intent-root DIR` on reads and edits if another collection has
appeared or the ID is shared. The project root is `--intent-root .`.

Intent owns the application of a Check. A Forma result can contribute
to that judgement. It cannot mark a Check as passed or turn sampled
agreement into a release decision. See the [link rules](../spec/checks.md#intent).
