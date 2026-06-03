/**
 * Shared on-disk paths for notes and vault data.
 * File storage avoids Electron localStorage partition issues.
 */

const path = require('path');
const os = require('os');
const fs = require('fs');

function getDataDir() {
  if (process.env.ASTRANOTES_DATA_DIR) {
    return process.env.ASTRANOTES_DATA_DIR;
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library/Application Support/astranotes');
  }
  if (process.platform === 'win32') {
    return path.join(
      process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
      'astranotes'
    );
  }
  return path.join(os.homedir(), '.config', 'astranotes');
}

function getNotesPath() {
  return path.join(getDataDir(), 'notes.json');
}

function getVaultPath() {
  return path.join(getDataDir(), 'vault.json');
}

function ensureDataDir() {
  fs.mkdirSync(getDataDir(), { recursive: true });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getDataDir, getNotesPath, getVaultPath, ensureDataDir };
}
