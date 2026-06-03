# Traceability Matrix

Maps user stories and acceptance criteria to implementation files and automated tests.

## Core user stories

| ID | User story | Implementation | Tests |
|----|------------|----------------|-------|
| US-1 | Create a new note | `src/renderer.js`, `src/noteStorage.js` | `test/renderer.integration.test.js` (save flow), `test/noteStorage.test.js` |
| US-2 | View all notes | `src/renderer.js` | `test/renderer.integration.test.js` (empty state, sort order) |
| US-3 | Delete a note | `src/renderer.js`, `src/noteStorage.js`, `src/uiDialog.js` | `test/renderer.integration.test.js` (delete confirm/cancel), `test/noteStorage.test.js` (deleteNote) |
| US-4 | Edit an existing note | `src/renderer.js`, `src/noteStorage.js`, `src/noteHistory.js` | `test/renderer.integration.test.js` (edit), `test/noteStorage.test.js` (updateNote) |
| US-5 | Mark a note as secure | `src/secureVault.js`, `src/settings.js`, `src/renderer.js`, `src/noteStorage.js` | `test/secureVault.test.js`, `test/noteStorage.test.js` (secure build/save), `test/noteSearch.test.js` (locked/unlocked) |
| US-6 | Search for notes | `src/noteSearch.js`, `src/noteSearchIndex.js`, `src/renderer.js` | `test/noteSearch.test.js`, `test/noteSearchIndex.test.js`, `test/renderer.integration.test.js` (search UI) |

## Extended features

| Feature | Implementation | Tests |
|---------|----------------|-------|
| Export | `src/noteExport.js`, `src/renderer.js` | `test/noteExport.test.js`, `test/renderer.integration.test.js` (export feedback) |
| Version history | `src/noteHistory.js`, `src/renderer.js` | `test/noteHistory.test.js`, `test/renderer.integration.test.js` (restore) |
| Plugins | `src/pluginRegistry.js`, `src/astraNotesCore.js`, `src/eventBus.js` | `test/pluginRegistry.test.js` |
| Performance (10k SLA) | `src/noteStorage.js`, `src/noteSearch.js`, `src/noteExport.js` | `test/performance.benchmark.js` |
| Confirm dialog | `src/uiDialog.js`, `src/renderer.js` | `test/renderer.integration.test.js` (mocked `showConfirm`; see [../testing/TEST_STRATEGY.md](../testing/TEST_STRATEGY.md)) |

## Acceptance criteria traceability

| Criterion | Verified by |
|-----------|-------------|
| Create: input title/content | `renderer.integration` save test |
| Create: saved and listed | `renderer.integration` save test |
| Create: confirmation message | `renderer.integration` save test |
| Create: reject empty | `renderer.integration` validation test |
| View: list all notes | `renderer.integration` sort + empty state |
| View: title and preview | `renderer.js` list rendering (manual + integration list tests) |
| View: reverse chronological | `renderer.integration` sort test |
| Delete: confirmation prompt | `renderer.integration` delete tests (stubbed dialog) |
| Delete: removed after confirm | `renderer.integration` + `noteStorage.test.js` |
| Edit: open edit mode | `renderer.integration` edit test |
| Edit: save changes | `noteStorage.test.js` updateNote |
| Secure: toggle secure | `settings.js`, `renderer.js` (no full UI integration test) |
| Secure: encrypt at rest | `noteStorage.test.js`, `secureVault.test.js` |
| Secure: decrypt when authorized | `secureVault.test.js`, `noteExport.test.js` |
| Search: query input | `renderer.integration` search tests |
| Search: match title/content | `noteSearch.test.js` |
| Search: real-time (debounced) | `renderer.integration` (350 ms wait in test) |

## Known traceability gaps

| Gap | Planned improvement |
|-----|---------------------|
| Secure note detail panel across lock/unlock | Renderer integration test with `settings.js` loaded |
| Real confirm dialog wiring | Integration test using `uiDialog.js` DOM, not mocked `showConfirm` |

See [../validation/VALIDATION.md](../validation/VALIDATION.md) for pass/fail status against acceptance criteria.
