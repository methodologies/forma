# Recover from a `change:` item

A `change:<path>` item tells you which file failed a
[check on reading](../../spec/door.md#change) in your design argument.
Forma treats the file as absent. For a damaged receipt, valid lines
still count. Start in the project folder and save any work you want
to keep outside `design/` and `models/` before restoring anything.

```bash
forma missing --json
```

Find the item in `items`. Read **`found`** for every reason, **`on`**
for the project-relative path and **`supply`** for who can resolve it.
A change can appear before intake. An agent needs an intake and answer
allowance before submitting a replacement.

A hand edit, even a line break, can leave a page with no matching
[receipt](../../spec/door.md#receipts). A merge can do the same without
a Git conflict. A reference to the page can read `missing` in a
[pin](../../spec/design.md#at-read), the digest Forma uses to track
an entry. This can invalidate a confirmation. Resolve the reported file
before changing anything that depends on it.

You edit `design/brief/` directly. [Brief changes](respond-to-a-brief-change.md)
can affect pins without producing a `change:` item. For a damaged
[examination record](../../spec/checks.md#storage), restore the complete
file from a trusted copy. For an Intent link that needs review,
[compare it with its Check](review-a-check.md).

## Check the freeze

An agent listed in `supply` can still receive a counted refusal. Before
assigning work, use `forma account` to find [open surprises](rule-on-a-surprise.md).
For each surprise name, read `held` in `models/<surprise>.json` for
the exact paths and SHA-256 hashes it protects.

- For TLC and Alloy the [freeze](../../spec/models.md#freeze) holds
  `model.md` and all the model’s engine files. It bars new engine files.
- For a lifecycle model it holds the confirmed lifecycle pages in the
  basis when the surprise opened. Wait to confirm or decline any
  lifecycle of that part or to pick a choice its cells pose.
- A surprise on a claim also holds **every accepted slot of that claim
  on that model**, including slots the question never read. It bars
  adding an encoding, witness or fault for that claim there.

Restore missing or changed held files to the recorded bytes. Move a
new file barred by the freeze outside the project. Forma refuses any
answer, including a Repair, that supplies or removes a held file, even
with identical bytes. It also refuses additions under the freeze.
Do not remove or refile an entry an open surprise depends on.

For an intended change, wait for a ruling on **every** surprise holding
the file. A ruling releases its freeze but cannot supply a missing
receipt entry.

## Restore an accepted version

If you edited a claim by hand, check the working tree and the index.
Replace this [payment example](build-a-design-argument.md#write-the-brief)
with the path from `on`. Without Git, use a trusted copy of the file.

```bash
path='design/parts/orders/claims/one-charge/README.md'
git status --short -- "$path"
git diff -- "$path"
git diff --cached -- "$path"
```

Choose **one** source you know contains an accepted version. Check
that its bytes still match an eligible line in the folder's `receipt`.
A replacement normally removes the previous line. If the matching
receipt is also missing, recover a consistent version from a trusted
copy. Inspect the other files that share the receipt before replacing
it. Verify the result with `forma missing`.

- If the index is correct, use `git restore --worktree -- "$path"`.
- If you staged the edit and the last commit is correct, replace both
  copies with `git restore --source=HEAD --staged --worktree -- "$path"`.
- If you committed the edit, substitute the last good commit for `GOOD`
  in `git restore --source=GOOD --worktree -- "$path"`. Review the result
  before staging it.

For a [merge conflict](../../spec/door.md#resolving-a-merge), take a
whole file from one side. If one side removed it and the other changed
it, take the folder’s receipt from the side you choose. Check the other
files that share that receipt. Keep valid decisions with distinct names.

To change an existing claim sentence yourself, restore the page first.
Then [redirect the claim](confirm-the-restatement.md#say-it-in-your-own-words).
Forma refuses a redirect that would overwrite an unaccepted edit.

## Submit the intended change

If `supply` lists an agent, read its `answer` kind. A `change:` item
takes an [ordinary answer](../../spec/door.md#answer-holds). Only a
`repair:` item calls for `repair.md`.

- **`restate`** supplies the page at its project path under `design/`.
- **`model`** replaces one TLC or Alloy model. Supply
  `models/<model>/model.md` and **all** engine files to keep. Omission
  removes an engine file.
- **`slot`** supplies exactly one slot at its full project path. The
  [slot must exist](../../spec/models.md#slots) on a usable model.
- **`explain`** requires an open surprise with no accepted explanation.
  Supply `explain.md` and the required weaker forms. For a change to a
  particular form, include that `weaker/<key>.<ext>` in the answer.
  If an explanation already counts, restore the damaged weaker form.
  If the surprise is missing or invalid, recover it first. In that
  case `give` can supply the contracts, Base and `item.json` without
  surprise inputs or replay.

Choose a [session](../../spec/door.md#sessions) that has made no decision.
If a merge reveals that the current writer also decided, the decision
stands. Restore an eligible version or have another session answer.
For Explain, exclude the model’s authors and **authorise replay before
`give`**. [Check the Explain packet](rule-on-a-surprise.md#check-the-explain-packet)
for the actual run files. Read `differ` and any `cannot` in the command
output even if `give` succeeds.

In the [agent’s working folder](run-agents.md#prepare-a-session), use
the full `item` value, including `change:`. Request a new or empty packet
folder. The packet can include the rejected bytes.

```bash
item='change:design/parts/orders/claims/one-charge/README.md'
./forma give "$item" packet --json
```

Prepare a separate `answer/` folder. For this claim put the corrected
page at `answer/design/parts/orders/claims/one-charge/README.md`. Use
the agent’s assigned values for `PROVIDER`, `MODEL` and `SESSION`.

```bash
./forma answer "$item" answer \
  --provider PROVIDER --model MODEL --session SESSION --json
```

Check that `accepted` is `true` and inspect `written` and `removed`.
On refusal, read all the [reasons](run-agents.md#handle-refusals) before
trying again. A counted refusal spends an answer.

## Recover files an answer cannot supply

When `supply` lists only `anyone`, use the
[remedy for that file](../../spec/door.md#clearing-a-change).

- Restore a damaged **decision** under its original name. Move stray
  files, directories inside `decisions/` and unrecognised files or
  symbolic links out of the design trees.
- Restore invalid **evidence** as a whole. If the question is due,
  `forma run` can replace it. Check the `run:` items first. This command
  can spend allowance on all ready work. Run only trusted inputs.
  An open surprise blocks the original question. Local `runs/` output
  cannot replace tracked evidence.
- When Forma rewrites a **receipt**, it drops lines that fail to parse.
  A line with the wrong fields for its file can survive a write for
  another file. Restore a known good receipt if needed and check all
  files in that folder.
- Restore **`design/.gitattributes`** or **`models/.gitattributes`** or
  let Forma reinstate it on its next file write in that tree. Removal
  alone may leave it missing.

## Check what still needs work

Back in the project folder, check that the item has gone.

```bash
forma missing
forma account
```

If it remains, read `found` again. Restoring the original bytes can
bring the same pins and decisions back into force. A replacement can
leave a new `confirm:` item. A [slot](../../spec/models.md#slot-currency)
whose pins or checks fail can be `owed-again` even with unchanged bytes.
If the slot no longer exists or the model is unusable, Forma keeps a
filled slot without asking for another answer. Resolve any `model:` or
confirmation work first.
