# Explore a project

To see whether a change fixed a failure, compare the same event in two
saved revisions. Explorer reads the evidence without running an engine
or changing your project.

Run the examples from a [built checkout](set-up.md#from-a-checkout).
Substitute your project directory to explore your own work.

```bash
cd ~/forma
forma-explorer serve --project examples/lease
```

Open the full URL from the terminal and keep it private. Its fragment
authorises the tab to read from `127.0.0.1`. If a tab asks for the launch
URL, reopen the original. Explorer may cache readings outside the project.
After a change, select **new reading** when offered. Stop the server with
Control-C before opening another project.

## Compare two revisions

In [Lease](../../examples/lease/README.md), a catalogue entry selects the
index that serves queries. Once worker B takes over, the store must reject
worker A’s delayed request and leave the index unchanged.

**Examinations** opens at the current revision of `lease`. This example
has neither a brief nor an Intent project.

1. Select **Revision 1** above **Findings**. Open **lease / stale-write**.
   The trace opens at the end. Use **back to the start**, then **next**.
   A checks its lease and queues a request with token 1. The lease
   expires. B takes over with token 2.
   At `State::deliver("A")`, `live` changes from `Original` to `IndexA`.
   Spock found a `counterexample` while B’s request was still `Unsent`.

2. Open **lease / induction**. Spock and Z3 proved 37 of 38 obligations.
   Read **Before** in the failed **Proof step**. B’s request already says
   `Rejected`. Spock reports that state unreachable through depth 6.
   The proof attempt is `inconclusive`. The search in `stale-write` gives
   a path from the initial state to a stale write with B still `Unsent`.
   To inspect the model, follow **lease.spock** beside the tool name.
   Return to the question through **Findings**.

3. Still in revision 1, open **lease / late-delivery** and select
   **Compare this question**. Explorer pairs the same question ID in
   revision 1 on the left and revision 2 on the right. Both findings
   say `witness`. Both models allow B to publish before A’s request
   arrives. Compare the index that readers see afterwards.

4. Jump to **Recorded states**. Select step 5 on each side. B has made
   `IndexB` live in both. At step 6, look at `request` and `live`. On
   the left the store applies A’s request and switches to `IndexA`.
   On the right it rejects A’s request and keeps `IndexB`.

   To check the wording, follow the question above either history.
   **Back** returns to that link with both histories at the steps and
   values you selected. Reloading keeps the pair of questions and
   starts each history again at its last step.

5. In **Source bindings**, find `action:deliver-index`. On the right,
   expand `if token == self.fence`. The store now compares the token
   with the latest grant number, the *fence*, in the same transaction
   as the write. Under **Bound to**, follow **lease / stale-write**.
   Spock searched 20 distinct states in revision 2 without a counterexample.
   In **lease / induction**, Spock and Z3 proved all 38 obligations.

6. Open **lease / expiry-gap**. A can still publish after expiry while
   the fence is 1. Protection starts at B’s grant. Read **Scope**,
   **Assumptions** and **Limits**. The model allows one handover and
   at most one request per worker. Verify that the real store advances
   the fence with the grant and checks it atomically on every write.

### Check which run you are reading

In **Compare**, choose a question and revision together on each side.
An earlier revision can still offer a question since removed. You see
its latest matching answer up to that revision. You cannot choose an
individual run in the comparison.

Compare revisions 4 and 3 of the [payment examination](start-a-project.md#hand-on-the-result).
Both columns report 19 states and `no-counterexample`. The note under
**Finding** identifies a single run from revision 3. Only revision 4
names arrivals after minute 15 among the cases left out. The author made
a limit explicit. The search covered the same arrivals all along.

Follow **Run from revision** to the original wording and inputs. Open
**native result** for the tool’s report and **Earlier runs** for other
executions in that revision, if any. If you run the question again in
revision 4, the two columns can agree on the outcome and show different
runs.

- **No native questions in this revision** means the author saved a
  concern without specifying any operation to run.
- **not run** means no saved run matches this question and its inputs.
- **run due again** means the Forma build changed. The answer remains
  readable.
- `inconclusive` means the tool ran and left the question open.

Check the origin of the [record](../../spec/checks.md#storage). Its digest
detects accidental damage, but a writer can replace it. Before running
any model, inspect **All native files**. Run only models you trust.

## Follow one subject through two models

For a first comparison, open [Todos](../../examples/todos/README.md).
Follow `claim:never-reappears` from a proof about the server to a
counterexample on a device. The [walkthrough](../explanation/claim-meanings.md)
explains how both results can hold.

To compare evidence from two different tools, open Reminders.

```bash
forma-explorer serve --project examples/reminders
```

Compare two interruptions that leave the same pending entry. The
person receives a notification in only one of the histories.

1. Open **Subjects** and choose **Claims**. Compare the entries for
   `claim:recovery-completes` and `claim:one-delivery`. The first has
   no bound question. The second has several outcomes. Choose **Shared
   subjects** to keep only claims declared in several examinations.
   Open `claim:one-delivery` and compare the two meanings. **Depends on**
   and **Used by** show direct neighbours. Each model needs its own evidence.

2. Inspect the bindings. In `recovery`, `Reminder.tla:36` requires one
   delivery *if* processing reaches `Recorded`. In `policy`,
   `Recovery.als:18` requires `Retry` if the crash preceded the send
   and `Skip` if it followed the send. Use **Next** beside
   `ExactlyOneAtFinish` to find `Blind`. Open **Full source** to
   check the meaning of the highlighted text.

3. Choose **Compare bound questions**. Set the questions below, jump
   to **Recorded states** and select each crash. Both show `Recovering`.
   The scheduler sees a pending entry in both histories. Choose
   `deliveries` from **All values** on each side, then select **Recover**
   to see what the person experiences.

   | Selection | Left question | Right question |
   | --- | --- | --- |
   | Question | **recovery / retry** | **recovery / skip** |
   | Step | **2 · CrashAndRestart** | **1 · CrashAndRestart** |
   | Crash | After sending | Before sending |
   | `deliveries` at restart | 1 | 0 |
   | `deliveries` after recovery | 2 | 0 |

Choose each side’s step and value independently. A path selector appears
on a side with several paths. The address keeps the questions you select.
Note paths, steps and values separately. Match events by what happened.
Names and step numbers can mislead. For a proof the comparison says
**No recorded states**. Follow the question link to inspect the
obligations and any failed step.

**Compare bound questions** lists only current questions bound to the
subject. Select **All questions** for earlier revisions or for
**policy / possible**, which has no binding to this claim.

### Check what would prevent the failure

- In **Examinations**, open `recovery`. In **Declared transitions**,
  select `action:crash-and-restart`. The author describes two routes to
  `Recovering`. The TLC traces show both can occur. In `atomic`, TLC found
  no counterexample with sending and recording indivisible. Check
  whether the app guarantees that both operations succeed together.
- Under **Findings** in `policy`, open `possible`. Alloy shows that both
  histories can look pending. In `every`, a counterexample refutes the
  assertion that *every* rule works. In `blind`, Alloy searched for
  *any* rule that works with only that observation and found none in scope.
- Open `receipt`. This time Alloy found a witness. `Policy$0.decide`
  pairs `Pending` with `Retry` and `Receipt` with `Skip`. The rule needs
  a receipt that survives a crash. The test notifier starts each process
  with an empty list.

## Read a Check

In Reminders, two examinations inform the same Intent Check. Links
appear on the current revision of each examination.

1. In `policy`, follow **1 Intent Check**. Read **Claim at link**,
   **Reason** and **Relies on**, then follow
   `behavior:reminder-fires-time-once-even:fires-once-after-restart`.
   Or search **Intent Checks** for `fires-once-after-restart`.

2. Compare **Holds when** and **Fails when** with the model. One
   notification can still arrive too late or lack the late marker.
   The effective method under **Applied by** is `test`. **Tests** names
   `fires once after restart` in `tests/scheduler/restart.test.js`.
   It covers three starts without interrupting the scheduler between
   sending and recording. [Apply the Check](review-a-check.md) separately.

3. Under **Linked examinations**, follow **recovery / retry** to the
   current question or **Linked at** to the revision behind the link.
   If **Link needs review** appears, check what changed. Even if Intent
   is unavailable or the Check is missing, the saved claim and reason
   remain readable. A current link gives no verdict on the software.

## Compare a search, a proof and a sample

```bash
forma-explorer serve --project examples/paperclip-erp
```

In Paperclip ERP, a warehouse retries a collection after losing the reply.
Track the physical movement and the obligation to invoice separately.
Either could occur twice.

1. In `collection-retry`, open `before-and-after-issue`. Find
   `State::retry("A")` on either side of `State::issue_invoice("A")`.
   Spock found a history that includes both retries.

2. Compare `check-collection-receipts` with `prove-collection-receipts`.
   Dispatch and Finance both consult a permanent shipment receipt.
   For `shipment_receipt`, Spock searched 324 distinct states without
   a counterexample. Spock and Z3 proved all 144 obligations. The proof
   covers any number of steps with one order, two fixed shipments and
   atomic commits. It leaves eventual invoice issue open.

3. In `forget-issued-work`, Finance looks only for pending work, which
   invoice issue clears. Spock found a counterexample. Open
   `sample-queue-replay` for a smaller Quint model of the same fault.
   At `Retry A`, `movementsA` stays at 1 and `obligationsA` rises to 2.
   The duplicate is an obligation. A second invoice need never follow.
   The sample tells you neither how often this happens nor which record
   the software consults.

## Read the brief

In **Brief**, use the contents to reach a passage. In the notes beside
it, open an underlined name to inspect a claim or follow a scenario
through its lifecycle. You can also reach the brief from a citation.

1. In Paperclip ERP, find `claim:recoverable-invoice` in **Subjects**.
   Compare `finance_can_find_it` with **Current design page**. The model
   records whether Finance can find a pending obligation or an invoice.
   The design also requires the right customer and amount. If the citation
   needs review, match **Hash at save** to a copy in your version history.
   Explorer shows the current text when available.

2. Follow *Every collected shipment keeps one correct invoice or its
   obligation* into the brief. In the notes beside **The boundary of the
   result**, open the claim of that name. Its standing comes from the
   [design account](read-the-account-and-the-box.md). Neither the citation
   nor the shipment proof establishes it. Under **Subjects citing**, follow
   **collection-retry / claim:recoverable-invoice** back to its declaration.

3. Select **Brief**. The default, **as recorded**, uses each run’s
   recorded versions with the project’s files and pins. Select **here**
   to use this machine’s versions, as `forma account` and `forma box` do.
   Both show the same examination results.

### Start from a brief alone

```bash
forma-explorer serve --project examples/export-ticket
```

A project with a brief and no saved examinations opens at **Brief**.
With [a brief alone](build-a-design-argument.md#write-the-brief), expect
**No claim yet**. Export Ticket also has design models and decisions.
**Examinations 0** counts only standalone examinations.

In the notes beside **Claim design**, open **5 actions**. In the panel
that opens, select *A remembered check must not create a receipt after
expiry*. Use **back to the start** and **next**. A request passes its
check, the ticket expires and completion must be refused. The lifecycle shows the required
sequence. Open **Claims** to inspect the evidence for **No new receipt
after expiry**.

## Recognise a reused result

A new explanation can change the scope you intend without changing the
model a tool examined. When a finding gives two revision numbers, follow
**Run from revision**. Read the original question, assumptions and limits.
Decide whether the result supports the revised wording.

**Compare** identifies a single run shown on both sides. You can examine
different steps of that run independently. Seeing it twice adds no evidence.

## Share a snapshot

Choose a new or empty folder outside the project. From the checkout root,
export the reading and open `~/reminders-reading/index.html` directly.

```bash
forma-explorer export --project examples/reminders ~/reminders-reading
```

The file works offline and contains both standings at export time.
For **here**, that means the exporting machine. Review the contents
before sharing. The export includes earlier revisions, native files even
if no question uses them, reports, brief text and Check details. Closing
a section or filtering the list removes nothing.

For the [graph](../../spec/account.md#explorer-graph) in JSON, run
`forma --project examples/reminders explore --json`. Its `formal` field
is the [project reading](../../spec/checks.md#reading) you get from
`forma --project examples/reminders read --json`.
