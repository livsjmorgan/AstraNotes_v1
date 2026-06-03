# AstraNotes Extension API

Plugins and features can integrate through `window.AstraNotes` without modifying core source files.

## Register a plugin

Load your script after `astraNotesCore.js` (or call from `onInit` after the app boots):

```javascript
AstraNotes.plugins.register({
  id: 'my-plugin',
  name: 'My Plugin',
  onInit(api) {
    api.events.on('note:created', ({ note }) => {
      console.log('New note', note.title);
    });
  },
  views: [
    {
      id: 'my-view',
      label: 'My View',
      panel: document.getElementById('my-plugin-panel'),
    },
  ],
});
```

## Core API (`window.AstraNotes`)

| Namespace | Methods |
|-----------|---------|
| `events` | `on(event, handler)`, `off(event, handler)`, `emit(event, payload)` |
| `plugins` | `register(spec)`, `registerView(view)`, `list()`, `listViews()` |
| `storage` | `loadNotes()`, `getNoteById(id)`, `addNote()`, `updateNote()`, `deleteNote()`, `invalidateCache()` |
| `search` | `filterNotesByQuery(notes, query, deps)`, `buildSearchIndex(notes)` |
| `export` | `buildPlainTextExport(notes, deps)`, `buildJsonExport(notes, deps)` |
| `vault` | `isConfigured()`, `isUnlocked()` |
| `ui` | `renderNotesList()`, `refreshSecureNoteUi()`, `refreshSelectedNoteDetail()` |

## Events

| Event | Payload |
|-------|---------|
| `core:ready` | `AstraNotes` API object |
| `app:ready` | `AstraNotes` API object (after renderer hooks registered) |
| `note:created` | `{ note }` |
| `note:updated` | `{ note }` |
| `note:deleted` | `{ id }` |
| `plugin:registered` | `{ id, name }` |
| `view:registered` | `{ id, label }` |

## Views

Register a panel element with `data-view-panel` set automatically. The shell adds a sidebar nav item and routes `#my-view` hash navigation.

Built-in views (`notes`, `settings`) remain in HTML; plugin views are mounted dynamically by [`src/shell.js`](../src/shell.js).

## Performance notes

- Storage uses an in-memory cache; call `storage.invalidateCache()` if you modify `notes.json` externally.
- Search accepts a pre-built `searchIndex` from `search.buildSearchIndex(notes)` for large libraries.
- The notes list paginates (100 per page) with debounced search (300 ms).

## Benchmarks

Run `npm run test:benchmark` to verify 10,000-note operations stay under 2 seconds.
