# A deleted task returns

A person deletes a task offline. Reconnecting commits the deletion.
A list reply from before the deletion then arrives. The task is gone
on the server and visible on the device.

The [device](device/forma/offline-deletion/theory.json) and
[server](server/forma/server-deletion/theory.json) each maintain a
theory. The [device](device/forma/system.json) declares the commit and
the [server](server/forma/system.json) declares the returning list.
Both areas use the same participants. They share the names `claim:never-reappears` and `state:deleted`.

```sh
forma --project . areas
forma --project . system commit
forma --project . read offline-deletion replace-list --run delayed-list
forma --project . subject claim:never-reappears
forma --project . read server-deletion
forma --project . compare offline-deletion replace-list offline-deletion late-delivery
```

On the server the claim concerns the permanent marker after a commit.
The proof covers writes that consult it. On the device deletion starts
before a commit, and replacing a list can make the task visible again.
Compare the two histories at the final delivery. Both receive an old
snapshot. Only the filtered one keeps the task hidden.

In `forma-explorer serve --project .` open **Models** and select the
shared claim. Follow **Meanings elsewhere** to the other side. Each
definition has its own source bindings and experiments.

```sh
forma --project . --area device/forma trial offline-deletion filter-list
forma --project . --area server/forma trial server-deletion server-safety
```

The second operation requires Z3. Try a design with expiring markers
in a copy and reconsider both meanings before changing either claim.
