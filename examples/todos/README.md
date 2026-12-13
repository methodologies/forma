# Todos

A user deletes a task while offline. The server commits the deletion on
reconnection. An older reply can still put the task back on the screen.

The two examinations share `claim:never-reappears` and `state:deleted`.
Read [one claim across two models](../../docs/explanation/claim-meanings.md)
alongside the saved results. From this folder, run

```sh
forma subject claim:never-reappears
forma subject state:deleted
forma-explorer serve
```

In **Subjects**, open **Claims** and follow `claim:never-reappears`.
The server proof concerns writes after commit. The device counterexample
concerns visibility after the user deletes the task.

Choose **Compare bound questions**, then **All questions**. The witness
is bound to `state:deleted`, so it appears once you leave the claim’s
list of questions. Choose `offline-deletion / replace-list` on the left and
`offline-deletion / late-delivery` on the right.

In **Recorded states**, select `visible` for both histories. Move from
`reconnect_and_commit` to `replace_list` on each side. Only the left
list shows the task again. Select `server_live` to confirm that the task
remains absent on the server in both histories.

The saved evidence needs no solver. To [run the models](../../docs/reference/native-questions.md)
in a copy of the project, review the inputs and configure Spock and Z3.
