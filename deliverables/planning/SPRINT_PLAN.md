# Sprint Plan

## Sprint zero (foundation)

Sprint Zero established the Git repository, modular folder layout, requirements baseline, and prioritized backlog. The first realization target was basic note creation and viewing.

**Sprint zero outcomes:**

- Repository structure: `src/`, `test/`, `docs/`, `build/`
- Working agreement: feature branches, definition of done (code + tests + docs)
- Quality checks: automated tests via `npm test`, code review
- Initial delivery: create note, list notes, empty state, save validation

## Subsequent milestones (quarter delivery)

| Milestone | Focus | Key modules |
|-----------|-------|-------------|
| M1 — Core CRUD | Create, view, delete, edit | `noteStorage.js`, `renderer.js` |
| M2 — Secure notes | Master password, encrypt at rest | `secureVault.js`, `settings.js` |
| M3 — Search | Query filter, secure note rules | `noteSearch.js`, `noteSearchIndex.js` |
| M4 — Detail features | History, export, confirm UI | `noteHistory.js`, `noteExport.js`, `uiDialog.js` |
| M5 — Scale and extensibility | Cache, pagination, plugins, benchmarks | `pluginRegistry.js`, `astraNotesCore.js`, performance tests |
| M6 — UX polish | Design system, cards, feedback banners | `styles.css`, renderer markup |
| M7 — Documentation package | Submission artifacts | `deliverables/` (this folder) |

## Definition of done

- Feature implemented in `src/` with no regressions to existing flows
- Automated tests added or updated in `test/` where behavior is testable
- User-facing flows documented in [`SETUP_AND_USAGE.md`](../SETUP_AND_USAGE.md)
- Traceability updated in [`traceability/TRACEABILITY_MATRIX.md`](../traceability/TRACEABILITY_MATRIX.md)
- Validation status updated in [`validation/VALIDATION.md`](../validation/VALIDATION.md)

## Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Electron storage quirks | File-based `notes.json` via `storagePaths.js` |
| Large note libraries | In-memory cache, search index, list pagination |
| Vault lock during edit | `VAULT_LOCKED` error and UI disable states |
| Dialog regressions | Documented test gap; future real-`uiDialog` integration test |
