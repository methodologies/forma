# Prove a property

Use this guide when a search cannot see the whole model. Something in it has
no limit, or it has more states than a search may visit. A **proof** does not
walk through histories. It looks at the first state and at one step at a
time, so it covers any number of steps.

Begin with a [search of a small version](start-a-theory.md#test-it). It
answers sooner, and it shows a history when something is wrong. A proof also
needs [Z3](set-up.md#install-the-model-checker).

[Write](#write-the-experiment) · [Read](#read-the-answer) ·
[Rule out a state](#rule-out-a-state-that-never-occurs) ·
[What stays open](#keep-in-view-what-the-proof-leaves-out)

## Write the experiment

1. In the target, list a property of a state under `invariants` and a
   property of a step under `step_properties`. A proof takes none about what
   can happen, or about what happens in the end.
2. Add `deadlock = false` to the target. Whether the model can stop is
   something else a proof does not take, and the answer stays open while the
   target asks for it.
3. Leave the limit out of the steps, or declare it as a constant without a
   value.
4. Add an experiment in `analysis/` with the operation `prove`. Say in
   `scope` what has no limit now.
5. Try it. Nothing is saved.

   ```sh
   forma trial THEORY EXPERIMENT
   ```

## Read the answer

A proof is made of **obligations**. The first state has to have the
property, and each step has to keep it.

| You see | It means |
| --- | --- |
| `proved` | Every obligation holds. The property is true of every state the model can reach. |
| `inconclusive`, with **Failed** | One obligation does not hold. Below it stand the state before the step and the one after it. |
| **Failed**, with **At the start** | The first state lacks the property. |
| **Failed**, with **In this state** | The properties under `inductive` allow this state, and another property of the target forbids it. List that one there too. |
| `inconclusive`, with an unknown obligation | Z3 found no answer in ten seconds. Make the property or the step simpler. |
| `inconclusive`, with unchecked requirements | The target asks for something that a proof does not take. |

Under the state before the step, Forma says whether a history leads there.

| It says | Do this |
| --- | --- |
| A history of N steps leads to this state | The failure is real. Repair the design, or correct the property. |
| No history of up to N steps leads to this state | The step starts from a state that may never occur. Rule it out. |

## Rule out a state that never occurs

1. Read the state before the step, and find the values that cannot stand
   together.
2. Write down why they cannot, as a property of its own.
3. List both properties under `inductive` in the target. The proof then
   starts every step from states that have both, and it has to show that the
   step keeps both.
4. Try it again. The next failure can name another such state.

If you cannot say why the state never occurs, the design may allow it.

## Keep in view what the proof leaves out

A proof covers the steps as they are written. Whatever stands inside one step
is assumed to happen as a whole, and no proof notices a stop in the middle.

A proof can also establish a property that says too little. Give it what
every favourable result needs. Name what the design takes for granted in
`assumes`. Take each protection away in a target of its own, and let a search
find [the mistake](start-a-theory.md#test-it).

## Example of a request without a limit

A browser repeats a payment until it gets an answer, and nobody can say how
often that is. The provider writes a receipt together with the charge. Work
in an empty folder.

```sh
forma init charge "A request that arrives any number of times"
```

Save this as `forma/charge/theory.json`.

```json
{
  "format": 4,
  "title": "A request that arrives any number of times",
  "context": "The browser repeats a payment until it gets an answer. Nobody can say how often that is.",
  "models": [
    {
      "id": "provider",
      "file": "designs/provider.spock",
      "represents": "proposal",
      "meaning": "One payment. The provider writes a receipt in the same step as the charge."
    }
  ]
}
```

Save this as `forma/charge/designs/provider.spock`.

```spock
struct Provider { arrived: Nat, charged: Nat, receipt: Bool, }

impl Provider {
    action start() -> Provider {
        Provider { arrived: 0, charged: 0, receipt: false }
    }
    action receive(self) -> Provider {
        Self {
            arrived: self.arrived + 1,
            charged: if self.receipt { self.charged } else { self.charged + 1 },
            receipt: true,
        }
    }
    fn at_most_once(self) -> Bool { self.charged <= 1 }
    fn charge_has_receipt(self) -> Bool { self.receipt || self.charged == 0 }
}

model first {
    init = Provider::start;
    next = Provider::receive;
    invariants = [Provider::at_most_once];
    deadlock = false;
}
model always {
    ..first;
    inductive = [Provider::at_most_once, Provider::charge_has_receipt];
}
```

Save this as `forma/charge/analysis/always.json`.

```json
{
  "statement": "However often the payment arrives, it is charged at most once.",
  "operation": "prove",
  "model": "provider",
  "target": "always",
  "scope": "One payment and any number of requests.",
  "limits": ["The charge and the receipt are one step."]
}
```

`arrived` grows with every request, so a search of this model would never
end. The target `first` asks a proof for the property alone.

```sh
forma trial charge always --target first
```

```text
always  inconclusive · expected proved
…
  Failed · Provider::receive preserves Provider::at_most_once
    Before the step  {"arrived":0,"charged":1,"receipt":false}
      No history of up to 6 steps leads to this state. The system may never reach it.
    After the step  {"arrived":1,"charged":2,"receipt":true}
```

The solver picks the numbers, so yours can differ. Before the step, somebody
has been charged and there is no receipt. The provider never gets there,
because it does both at once. `charge_has_receipt` says so, and the target
`always` lists it.

```sh
forma trial charge always
```

```text
always  proved
…
Spock prove checked model always. 8 of 8 obligations proved, 0 failed, 0 unknown.
```

The answer holds for any number of requests. It rests on the one step that
charges and writes the receipt. A provider that does one after the other
needs another model, and there the property can fail.
