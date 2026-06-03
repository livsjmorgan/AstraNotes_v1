/**
 * Electron main process — window + native application menu.
 * In-app navigation lives in the renderer (shell.js); the OS menu provides
 * standard Edit/Window affordances and a predictable Help entry point.
 */

const { app, BrowserWindow, Menu, session } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

function navigateShell(viewId) {
  if (mainWindow) mainWindow.webContents.send('shell-navigate', viewId);
}

function buildApplicationMenu() {
  const isMac = process.platform === 'darwin';

  const preferencesItem = {
    label: 'Preferences…',
    accelerator: isMac ? 'Cmd+,' : 'Ctrl+,',
    click: () => navigateShell('settings'),
  };

  /** @type {Electron.MenuItemConstructorOptions[]} */
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              preferencesItem,
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [isMac ? { role: 'close' } : { role: 'quit' }],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ type: 'separator' }, { role: 'front' }] : []),
      ],
    },
    {
      label: 'Help',
      submenu: isMac
        ? [
            {
              label: 'AstraNotes Help',
              click: () => navigateShell('settings'),
            },
          ]
        : [
            preferencesItem,
            { type: 'separator' },
            {
              label: 'AstraNotes Help',
              click: () => navigateShell('settings'),
            },
          ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

async function resetVaultStorage() {
  migrateLegacyToFiles();
  const { getNotesPath, getVaultPath } = require('./storagePaths');

  let before = [];
  if (fs.existsSync(getNotesPath())) {
    try {
      before = JSON.parse(fs.readFileSync(getNotesPath(), 'utf8'));
    } catch {
      before = [];
    }
  }
  if (!Array.isArray(before) || before.length === 0) {
    before = loadNotesFromLevelDbLog();
  }

  const kept = before.filter((note) => !note.secure);
  const removedSecure = before.length - kept.length;
  fs.writeFileSync(getNotesPath(), JSON.stringify(kept, null, 2), 'utf8');
  if (fs.existsSync(getVaultPath())) {
    fs.unlinkSync(getVaultPath());
  }

  return { kept: kept.length, removedSecure };
}

function loadNotesFromLevelDbLog() {
  try {
    const logPath = path.join(
      app.getPath('userData'),
      'Local Storage/leveldb/000003.log'
    );
    if (!fs.existsSync(logPath)) return [];
    const text = fs.readFileSync(logPath).toString('latin1');
    const re = /astranotes:notes[^\[]*(\[[\s\S]*?\])\x01/g;
    let last = null;
    let match;
    while ((match = re.exec(text)) !== null) {
      try {
        last = JSON.parse(match[1]);
      } catch {
        /* try next match */
      }
    }
    return Array.isArray(last) ? last : [];
  } catch {
    return [];
  }
}

function loadVaultFromLevelDbLog() {
  try {
    const logPath = path.join(
      app.getPath('userData'),
      'Local Storage/leveldb/000003.log'
    );
    if (!fs.existsSync(logPath)) return null;
    const text = fs.readFileSync(logPath).toString('latin1');
    const re = /astranotes:vault[^\{]*(\{[\s\S]*?\})\x01/g;
    let last = null;
    let match;
    while ((match = re.exec(text)) !== null) {
      try {
        last = JSON.parse(match[1]);
      } catch {
        /* try next match */
      }
    }
    return last;
  } catch {
    return null;
  }
}

async function migrateStorageIfNeeded(webContents) {
  migrateLegacyToFiles();
  await webContents.executeJavaScript(`
    (function () {
      if (typeof refreshVaultUi === 'function') refreshVaultUi();
    })()
  `);
  return true;
}

function migrateLegacyToFiles() {
  const { getNotesPath, getVaultPath, ensureDataDir } = require('./storagePaths');
  ensureDataDir();

  let notes = [];
  if (fs.existsSync(getNotesPath())) {
    try {
      notes = JSON.parse(fs.readFileSync(getNotesPath(), 'utf8'));
    } catch {
      notes = [];
    }
  }

  if (!Array.isArray(notes) || notes.length === 0) {
    const legacyNotes = loadNotesFromLevelDbLog();
    if (legacyNotes.length > 0) {
      fs.writeFileSync(getNotesPath(), JSON.stringify(legacyNotes, null, 2), 'utf8');
    }
  }

  if (!fs.existsSync(getVaultPath())) {
    const legacyVault = loadVaultFromLevelDbLog();
    if (legacyVault) {
      fs.writeFileSync(getVaultPath(), JSON.stringify(legacyVault, null, 2), 'utf8');
    }
  }
}

async function createMainWindow() {
  buildApplicationMenu();
  migrateLegacyToFiles();

  mainWindow = new BrowserWindow({
    width: 960,
    height: 640,
    minWidth: 640,
    minHeight: 480,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  await mainWindow.loadFile(path.join(__dirname, 'index.html'));
  await mainWindow.webContents.executeJavaScript(`
    (function () {
      if (typeof refreshVaultUi === 'function') refreshVaultUi();
    })()
  `);
}

if (process.argv.includes('--reset-vault')) {
  app.whenReady().then(async () => {
    const result = await resetVaultStorage();
    console.log(
      `Vault reset complete. Kept ${result.kept} note(s), removed ${result.removedSecure} secure note(s).`
    );
    app.exit(0);
  });
} else if (process.argv.includes('--recover-notes')) {
  app.whenReady().then(async () => {
    migrateLegacyToFiles();
    const { getNotesPath } = require('./storagePaths');
    let count = 0;
    if (fs.existsSync(getNotesPath())) {
      try {
        const notes = JSON.parse(fs.readFileSync(getNotesPath(), 'utf8'));
        count = Array.isArray(notes) ? notes.length : 0;
      } catch {
        count = 0;
      }
    }
    console.log(`Recovered ${count} note(s) to ${getNotesPath()}.`);
    app.exit(0);
  });
} else {
  app.whenReady().then(() => {
    createMainWindow().catch((error) => {
      console.error('Failed to start AstraNotes:', error.message);
      app.exit(1);
    });
  });
}
