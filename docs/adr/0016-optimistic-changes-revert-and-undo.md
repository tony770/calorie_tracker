# ADR-0016: Optimistic changes revert themselves; undo is a reverse request

Status: accepted (2026-12-11; recorded after ticket 07 built it)

## Context
ADR-0004 makes everything except the active workout online-only "with optimistic UI and rollback on failure", and the spec replaces "are you sure?" dialogs with an undo toast (user stories 34, 35, 37). Every feature that saves (weigh-ins, food logs, workout edits, cardio) needs the same three behaviours: show the change at once, take it back with a message if the server refuses it, and offer undo for about 5 seconds once it has saved. Written separately in each feature, they would drift apart.

## Decision
- One shared layer, `Optimistic.run()` (`frontend/src/app/optimistic.ts`). A feature describes a change as `apply` (change local state now), `revert` (take back exactly what `apply` did), `send` (the request) and a failure message. The layer applies the change, sends it, and on failure reverts it and shows the message in a failure toast.
- **Revert takes back one change; it does not restore a snapshot.** Changes can overlap: a second save can start while the first is still on its way. If the first fails, restoring the state from before it would also erase the second, which the server did save.
- **Undo is a reverse request**, built from the server's answer: `undo: (saved) => ({ message, change })`. Deleting something new needs the id the server gave it; putting back a replaced value needs the value the server reports it replaced. So the undo toast appears only once the save has answered.
- Undo runs through the same layer, so it is instant too and is put back with a message if it fails. Undo offers no undo of its own.
- A failure toast has no Undo button, and it replaces any undo toast on screen: a change that has been rolled back has nothing left to undo.

## Alternatives considered
- **Snapshot and restore** (copy the state before the change, put the copy back on failure): no `revert` to write, but it is wrong as soon as two changes overlap.
- **Keep deletes on the server for 5 seconds and cancel them on undo** (soft delete or a delayed job): undo would need no request, but every resource would need a pending state, and the server would have to run timers for what is a client concern.
- **Wait for the server before showing the change:** simplest, but against user story 34 and slow on gym signal.

## Consequences
- Each feature writes `revert` and its undo by hand, and a wrong `revert` shows wrong state until the next reload. The layer itself is unit-tested; each feature's store tests its own apply, revert and undo at the HTTP boundary.
- Undo needs an endpoint for the reverse action: deleting something just created, and putting a previous value back.
- A store that reloads from the server must not let an answer read before a local change overwrite it (the weigh-ins store counts local changes for this).
- Changes to the *same* item that overlap are still unsafe when a store's `revert` puts back the value it saw before (as the weigh-ins store does per local date). This is rare, because the entry closes on save.
