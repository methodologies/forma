# A change reopens the decisions that depend on it

**Decision.** The scheduler will send the due time as well as the
attempt time. The distinction between a retry and a snooze could
become visible.

**Read.** Before editing, follow `src/scheduler/scheduler.js` to
the findings and to any claim or Check that depends on them.

```sh
forma --project . impact src/scheduler/scheduler.js
forma --project . read attempts --finding same-requests
forma --project . read occurrences --finding key-lifetime
forma --project . review
```

`impact` describes dependencies even on a clean checkout. `review`
reports outstanding work. Look for other senders in code. An empty
list establishes nothing about undeclared paths.

**Write with authority.** If only the app change is assigned, change
the app and its tests and report the affected records. When maintaining
Forma too, inspect the recorder and compare fresh requests with each
other and with the saved files. A changed payload can still leave the
pair indistinguishable. Revisit the observer, model, watch list and
`observes` fields before replacing a recording. Rerun changed executions.
Use `confirm` for reviewed interpretations when the native inputs
still match. Review source findings before their dependants. If a
conclusion changed, use `find --replace` with the new evidence.
Revisit each Check link separately. Keep sealed files in `runs/`,
`findings/`, `links/` and `reviews/` under Forma’s control.

**Stop.** State whether this pair is distinguishable and what remains
unknown. Two different due times in one example establish no general
uniqueness rule. Report `review --strict` and `gaps` separately. An
empty review queue can coexist with an untested claim.

See `forma guide change` and `forma guide observe`.
