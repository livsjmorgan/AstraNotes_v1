# Deployment Notes

AstraNotes is deployed as a **developer-run Electron application** from the repository. There is no separate production installer in the `build/` folder for this release.

## Runtime requirements

- Node.js 18+
- npm dependencies installed (`npm install`)
- Electron 41.x (devDependency, launched via `npm start`)

## Start commands

```bash
npm install
npm start
```

Entry point: `package.json` → `"main": "src/index.js"`.

## Data directory

Resolved by [`../../src/storagePaths.js`](../../src/storagePaths.js):

| Variable / platform | Path |
|---------------------|------|
| `ASTRANOTES_DATA_DIR` (override) | User-defined absolute path |
| macOS default | `~/Library/Application Support/astranotes/` |
| Windows default | `%APPDATA%/astranotes/` |
| Linux default | `~/.config/astranotes/` |

Files created at runtime:

- `notes.json` — all notes
- `vault.json` — vault verifier (when file-based vault is used)

## CLI flags (Electron main)

Handled in `src/index.js`:

| Flag | Purpose |
|------|---------|
| `--reset-vault` | Reset vault configuration (`npm run reset-vault`) |
| `--recover-notes` | Notes recovery mode (`npm run recover-notes`) |

## Environment variables

| Variable | Effect |
|----------|------|
| `ASTRANOTES_DATA_DIR` | Redirect all on-disk data for dev/test |
| `ELECTRON_RUN_AS_NODE` | Unset by npm scripts so Electron runs as GUI app |

## Build folder

[`../../build/`](../../build/) is reserved for future packaging (installer, CI artifacts). Current delivery runs from source with `npm start`.

## Pre-deployment checklist

1. Run `npm test` — all suites pass
2. Run `npm run test:benchmark` — SLA within 2 seconds at 10k notes
3. Smoke test `npm start` on target OS
4. Verify data directory permissions for the intended user account
5. Document master password recovery limitations to end users

## Distribution options (future)

- `electron-builder` or similar to produce `.dmg`, `.exe`, or AppImage
- Code signing for macOS/Windows gatekeeper
- Auto-update channel (not implemented)

See [../SETUP_AND_USAGE.md](../SETUP_AND_USAGE.md) for end-user instructions.
