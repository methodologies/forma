# Writing a theory

For an existing investigation, use `forma guide using` to read a result
or `forma guide agent` to assess a change. Use `forma guide flows` to
choose a single task and see its inputs and stopping point.
To find a response in the software, start with `forma system`
and `forma component ID`.

A shopper presses **Pay**. The server accepts the purchase, but the
reply never reaches the browser. To recognise a retry, the server
needs to remember the request key. A developer about to shorten
that retention period needs to know how late a retry can arrive.

Write the account that developer will need. A **theory** keeps a
decision with the evidence behind it and the circumstances that
would change it. Start with the shortest history that could break
the promise. Here a single retry could put two orders on the bill.

Use `forma guide base` to work through this case in an empty folder.
For changes to an existing theory use `forma guide using`. The steps
below start a new theory in your project.

Use declarative titles and framing by default. Name the concern in
the title. Give each experiment a statement someone could challenge.
Put your conclusion in a finding. Leave an unknown explicit, for
example “The longest possible retry delay is unknown.”

## Choose a home

Run `forma areas` from the project. Confirm the root before writing.
Use `--project DIR` to set it explicitly. Run `forma system` to locate
a participant or exchange. Read `forma component ID` for the responses
that component owns. Follow `forma system ID` for interactions and models.
If there are no declarations, try `forma view --tree` and `forma map THEORY`.
A theory belongs with the code whose changes should prompt a review.
It can span several components.

For the server, start with the behaviour “A retry after a lost reply”.
An author can investigate that behaviour directly. Give “At most one
purchase per key” its own claim only if the team will keep asking
designs to meet it. Keep a prediction about one simulated delay in the
experiment. See `forma guide accounts` for the files and links to Intent.
The component account works on its own, including before the first model.

A project can offer different routes to the same decision.
Look for components and domains in `forma view --tree`.
Choose the existing routes that lead to the theory. Use
`forma guide navigation` to organise them in `forma/view.json`.
For an independent program with its own agreement, run `forma root`
in that program before adding theories. Describe what the host
must provide in local premises.

From the folder that owns the code, try
`forma init retries "Request keys across retries"`.
Use the path in the reply, usually `forma/retries/theory.json`.
In projects with component accounts or a `theories/` folder the new
file is `forma/theories/retries/theory.json`. Put the situation in
`context`. State what can go wrong, who could observe it and what
decision depends on it. A title and context are enough to begin.
Use the selector `api/retries` to distinguish
theories in different areas.

## Locate the behaviour

Give the exchange a name when the decision concerns several
participants or depends on the boundary between them. In
`forma/system.json`, identify who sends a request, who receives it
and what crosses that boundary. The [client and server exercise](../base/navigation.md#the-client-and-server)
also ships with `forma guide navigation`.

In an existing theory add `"about": ["submit"]` to the header once
`submit` is declared. For a new theory use `init` with `--about submit`.
Let a model override this scope if it explains only one interaction.
Refer to an existing Intent Blueprint or Description for context.
If an edit should prompt review, name the file in `watch` or name
the record as a dependency of a Check link.
See `forma guide system` for the difference.

## Make the claim executable

1. Choose a distinction the software must preserve. Describe the
   smallest history that could erase it. Include a failure between
   operations that can commit separately. In Spock, model the steps
   and the property that would exclude the bad history. See
   `forma guide model` for files and a complete declaration.
2. Put the source in `specifications/`, `designs/` or
   `implementations/` according to what it describes. List it under
   `models` in the header. Say whether it represents an existing
   program, a proposal, a prototype, an alternative or a fault.
   Use `vocabulary.json` for terms, premises and references to their
   source. Name a circumstance that would break each important premise.
3. Give each search or proof a file under `analysis/`. Write a
   `statement` such as “The server applies the change at most once
   across both attempts.” Give the scope, assumptions and limits of the
   result. Use `forma guide checks` for the fields. Seek a history
   that reaches the retry. Then make the server apply the change
   without recording the key. Check that the property catches the
   second order. See `forma guide investigate`.
4. With Spock 0.18.0 available, run `forma trial retries` to try the
   experiments without saving results. Inspect the paths and rejected
   cases. A witness that never reaches the retry tells you little
   about the lifetime of the key.

The deliberately faulty server should produce a counterexample.
Give that experiment a `fault` control naming the exact property it
must violate. For a separate investigation that aims to reproduce a
known failure, `"expect": "counterexample"` accepts any violation.
For the server that should prevent duplicates, keep the default
expectation and investigate any counterexample. Read
`forma guide evidence` for the results.

## Follow the decision

**Refinement.** A database can commit an order and record its key in
separate steps. A simpler specification may treat both as a single
action. Name the specification and the mapping from detailed states.
Identify which changes disappear and why. Give each comparison its
own experiment under `refinements/`. Try a design you expect to break the mapping.
See `forma guide refinement`.

**Conformance.** Record what a test can actually see.
Put a trace experiment under `conformance/`, or let Spock drive an
implementation. Name the observed component in `program`. A test can
challenge a proposal with observations from the current app.
Inspect the raw observation for omitted distinctions.
Inspect the driver or recorder and its effects before authorising
execution with `--allow-exec`. To compare fresh recordings see
`forma guide observe`. For drive tests see `forma guide implementation`.

**Commitments.** A promise to retry safely for 24 hours requires
evidence about time. A model that counts attempts alone leaves the
deadline open. Record what the experiments contribute to a Check in
Intent or propose a commitment for the team to decide. See
`forma guide intent` for both directions.

## Leave a conclusion someone can challenge

For the model experiments, use `forma run retries --name lost-reply`
to keep the results together. If you have added drive tests, select
the model experiments by ID or authorise the whole batch after
inspecting the code.
Name the distinction a reader will need later. An expected fault
can be decisive evidence. Read the native answer, assumptions and
unexamined cases before drawing a conclusion. Use `forma find` to
name the conclusion, the experiments behind it, your reasoning and
what would reopen it. See `forma help find` for arguments.

Run `forma handoff retries`. A colleague shortening retention should
be able to see whether a retry after expiry is possible, and which
evidence about client delays is still missing. State any such limit
in the finding.

Check `forma runs retries` for the role of each saved run and
`forma prune retries` for superseded files. If a result explains why you
abandoned a design, use
`forma keep retries NAME --because TEXT` while the file is still
available. Commit the sources and the records together.

Use `forma help guide` for all topics, `forma help COMMAND` for a
particular operation and `forma guide agent` for an agent assignment.
