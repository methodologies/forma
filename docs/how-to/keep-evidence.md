# Keep evidence and remove what nobody uses

Use this guide to save a result worth keeping, to protect one that a later
change would hide and to clear away files without a use. Forma removes
nothing by itself.

## Save a result

Try an experiment as often as you like with `forma trial`. Save it when the
answer explains a decision.

1. Choose the experiments that make one point together.
2. Name the run after that point.

   ```sh
   forma run THEORY ID ID --name retry-after-expiry
   ```

3. Commit the run with the files it used.

If the result will matter even after a newer one replaces it, add the
reason with `--keep "TEXT"`.

## See what is kept, and why

```sh
forma runs THEORY
```

Each run is listed with every reason it stays. A finding cites it, an
experiment uses its answer, a review refers to it, it surprised its author
once, it answered the same inputs differently, or somebody wrote a reason.

## Keep a design you gave up

You tried a design, saw it fail and went back. Nothing uses that answer any
more, and it is the best argument against trying again.

1. Find it.

   ```sh
   forma prune THEORY
   ```

2. Read it before you decide.

   ```sh
   forma read THEORY EXPERIMENT --run NAME
   ```

3. Give the reason a later reader should see.

   ```sh
   forma keep THEORY NAME --because "TEXT"
   ```

Forma lists the run again, as a **contrast**. The current answers stay
as they were. If the file is already gone, restore exactly that file from
Git first.

## Remove files nobody uses

1. Preview.

   ```sh
   forma prune THEORY
   ```

2. Read each name, its outcomes and any review that would go with it. Check
   that Git holds the history you might want back.
3. Run the printed command with `--apply PLAN`. It removes exactly the
   files you saw. If anything has changed since, it removes nothing, and
   you preview again.
4. Run `forma review THEORY`.

Remove files only with permission to do so.

## Release one run

A run can stay because of a reason somebody wrote, an edited expectation,
another outcome for the same inputs or a review of an experiment that no
longer exists. To consider it anyway, name it.

```sh
forma prune THEORY --release NAME
```

This is a preview too. Three marks deserve attention.

- **Experiment removed.** Its declaration may have moved to another theory
  or been renamed. Keep the run if the review still explains something.
- **Earlier statement.** The review judged different words under the same
  ID. Give a different statement an ID of its own.
- **Goes with it.** No later reading can give this note again.

Anything else that uses the run still protects it.

## Example of a key that is forgotten

In a copy of the [first tutorial](../tutorials/first-theory.md), set the
target of `once` to `forget` and save the answer as `short-lifetime`. It is
a counterexample. Then set the target back.

```sh
forma prune delivery
forma keep delivery short-lifetime --because "Forgetting the key lets the same retry apply a second change."
forma runs delivery
```

The preview offers exactly the result that explains the decision. After
`keep`, it is listed as a contrast, and `once` still uses its earlier
answer.
