# Architecture Overview

AstraNotes uses a **single-process Electron** desktop shell with a **renderer** that owns UI and business logic. Persistence is **local file storage** (not a remote database). Optional **plugins** extend behavior through a published API.

## Layer summary

| Layer | Responsibility | Primary files |
|-------|----------------|---------------|
| Main (Electron) | Window, menu, CLI flags, preload paths | `src/index.js` |
| Shell | View routing (Notes / Settings / plugin views) | `src/shell.js`, `src/index.html` |
| UI / orchestration | Forms, list, detail, search, export, dialogs | `src/renderer.js`, `src/settings.js`, `src/uiDialog.js` |
| Domain / storage | CRUD, cache, history snapshots | `src/noteStorage.js`, `src/noteHistory.js` |
| Security | Master password, PBKDF2, AES-GCM | `src/secureVault.js` |
| Search | Query normalization, index, vault-aware match | `src/noteSearch.js`, `src/noteSearchIndex.js` |
| Export | TXT/JSON builders | `src/noteExport.js` |
| Extensibility | Event bus, plugin registry, public API | `src/eventBus.js`, `src/pluginRegistry.js`, `src/astraNotesCore.js` |
| Paths | Data directory resolution | `src/storagePaths.js` |

## Data flow (create note)

1. User submits title/content in renderer.
2. `buildNote` / `addNote` in `noteStorage.js` assigns id and timestamp.
3. If secure and vault unlocked, `encryptContent` stores ciphertext instead of plaintext.
4. `notes.json` written under `getDataDir()` from `storagePaths.js`.
5. List re-rendered; `note:created` event emitted for plugins.

## Data flow (view secure note)

1. User opens note in detail panel.
2. Renderer checks `isVaultUnlocked()` from `secureVault.js`.
3. Locked: show locked message, disable Edit.
4. Unlocked: `decryptContent` for preview and detail body.

## Testing boundary

- **Unit tests** exercise storage, vault, search, export, history, plugins without full Electron.
- **Integration tests** load renderer scripts in JSDOM with a temp `ASTRANOTES_DATA_DIR`.
- **Benchmarks** measure 10,000-note operations against a 2-second SLA.

See [ARCHITECTURE.md](ARCHITECTURE.md) for a component diagram and [uml/README.md](uml/README.md) for UML artifact placement.
