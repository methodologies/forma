# A change reopens what depends on it

## Decision

An edit is about to be made, and an earlier conclusion may have depended on
what it changes.

## Read

1. Name every file of the edit in `forma impact`, before you make it.
2. Read each finding it lists, with its reopening condition.
3. Read the assumptions of the components it touches. Compare the edit with
   the event that would end each one.
4. Look in the code for other senders and callers. An empty list says
   nothing about undeclared ones.
5. Where the project has records in Intent, run `forma intent fetch FILE`.
   One of them can give the reason for the line you change, and no review
   here asks for it.

## Write, with authority

- With permission for the software only, change it and its tests, and
  report the records it puts in doubt.
- With permission for the theory too, work outwards. Repeat changed
  executions. Compare fresh recordings with each other before you replace
  one. Confirm an interpretation only while its evidence applies. Then look
  at findings, then at links, one by one.
- Replace a finding whose conclusion changed, with
  `forma find --replace`. Delete the file of one that nobody needs any more.
- Leave everything else in `runs/`, `findings/`, `links/`, `reviews/` and
  `contrasts/` to the commands.
- After the edit, `forma intent drift` lists the descriptions in Intent
  whose files have changed. Name them to their owner.

## Stop

Return what still holds, what does not and what you could not settle.
Report `forma review --strict` and `forma gaps` apart from each other. A
clear review can stand beside a property nobody has tested.

Continue with `forma guide change` or `forma guide observe`.

## Example in Reminders

The scheduler will send the time a reminder was due as well as the time of
the attempt. Run these in `examples/reminders` of the Forma source.

```sh
forma --project . impact src/scheduler/scheduler.js
forma --project . read attempts --finding same-requests
forma --project . assumptions scheduler
forma --project . read occurrences --finding key-lifetime
forma --project . review
```

The first finding says that a retry and a snooze look the same to the
notifier. Its reopening condition describes this edit. The second belongs
to a proposal that was made because of the first, so it is next. `review`
is still quiet, because nothing has been edited. Two due times that differ
in one case establish no general rule.
