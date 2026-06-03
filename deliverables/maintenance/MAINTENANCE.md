# Maintenance Notes

Guidance for ongoing operation, extension, and evolution of AstraNotes after the quarter delivery.

## Routine maintenance

| Task | How |
|------|-----|
| Verify health | `npm test` and `npm run test:benchmark` |
| Back up user data | Copy entire data directory (`notes.json`, `vault.json`) — see [../deployment/DEPLOYMENT.md](../deployment/DEPLOYMENT.md) |
| Reset vault (support) | `npm run reset-vault` only with user consent |
| Recover notes | `npm run recover-notes` per main process implementation |

## Code organization

- UI and orchestration: `src/renderer.js`, `src/settings.js`
- Persistence: `src/noteStorage.js`, `src/storagePaths.js`
- Security: `src/secureVault.js`
- Keep DOM out of storage modules for testability

## Extensibility

Plugins register through `window.AstraNotes` without editing core files. Full API documentation:

- [`../../docs/EXTENSION.md`](../../docs/EXTENSION.md)

Key extension points:

- Events: `note:created`, `note:updated`, `note:deleted`, `core:ready`, `app:ready`
- Storage and search namespaces on the public API
- Custom sidebar views via `plugins.register`

After external changes to `notes.json`, call `AstraNotes.storage.invalidateCache()`.

## Performance maintenance

- List pagination: 100 notes per page in UI
- Search debounce: 300 ms
- In-memory notes cache invalidated on writes
- Benchmark suite: `npm run test:benchmark` — rerun after storage or search changes

## Documentation maintenance

When adding features:

1. Update [../traceability/TRACEABILITY_MATRIX.md](../traceability/TRACEABILITY_MATRIX.md)
2. Update [../validation/VALIDATION.md](../validation/VALIDATION.md)
3. Add tests under `test/` and list in [../testing/TEST_INVENTORY.md](../testing/TEST_INVENTORY.md)
4. Update [../SETUP_AND_USAGE.md](../SETUP_AND_USAGE.md) if user flows change

## Known technical debt

| Item | Priority |
|------|----------|
| Renderer integration test for secure note detail + vault lock | Medium |
| Real `uiDialog` integration tests for delete/restore | Medium |
| Root README still contains early Python description | Low (see root README project docs link) |
| UML image files in `architecture/uml/` | Course submission (user-provided) |

## Future enhancements

- Packaged installer in `build/`
- Playwright or Electron-driven E2E tests
- Optional cloud sync (would require new security review)
- Additional export formats via plugins
