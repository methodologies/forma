# Recover

Use this guide when Forma refuses to read or write something. A refusal
leaves the project as it was. `forma review` names the file and the reason
for most of them.

Print this page anywhere with `forma guide recover`.

[A file cannot be read](#a-file-cannot-be-read) ·
[A tool failed](#a-tool-failed) · [A lock is held](#a-lock-is-held) ·
[A merge brought two versions](#a-merge-brought-two-versions) ·
[A name is not found](#a-name-is-not-found) ·
[A name is reserved](#a-name-is-reserved) ·
[Intent is missing](#intent-is-missing) ·
[A removal stopped halfway](#a-removal-stopped-halfway)

## A file cannot be read

| The message is about | Do this |
| --- | --- |
| A definition, a name or a binding | Correct the file it names. Other theories stay readable. |
| A sealed record | Restore the exact file from Git. Never edit one, since any change breaks its seal. |
| `Use format 4 in theory.json` | The theory was written for another edition of Forma. Read it with that edition, or rewrite the definition by the [current fields](../../spec/checks.md#definition). |
| A saved answer that does not say what it checked | An earlier edition saved it. Run the experiment again. |
| A line of a recording | Correct the recorder and record again. A line that somebody repaired by hand no longer shows what the program did. |
| A file that looks like an experiment | It lies in a folder Forma does not read. Move it into the folder of its operation. |
| A folder that cannot be opened | Give yourself access when it holds records of this project. Any other such folder can stay closed. Readings name it and go on. |

## A tool failed

A failed tool, driver or report saves nothing, not even the part of a batch
that had finished. Correct the cause and run it again.

A history you did not expect is not a failure. Read it before you change
the model.

| The message says | Do this |
| --- | --- |
| Set `FORMA_SPOCK` or `FORMA_Z3` | Give the absolute path of a tool outside the project. [Spock and Z3](../reference/toolchain.md#the-installer) says how to get them. |
| Reached a [limit](../reference/toolchain.md#limits-of-one-execution) | Narrow the model, and say in `limits` what the smaller one leaves out. |
| Uses a `view`, or checks progress under a constraint | Remove it and put the bound in the model. |
| Inputs changed during execution | Somebody edited a file meanwhile. Run it again. |

## A lock is held

Two writers cannot change one theory at once.

1. Read the process number in `.write.lock`, in the environment where that
   process runs.
2. If it is running, wait.
3. If it is not, remove the lock and read the theory again before you
   repeat the command.

## A merge brought two versions

**Two runs with different names.** Keep both files. If they answer the same
experiment, choose between them by name in `compare` and `replay`, or run
the experiment again under a new name. Look at each finding before you
confirm or replace it.

**Two runs with one name.** They conflict in Git even when they agree.

1. Choose one intact file for that address. The other stays in the history
   of its branch.
2. Look for `contrasts/NAME.json`. Git can merge it without a conflict
   although it belongs to the other run. If it does, take it out of the
   merge. Never attach a reason to a different result.
3. Look at `reviews/` in the same way. `forma review` lists a review whose
   run is missing or different.
4. To have the other case as well, restore its inputs and run it again
   under a new name. The repeat is a new observation, and needs its own
   reason.

Never rename a sealed file.

## A name is not found

| You named | Do this |
| --- | --- |
| A theory that exists twice | Use the full path from `forma areas`. |
| An imported model in another `forma/` folder | Set `--project` to the folder that contains both. Narrow the work with `--area`. |
| A component entry | `forma component ID` lists what exists. |
| A term of the theory in `examines` or `assumes` | Leave its type out. The list says already whether it holds properties or assumptions. |

## A name is reserved

A finding or a review keeps the name of a run it refers to, even after the
file is gone. Restore the file, or choose another name for the new run.

## Intent is missing

The saved words of a link stay readable. Restore access to the collection
before you decide anything, then compare the saved scope with the current
Check. Remove a link only when it no longer fits.

## A removal stopped halfway

1. Compare the remaining files with the preview.
2. Restore from Git whatever you still need. A run and its review belong
   together.
3. Preview again before you go on.

## Next

`forma guide change` explains how to judge what a change puts in doubt, and
`forma guide evidence` gives the exact rule behind each refusal.
