const { readFileSync } = require('fs');
const { join } = require('path');
const { webcrypto } = require('crypto');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const { createLocalStorageMock } = require('./localStorageMock');

const NOTES_HTML = `<!DOCTYPE html>
<html lang="en">
<body>
  <input type="text" id="note-title" class="input" />
  <textarea id="note-content" class="textarea"></textarea>
  <div class="note-secure-option">
    <input type="checkbox" id="note-secure" disabled />
    <label for="note-secure">Secure note</label>
  </div>
  <p id="secure-note-hint" class="hint-box"></p>
  <button type="button" id="save-note" class="btn btn--primary">Save Note</button>
  <p id="save-feedback" class="feedback feedback--success" role="status" hidden></p>
  <div class="notes-export-bar">
    <select id="export-format" class="select">
      <option value="txt">Plain text</option>
      <option value="json">JSON</option>
    </select>
    <button type="button" id="export-selected" class="btn btn--secondary btn--sm">Export selected</button>
    <button type="button" id="export-all" class="btn btn--secondary btn--sm">Export all</button>
  </div>
  <p id="export-feedback" class="feedback feedback--info" role="status" hidden></p>
  <input type="search" id="note-search" class="input" />
  <ul id="notes-container"></ul>
  <article id="note-detail" hidden>
    <h3 id="note-detail-title"></h3>
    <button type="button" id="note-detail-edit" class="btn btn--primary btn--sm">Edit</button>
    <button type="button" id="note-detail-history" class="btn btn--secondary btn--sm">History</button>
    <button type="button" id="note-detail-close" class="btn btn--ghost btn--sm">Close</button>
    <p id="note-detail-meta"></p>
    <p id="note-detail-edit-hint" hidden></p>
    <div id="note-detail-view">
      <div id="note-detail-body"></div>
    </div>
    <form id="note-detail-edit-form" hidden>
      <input type="text" id="note-detail-edit-title" class="input" />
      <textarea id="note-detail-edit-content" class="textarea"></textarea>
      <button type="submit" id="note-detail-save" class="btn btn--primary">Save changes</button>
      <button type="button" id="note-detail-cancel" class="btn btn--secondary">Cancel</button>
    </form>
    <div id="note-detail-history-panel" hidden>
      <ul id="note-detail-history-list"></ul>
      <div id="note-detail-history-preview" hidden>
        <h5 id="note-detail-history-preview-title"></h5>
        <p id="note-detail-history-preview-meta"></p>
        <div id="note-detail-history-preview-body"></div>
      </div>
    </div>
  </article>
  <div id="app-dialog" class="app-dialog" hidden aria-modal="true" role="dialog">
    <div class="app-dialog__backdrop"></div>
    <div class="app-dialog__panel">
      <h2 id="app-dialog-title" class="app-dialog__title">Confirm</h2>
      <p id="app-dialog-message" class="app-dialog__message"></p>
      <button type="button" id="app-dialog-cancel" class="btn btn--secondary">Cancel</button>
      <button type="button" id="app-dialog-confirm" class="btn btn--primary">Confirm</button>
    </div>
  </div>
</body>
</html>`;

function loadRendererDom() {
  const dom = new JSDOM(NOTES_HTML, { url: 'http://localhost' });
  const { window } = dom;

  window.localStorage = createLocalStorageMock();
  window.crypto = webcrypto;
  if (typeof window.Buffer === 'undefined' && typeof Buffer !== 'undefined') {
    window.Buffer = Buffer;
  }

  vm.createContext(window);

  const srcDir = join(__dirname, '..', '..', 'src');
  const scripts = [
    'eventBus.js',
    'uiDialog.js',
    'secureVault.js',
    'noteHistory.js',
    'noteStorage.js',
    'noteExport.js',
    'noteSearchIndex.js',
    'noteSearch.js',
    'pluginRegistry.js',
    'astraNotesCore.js',
    'renderer.js',
  ];
  for (const file of scripts) {
    vm.runInContext(readFileSync(join(srcDir, file), 'utf8'), window);
  }

  return window;
}

module.exports = { loadRendererDom, NOTES_HTML };
