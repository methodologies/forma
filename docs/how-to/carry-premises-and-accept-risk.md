# Carry premises and accept risk

A premise states a condition the design relies on. Carry it when you have
grounds to believe it and can say what would show it false. If you choose
to live with a claim that lacks support, [accept its risk](#accept-a-claims-risk)
separately. Neither decision turns an incomplete search into evidence.

For each claim and covering model, review the
[conditions for standing](../../spec/account.md#standing).

- Read the claim’s `Rests on` list. It can name a premise page, a store
  premise or a choice. A local store reference is `store:<row>` and a
  cross-part reference is `store:<part>/<row>`. Use the qualified name
  in a carry command.
- If the claim has a property on this model, review its bounds. A lifecycle
  model covers behaviour at phase level.
- On TLC and Alloy, check every excluded misbehaviour on every part the
  model covers. Each exclusion is a premise called a *strike*.

Use `forma missing` to find `carry:<premise>` items. A choice uses `pick:`
instead. A ruling can revoke the carry while preserving the choice of
journeys and cells. A new pick then restores the carry.

## Carry a premise

Inspect the statement, its sources and the consequences of relying on it.
Use the exact ID in your project. The commands here use an orders design.
Run `forma account` to see which claims depend on the premise.

```bash
forma show carry orders/premises/atomic-payment
```

If you can support the statement, replace `TOKEN` with the token from
the showing. Give a falsifier specific enough for another person to
recognise.

```bash
forma decide carry orders/premises/atomic-payment --choice carry --shown TOKEN \
  --words "The store records a payment without marking its order as paid." --by "Your Name"
```

Use the same procedure for premises Forma derives from the record.

| ID | What you take responsibility for |
| --- | --- |
| `store:<part>/<row>` | The isolation guarantees of the store |
| `bound:<model>/<part or span>/<claim>` | Extending the claim beyond the checked bounds or beyond phase level |

Use `bound:<model>` to review all outstanding bounds on one model together.
Use one command only when the choice, basis and falsifier apply to
every member. The group has one showing and token. Forma records a
decision for each distinct premise, or none if any member fails.
An empty group is refused.

A carry can cite an existing claim with `--basis`. To record the carry,
the claim must share no part with the premise. Count the row’s part
for a store or strike, the claim’s parts for bounds and both parts for
a span.

The carry counts only while the claim is independently established.
Two claims on one model can depend on the same strike even though
their own parts are disjoint.
Look for support on another model before relying on either claim.

To withdraw a carry, obtain a fresh showing for that specific premise
and use `--choice withdraw`. For bounds, use the full ID of the bound
on the claim.

## Strike a misbehaviour

The [menu](../../spec/forms.md#menu) applies to each external actor,
service, queue and clock. Leave the listed behaviours possible unless
you can justify an exclusion. An initial strike is voluntary.

Suppose a payments service cannot stop partway through a request without
finishing or replying. Check the guarantee against the precise point of
failure. A timeout at the caller would leave the service’s own behaviour
unknown. If the guarantee holds, review and carry the exclusion.

```bash
forma show carry strike:orders/payments/go-silent
forma decide carry strike:orders/payments/go-silent --choice carry \
  --shown TOKEN --by "Your Name"
```

Forma supplies a falsifier. Review it and use `--words` to make it more
specific if needed. The model can retain its row, but the misbehaviour
and enabled questions for it disappear. The strike affects all claims on
each TLC or Alloy model covering that part.

**If the basis loses standing**, the strike still excludes the behaviour.
Claims that depend on the exclusion fail the `carried` condition. Look for
a lapsed `carry:` item in `forma missing`. Independent support for the
basis can restore the carry without a new decision. To include the
behaviour again, withdraw the strike.

After withdrawal a TLC model accepted with that strike needs another
Model answer. Check an Alloy model for missing rows. In either case,
inspect `forma missing` before running again. Evidence with matching
inputs can become current again. Changed inputs can cost another run.
Claim questions wait for conformance.

## Carry a span

Two parts can share an event or a boundary row. If no claim or journey
examines their interaction on a model that covers both, look for
`span:<part>+<part>` in `forma missing`. Check the item’s reason. The
design may need a joint entry, a covering model or evidence for an
existing entry. You can also carry the premise that the parts work
together without a joint examination. An existing carry removes that
item while it remains in force. See [shared surfaces](../../spec/forms.md#surface).

1. Review the showing.

   ```bash
   forma show carry span:orders+payments
   ```

2. Give the observation that would disprove the premise.

   ```bash
   forma decide carry span:orders+payments --choice carry --shown TOKEN \
     --words "An order shown paid whose payment the payments service has no record of." --by "Your Name"
   ```

## Accept a claim's risk

Use acceptance when you have reviewed an unestablished claim and decided
to take responsibility for its remaining risk.

1. Review the showing.

   ```bash
   forma show accept orders/claims/one-charge
   ```

2. Explain the consequences and why you accept the risk.

   ```bash
   forma decide accept orders/claims/one-charge --choice accept --shown TOKEN \
     --words "A double charge is refunded by hand within a day. Examining it is not worth the cost." \
     --by "Your Name"
   ```

While it is not established, the claim then reads `accepted`, and enters the box
marked as accepted and not examined, once the premises its page names are all
carried. A claim established on some model reads `established` whatever you
accepted. Withdraw an acceptance with `--choice withdraw`.
