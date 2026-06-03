/**
 * Application shell — view routing (Notes / Settings + registered plugin views).
 */

(function initShell() {
  const titles = {
    notes: 'Notes',
    settings: 'Settings',
  };

  const navRoot = document.querySelector('[data-shell]');
  if (!navRoot) return;

  const pageTitleEl = document.getElementById('shell-page-title');
  const navContainer = navRoot.querySelector('.shell-nav');
  const mainEl = navRoot.querySelector('.shell-main');
  const navButtons = navRoot.querySelectorAll('.shell-nav-item[data-view]');
  const panels = navRoot.querySelectorAll('.shell-view[data-view-panel]');

  function getAllPanels() {
    return mainEl
      ? mainEl.querySelectorAll('.shell-view[data-view-panel]')
      : panels;
  }

  function getAllNavButtons() {
    return navContainer
      ? navContainer.querySelectorAll('.shell-nav-item[data-view]')
      : navButtons;
  }

  function applyView(viewId) {
    if (!titles[viewId]) return;
    getAllPanels().forEach((panel) => {
      const match = panel.getAttribute('data-view-panel') === viewId;
      panel.hidden = !match;
      panel.classList.toggle('is-visible', match);
    });
    getAllNavButtons().forEach((btn) => {
      const active = btn.getAttribute('data-view') === viewId;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (pageTitleEl) pageTitleEl.textContent = titles[viewId];
  }

  function goToView(viewId, opts = {}) {
    if (!titles[viewId]) return;
    applyView(viewId);
    const hash = `#${viewId}`;
    if (opts.replaceHash) window.history.replaceState(null, '', hash);
    else window.history.pushState(null, '', hash);
  }

  function mountPluginView(view) {
    if (!navContainer || !mainEl || titles[view.id]) return;

    titles[view.id] = view.label;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shell-nav-item';
    btn.setAttribute('data-view', view.id);
    btn.textContent = view.label;
    btn.addEventListener('click', () => goToView(view.id));
    navContainer.appendChild(btn);

    mainEl.appendChild(view.panel);
  }

  function mountRegisteredViews() {
    if (typeof getRegisteredViews !== 'function') return;
    for (const view of getRegisteredViews()) {
      mountPluginView(view);
    }
  }

  getAllNavButtons().forEach((btn) => {
    btn.addEventListener('click', () => {
      const viewId = btn.getAttribute('data-view');
      if (viewId) goToView(viewId);
    });
  });

  function syncFromLocationHash() {
    const key = (window.location.hash || '#notes').slice(1);
    const viewId = titles[key] ? key : 'notes';
    applyView(viewId);
    if (!titles[key]) window.history.replaceState(null, '', `#${viewId}`);
  }

  window.addEventListener('popstate', syncFromLocationHash);
  window.addEventListener('hashchange', syncFromLocationHash);

  mountRegisteredViews();

  if (typeof on === 'function') {
    on('view:registered', ({ id, label }) => {
      if (typeof getRegisteredViews !== 'function') return;
      const view = getRegisteredViews().find((entry) => entry.id === id);
      if (view) mountPluginView(view);
    });
  }

  const initial = (window.location.hash || '#notes').slice(1);
  goToView(titles[initial] ? initial : 'notes', { replaceHash: true });

  window.AstraNotesShell = { goToView, applyView, titles };

  try {
    const { ipcRenderer } = require('electron');
    ipcRenderer.on('shell-navigate', (_event, viewId) => {
      if (typeof viewId === 'string' && titles[viewId]) goToView(viewId);
    });
  } catch (_) {
    /* Not running under Electron */
  }
})();
