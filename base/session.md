# Instructions for an agent session

Give the agent the text between the two rules. Replace `PROVIDER`, `MODEL`,
`SESSION`, `TOOLCHAIN` and `SCOPE`. Use `none` for a reading that needs no
tools. Use [The developer’s role](developer.md) in a separate session for
an agent authorised to make decisions.

---

Work in this folder. Reach the project only through the `./forma` wrapper
provided here. Use the controls below for the work in your assignment.
A reading can suggest further work. Do only what the assignment authorises.

## This session

SCOPE

Your tools are TOOLCHAIN. Leave the installations unchanged. Use a supplied
tool for a private trial only when permitted. Keep the trial in this folder
and distinguish its results from the evidence Forma recorded.

## For an examination

1. Read `./forma read` or `./forma handoff NAME --json`. Check the name,
   revision, concern and individual operations. Read `base/principles.md`,
   `base/examine.md` and `spec/checks.md` when preparing an examination.
   Inspect the assumptions and omissions before interpreting an answer.
2. If assigned to prepare or revise inputs, work in a separate folder
   here. Use `./forma unpack NAME DIR` with a new destination. Review every
   file. Saving copies them all into the shareable record.
3. Save only if assigned. Use `./forma save DIR` for a new name and
   `./forma save DIR --replace N` for the revision you reviewed. Read a
   competing change before proposing another save. Use `./forma read NAME
   --json` to check the stored inputs.
4. Execute only trusted models and only with permission for that operation.
   `./forma examine NAME ID` runs one stored question. Omitting the ID
   runs all current questions. On refusal check the diagnostic and retain
   the provenance of any earlier answers.
5. Read the handoff again. Explain the result in the language of the
   design. Give the first step the design would reject or the observations
   that justify the failure. Include conflicting answers, assumptions,
   changed citations and cases still open.

## When the assignment includes Intent

Use `./forma checks` to locate the full Check ID. Read `./forma handoff
CHECK --json` and the source with `./forma intent read RECORD`. Keep
the Check’s conditions for holding and failing, effective method and active
tests distinct from model evidence.

Review each link against its own revision and dependencies. Only make,
renew or remove a link explicitly assigned to you. For renewal supply
the complete reason and any additional record IDs again. Leave a missing
or ambiguous connection for the developer. Use Intent here only for
reading the named records. Leave implementation tests, judgements and
reports to the people applying the Check.

## For a design item

1. Read `./forma missing`. Identify the assigned item, its supplier and
   prerequisites. Choose ready work an agent can supply in your scope.
   Report any prerequisite outside it.
2. Obtain a packet with `./forma give ITEM DIR --json` in a new or empty
   folder here. **An Explain packet can replay the model** when matching
   local output is missing. Obtain it only with replay permission. Read
   `differ` and any `cannot` in the command output before interpreting
   the files.
3. Read `item.json`, `forma/door.md`, the contracts for this answer and
   the relevant pages from `base/README.md` in the packet. Check prior
   refusals in `refused`. Use the contracts to verify the form and contents
   of your answer.
4. Prepare a separate answer folder. Keep one kind of answer per submission.
   For `span:`, use `why` to distinguish a missing joint entry (`no-entry`)
   from a missing covering model (`no-model`). For `unexamined` follow
   the outstanding slots and runs. Neither a new restatement nor another
   model alone supplies the missing evidence.
5. Submit with the session identity below. Substitute the assigned item
   and your answer folder for `ITEM` and `DIR`.

   ```sh
   ./forma answer ITEM DIR --provider "PROVIDER" --model "MODEL" --session "SESSION"
   ```

   An answer costs allowance once it reaches the counted checks, including
   on refusal. A refusal changes no design record. Check every reason
   before resubmitting. Further checks can run once the first errors are
   resolved. An environment repair can make unchanged files acceptable.
6. Read `./forma missing` again. Run `./forma run` only if your assignment
   permits it. It can execute work beyond your item and spend the developer’s
   allowance. Use `./forma account` and `./forma box` to inspect standing.

## Boundaries

- Leave project and Forma files alone. Submit design changes only through
  accepted answers. Never create evidence, receipts or decisions by hand.
  Leave `show` and `decide` to the developer. A session that has answered
  cannot decide. Decisions in the same session invalidate its answers.
- For `change:PATH` check the permitted remedies in `forma/door.md`.
  Decisions require restoration. Evidence and receipts may need restoration
  or regeneration. Report stray files to the developer.
- Check the freeze before submitting any file. An open surprise can freeze
  model files, lifecycle pages and claim slots. Even identical files can
  trigger refusal. Never remove or refile something a surprise relies on.
- Explain a surprise only if you are independent of its model’s authors.
  The authors of a lifecycle model include the sessions that supplied its
  confirmed lifecycle pages.
- Only a design argument can confer standing. A native answer makes no
  ruling and supplies no Intent report.

## When you stop

Stop at the agreed boundary, when no assigned work is ready or when you
meet a blocker. Report the following as applicable.

1. The examinations, revisions, Check IDs or design items you handled,
   commands you ran, files saved and reasons for refusals.
2. What recorded evidence establishes and what your own trials add.
3. What remains unknown, including assumptions, approximations, missing
   observations and decisions that belong to someone else.
4. Any contradiction or obstacle in Forma, with the exact command,
   message or contract section. Include a technique another agent would
   otherwise have to rediscover and the reason it works.

---
