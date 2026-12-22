# Move a theory with its code

Use this guide when a component changes folders and its theory should follow.
Evidence can survive a move, because Forma compares what the files say and
not where they stand.

Two kinds of path behave differently. A plain path starts from the folder
that contains `forma/`, so it moves with the component. A path that begins
with `project:` starts from the project root and stays.

[Before](#before-you-move) · [Move](#move) ·
[What needs editing](#edit-what-crosses-the-boundary) · [Check](#check)

## Before you move

1. Settle the open work, so that you can tell old problems from new ones.

   ```sh
   forma review
   ```

2. Note what depends on the files, with both paths.

   ```sh
   forma impact OLD NEW
   ```

   Every place that names a file appears under **Declared inputs**.

## Move

1. Move the folder of the component and its `forma/` folder together. Keep
   the name of the theory, the names of its files and their contents.
2. Leave `runs/`, `findings/`, `links/`, `reviews/` and `contrasts/` as they
   are. They remember the old address, and that is correct.
3. Move a component's declaration in `system.json` and its folder in
   `components/` together. An account without its declaration blocks
   everything that uses it.

## Edit what crosses the boundary

| In | Change |
| --- | --- |
| `imports` with a full path | The new path, if the imported theory moved. |
| `watch`, `driver`, `recorder.entry`, `files` | Add `project:` to a path that used to be nearby and no longer is. Correct a `project:` path into the moved folder. |
| A test block in a Spock file | The same path as `driver`. The model has then changed, so every experiment on it needs a new run. |
| `bindings` | The file name, if a model was renamed. |
| Findings that cite a moved theory | Replace them with `find --replace` and the full list of `--from`. |
| `groups` in `forma/view.json` | The new address of the theory. |

**Intent references in an account** name the collection by its `root`,
which starts from the project. If the collection moved, read the saved
words with `forma context ID`, change `root`, then review and save them
again with `--save`.

**Check links** keep the root they were made with. At a new root there is no
link to renew. Make a new one with its reason, experiments, limits and
`--relies`, look at it, and remove the old one with
`forma unlink THEORY CHECK --intent-root OLD`.

## Check

```sh
forma areas
forma review
```

| You see | It means |
| --- | --- |
| A result with **Recorded at** | It still applies. The old address is shown for information. |
| `review` on an unchanged model | It imports something that moved. Read it and confirm it. |
| `stale` | A path that a drive test watches changed, or the test block of the model. Run it again. |
| `blocked` | A path no longer resolves. The message names the place. |
| Replay refuses | The driver has a new path or the test a new name. Use a checkout from before the move to repeat the old test, or record a new one. |

`forma impact` on the new paths should now reach what the old ones reached.

## Example of one renamed file

In Reminders, `src/scheduler/scheduler.js` becomes `clock.js`. Before any
edit, compare both paths in `examples/reminders`.

```sh
forma --project . impact src/scheduler/scheduler.js src/scheduler/clock.js
```

Nothing depends on the new name yet. After the move, the old one is listed
as missing and still has everything that depended on it. **Declared
inputs** lists eight places to edit. Four experiments and two assumptions
of `attempts` watch the file, a behaviour of the scheduler lists it and the
declaration of the scheduler names it. The saved runs keep the old name for
good.

Intent has a Description of the file, which stands in a folder of the same
name. It has to move too. Until it does, the collection cannot be read, and
every link asks for a review.
