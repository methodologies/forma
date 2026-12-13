# Store isolation and copies

<a id="stores-what-isolation-lets-happen-and-copies"></a>

Two library workers each receive notice of a £6 payment on an account
that owes £12. Each reads £12, subtracts £6 and writes back £6. Both
transactions commit. The desk sees £6 owing.

Suppose the brief requires the library to credit each distinct collection
once. Compare the charge identifiers in the [provider's record](world.md)
with the identifiers each worker handled. Then move the second read
past the first commit. Both workers still apply every notice they receive.

| Notices received | Both read £12 | Second reads £6 | Balance the brief requires |
| --- | --- | --- | --- |
| Two collections of £6 each | £6 | £0 | £0 |
| Two deliveries of one £6 collection | £6 | £0 | £6 |

When both workers read £12, the second write loses the first worker's
update. For two collections that leaves the member £6 out of pocket.
For one collection delivered twice, the lost update conceals a duplicate
credit. Serialising the two transactions exposes it. Even a correct final
balance can leave two receipts in the member's hands.

Separate the obligation to credit every collection from the rule that
a repeated notice must never reduce the balance again. If the provider
collected the same fee twice, the member has already suffered a loss
that neither rule about the account can prevent.

## The anomalies

To explain a balance, recover the values each transaction read, the
writes it computed from them and which writes committed. The order in
which the workers finished leaves the reads uncertain. The five anomalies
in the forms contract §store-premises differ in what can happen between
the steps of two transactions, T1 and T2.

| Anomaly | A history that shows it | Consequence |
| --- | --- | --- |
| dirty read | T1 writes a loan. T2 sees it and refuses another reader the copy. T1 rolls back. | T2 acted on a loan that never committed. |
| read skew | T1 reads one account. T2 transfers money between that account and another and commits. T1 reads the second account. | T1 sees one side of the transfer. The total it computes never existed in a committed state. |
| lost update | T1 and T2 read the same balance. Each computes a replacement from that reading. T1 writes and commits, then T2 writes and commits. | The second replacement omits the first payment. |
| write skew | Two librarians are on duty. Each sees the other on duty and signs off by changing a separate record. Both transactions commit. | Nobody remains on duty, though each librarian saw adequate cover. |
| phantom | Two transactions each search for a booking for the same seat and performance. Both find none. Each inserts a separate booking and commits. | Two people hold valid bookings. There was no existing booking for either transaction to lock. |

The phantom here is write skew over a search condition. A *phantom read*
would reveal a new match when T1 repeated its search. With a fixed
snapshot, T1 can search again after T2 commits, still find no booking
and insert its own. Forma permits this history under both
`postgres repeatable read` and `oracle serializable`, even though both
levels prevent phantom reads.

Hermitage tested concurrent inserts at those levels. On PostgreSQL
9.3.5 both transactions used the same search condition, inserted
different matching rows and committed. On Oracle 11.2.0.4.v1 both
committed with different conditions. With identical conditions the
author saw `ORA-08177` once and could not reproduce it. Oracle's 19c
guide (§8.6.3) shows a parent deletion racing a child insert when the
application checks the relationship itself. The exact booking case
remains open on 19c. Check the schema and queries for a conflict on the
range searched, the key to be inserted or a record both writers must
change.

A **duplicate write** can happen in a perfectly serial history. T1 commits
a credit, its reply is lost and a retry commits the same credit in T2.
No isolation level prevents this. One way to make the credit
[idempotent](mechanisms.md#an-idempotency-key-with-a-durable-record)
is to commit the charge identifier and the balance change together.
Enforce uniqueness on the identifier and keep it for as long as the
notice can be retried or redelivered. Delete it too soon and a late
retry can credit the same collection again. Two collections for one fee
can still pass the check under different identifiers.

## Reading the isolation table

Give each store a boundary row. List the rows that read and write it
in `Reads` and `Writes`, including services in other parts and any
administrative tools. Use the isolation the brief names, in the spelling
of the forms contract §store-premises. If the brief names only a product
or says “default settings”, use `unknown`. Report the documented default.
A database option, session setting or individual transaction can change
what actually runs. The developer can name the level in the brief.

For each store Forma supplies `store:<part>/<row>`, a premise of class
`store phenomena`. It lists exactly the permitted anomalies and excludes
the rest. Its falsifier is `an observed prevented anomaly`. The forms
contract §store-premises counts a doubtful case as permitted.

| Isolation | Permits |
| --- | --- |
| `read uncommitted` | dirty read, read skew, lost update, write skew, phantom |
| `read committed`, `postgres read committed`, `oracle read committed`, `sql server read committed` | read skew, lost update, write skew, phantom |
| `snapshot isolation`, `postgres repeatable read`, `oracle serializable`, `sql server snapshot` | write skew, phantom |
| `mysql repeatable read` | read skew, lost update, write skew, phantom |
| `sql server repeatable read` | read skew, phantom |
| `serializable`, `postgres serializable`, `sql server serializable`, `mysql serializable`, `cockroachdb serializable` | none |
| `unknown` | every anomaly above |

A claim that relies on isolation names the store premise in `Rests on`.
Use `store:<row>` within the part. For example, a claim in `fees` that
relies on the `accounts` row and its isolation lists
`accounts, store:accounts`. In another part or a span it lists
`fees/accounts, store:fees/accounts`. A bare row reference leaves out
the premise. The developer carries it by its full name,
`store:fees/accounts` (forms contract §claims, decisions contract §carry).

Check the premise against the statements and settings the design uses.
Two stores with the same list of anomalies can differ in which writes
succeed, which wait and what survives a failure.

### Read committed and weaker levels

| Name | Behaviour to check |
| --- | --- |
| `read uncommitted` | InnoDB plain reads can see an earlier or uncommitted version. SQL Server can read another transaction's uncommitted changes. Azure Synapse dedicated SQL pool defaults to this level. Enabling `READ_COMMITTED_SNAPSHOT` for the database overrides a session's `READ UNCOMMITTED` setting. PostgreSQL accepts the name but provides read committed behaviour. |
| `read committed` | Use the generic name where there is no product row for this level. InnoDB takes a fresh snapshot for each consistent read. On CockroachDB, if `sql.txn.read_committed_isolation.enabled` is false, a request for read committed runs at `serializable`. |
| `postgres read committed` | PostgreSQL's default. An ordinary query sees data committed when the statement began and the transaction's own earlier writes. An `UPDATE`, `DELETE` or locking read can wait for a concurrent change to a target row and recheck its condition on the new version. |
| `oracle read committed` | Oracle's default. Each query sees a consistent view as of its start and the transaction's own changes. A later write computed from an earlier read can lose a committed update. |
| `sql server read committed` | SQL Server's default. With `READ_COMMITTED_SNAPSHOT` off, the SQL Server default, a shared row lock can be released before the next row is read, a page lock at the next page and a table lock at statement end. With it on, the Azure SQL Database default, each statement reads a snapshot as of its start. Both use this row. |

### Snapshots and repeatable reads

Give two workers the same balance and make both try to replace it.
Whether the second waits, overwrites or aborts depends on the row and
the form of the read.

| Name | Behaviour to check |
| --- | --- |
| `snapshot isolation` | The generic level gives a transaction a snapshot at its start plus its own writes. Of concurrent writers of one record, the first to commit wins. |
| `postgres repeatable read` | The snapshot begins at the first statement other than transaction control. An attempt to update, delete or lock a row changed by a transaction that committed since then can abort the transaction with “could not serialize access due to concurrent update”. |
| `oracle serializable` | The transaction sees the snapshot at its start plus its own changes. A conflicting update or delete can fail with `ORA-08177`. The application may commit earlier work, continue with other statements or roll back. Oracle has no level named repeatable read. |
| `sql server snapshot` | Requires `ALLOW_SNAPSHOT_ISOLATION`. The first access to data fixes the snapshot, so it includes commits between `BEGIN TRANSACTION` and that access. The transaction also sees its own writes. A conflicting update can cause error `3960` and roll back the transaction. |
| `mysql repeatable read` | InnoDB's default. The first consistent read normally fixes the snapshot. Plain reads see it plus the transaction's own writes. Locking reads, `UPDATE` and `DELETE` use current data. [Mixing read modes](#place-the-intervening-step) can expose read skew. |
| `sql server repeatable read` | Shared locks protect records already read until transaction end. Another transaction can still insert a row matching the search. |

### Serializable transactions

The contract groups `oracle serializable` with snapshots. The following
rows exclude all five anomalies. Use `serializable` for a store with no
specific row for that guarantee.

| Name | Behaviour to check |
| --- | --- |
| `postgres serializable` | A serialisation failure can require the application to retry the transaction from the beginning. |
| `sql server serializable` | SQL Server protects the range searched against matching inserts and changes until the transaction ends. Key-range locks require the query plan to use an index for that range. |
| `mysql serializable` | InnoDB adds shared locking reads to repeatable read for plain `SELECT` statements with autocommit off. |
| `cockroachdb serializable` | CockroachDB's default. The store can retry some statements itself. The application must handle `40001`, “restart transaction”, when it reaches the caller. |

## How a model lets a permitted anomaly happen

A store row supplies a premise. It has no misbehaviour menu or generated
test that tries each anomaly. The [modelling work](model.md) is to admit
the interference the premise permits wherever the design leaves room
for it. An extra guard can make a claim hold on a stronger store. An
impossible read can send the developer a surprise the store excludes.

### Keep the observation that led to the write

Distinguish the workers' transactions by a parameter and allow at
least two to be active at once. Give each worker a start and a completion
in the [restatement](restate.md#set-the-grain-of-the-actions). At the
start, keep the account, amount read and charge identifier for that attempt.
At completion, apply the writes together to the current store. Change
only the records this transaction writes.

For an assignment computed by the worker, the second completion writes
£6 even if the balance has changed since it read £12. Recomputing the
subtraction from the latest balance silently corrects the lost update.
Compare two ways a worker could update account 1 after reading £12.
Suppose another worker changes the balance to £6 and commits while
this update waits. At `postgres read committed`, PostgreSQL rechecks
the changed target row.

| Statement the worker sends | Result after the wait |
| --- | --- |
| `UPDATE accounts SET balance = 6 WHERE id = 1` | The row still matches. The worker's replacement leaves £6. |
| `UPDATE accounts SET balance = balance - 6 WHERE id = 1 AND balance >= 6` | The condition still holds. Subtracting from the current balance leaves £0. |

If the balance has fallen below £6, the second statement updates no
row. Model what the worker does with that outcome. A successful command
can have applied no credit.

The recheck covers a changed target row. A condition on other records,
such as a subquery looking for a previous credit, can still use the
statement's earlier view. Two updates can each find no such credit.
Follow every record the decision reads, including the absence of a
matching record.

### Place the intervening step

- **Read committed.** Put reads whose agreement matters in different
  steps. Let each see the committed state available to that statement
  and the transaction's own writes. Keep a decision already made across
  a later commit. This admits read skew, lost update, write skew and
  phantoms. For a locking scan that can release rows as it goes, check
  whether a single snapshot per statement would conceal a change.
- **Read uncommitted and `unknown`.** Also let another transaction read
  tentative writes. Hold those versions apart from committed data,
  with their owner. For a store that holds exclusive write locks, keep
  another writer off that record until the owner commits or discards
  its tentative version. A rollback leaves the other reader's decision
  intact. This admits a dirty read. Keep all five anomalies possible
  for `unknown`.
- **Snapshot isolation.** Fix the view at the point the store specifies.
  Read that snapshot plus the transaction's own writes throughout.
  Refuse a conflicting write to a record another transaction has changed
  and committed since the snapshot. Apply the store's rollback rule.
  Disjoint writes can still produce write skew or a phantom. In the
  booking example, retain each search result even when it is empty.
- **`mysql repeatable read`.** Keep the snapshot and the transaction's
  own writes for plain reads. Allow a replacement computed from that
  snapshot to overwrite a later value. This adds lost update to write
  skew and phantoms. Model what each locking read sees and locks.
- **`sql server repeatable read`.** A writer waits if another transaction
  holds a shared lock on its target. Allow inserts outside the locks.
  In a deadlock, roll back the transaction with lower deadlock priority.
  At equal priority, choose the one with the lower estimated rollback
  cost. Allow either victim when both measures tie.

Try the transfer under both repeatable read levels. Account A holds £10
and B holds £20. In InnoDB, T1 reads A with a plain `SELECT`. T2 moves
£2 from B to A and commits. A plain read of B in T1 still returns £20.
Change just that read to `SELECT … FOR UPDATE` and T1 can see £18.
Its total of £28 combines old A with new B. The `mysql repeatable read`
premise allows for this read skew. Model both reads and the intervening
commit. If the design depends on a stable view, identify the operation
that keeps the two reads on the same snapshot.

Hermitage found a related case on MySQL 5.6.21. After the transfer,
T1's `DELETE` found no row with the old value of 20. A subsequent plain
`SELECT` in T1 still returned 20 for that row.

On SQL Server 11.00.2100.60.v1 the same transfer waited for T1 to
release its shared lock on A. A second Hermitage test shows why the
SQL Server row permits read skew. T1 searched for multiples of five and
found 10 and 20. T2 inserted 30 and committed. T1 then searched for
multiples of three and found 30. The new row met both conditions but
appeared in only the second result. No single committed state explains
both results.

If a claim depends on the lock on A blocking the transfer, state its
coverage and duration in an `atomicity` premise and name it in the
claim's `Rests on`. T2 changing A after T1 reads it and before T1
finishes would falsify that premise. If the restatement lacks it,
report the gap and the claims it affects. A Model answer cannot supply it.

### Failure and retry

Suppose a worker inserts a credit with its charge identifier, then
fails to update the balance. At `postgres repeatable read` a concurrent
update that aborts the transaction undoes the insert too. Retry the
whole transaction, including the reads and decisions that led to the
writes.

At `oracle serializable` the caller can still commit the insert after
`ORA-08177`. A retry can now find the identifier and skip a credit
the member never received. Oracle's worked example rolls back. If the
brief leaves both commit and rollback open, put both journeys to the
developer. No local rollback recalls an email or a charge already made
elsewhere.

Forma lists the same anomalies for these two levels. If the store row
keeps its key and `Names`, changing between them leaves the generated
premise and its carry's pin unchanged (decisions contract §carry).
Review the failure path even when the carry still counts.

Distinguish a failed transaction from a lost reply. On CockroachDB,
`40001` tells the caller to restart the transaction. With `40003` the
outcome is unknown. Keep both histories possible. A retry that ignores
the charge identifier can repeat a committed credit. Giving up after a
rollback can leave a collection uncredited. Check what the worker can
learn about the first attempt before it decides.

Even a retry invisible to other actors can repeat for ever. Keep the
failed attempt as a step changing the worker's state when progress is at
stake. If the caller sees the failure or another actor can intervene,
show the failure as an outcome of the completion. A retry starts again
with a fresh read. For a `liveness` claim, name the `fairness` premise
in `Rests on`. Giving a worker another turn can ensure another attempt
while still allowing it to lose every conflict.

For serialisable transactions, a single action for the committed work
can suffice when only its serial effect matters. Retain possible failures.
Serialisability alone promises some serial order. If a party learns of
a commit outside the store and then starts another transaction, a claim
that the second must see the first needs the additional guarantee that
orders them in real time. Name it in the brief or as a premise.

### Reading from a history

A model can keep an append-only log with the transaction, record, value
and effect identifier of each operation. Keep the writes of one commit
together. Read from a permitted earlier point and apply a replacement
to the latest state. Two entries for the same effect can expose a
duplicate, and the point each worker read can explain a lost update.
For a dirty read the model also needs tentative versions.

With statement snapshots at read committed, choose a point for each
statement as it begins, never earlier than its predecessor. With a
transaction snapshot, fix one point and check for subsequent changes to
each record the transaction writes. Respect the transaction's start.
If receipt of a request marks that start, exclude earlier points. If the
model has no such marker, allow readings back to the start of the log
and report the approximation. Justify any tighter limit. News received
from another party alone cannot move the permitted read point forward.

Use the log when the history matters to the claim or a trace must show
which read fed which write. Each possible read point adds choices to
the search. Include the log's length in the bounds the developer carries.
For liveness on [TLC](tlc.md), bound the log by a constant. Forma omits
the `constraint` row for a liveness claim's questions. If a waiting worker
can never finish, check whether the model ran out of log entries before
concluding that the design can leave it waiting.

A model with one action for an earlier read and a later write can use a
parameter to select an old value. It still cannot show someone observing
a lock or half-finished work between them. Report that limitation.
Splitting an action requires a change to the restatement.

## What makes an operation one step below serializable

Identify which interfering action the [mechanism](mechanisms.md)
excludes and for how long. A lock taken after the read cannot protect
the decision already made. A read and write in different transactions
cannot rely on the isolation of either to cover the interval. If the
claim needs an extra assumption about what cannot intervene, give it
an [`atomicity` premise](restate.md#premises).

| Mechanism | Interference it excludes | Limit to check |
| --- | --- | --- |
| Locking read such as `SELECT … FOR UPDATE` | Conflicting writers and lockers of the records held | A matching insert needs coverage of the gap. Check the index, search and isolation, including InnoDB gap or next-key locks and SQL Server key-range locks. |
| Conditional update such as `UPDATE seats SET n = n - 1 WHERE n > 0` | Another writer changing the target between the effective test and update | A condition over other records may still use an old view. At a snapshot level the update can fail instead. |
| Enforced unique constraint | Two live rows with the same protected key at commit | Check the key's scope and equality rules. Different booking numbers can still name the same seat and performance. Azure Synapse dedicated SQL pool supports `UNIQUE` only with `NOT ENFORCED`. |
| A version column checked in the write | A replacement based on a superseded version of that record | Every relevant writer must advance the version. Disjoint records can still suffer write skew. |
| Advisory lock held throughout the operation | Another session acquiring the same lock in a conflicting mode | PostgreSQL allows two shared holders. A writer that ignores the lock remains free to act. |
| Materialising the conflict in a record for each seat and performance | A phantom becomes a conflict on one record | Make the writers actually conflict, for example by inserting the same unique key. Two unconditional replacements can still lose an update. |

<a id="copies-replicas-and-caches"></a>

## Replicas and caches

Return to the two distinct collections. The desk sees £6 after both
workers report success. Before blaming a lost update, identify the commit
its query could see. The write history might show £12, then £6, then £0.
A replica at the second value explains the desk's reading even when both
writes were correct. In the lost update history the last two writes
both set £6. Waiting for that replica to catch up will never reveal £0.

Compare the versions read and written, the transaction's snapshot and
the replica's position. A later read of £0 alone could also follow a
correction. Even on the primary a transaction can retain an earlier
snapshot.

Suppose the desk reads from a PostgreSQL hot standby and needs to see
both credits. Wait for that standby to replay the second commit
**before taking the snapshot**. Catching up leaves an existing snapshot
unchanged. At repeatable read, start a new transaction if the old one
already has a snapshot. The standby is read-only and rejects
`SERIALIZABLE`. Even if every writer on the primary uses that level,
a standby reader can see an intermediate state that fits no serial
order of those transactions.

| Observation | Guarantee that would exclude it | What to represent |
| --- | --- | --- |
| A stale read returns a version superseded before the read began. | A linearisable read of that record | Name the read mode, snapshot rule and catch-up condition. Waiting for one known write excludes only versions before it. |
| A later read goes backwards. | Monotonic reads | Remember the last version the actor read and exclude earlier ones on subsequent reads. |
| An actor misses its own write. | Read-your-writes | Keep the actor's last write as a lower limit. Another actor's later write can still be missing. |
| A reply appears before the message it answers. | A consistent prefix of a log ordered by dependency, or causal consistency | Keep the dependency across the records or copies involved. |
| Two replicas each accept a conflicting write and one disappears under last-write-wins. | A single leader per key can exclude independent acceptance. Version tracking and a merge can preserve both contributions. | Keep concurrent versions separate until the stated conflict rule resolves them. |

For a copy of one ordered history, allow any committed version consistent
with the guarantees. Without a freshness guarantee that can be the
earliest retained version. Bound the versions kept. If the design leaves
open which copy authorises a decision, compare journeys in which only
the copy differs. Record any guarantee the claim relies on as a premise.
A stale value shown to a [person](world.md#person) can reach the machine
again in a form submitted later.

A cache can remain stale even after a successful invalidation. A reader
finds no cached balance and reads £6 from the store. A writer commits £0 and
invalidates the cache. The reader now fills it with £6. The old value
can survive until expiry. An invalidation log alone cannot distinguish
this history from a reader that fetched £6 from a lagging replica after
the write. Trace the fill from the store read to the cache write. Record
which copy supplied the value and how far it had replayed at the read.

## Faults and explanations

Choose a [fault](slot.md#fault) that removes the protection the claim
needs in one action. If the worker compares versions at completion,
remove that comparison. Seek two distinct charges, two reads of the
same version and both replacements committed. To test the rule against
a repeated credit, keep the version check, deliver the same charge
again after the first commit and remove the test for prior application.
The second worker now reads the latest version. A version check can
succeed on both writes.

Other faults can omit a lock test, a search or a uniqueness check,
allow a conflicting commit, leave an input available for reuse or
let a decision read a copy. On TLC a fault substitutes `Fault` in one
`Actions` row. On Alloy it replaces that action's predicate wherever the
model calls it. A fault cannot add a step, target a `Misbehaviours` row
or split a read and write modelled as one action. If removing a lock still
leaves no interval, report the missing step. If a unique constraint
still prevents the second credit, name that defence. Removing both
would leave the developer unable to tell which one the claim needs.

Look for a violation of this claim's own property, with the type
invariant intact on TLC. In an [explanation](explain.md), name the
first step the stated isolation or another premise would prevent.
A transaction reading a later commit through a fixed snapshot points
to the model. An observed lost update at a level that excludes it calls
the premise into question. When the reads and writes are permitted,
check the property against the loss. If the model and property are
faithful, describe the finding in the developer's words and identify
a mechanism or stronger isolation that would prevent it.

Recommend considering related surprises together when the same mechanism
fails. Forma groups open surprises for a ruling through shared premises
in the claims' `Rests on`, including store and choice premises, or through
traces taking misbehaviours of the same world row. The developer can
rule several waiting decisions together. Naming the same anomaly has
no effect on grouping (decisions contract §rulings).

## Sources

- Berenson and others, [A Critique of ANSI SQL Isolation Levels](https://arxiv.org/abs/cs/0701157).
- Kleppmann, [Hermitage](https://github.com/ept/hermitage).
  See the insert tests on [PostgreSQL](https://github.com/ept/hermitage/blob/master/postgres.md#anti-dependency-cycles-g2)
  and [Oracle](https://github.com/ept/hermitage/blob/master/oracle.md#anti-dependency-cycles-g2)
  and the read skew tests on [MySQL](https://github.com/ept/hermitage/blob/master/mysql.md#read-skew-g-single)
  and [SQL Server](https://github.com/ept/hermitage/blob/master/sqlserver.md#read-skew-g-single).
- MySQL 8.4, [Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html),
  [Consistent Nonlocking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)
  and [Locking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html).
- Microsoft, [SET TRANSACTION ISOLATION LEVEL](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql),
  [Snapshot Isolation in SQL Server](https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/sql/snapshot-isolation-in-sql-server),
  [Key-range locking](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17#key-range-locking)
  and [Deadlocks guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide?view=sql-server-ver17).
- Microsoft, [Transactions in a dedicated SQL pool](https://learn.microsoft.com/en-us/azure/synapse-analytics/sql/develop-transactions)
  and [Key constraints in a dedicated SQL pool](https://learn.microsoft.com/en-us/azure/synapse-analytics/sql-data-warehouse/sql-data-warehouse-table-constraints).
- PostgreSQL, [Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html),
  [Serialization Failure Handling](https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html),
  [Index Uniqueness Checks](https://www.postgresql.org/docs/current/index-unique-checks.html)
  and [Advisory Lock Functions](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADVISORY-LOCKS).
- PostgreSQL, [Hot Standby](https://www.postgresql.org/docs/current/hot-standby.html)
  and [Caveats](https://www.postgresql.org/docs/current/mvcc-caveats.html).
- Oracle Database 19c, [Data Concurrency and Consistency](https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/data-concurrency-and-consistency.html)
  and [SQL Processing for Application Developers](https://docs.oracle.com/en/database/oracle/oracle-database/19/adfns/sql-processing-for-application-developers.html), §8.6.3.
- CockroachDB, [Transactions](https://docs.cockroachlabs.com/docs/stable/transactions)
  and [Read Committed Transactions](https://docs.cockroachlabs.com/docs/stable/read-committed).
- Jepsen, [Serializability](https://jepsen.io/consistency/models/serializable).
- Meta Engineering, [Cache made consistent](https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/).
