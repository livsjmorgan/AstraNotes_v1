# Setup and Usage

AstraNotes is a local-first desktop note-taking app built with **Electron** and **Node.js**. Notes and vault data are stored on disk under a configurable data directory.

## Prerequisites

- Node.js 18 or newer (LTS recommended)
- npm (included with Node.js)

## Installation

From the repository root:

```bash
npm install
```

## Run the application

```bash
npm start
```

This launches the Electron main process ([`src/index.js`](../src/index.js)) and loads the renderer UI ([`src/index.html`](../src/index.html)).

## Run tests

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

Performance benchmarks (10,000-note SLA checks):

```bash
npm run test:benchmark
```

## Data location

By default, notes and vault metadata are stored under:

| Platform | Path |
|----------|------|
| macOS | `~/Library/Application Support/astranotes/` |
| Windows | `%APPDATA%/astranotes/` |
| Linux | `~/.config/astranotes/` |

Files:

- `notes.json` — note collection
- `vault.json` — master password verifier and salt

Override the directory for development or tests:

```bash
export ASTRANOTES_DATA_DIR=/path/to/writable/dir
npm start
```

## Maintenance scripts

| Command | Purpose |
|---------|---------|
| `npm run reset-vault` | Clears vault configuration (destructive; see [security/SECURITY.md](security/SECURITY.md)) |
| `npm run recover-notes` | Recovery helper for notes data (see [deployment/DEPLOYMENT.md](deployment/DEPLOYMENT.md)) |

## Basic usage flows

### Create a note

1. Open the **Notes** view.
2. Enter a title and/or content.
3. Click **Save Note**. A success message appears and the note list updates.

### View and edit a note

1. Click a note in the list to open the detail panel.
2. Use **Edit** to change title and content, then save.
3. Use **History** to view prior versions and restore an older version (with confirmation).

### Secure notes

1. Open **Settings** and set a master password (minimum length enforced in UI).
2. Unlock the vault when prompted.
3. Enable **Secure note** when creating or editing (only when the vault is unlocked).
4. Locked vault: list shows encrypted previews; detail shows a locked message until unlock.

### Search

Type in the search box. Results filter after a short debounce (300 ms). Clear the box to show all notes again.

### Delete a note

Click the delete control on a note row. Confirm in the styled dialog. Cancel leaves the note unchanged.

### Export

Choose plain text or JSON format. Export selected notes (checkboxes) or export all. Secure content is included only when the vault is unlocked.

### Plugins

See [`../docs/EXTENSION.md`](../docs/EXTENSION.md) for registering plugins via `window.AstraNotes`.
