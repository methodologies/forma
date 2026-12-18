# Evidence and interpretation

The [theory](checks.md) supplies the claim under test. The native engine
supplies the answer. [Forma](SPEC.md#scope-of-a-result) keeps these
together and separates them from a reader's inference.

## Runs

Run only trusted models, drivers and recorders. A read never installs or starts
a tool. Use Spock 0.18.0 locally with a fixed source root and no
project configuration. For proofs use Z3. Run against copies of the
specified native files. Inspect the selected model and operation
before accepting a report. Refuse a missing tool, malformed report,
wrong target, tool error or interrupted command. Native expectation
flags cannot turn a violation into a proof.

Keep the build, tool versions, timestamp, declarations, native sources,
observations, file hashes and full reports with the run. A single
run can answer several experiments. Store it as one named JSON file
with a [SHA-256 digest](#record-bytes). A trial uses the same reporting
rules without adding a run. An alternative source or target in a trial
changes only the in-memory inputs.

A check uses exact explicit search. Name the properties and fairness
assumptions in the lowered model. Require the complete lists of selected
properties, the deadlock setting and fairness, including empty lists.
Reject an unrecognised model field or a reference that cannot be resolved
in the selected program. Label simple reachability and temporal
forms from their operators. A list of selected properties records the
scope of the experiment. Read the native outcome and any unchecked items
before attributing a result to any member of the list. Distinguish a reached witness
from a completed search without a violation. Preserve the action,
state and arguments of each step, multiple witnesses, loops and
partial observations. Preserve integers exactly. Incomplete or
unchecked requirements must remain visible. A failed induction step
can be unreachable. A proof succeeds only when all its nonempty
obligations are discharged and nothing remains unchecked.

## Refinement

Use `check` on a native model with a `refines` clause. Require the
selected model's lowered obligations to contain the named
specification and mapping. Keep both sources with the result. An
ordinary invariant violation in the same search is not evidence
that the mapping failed. Follow the native violation to its name.
A completed check applies only to the declared mapping and scope.

## Implementation

`observe` runs one or two trusted recorders from the same theory
with explicit permission. Start each at its area owner, or at the
project root for a `project:` entry. Use no shell. Supply the same
temporary environment as a drive test. Require UTF-8 NDJSON
on standard output. Reject invalid events. Compare action, arguments
and observed state against the saved file when readable and between
fresh recordings when two were requested. Identify the first differing
step and changed fields. List any required fields missing on a line.
A missing or malformed saved trace leaves the fresh observation available.
The recorder can have side effects. Forma writes no run or trace here
and makes no claim about agreement with a model.

`trace` checks one recorded NDJSON history. Retain the recorded fields
separately from the matching model path. Report the first divergence,
missing coverage and unobserved fields. Each recorded line needs a
`state` object. A required field missing from any observation makes the
answer inconclusive, even when a model path fits. A generated trace supplies
a candidate history. Its provenance is the model.

Keep two lists apart. `missing` identifies required fields absent
on at least one line. `native.coverage.missing_fields` identifies
model fields the recording never supplied. Report `native.most`, when
available, as `peakCandidates` in a reading. It counts the largest
set of candidate states at any step. It cannot identify a particular
step, count complete histories or establish which history occurred.

A recorded step that the model cannot follow gives `diverges`. A
named invariant or step property may instead fail on a path that the
model can follow. Report `counterexample` with the property and input
line. The violating line follows the matched prefix and belongs to
the native path. Later observations have no inferred state from that
path. A missing required observation still makes the overall answer
inconclusive. Keep the native violation visible in that case.

`test` runs Spock's drive protocol against the declared adapter only
with explicit permission to execute code. Capture the requests and
responses in order, including attempts during shrinking. Preserve
the test configuration, seed range, coverage and native disagreement.
Show the original failing episode first. Keep the actual order in the
transcript. Replay all exchanges, the failure with `--failure` or one
numbered episode with `--episode N`.

With all required fields present, `ok` gives `matches` and `diverges`
or `refused_enabled` gives `diverges`. A missing field or another
completed test outcome gives `inconclusive`. In particular, a named
invariant or step property can fail on a path the driver and the
model share. Keep the native failure visible and direct the reader
to check the model independently. An expected disagreement still
requires a divergence. Preserve `failureEpisode` when the transcript
identifies the original failing seed, even for an inconclusive result.
Only a recorded failure episode supports replay with `--failure`.

Where a selected trace or drive answer reports a failed property,
give the name in `violation` in the experiment reading and handoff.
Include the input line for a trace. Name the violation in the review
action on an unexpected answer. Derive it from the native report.
A trace that expects `counterexample` can meet that expectation with
any named violation. Inspect which property failed.

A replay must use the recorded requests. It requires the same test
name and declared driver path. Report the theory, experiment, run
and whether selection was explicit or used the [current
reading](#selection). Launch the current program at that path with
the saved runtime and literal arguments. A shared entry runs in the
project root and a local entry runs in the current component. Report
these settings and the project-relative working directory in `launch`.
Report the current project-relative entry path and its SHA-256 at
preparation as `driver.path` and `driver.hash`. Include the recorded
digest as `driver.recordedHash`. An unchanged entry tells us nothing
about changes in its dependencies. Watching a source file records its
identity but establishes no relationship between the source and a
compiled executable. Forma issues no build command.
Replay does not consult Spock for a revised drive block. State which
fields the recording required, the saved outcome and which inputs
changed.
Identical replies do not renew the run or resolve a disagreement.
A seed on its own need not
reproduce the order. A finite set of matches cannot establish general
conformance. The observation ends at the fields the driver actually
returned.

## Findings

A finding names the experiments used, a conclusion, the reasoning and
what would reopen the conclusion. Pin each basis to a specific run and
interpretation. Each pin gives the experiment ID, run name, digest
of the complete run and outcome. Resolve the basis from that answer.
A missing run, a digest mismatch, a different outcome or an absent
answer reopens the finding. Mark the citation unavailable in both
directions. A different run with the same name cannot supply its
scope or support a draft. A finding or review reserves each name it
cites, even when the corresponding file is missing.

A new finding requires a selected answer in the `current` or
`unexpected` [state](#states-of-an-experiment) for every experiment
it cites. An inconclusive answer can document why a claim remains
open. The citation preserves that outcome and the experiment still
needs attention.

An author can give a finding a direction on a [component claim](accounts.md#investigation-and-evidence).
Store `supports` and `challenges` as lists of component claim addresses.
Omit empty lists. Each address must occur on a selected experiment.
A finding can also stand alone. Never infer a direction from a model
result, a matching recording or the author’s expected outcome.

An Intent link can precede execution and stores the relevant basis
directly. Keep the finding available even after the experiments
change. A later run by itself cannot renew a finding. The author may
replace it after reading the new evidence. Do not silently promote
a finding to a software requirement or a claim about an unobserved
implementation.

## Citing another finding

A conclusion can depend on another conclusion, including one held in
a different area. Keep local experiment pins in `--on`. Use `--from`
for additional findings separated by commas. Each argument takes
the form `THEORY#FINDING`. Resolve each [theory selector](project.md)
against the whole project, even when `--area` narrows the destination.
For example, `delivery#retention` requires a unique theory name.
`./delivery#retention` selects the root. `api/delivery#retention` and
`api/forma/delivery#retention` both select the theory in `api/forma`.

Save the full theory key, finding ID, conclusion and digest of a
current finding. Refuse ambiguous names, duplicate addresses after
resolution and cycles. A replacement retains the citations unless
the author supplies new ones or `--clear-from`. Read a stored key
literally. A missing source cannot be replaced by another theory
that now has its short name.

Resolve even a citation outside an area selection. Keep the earlier
words visible when the cited finding changes. Reopen dependent findings
when the source changes, needs review or becomes unavailable. Follow
these references transitively. An absent or damaged source leaves the
dependent theory readable. This relationship transfers no experiments,
software observations, proof obligations or Intent authority.

## Review

Separate executable identity from interpretation. A comparison of the
operation, target, input sources, execution parameters, Spock version
and execution protocol selects a matching run. The Forma build
identifies the writer. A new build alone leaves the evidence current.
A drive test also depends on the driver and
declared implementation bytes. If there is no match, show the previous
answer as history. Reverting the inputs can restore a match.

When a component moves, compare its current inputs under the local
address in the saved basis. Resolve the actual files at their current
addresses. Only the owning folder can differ. Preserve the local
theory ID, relative names, contents, meanings and relationships
between watched files. External model references, shared `project:`
paths, citations and Intent collections retain their explicit addresses.
Show the earlier theory address in `recordedAt` for matching results.
Use current addresses for review. Keep sealed records unchanged.

Changes to the experiment's meaning, premises, watched pages or model
interpretation call for review even if the native answer still matches.
For a trace, compare the recorded set of observed state fields with
the most recent different set. When the fields change but the
scope, assumptions, limits and premise meanings remain unchanged,
show the added or lost fields and require review. Repeating the
recording cannot dismiss this prompt. An explicit review at the same
interpretation and field set ends this comparison. Include that
earlier review in `fieldReview` when a later trace uses it. Keep a
matching confirmation visible when the earlier comparison leaves
the reading. The review makes no judgement about the truth of the
words or a later native result.

A changed provider implementation can leave a model proof intact.
A new run does not renew a Check link. A changed Check does not erase
a counterexample. A changed interpretation or different evidence
on the same execution inputs reopens a finding. A repeat with the
same evidence leaves the original citation current. Look at every later or parallel
execution on those inputs. A subsequent match cannot erase a
disagreement. In `disagreements` give the experiment ID and run
named in each such reason. Compare drive inputs across component
moves when deciding both which findings reopen and which runs to
retain. Expose all outstanding work and reasons to the reader.

Apply the current reporting rules to the selected native report and
any recorded replies. A disagreement about the outcome, missing fields
or failing episode makes the answer stale. Compare the actual tool
versions, properties, fairness, native facts, test configuration,
episodes and coverage. Omit elapsed seconds, test rate, the replay
command and rendered diagnostics from that comparison. Preserve them
in the original report. Reading requires no installed solver. A proof
names the Z3 version it used. A different Z3 version in a later proof
is a change to the evidence.

For a stale experiment, compare the most recent recorded model inputs
to the current ones under the same qualified model ID. If the source
text changed, identify the first differing line in each such pair.
Keep the run, both paths and bounded excerpts together. This locates
the first edit. Read the full sources to assess the change. No text
comparison can extend an earlier answer to a new model.

A file outside the declared dependencies may still matter. Hashes
cannot detect a change in an external provider's behaviour or decide
that a model is faithful. Review the boundaries deliberately.


## States of an experiment

Compute the state on each reading. Changes include moving a declaration,
checking out an older file, merging a branch and restoring a missing input.
These are decisions to make in order. The first applicable exit determines
the state a reader sees.

```text
      current declaration
               │
      resolve the inputs ─────────── missing or invalid ───► blocked
               │
         select evidence ─────────── no saved result ─────► unanswered
               │
      match the execution ────────── no match ────────────► stale
               │
   check the matching facts ──────── conflict or a report
               │                     read differently ───► stale
               │
     compare interpretations ─────── needs judgement ─────► review
               │
     apply the expectation ───────── different outcome ───► unexpected
               │
               └─────────────────────────────────────────► current
```

A change in reporting rules matters when the saved answer disagrees
with the present reading of the native report. See [selection](#selection)
for conflicting answers from independent branches.

| State | Show the reader | Next action |
| --- | --- | --- |
| `blocked` | The broken input and declaration | Repair the reference or restore the file. |
| `unanswered` | The statement and its scope | Try the experiment. Save an answer when useful. |
| `stale` | The mismatch and any previous result as history | Examine the change. Resolve parallel histories before saving a new comparison. |
| `review` | The recorded result, earlier meaning and changes | Reconsider the interpretation. Confirm it only if the evidence still applies. |
| `unexpected` | The expected and actual outcomes | Inspect the property, history and program. A change to the expectation needs its own reason. |
| `current` | The result, its conditions and limits | Use it within those limits. A counterexample can be current. |

The experiment can need both review and a different outcome. Keep
both reasons visible. Confirmation only settles the interpretation.
The expectation still applies on the next reading. The absence of a
matching run never implies that an experiment passed.

A **finding** can be current or need to reopen. A **Check link**
can be current or need review. Each has its own recorded basis.
The state of an experiment alone cannot settle either one.

```text
    edited premise ────► experiment in review ──► reconsider evidence
          │
          └────────────► dependent finding reopens
                               │
               confirm the reason or revise the finding

    changed Check ─────► link in review ────────► interpret the new words
                               │
                   renew or replace the link

    changed view ──────► new routes to the same evidence
```

A broken seal prevents reading the theory. Report the issue at
that boundary. Do not fill the gap with a result from another theory.

## Confirmation

`forma confirm THEORY KIND ID --because TEXT` records one considered
judgement under the theory's write lock. Optional `--by NAME` names
the reviewer. A name is attribution alone. Keep the reason and the
changed inputs visible. No confirmation runs code, changes a native
report, applies a Check or confirms another judgement.

- **experiment** requires a changed interpretation and a matching
  execution. Store the reviewed statement, scope, assumptions and
  limits, reason, changes, run ID and digest and current interpretation
  fingerprint in `reviews/ID.json`. Replace any earlier review of the
  same experiment. Apply it only to this exact run and interpretation.
  An unexpected result stays unexpected. For several experiments with
  [one shared change](#one-change-to-several-experiments), name each
  experiment covered by the judgement.
- **finding** requires a reopened finding, available citations and
  current interpretations. Keep the conclusion, reasoning and
  reopening condition. Pin the same experiments again. A changed
  verdict or cited conclusion requires `find --replace`. Review
  the source findings first. Keep the earlier pins and digest
  with the review note. Preserve each pin’s copy of the accepted
  interpretation in `review` or a judgement on observed fields in
  `fieldReview`. The copy survives removal of a superseded review.
- **link** requires a link in review and an unchanged Intent context.
  Identify it by Check ID, using `--intent-root` to resolve ambiguity.
  Keep its scope, dependencies and reason. Refresh the bases and
  retain the previous digest with the note. A changed Check requires
  a new assessment. Use `link --renew` if the reason survives or
  `link --because TEXT` for a revised explanation. Both forms
  [replace the experiment list and limits](checks.md#intent).

When a review settles a field change or a disagreement, identify
each comparison named in its reasons under `compared`. Give the
experiment ID, run name, digest and outcome. Reserve each such name
while the judgement survives in a review or a finding, including a
copy on an earlier pin. A run name in prose creates no reference.

A finding confirmation carries the immediately preceding pins and
their experiment judgements. A second confirmation replaces the first
note. Only references still in the current files reserve names. To
retain an older exchange, keep its run. To retain a review filed on a
different run, check that run’s uses too.

Commit reviewed records with their supporting inputs. Version control
keeps prior revisions of a judgement. A refused confirmation writes
no record.

## One change to several experiments

A maintainer can confirm one interpretation of a changed dependency
for several named experiments in a theory. Keep every experiment’s
review separate. `review` can group the experiments in `shared` while
retaining the individual work items and their instructions.

Compare the complete set of changes from each saved answer to the
present reading. For every changed model, subject, system entry or
watched file require the same identity and the same before and after
hashes. Matching paths or explanations alone are insufficient.

Each experiment must have an unambiguous matching result, still meet its
expectation and need review only for those changes. Consider edited
experiment declarations, moves, changes to observed fields and
parallel choices separately. A group identifies a common change.
Read each claim before deciding which ones still hold on that basis.

`confirm THEORY experiment ID ID… --because TEXT` checks all named
experiments under the theory’s writer lock before saving any review.
A refusal leaves the reviews alone. Then install each named review as
one complete record. An interruption during installation can leave
some reviews saved. Read `review` again before resuming. Omitted
experiments, findings and links remain independent.

## Selection

Use `trial` while changing a model. Save a result that explains a
decision with `run THEORY [EXPERIMENT…] --name NAME`. Name the
experiments that belong together, once each, in the order to run
them. Omit the list for the whole theory. A temporary source or
target can vary one experiment in a trial. Choose a run name such
as `receipt-expires-before-retry`. Use `--keep TEXT` to say why
a particular result should remain useful after it is superseded.
Names belong to one theory. Never overwrite a run. Independently
saved records with the same name can conflict even when the results
agree. Preserve one intact file at that address and resolve the
[other references](../docs/how-to/review.md#recover-from-a-refusal).

A run follows the records it could see when execution began. It can
answer a different set of experiments from its predecessors. For each
experiment select the runs matching its execution inputs, or all
available answers if none matches. Among these candidates, discard
from consideration any run followed by another candidate. A single
remaining run supplies the answer or, without an input match, the
previous result. Reverting a source edit can restore a match.

Runs saved independently can both remain. List their names in
`parallel`. If they match the execution inputs but disagree on facts
or interpretation, require a fresh run. Preserve a finding's need
for review even if a later repetition agrees again. For equivalent
results the reading can cite a representative. An explicit comparison
or replay always uses the named result. Without a selector both
commands follow this reading and require a choice among parallel
answers. No driver runs while that choice is open.

## Retention

The unit of retention is the complete run. Use `forma runs THEORY`
to see the reason each run stays in the reading. A source change,
a new result or a review can change that selection.

```text
  trial ─────────────────────────────────────► no saved record
  run --name ───► saved ─────► retained in the reading
                     │              │              ▲
                     │              │ no remaining │ inputs revert
                     │              │ use          │ or a use returns
                     └──────────────▼──────────────┘
                            eligible for removal
                                    │
                            prune --apply PLAN
                                    ▼
                              file removed
```

Keep the selected answer for each experiment, including a previous
result when no execution matches, parallel answers and evidence
behind blocked experiments. Keep a named contrast, each current
citation, the basis of each active experiment review, any disagreement
that bears on a finding and the comparison behind a change of
observed fields.

Only a single `current` answer whose run records the reviewed run
as a predecessor can supersede an experiment review. Match the
original run name, digest and experiment. Keep a review that still
explains the observed fields of a trace. An unexpected result
or a save on a parallel branch cannot displace a review. Removing
an experiment leaves its review in use until an explicit release.
Any other use keeps the run and its reviews together.

A revert can leave a useful counterexample outside the reading.
While its file exists, `forma keep THEORY NAME --because TEXT`
brings it back as a contrast. Under the theory’s writer lock it adds
a reason without changing the run, the answer selected for any
experiment or the basis of a finding. Fail if the run is missing or
already has a reason. An explicit contrast stays visible even if
its experiment is removed.

A finding confirmation keeps the earlier names, digests and outcomes.
Retain the earlier file for that comparison if its result facts differ
from the new ones or the two answers cannot be compared. When the facts
agree, the earlier name remains reserved by the confirmation even if
the file leaves the reading. A settled comparison in `compared`
also reserves its name without requiring its full run. Keep that run
as a contrast to preserve the details. Other uses still protect it.

Check the proposed reading again without the candidate runs and
the reviews listed for removal. If that changes the experiments,
findings or links, keep the files.

Omit superseded runs from ordinary readings, including live and
exported readers. Until removal the CLI can still read a file by
exact name. `forma prune THEORY` previews eligible files. Add
`--release NAME` to consider a single run. This sets aside its
contrast reason and reviews for experiments whose declarations
are gone. For each such review require an exact match on run name,
digest and experiment ID. A blocked experiment still has a
declaration. Every other use still protects the run.

An experiment keeps its identity across revisions through its ID.
Using the same ID again in this theory counts as a revision, even
after an absence. A different claim needs its own ID. A move to
another theory leaves the original without that experiment.

Preview writes nothing. Return `removable` with each name, digest,
result and any separate contrast digest. List the `reviews` to retire
with their experiment IDs, reasons and digests. Mark a review of a
removed experiment with `experimentRemoved: true`. When a declared
experiment has different wording, include the reviewed statement in
`previousStatement` if available. The opaque `plan` identifies
that exact set in this checkout, theory and `--release` selection.
Print a command with `--apply PLAN` when there are files to remove.
Check that Git holds any history worth recovering before using it.

Only `--apply PLAN` removes files. Under the writer lock recalculate
the selection and compare it with the preview. A new candidate, a
new use, a different file under the same name or a changed contrast
can invalidate a plan. Refuse any mismatch before deleting anything.
Recheck the reading and paths before removal. Remove a separate
contrast record and any listed experiment reviews before their run.
Report the files removed. Forma never commits evidence. Removal
can be interrupted between files. Check the remaining files against
the preview and inspect the reading again before a new attempt.

## Record bytes

A record has its own `format` of 1 in every theory. Keep the
local theory name in `theory`, the directory name in `kind` and the
filename without `.json` in `id`. Record the UTC time in `at`. The
key of a link is SHA-256 over the UTF-8 collection root, one zero
byte and the UTF-8 Check ID. Findings and runs use their authors'
chosen IDs. A run name starts with a lower-case ASCII letter and
contains at most 64 lower-case ASCII letters, digits and hyphens.

Save `after` with the sorted, distinct SHA-256 digests of every run
present in this theory at the start of execution. An absent file
can have been removed intentionally. Order available runs by those
dependencies, taking the first ready name in UTF-8 byte order at
each step. This tie-break gives a stable display order. It gives
independent events no causal order. A saved `keep`, if present,
holds the author's reason. For a reason added later, store a sealed
`contrasts/NAME.json` with the run name as `id`, the exact run digest
as `runDigest` and the non-empty reason as `because`. Allow only one
reason per run. A contrast whose run is absent or different blocks
the theory reading and reserves the run name. Restore the pair together.
At a same-name merge keep the chosen run and only its own contrast.
If the other branch's reason merged cleanly, remove that unmatched
record from the merge and leave it with its run in the branch history.
Never attach a reason to another result by name alone.

An experiment review needs its original run name, digest and experiment
ID. A missing or different run leaves the theory readable. Report the
review as blocked in `review` and include the conflict in `unmatched`
on `runs` and `prune`. Keep both files when present. Refuse to release
the affected run or overwrite the review by confirming the experiment.
Resolve the pair in Git as for a contrast, then assess the chosen run.

Keep records as JSON objects encoded in UTF-8 without a byte-order
mark. For the seal, replace the top-level `digest` with
the empty string at its existing position. Serialise with ECMAScript
`JSON.stringify(value, null, 2)`, including its object key order,
escaping and numeric spellings. Append one LF. Take SHA-256 over
those bytes and replace the empty string with the 64 lowercase hex
digits. Serialise again in exactly the same way. Readers must compare
the complete file, including whitespace and the final LF. Reject
duplicate object keys before accepting the record. An intact seal establishes
agreement with these bytes. It cannot identify who wrote them.

## Comparing two bases

For a fingerprint, sort object members recursively
by UTF-8 bytes of each name before compact ECMAScript JSON encoding.
Keep array order. Integer index keys still follow ECMAScript object
ordering. Hash that representation without a final LF. Never use a
fingerprint in place of a record seal.

An answer keeps the experiment declaration in `input.experiment` alongside
the other resolved inputs. Its `basis` has four members.

- `run` selects the execution protocol (`protocol` is 1), `spock`
  (the version), `solver` (`z3` for a proof only), operation, native
  target and entry file. List the source paths within the theory in
  UTF-8 path order, each with the SHA-256 of its contents. Include
  the mapping, test name, required fields, recording digest and driver
  path and digest when present. For a driver, include the watched files
  as `implementation` too. Omit absent members.
- `execution` is the fingerprint of `run`. A change here prevents a
  match even if the command would print the same result.
- `meaning` stores the fingerprint of `input.experiment` in `experiment`.
  Fingerprint each model declaration with its qualified identity and
  path, excluding source text. Include the resolved subject fingerprints.
  Preserve model and subject order from `input`. Sort watched files by
  the UTF-8 bytes of their project-relative paths and include their digests.
  With system declarations, add `structure`, the sorted IDs and hashes
  of participants and interactions, including endpoints and ancestors.
  With a [component meaning](accounts.md#investigation-and-evidence), add
  `account`. Order the records by the UTF-8 bytes of the kind, a space
  and the component address. Use `behaviour`, `claim` or `subject` as
  the kind. Fingerprint each record with its `kind` and `ref`, leaving
  out the local ID, file locations and Intent links. Keep those meanings
  in `input`. Omit empty `account` and `structure`.
- `interpretation` is the fingerprint of an object with `execution`
  and every member of `meaning` at the same level. A change in
  meaning alone calls for a fresh reading of the existing answer.

A [finding](#findings) locates this basis in the run it names. A Check
link stores the basis even if the team has yet to run the experiment.
