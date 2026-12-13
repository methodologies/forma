# Start a project

A provider charges a customer, but the reply never reaches the client.
The client retries with the same order key. You want to know whether
the customer can pay twice. Save that concern as an **examination**,
then use the TLC model checker to find when a retry can add a charge.

[Set up Forma](set-up.md). You need the [TLC toolchain](set-up.md#the-toolchain)
only for `forma examine`. Start in an empty working directory and stop
if a command fails.

## Start with the concern

```bash
mkdir orders && cd orders
forma init lost-reply "Can a retry after a lost reply charge the same order twice?"
forma read lost-reply
forma unpack lost-reply ../orders-retry
```

`orders` is the project. Stay there for the rest of the guide. `init`
creates one examination. Revision 1 holds your question in prose.
Expect `No native questions yet.`

`unpack` copies the inputs to a new folder **outside** the project.
If the destination exists, choose a fresh path throughout. Work on the
copy and keep the same examination name.

## Model the retry

In this design the provider remembers the key for 15 minutes after the
charge. A retry can reach the provider up to and including minute 15.
The model counts charges for one order. Its invariant `AtMostOne` says
that the count must never exceed one.

```bash
cat > ../orders-retry/Payment.tla <<'EOF'
---- MODULE Payment ----
EXTENDS Naturals
CONSTANT KeepMinutes
VARIABLES phase, charges, minute

Init == phase = "ready" /\ charges = 0 /\ minute = 0
Pay == /\ phase = "ready" /\ phase' = "waiting"
       /\ charges' = charges + 1 /\ UNCHANGED minute
LoseReply == /\ phase = "waiting" /\ phase' = "retry"
             /\ UNCHANGED <<charges, minute>>
Retry == /\ phase = "retry" /\ phase' = "done"
         /\ minute' \in 0..15
         /\ charges' = IF minute' < KeepMinutes THEN charges ELSE charges + 1
Next == Pay \/ LoseReply \/ Retry
Spec == Init /\ [][Next]_<<phase, charges, minute>>
AtMostOne == charges <= 1
====
EOF
cat > ../orders-retry/Payment.cfg <<'EOF'
SPECIFICATION Spec
CONSTANT KeepMinutes = 15
CHECK_DEADLOCK FALSE
INVARIANT AtMostOne
EOF
```

`Pay` records the charge. `LoseReply` leaves it in place. In `Retry`,
`minute'` is the arrival time of the second request, in whole minutes
since the first charge. TLC can try every value from 0 to 15. The provider
recognises the key only while `minute' < KeepMinutes`. There is no
further action after the retry, so this run omits deadlock checking.

## Bind the property to its source

Replace the unpacked manifest. Give the claim and its premise stable
**subject IDs**. Describe each in the language of the design. A
**binding** locates its definition in the source and names the question
that uses it. The question's `target` must match the invariant in the
configuration.

```bash
cat > ../orders-retry/examination.json <<'EOF'
{
  "name": "lost-reply",
  "question": "Can a retry after a lost reply charge the same order twice?",
  "subjects": [{
    "id": "claim:no-duplicate",
    "meaning": "The provider charges the customer at most once for this order.",
    "dependsOn": ["premise:key-expiry"],
    "bindings": [
      {"file": "Payment.tla", "term": "AtMostOne ==", "questions": ["retry"]}
    ]
  }, {
    "id": "premise:key-expiry",
    "meaning": "The provider recognises the order key only before it expires.",
    "bindings": [
      {"file": "Payment.tla", "term": "minute' < KeepMinutes", "questions": ["retry"]}
    ]
  }],
  "questions": [{
    "id": "retry",
    "ask": "Can the charge count exceed one?",
    "engine": "tlc",
    "operation": "check",
    "file": "Payment.tla",
    "config": "Payment.cfg",
    "target": "AtMostOne",
    "scope": "One order. At most one retry arrives 0 to 15 whole minutes later.",
    "assumptions": [
      "Both requests use the same key.",
      "The provider treats an expired key as new."
    ],
    "limits": ["Concurrent requests.", "Missing charges."]
  }]
}
EOF
```

Check that the folder contains only these three files. Forma keeps
every file you supply in the history, JSON readings and exports.
`--replace 1` says you are revising the copy you took from revision 1.

```bash
forma save ../orders-retry --replace 1
forma subject claim:no-duplicate
forma subject premise:key-expiry
```

Look for `lost-reply/retry` and `Payment.tla:16` on the claim, and
`Payment.tla:13` on the premise. Forma matches literal text. Check that
the lines represent the meanings you gave them. If Forma reports a
newer revision on save, read it and reconcile the changes first.

## Run it and read the evidence

Run only models you trust. Forma sends TLC the saved revision. Editing
the folder beside the project has no effect until you save again.

```bash
forma examine lost-reply retry
forma read lost-reply --revision 2
```

Expect `counterexample`. Follow `charges` from 0 to 1 at `Pay`. It stays
at 1 through `LoseReply`. At minute 15 the key has expired, so `Retry`
raises the count to 2. Recording a counterexample succeeds. If Forma
refuses the request, it adds no answer. Check the diagnostic and the
saved inputs before trying again.

## Change the retention period

Try keeping the key for 20 minutes. Leave the latest arrival and the
property unchanged.

```bash
cat > ../orders-retry/Payment.cfg <<'EOF'
SPECIFICATION Spec
CONSTANT KeepMinutes = 20
CHECK_DEADLOCK FALSE
INVARIANT AtMostOne
EOF
forma save ../orders-retry --replace 2
forma read lost-reply
```

Revision 3 says `No run yet.` The configuration changed, so the old
trace cannot answer this question. Run it and compare the revisions.

```bash
forma examine lost-reply retry
forma read lost-reply --revision 2
forma read lost-reply --json
```

TLC checks 19 distinct states, three before `Retry` and one for each
of the 16 arrival times. Forma reports `no-counterexample`. In the
JSON, look for `current: true` and `fromRevision: 3` on `retry`. The
trace for the 15-minute policy remains in revision 2 under `history`.

## Hand on the result

A retry sent at minute 15 can arrive at minute 21. Add that gap in
coverage to `limits` without changing the model.

```bash
sed 's/"Missing charges\."/"Missing charges.", "Arrivals after minute 15."/' \
  ../orders-retry/examination.json > ../limits.json &&
mv ../limits.json ../orders-retry/examination.json
forma save ../orders-retry --replace 3
forma handoff lost-reply
forma read lost-reply --revision 3
```

Revision 4 shows `from revision 3`. The prose changed and the executable
inputs stayed the same. Compare the original wording with the new limit
before using that answer.

The 20-minute policy covers every arrival in this model. Check how long
the real provider remembers a key and how late a retry can arrive.
`charges <= 1` also allows zero. Test for a missing charge separately.

Track `.forma/examinations/lost-reply.json` with the project. To connect
the result to a software expectation, [review an Intent Check](review-a-check.md).
Only a [design argument](build-a-design-argument.md) can give a design
claim standing.
