# Move a theory between components

An area's owner supplies the base for local watches, recorders and
drivers. The `project:` prefix keeps a shared path at the project root.
A move of the whole component can preserve evidence. Keep the theory
name, local file names and their contents together. `read` identifies
the earlier location of a matching run. Historical records retain
their original paths. If an input has changed, review it at the new
location.

Run `forma areas`, `forma impact OLD NEW` with both file paths and
`forma review` from the common project boundary. Use the [listed
declarations](review.md#follow-a-moved-file) to locate each watch and
binding. Keep sealed records byte-for-byte. Update the files that
declare the work.

- If a component changes area, move its declaration and
  [account](../../spec/accounts.md#the-smallest-account) together.
  A scheduler declared in `app/forma/system.json` needs its account
  at `app/forma/components/scheduler/`. Move the entire folder,
  including any sealed `intent.json`. Check `files` on the declaration,
  behaviours and claims. A file left at `src/scheduler.js` at the
  project root now needs `project:src/scheduler.js`. Check the result
  with `forma component scheduler` and `forma review`.
- Edit full imports and `project:` paths that point inside the moved
  component. Update a renamed local path in the declarations that
  use it. Inspect a binding in the new file before relying on it.
- When two theories move together, a full import between them still
  needs its new address. An unchanged model check can then need
  review because the imported meaning has a new address. A drive
  test that also watches a file through the imported theory needs
  a new run if the watched path changed. Replaying its old requests
  can still help you compare replies.
- A different driver path or test name stops replay. To reproduce the
  old test, use a checkout with the old declarations and driver.
  To test the new location, update the drive block and the experiment
  together and run the test again.
- Follow a citation to its new address. Revise the finding through
  `find --replace`, giving its complete list of `--from` references
  with the corrected paths. Review its dependants in turn.
- When Intent moves, first verify that the new collection resolves
  its code and tests. Read the saved words with `forma context ID`
  before changing any reference. Update `root` on the affected
  references in `system.json`, `component.json`, behaviours and
  claims. Give the project-relative directory containing `intent/`.
  A component account defaults to `.` even when a nearer collection
  exists. Review each component’s references with `forma context ID`.
  Save the reviewed wording with `forma context ID --save`. This
  leaves the theory links at their original addresses.
- For each link to the moved collection, inspect the Check with
  `handoff CHECK --intent-root NEW`. Read the saved link and its
  `relies` list with `handoff THEORY --json`. At a new address there
  is no link to renew. Give `link` the new `--intent-root`, `--because`,
  `--on`, `--limits` and every applicable record in `--relies`.
  Omitting the last option starts with no dependencies. Verify the
  new link before `unlink THEORY CHECK --intent-root OLD`. Use `.`
  for the project root. If the new collection belongs to a different
  owner, the original link may still be needed.
