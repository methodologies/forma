# Glossary

## Examinations

| Term | Meaning | Contract |
| --- | --- | --- |
| Examination | A named investigation of one design concern. It can begin with prose alone and retain several models, revisions and runs. | [Commands](../../spec/checks.md#project) |
| Revision | One saved formulation of an examination, including the model sources, citations and runs for that version. | [Record](../../spec/checks.md#storage) |
| Authoring folder | The manifest `examination.json` and all native files supplied together to `save`. | [Authoring](../../spec/checks.md#attachment) |
| Subject | A named entity, state, action, claim, premise or model. The same full ID groups current definitions across examinations. Each retains its own interpretation and evidence. | [Subjects](../../spec/checks.md#subjects) |
| Meaning | What a subject denotes in one revision of an examination. The author gives it one definition there, even when several models represent it. | [Subjects](../../spec/checks.md#subjects) |
| Claim | A subject that states what should hold. The author can connect it to properties in a model. Each result applies to the question the tool examined. | [Subjects](../../spec/checks.md#subjects) |
| Model | A precise representation of selected aspects of a system. Its rules determine which behaviours the formal tool can examine. | [Tools](../../spec/checks.md#tools) |
| Binding | A literal term in a supplied file and the questions the author associates with its meaning. | [Subjects](../../spec/checks.md#subjects) |
| Transition | A declared move between two states by an action, optionally under a stated condition. | [Transitions](../../spec/checks.md#subjects) |
| Native question | An operation on a target in the tool's own language. | [Tools](../../spec/checks.md#tools) |
| Scope, assumptions and limits | The cases the author means to cover, the premises taken for granted and the cases left open. | [Question fields](../../spec/checks.md#attachment) |
| Run | One execution of a native question on a saved revision. Each completed batch adds a run for each selected question. | [Record](../../spec/checks.md#record-and-concurrency) |
| Native result | What the operation found, with the tool version, native report and any recorded steps. | [Results](../../spec/checks.md#results-and-currency) |
| Current | The native answer matches this question's ID, executable inputs and Forma build. Its relevance can still need review. | [Currency](../../spec/checks.md#results-and-currency) |
| Handoff | Evidence, disagreements, limits and next actions for one examination or one Check. | [Handoff](../../spec/checks.md#reading) |

## Intent connections

| Term | Meaning | Contract |
| --- | --- | --- |
| Intent record | A document under `intent/`. A Check sits in the record whose meaning it protects. | [Intent](../../spec/checks.md#intent) |
| Check | A claim about software with conditions for assessing it. Its full ID includes its owning record ID and the Check's slug. | [Intent](../../spec/checks.md#intent) |
| Link | A saved reason for relating one examination to one Check, with the dependencies used to decide when to review it. | [Intent](../../spec/checks.md#intent) |
| Method and test tie | The Check declares its method. A tie to a named test can become active only when the Check declares `test`. | [Intent](../../spec/checks.md#intent) |

## Design arguments

| Term | Meaning | Contract |
| --- | --- | --- |
| Brief | Your design documents and the sources you supply. | [Brief](../../spec/design.md#brief) |
| Restatement | The parts, actions, lifecycles, journeys, claims and other entries agents derive from the brief for you to review. | [Design](../../spec/design.md#paths) |
| Journey | Steps that should happen or must be refused. The explorer calls it a scenario. | [Words](../../spec/project.md#words), [explorer](../../spec/presentation.md#explorer) |
| Claim | A property of the design that you can confirm and examine on a model. Several claims may bear on the same Intent Check. | [Standing](../../spec/account.md#standing), [Intent links](../../spec/checks.md#intent) |
| Premise | An assumption a claim rests on. You can carry it with what would show it false. | [Carry](../../spec/decisions.md#carry) |
| Slot | A place for an encoding, witness, fault or schedule on a model. | [Slots](../../spec/models.md#slots) |
| Evidence | What a design question's runs found and on what basis. A lower-case *check* in the explorer's brief is a question with its evidence. | [Words](../../spec/project.md#words), [explorer](../../spec/presentation.md#explorer) |
| Surprise | A design question's failure on one basis, held open for your ruling. | [Surprises](../../spec/evidence.md#surprises) |
| Standing | Whether a design claim is established, accepted or not established. Only the ceremony can give a claim standing. | [Standing](../../spec/account.md#standing) |
| Account | What Forma computes from the design record, including standing and missing work. | [Account](../../spec/account.md#what-it-is) |
| Box | The claims and premises that can leave the ceremony, with bounds, acceptances and limits. Compare it with independent findings. | [Box](../../spec/account.md#box), [handoff](../../spec/checks.md#reading) |
