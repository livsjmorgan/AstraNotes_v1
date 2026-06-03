# Validation Checklist

Manual and automated validation of acceptance criteria against the final Electron application. Run `npm test` before recording automated results.

## Create note

| Criterion | Status | Evidence |
|-----------|--------|----------|
| User can input title and content | Pass | Notes form in `src/index.html`, `renderer.js` |
| System saves and displays in list | Pass | `test/renderer.integration.test.js` save flow |
| System confirms successful save | Pass | Success feedback banner in integration test |
| Rejects empty title and content | Pass | Integration validation test |

## View all notes

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Displays list of all notes | Pass | `renderNotesList` in `renderer.js` |
| Title and preview per note | Pass | List item rendering; secure notes show locked preview when vault locked |
| Reverse chronological order | Pass | Integration sort test |
| Scroll when many notes | Pass | Pagination (100 per page) and list container scroll |

## Delete note

| Criterion | Status | Evidence |
|-----------|--------|----------|
| User can delete from list | Pass | `.note-delete-btn` in renderer |
| Confirmation before delete | Pass | `uiDialog.js` via `confirmAction`; integration tests use stub |
| Permanent removal after confirm | Pass | `deleteNote` + integration test |
| Cancel leaves note | Pass | Integration cancel test |

## Edit note

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Select note and edit mode | Pass | Detail panel edit form |
| Modify title and content | Pass | Integration edit test |
| Saves and updates list | Pass | `updateNote` + integration test |
| Success feedback on save | Pass | Edit save feedback in renderer |

## Secure note

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Toggle secure when creating/editing | Pass | Checkbox enabled when vault unlocked |
| Encrypt before save | Pass | `noteStorage.test.js`, `secureVault.test.js` |
| Decrypt only when authorized | Pass | Vault unlock required; `VAULT_LOCKED` on update when locked |
| Confirms secure state | Pass | Secure badge/hint in UI |

**Gap:** End-to-end renderer test for locked detail message and Edit disabled state not yet automated. See [../testing/TEST_STRATEGY.md](../testing/TEST_STRATEGY.md).

## Search for notes

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Search bar input | Pass | `#note-search` |
| Matches title or content | Pass | `noteSearch.test.js` |
| Real-time after input | Pass | 300 ms debounce; integration test waits 350 ms |
| No-match empty state | Pass | Integration no-match test |

## Extended features (beyond original criteria)

| Feature | Status | Evidence |
|---------|--------|----------|
| Export TXT/JSON | Pass | `noteExport.test.js`, renderer export feedback tests |
| Version history restore | Pass | `noteHistory.test.js`, integration restore test |
| 10k note performance SLA | Pass | `npm run test:benchmark` |
| Plugin registration | Pass | `pluginRegistry.test.js` |

## Validation method summary

| Method | Scope |
|--------|-------|
| Automated unit tests | Storage, vault, search, export, history, plugins |
| Automated integration tests | Renderer flows in JSDOM |
| Automated benchmarks | Load, create, search, export at 10,000 notes |
| Manual smoke test | Full Electron UI: Settings vault, secure preview, dialogs |

Last validated against test suite: run `npm test` from repository root and confirm all tests pass.
