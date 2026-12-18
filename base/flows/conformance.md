# Conformance compares observations with a model

**Decision.** The worker model preserves one acceptance. Establish
which program has actually been exercised.

**Read.** In `forma/occurrences/conformance/` compare `restart.json`
and `drive.json`. Follow the driver to `prototype/delivery.mjs`.
Compare with the scheduler in `forma/attempts/conformance/one-call.json`.

```sh
forma --project . read occurrences restart --run worker-restart
forma --project . read occurrences drive --run worker-restart
forma --project . read attempts one-call --run retry-after-stop
```

The first result checks a saved recording. The second drove the
prototype through twelve seeds. The third drove the app’s scheduler
against a model predicting suppression. The scheduler sent again.
Two requests and one provider acceptance can coexist.

**Write with authority.** In `conformance/ID.json` name the observed
fields and their source. Use a `trace` experiment and a recording for
a known history. Use a `test` experiment and a driver for model-based
testing across generated actions. Reset between episodes. Read the
result from the program. A driver computing the predicted answer can hide
a fault. Declare the watched inputs. Inspect the adapter and isolate
its data. Running a driver or recorder needs separate permission.

A trace trial reads the saved file. With a declared recorder,
`forma observe THEORY ID --allow-exec` collects fresh events and
leaves the recording untouched. Review the difference before replacing
the file. For a drive test, `forma trial THEORY ID --allow-exec`
generates calls against the program without saving a run.

**Stop.** Report the program, fields, histories and first disagreement
or scope of agreement. Identify inferred fields. Keep the original
failing episode distinct from attempts to shorten it. These samples
leave the deployed system and unobserved events open.

See `forma guide implementation` and `forma guide observe`.
