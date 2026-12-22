# Changelog

## 0.4.0

- Components keep properties and assumptions beside their behaviours.
- Results show the exact property that was checked, what cut the search
  short and the fault that breaks the property.
- Theories use format 4.

## 0.3.0

- Keep component behaviours, claims and executable theories in `forma/`.
- Spock 0.18.0 checks formal models and tests running code against them.
- The CLI and Explorer trace claims to findings and named runs. They show
  what needs review when code, models or Checks in Intent 0.4.0 change.

## 0.2.0

- Use Intent 0.3.0 to select Checks for a change and link them to formal
  examinations.
- Create standalone examinations, track revisions and optionally link
  them to Intent Checks.
- Check models with TLC, Alloy or Spock, simulate with Quint and prove
  properties with Spock and Z3.
- Follow a shared claim across models in Explorer. Compare its meanings,
  assumptions and evidence.

## 0.1.0

Initial release.

- Agents restate your design and model it; TLA+ and Alloy search every state
  the models allow, within stated bounds, for one where a claim fails.
- You confirm the restatement and rule on each fault, shown as steps in your
  own terms. What holds is computed from the runs and your decisions.
- The `forma`, `forma-explorer` and `forma-toolchain` commands, from the npm
  package `@methodologies/forma`. The pinned toolchain is fetched once.
