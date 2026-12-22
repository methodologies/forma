# Start a theory

Use this guide when a decision about your software depends on an order of
events, an interruption or something another team controls. You end with a
folder of files that names the concern, tests it and keeps the conclusion.

[Set up Forma and Spock](set-up.md) first. If you have never written a
model, [write the small one](../tutorials/first-model.md) before this one.

`forma guide operating` describes the same path with its reasons and without
the files. It prints in any terminal, which suits an agent.

## Look at what is there

1. Go to the folder that owns the code. With no code yet, an empty folder
   will do.

   ```sh
   forma areas
   forma system
   ```

   The first command names the project you are in and the theories it has.
   The second lists the components somebody has described. Both can be
   empty.

2. If your component is listed, read what it says about itself.

   ```sh
   forma component ID
   ```

You do not have to prepare the project. Run `forma root` first only if your
code sits inside a larger project and should stay apart from it.

## Create it

1. Create the theory with a title that names the concern.

   ```sh
   forma init retries "Duplicate charges after a lost reply"
   ```

   The output lists what it created. The folder is `forma/retries`, or
   `forma/theories/retries` once the project has a `components/` folder.

2. Open `theory.json` and add a `context`. Say what can go wrong, who could
   observe it and what depends on the answer.

3. If `forma system` listed the parts your theory is about, name them in
   `about`. The theory then appears wherever somebody looks at them.

A stated concern is useful before anyone has tested it. If the project is
under version control, commit it now.

## Say what must be true

Write down the property, and everything the design relies on together with
the event that would end it. Each sentence has one home.

| The sentence | Its home |
| --- | --- |
| Matters after this theory is gone, or to another component | The [component](describe-a-component.md), in `properties/` or `assumptions/` |
| Serves this theory alone | The theory, in `vocabulary.json` |

A sentence of the component can be narrower in your model. Give it a term of
its own in `vocabulary.json` and point `refersTo` at the entry, which has to
exist by then. An assumption then needs no `failsWhen`, because the entry has
one.

**Example.** A property of the component, narrowed to one payment, and an
assumption that only this theory makes.

```json
{
  "subjects": [
    {
      "id": "property:one-charge",
      "meaning": "One payment is charged at most once, however often it arrives.",
      "refersTo": "payments/no-double-charge"
    },
    {
      "id": "assumption:retention",
      "meaning": "The server remembers the key for as long as a repeat can arrive.",
      "failsWhen": "A repeat arrives after the key has expired."
    }
  ]
}
```

## Model the steps

1. Put a Spock file in one of three folders.

   | Folder | For a model of |
   | --- | --- |
   | `designs/` | How a design works. Begin here. |
   | `specifications/` | What any design has to do, and no more |
   | `implementations/` | The steps of code that exists |

2. List it under `models` in `theory.json`. `represents` says
   [what it stands for](../reference/words.md#models).
3. Let each step do what happens as one piece in your system. If a failure
   can come between two writes, they are two steps.

This command prints the reference of the modelling language.

```sh
"$FORMA_SPOCK" skill
```

**Example.** A theory with one model and the component it concerns. The
examples below use the model that `forma init delivery --example` writes,
saved as `designs/charge.spock`.

```json
{
  "format": 4,
  "title": "Duplicate charges after a lost reply",
  "context": "The browser sends a payment again when the reply is lost. The team needs to know how long the server has to remember the key.",
  "about": ["payments"],
  "models": [
    {
      "id": "service",
      "file": "designs/charge.spock",
      "represents": "proposal",
      "meaning": "One payment, sent at most twice. The reply can be lost after the server has charged."
    }
  ]
}
```

## Test it

1. Add one file for each experiment in `analysis/`. The file name is its
   name. It can name the property in `examines` and what the design takes for
   granted in `assumes`, by the short names of the vocabulary. All
   [fields](../../spec/checks.md#experiments) are in the specification.
2. Add a **witness** for the situation you care about and a **fault** for
   each protection. An experiment becomes one through `control`, which names
   the experiment it supports and the exact name of the history or the
   property.
3. Try them. Nothing is saved.

   ```sh
   forma trial retries
   ```

4. Read each answer in this order. Your statement, the exact property below
   it, whatever cut the search short, and then the outcome.

| If you see | Then |
| --- | --- |
| `counterexample · does not reach …` | No history reaches the case, so the witness is missing. Look for a step that is missing or a guard that is too strong. |
| A fault that passes | Look at the witness first. Without one, the mistake may never happen in this model. With one, the property cannot notice the mistake. Strengthen it before you trust anything else. |
| A counterexample without `as expected` | Read the history from the top. Decide whether the design, the model or the property is wrong. |
| `blocked` in `forma review retries` | A file, a name or a binding does not resolve. The message names it. |

**Example.** The experiment `once`, in `analysis/once.json`.

```json
{
  "statement": "The payment is charged at most once across both attempts.",
  "operation": "check",
  "model": "service",
  "target": "delivery",
  "scope": "One payment, one lost reply and at most two attempts.",
  "limits": ["No second payment, timeout or concurrent request."]
}
```

**Example.** Its witness, in `analysis/retry.json`. `name` is the function of
the model that describes the case.

```json
{
  "statement": "The payment can arrive again after the reply is lost and still be charged only once.",
  "operation": "check",
  "model": "service",
  "target": "retry",
  "control": { "for": "once", "kind": "witness", "name": "Server::after_loss" },
  "scope": "One payment, one lost reply and at most two attempts.",
  "limits": ["No second payment, timeout or concurrent request."]
}
```

**Example.** Its fault, in `analysis/forget.json`. The target takes the key
away, and the same property has to notice.

```json
{
  "statement": "The payment is charged at most once even if the server forgets the key.",
  "operation": "check",
  "model": "service",
  "target": "forget",
  "control": { "for": "once", "kind": "fault", "name": "Server::at_most_once" },
  "scope": "One payment, one lost reply and at most two attempts.",
  "limits": ["No second payment, timeout or concurrent request."]
}
```

## Tie the words to the model

A **binding** ties a term of the vocabulary to the line of the model that
expresses it, for the experiments it names. A reader of a result then sees
your words beside the exact property, and the page of the component lists the
result.

1. Add `bindings` to each term. `term` is a piece of the line, copied exactly
   and long enough to be found.
2. Name the experiments that examine the property or rely on the assumption.
   Leave out a fault that takes the assumption away. It relies on nothing it
   breaks.
3. Run `forma review retries`. A binding to an experiment that does not exist
   blocks the whole theory. One to a line that does not exist blocks the
   experiments it names. The message says which.

**Example.** The vocabulary with both terms bound.

```json
{
  "subjects": [
    {
      "id": "property:one-charge",
      "meaning": "One payment is charged at most once, however often it arrives.",
      "refersTo": "payments/no-double-charge",
      "bindings": [
        { "file": "designs/charge.spock", "term": "fn at_most_once(self)", "experiments": ["once", "forget"] }
      ]
    },
    {
      "id": "assumption:retention",
      "meaning": "The server remembers the key for as long as a repeat can arrive.",
      "failsWhen": "A repeat arrives after the key has expired.",
      "bindings": [
        { "file": "designs/charge.spock", "term": "const REMEMBER = true;", "experiments": ["once", "retry"] }
      ]
    }
  ]
}
```

## Keep what explains the decision

1. Save the answers that belong together.

   ```sh
   forma run retries --name lost-reply
   ```

2. Record the conclusion. Name the experiments, the reasoning and the event
   that would reopen it. `--supports` names the property of the component
   that the conclusion speaks for. Call the finding after its subject, so
   that the name still fits when the answer changes.

   ```sh
   forma find retries key-with-change --on once,retry,forget \
     --supports payments/no-double-charge \
     --conclusion "TEXT" --because "TEXT" --reopen "TEXT"
   ```

3. Read what stays open, then the argument as a colleague will see it.

   ```sh
   forma gaps retries
   forma handoff retries
   ```

4. Commit the theory, the run and the finding together.

## Put it in the path of ordinary work

A theory helps only if somebody meets it before changing the code. Add one
line to the instructions your contributors and coding agents already read.

> Before changing behaviour, run `forma guide agent` and `forma impact` with the affected paths. Report any finding the change puts in doubt.

`forma impact` without paths covers the current changes in a Git worktree.
The guide comes with the command, so the project needs nothing else.

## Next

| To | Go to |
| --- | --- |
| Cover a model that has no limit | [Prove a property](prove.md) |
| Check a detailed design against a simpler specification | [Check a refinement](refine.md) |
| Compare the model with a recording | [Compare fresh executions](observe.md) |
| Let the model drive the program | [Test a program](test-a-program.md) |
| Connect a commitment | [Connect Intent](intent.md) |
