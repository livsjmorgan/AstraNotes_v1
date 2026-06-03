# System Architecture Diagram

High-level components and dependencies for the final AstraNotes Electron application.

```mermaid
flowchart TB
  subgraph electron [Electron Main]
    Index[index.js]
    Menu[Application Menu]
  end

  subgraph renderer [Renderer Process]
    HTML[index.html]
    Shell[shell.js]
    Renderer[renderer.js]
    Settings[settings.js]
    Dialog[uiDialog.js]
    Core[astraNotesCore.js]
  end

  subgraph domain [Domain Layer]
    Storage[noteStorage.js]
    History[noteHistory.js]
    Search[noteSearch.js]
    SearchIdx[noteSearchIndex.js]
    Export[noteExport.js]
    Vault[secureVault.js]
  end

  subgraph infra [Infrastructure]
    Paths[storagePaths.js]
    Events[eventBus.js]
    Plugins[pluginRegistry.js]
    NotesFile[(notes.json)]
    VaultFile[(vault.json)]
  end

  Index --> HTML
  Shell --> Renderer
  Shell --> Settings
  Renderer --> Storage
  Renderer --> History
  Renderer --> Search
  Renderer --> Export
  Renderer --> Vault
  Renderer --> Dialog
  Settings --> Vault
  Storage --> Vault
  Storage --> History
  Storage --> Paths
  Vault --> Paths
  Paths --> NotesFile
  Paths --> VaultFile
  Core --> Events
  Core --> Plugins
  Core --> Storage
  Core --> Search
  Core --> Export
  Core --> Vault
  Renderer --> Core
```

## Component interactions

| From | To | Interaction |
|------|-----|-------------|
| `renderer.js` | `noteStorage.js` | Load, add, update, delete notes |
| `renderer.js` | `secureVault.js` | Encrypt on save, decrypt for display |
| `renderer.js` | `uiDialog.js` | Confirm delete, restore, destructive actions |
| `settings.js` | `secureVault.js` | Set/change password, lock, unlock |
| `noteStorage.js` | `noteHistory.js` | Push snapshot before update |
| `noteSearch.js` | `secureVault.js` | Title-only vs full-content match when locked |
| `astraNotesCore.js` | `pluginRegistry.js` | Register plugins and expose API |

## Deployment unit

The runnable package is the repository root with `npm start` loading `package.json` `main` → `src/index.js`. No separate build artifact is required for local development; see [../deployment/DEPLOYMENT.md](../deployment/DEPLOYMENT.md).
