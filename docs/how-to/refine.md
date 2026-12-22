# Check a refinement

Use this guide when a detailed design has to stay within a simpler
specification. You write a **mapping**, a function that turns each state of the
design into a state of the specification. Spock checks that every step of the
design, seen through it, is a step the specification allows or changes nothing
there.

You need two models of the same thing at two levels of detail. If you have
one, [write the simpler one first](start-a-theory.md#model-the-steps). It
is usually short.

## Check the specification by itself

1. Put the simpler model in `specifications/`. Track only what somebody
   outside the component could observe. Beside its `model` block, which you
   check here, it needs a `spec` block for the comparison. Both name the
   first state and the steps.

   ```text
   spec delivery {
       init = Visible::start;
       next = Visible::next;
   }
   ```

2. Give it its properties and check them.
3. Add a witness that reaches the good ending. A specification
   that nobody can ever fulfil is easy to stay within.

## Say what the design looks like from outside

1. At the top of the detailed model, load the simpler one by the name of its
   file. If it has constants, fix them between the braces.

   ```text
   use promise {}
   ```

2. Write a function that turns a state of the detailed model into a state of
   the simpler one. Keep everything a reader needs to judge the
   design from outside.
3. Add the comparison to a target of the detailed model.

   ```text
   refines = [promise::delivery via Service::visible];
   ```

4. List the simpler model under `models` in `theory.json`, and name its ID
   in the `imports` of the detailed one.

## Run the comparison

1. Add an experiment to `refinements/` with the operation `refine`. Its
   `refinement` names the imported model in `against`, the `spec` block in
   `spec` and the function in `via`. Say in `preserves` what stays visible
   and in `hides` what does not.
2. Try it.

   ```sh
   forma trial THEORY EXPERIMENT
   ```

3. Break it. Take a protection out of the design, and give the faulty target
   a `refine` of its own with the same specification and mapping. Set its
   `expect` to `counterexample`. A mapping that hides too much lets every
   mistake through.

| Outcome | It means |
| --- | --- |
| `no-counterexample` | Within the scope, the design does nothing the specification forbids. |
| `counterexample` | The design starts, moves or waits in a way the specification does not allow. Read which one. The mapping can be wrong too. |
| `inconclusive` | A different property failed first, so the mapping was not judged. Compare a target that selects no other property. |

A step that changes nothing visible is fine. Retries, waits and restarts
often look like nothing from outside.

## Ask separately whether it finishes

A design can stay within a specification by never doing anything. The
comparison notices that only when the specification states a fairness, which
is a turn that an action must get.

Otherwise add a property that the design finishes in the end, and state which
action you expect to get its turn. That expectation is an assumption about
the real scheduler. [The Base](../../base/refinement.md#progress-by-itself)
explains how strong it has to be.

## Join two comparisons

When the design stays within a model in the middle, and that model stays
within the specification at the top, the two results do not add up by
themselves.

1. Run `forma gaps THEORY`. A `boundary` entry marks the place when both
   comparisons use one file. When the specification that ends the first and
   the model that starts the second lie in two files, nothing marks it.
2. Compare that specification with that model. Their initial states, their
   actions and their constants all have to agree.
3. If the top specification matters, compare the most detailed model with it
   directly as well. That check survives a mistake in the middle.

A refinement relates two models. To say something about the program,
[observe it](observe.md).

## Example of a receipt in Reminders

A provider keeps a receipt so that a retry adds no second acceptance. A
snooze still has to get through. Work in `examples/reminders`. These
commands read saved results.

```sh
forma --project . read occurrences accounting
forma --project . read occurrences second --step 6
```

`accounting` checks the specification alone. Each time the reminder is due is one
**occurrence**. The provider accepts at most once for each, and finishing
requires as many acceptances as occurrences. `second` finds a history in
which a snooze really finishes.

```sh
forma --project . read occurrences stable
forma --project . read occurrences expired --step 4
forma --project . read occurrences reused --step 6
```

| Experiment | What changed | What happens |
| --- | --- | --- |
| `stable` | Nothing | The design stays within the specification in every state searched. |
| `expired` | An interruption erases the receipt | At step 4 the provider has accepted the first occurrence twice. |
| `reused` | A snooze keeps the old key | At step 6 the second occurrence counts as finished with one acceptance. |

Both faults break the comparison, for opposite reasons. One accepts too
often and the other too rarely.

```sh
forma --project . read occurrences interrupted
forma --project . read occurrences progress
```

`interrupted` shows the design sending and stopping forever. It takes only
allowed steps and never finishes. `progress` finishes, because it assumes that
marking the queue, which keeps becoming possible, gets its turn in the end.

```sh
forma --project . read occurrences worker
forma --project . read occurrences end-to-end
```

`worker` compares a more detailed model with the provider, and
`end-to-end` compares it with the top specification directly. The two adjacent
comparisons use different targets of `designs/receipt.spock`, so the gap
between them stays listed. The direct one does not depend on it.
