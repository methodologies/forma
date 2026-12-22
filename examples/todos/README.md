# A deleted task returns

A person deletes a task while offline. The device reconnects, and the server
commits the deletion. Then an older reply arrives, with the task still in
its list. The task is gone from the server and back on the screen.

This project shows one word with two meanings. The device and the server
each keep a theory of their own, in their own folder, and both say that a
deleted task never comes back.

Run every command from `examples/todos`. All but the last section reads
saved evidence and needs [the command](../../docs/how-to/set-up.md) alone.

## Two owners of one promise

```sh
forma --project . subject property:never-reappears
```

```text
property:never-reappears
  device/offline-deletion · After the user deletes this task offline it never becomes visible again on that device.
…
  server/server-deletion · After commit the same ID never becomes live again on the server.
```

On the device the promise starts when the person deletes. On the server it
starts at the commit. The server can keep its half perfectly while the
person looks at a task that should be gone.

The two folders share one system. The [device](device/forma/system.json)
declares the commit it sends, and the [server](server/forma/system.json)
declares the list it returns.

```sh
forma --project . system commit
```

## The half on the device

```sh
forma --project . read offline-deletion replace-list
forma --project . compare offline-deletion replace-list offline-deletion late-delivery
```

Both designs receive the same old list. The one that replaces its own list
shows the task again. The one that remembers what the person deleted, and
filters the reply, does not. They differ at the last step, in `visible`.

## The half on the server

```sh
forma --project . read server-deletion
```

The server marks a deleted task and looks at the mark before each write.
The proof covers every write that does. It assumes that there is no other,
and an import or a second service could be one.

```text
  Assumes · every-write-checks · Every path that writes a task reads the marker first.
    Fails when · An import, a migration or a second service writes to the store directly.
```

## Try a change

These commands need Spock, and the second needs Z3 as well. They save
nothing.

```sh
forma --project . --area device/forma trial offline-deletion filter-list
forma --project . --area server/forma trial server-deletion server-safety
```

A mark that expires is the change most teams reach for. Make it in a copy.
Then decide, for each of the two meanings, whether it still says what
somebody relies on.
