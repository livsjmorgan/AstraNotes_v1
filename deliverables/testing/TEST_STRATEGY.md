# Test Strategy

## Test layers

| Layer | Tooling | What it proves |
|-------|---------|----------------|
| Unit | Node `node:test`, no Electron | Pure logic in storage, vault, search, export, history, plugins |
| Integration | JSDOM + `loadRendererDom.js` | Renderer wiring: forms, list, search debounce, delete/edit flows |
| Benchmark | Node `node:test` + timed assertions | 10,000-note operations under 2 seconds |

## What is well covered

- Note CRUD and persistence edge cases (`noteStorage.test.js`)
- Cryptographic vault lifecycle (`secureVault.test.js`)
- Search behavior including secure notes when locked vs unlocked (`noteSearch.test.js`)
- Export redaction and decryption rules (`noteExport.test.js`)
- Version history snapshots and restore (`noteHistory.test.js`)
- Basic renderer flows: save, validate, sort, search, delete (stubbed confirm), edit, export messages, history restore (`renderer.integration.test.js`)

## Known gaps (documented, not blocking)

### Secure notes UI

Unit tests prove encryption and `VAULT_LOCKED` on update. There is no renderer integration test that:

1. Sets a master password (with `settings.js` loaded)
2. Saves a secure note
3. Opens detail while vault locked (locked message, Edit disabled)
4. Unlocks vault and sees decrypted content (Edit enabled)

**Recommendation:** Add one integration test extending `loadRendererDom` to include `settings.js`.

### Delete confirmation dialog

Delete tests stub `window.showConfirm` to return `true` or `false`. They verify delete logic but not the real `uiDialog.js` modal (open, message text, Cancel/Confirm buttons).

**Recommendation:** Keep stubbed tests for speed. Add one or two tests that use the real `#app-dialog` without stubbing `showConfirm`. Optionally add a small `uiDialog.test.js` for Escape and backdrop cancel.

### Electron-specific behavior

Tests do not launch Electron. Manual validation is required for native menus, window focus, and OS-level data paths outside `ASTRANOTES_DATA_DIR` overrides.

## Mocking policy

| Mock | Verdict |
|------|---------|
| `showConfirm` in delete/restore integration tests | Acceptable for logic; supplement with real dialog test |
| `isVaultUnlocked` in export unit tests | Appropriate at unit layer |
| Temp `ASTRANOTES_DATA_DIR` | Required for isolated file I/O |

## Definition of done for new tests

- Fails if user-visible regression occurs
- Runs under `npm test` without manual steps
- Mapped in [../traceability/TRACEABILITY_MATRIX.md](../traceability/TRACEABILITY_MATRIX.md)
