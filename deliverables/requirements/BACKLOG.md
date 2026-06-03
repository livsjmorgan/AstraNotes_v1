# Prioritized Backlog

Derived from the project README and delivery status as of the final Electron release.

## High priority (complete)

- Create a new note.
- View a list of notes.
- Delete a note.

## Medium priority (complete)

- Edit an existing note.
- Mark a note as secure (master password vault).

## Low priority (complete)

- Search for notes (debounced, indexed for large libraries).

## Additional backlog items (delivered)

| Item | Status | Notes |
|------|--------|-------|
| Export notes | Done | TXT and JSON via `noteExport.js` |
| Version history | Done | `noteHistory.js`, restore from detail panel |
| Confirm dialogs | Done | `uiDialog.js` for delete, restore, vault reset |
| Plugin API | Done | `pluginRegistry.js`, `astraNotesCore.js` |
| 10k performance SLA | Done | `test/performance.benchmark.js` |

## Priority rationale

- Creating a note is core functionality; users must save notes to use the system.
- Viewing notes is a dependency for delete, edit, search, and secure-note flows.
- Editing is important but secondary to create and view.
- Secure notes depend on vault setup in Settings and unlocked session state.
- Search depends on a populated note list and optional vault unlock for secure content matching.

## Dependencies between stories

```text
Create Note --> View Notes --> Delete / Edit / Search / Secure Note
Settings (master password) --> Secure Note create/edit/decrypt
```
