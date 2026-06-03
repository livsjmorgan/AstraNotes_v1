# Test Inventory

All automated tests live in [`../../test/`](../../test/). This document inventories suites and how to run them.

## Commands

| Command | What it runs |
|---------|----------------|
| `npm test` | Eight unit/integration suites (see below) |
| `npm run test:watch` | Same suites in watch mode |
| `npm run test:benchmark` | Performance benchmark suite only |

## Test suites

| File | Type | Focus |
|------|------|-------|
| `test/noteStorage.test.js` | Unit | loadNotes, buildNote, addNote, deleteNote, updateNote, secure encrypt, corrupt storage |
| `test/secureVault.test.js` | Unit | Master password, lock/unlock, encrypt/decrypt, change password |
| `test/noteSearch.test.js` | Unit | Query normalization, matching, secure note rules when locked/unlocked |
| `test/noteSearchIndex.test.js` | Unit | Index build and filter for plain notes |
| `test/noteHistory.test.js` | Unit | Snapshots, cap, restore |
| `test/noteExport.test.js` | Unit | Plain text and JSON export, secure redaction |
| `test/pluginRegistry.test.js` | Unit | Plugin and view registration |
| `test/renderer.integration.test.js` | Integration | JSDOM renderer: create, list, search, delete, edit, export feedback, history restore |
| `test/performance.benchmark.js` | Benchmark | 10,000-note SLA (2 s) for load, create, search, export, getById |

## Helpers

| File | Purpose |
|------|---------|
| `test/helpers/localStorageMock.js` | In-memory localStorage for Node tests |
| `test/helpers/loadRendererDom.js` | JSDOM HTML fixture and script loading for renderer integration |

## Environment

Integration tests set `ASTRANOTES_DATA_DIR` to a temporary directory per test run so file storage does not touch production data.

## Related documents

- [TEST_STRATEGY.md](TEST_STRATEGY.md) — layers, gaps, recommended additions
- [../traceability/TRACEABILITY_MATRIX.md](../traceability/TRACEABILITY_MATRIX.md) — story-to-test mapping
