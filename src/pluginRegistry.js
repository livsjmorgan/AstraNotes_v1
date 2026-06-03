/**
 * Plugin registry — register views and lifecycle hooks without editing core files.
 */

/** @type {Array<{ id: string, name: string, onInit?: Function }>} */
const plugins = [];

/** @type {Array<{ id: string, label: string, panel: HTMLElement }>} */
const registeredViews = [];

function getRegisteredViews() {
  return registeredViews.slice();
}

function getPlugins() {
  return plugins.slice();
}

/**
 * @param {{
 *   id: string,
 *   name: string,
 *   onInit?: (api: object) => void,
 *   views?: Array<{ id: string, label: string, panel: HTMLElement }>
 * }} spec
 */
function registerPlugin(spec) {
  if (!spec?.id || !spec?.name) {
    throw new Error('Plugin requires id and name');
  }
  if (plugins.some((p) => p.id === spec.id)) {
    throw new Error(`Plugin already registered: ${spec.id}`);
  }

  plugins.push({ id: spec.id, name: spec.name, onInit: spec.onInit });

  if (Array.isArray(spec.views)) {
    for (const view of spec.views) {
      registerView(view);
    }
  }

  const api = typeof getPluginApi === 'function' ? getPluginApi() : {};
  if (typeof spec.onInit === 'function') {
    spec.onInit(api);
  }

  if (typeof emit === 'function') {
    emit('plugin:registered', { id: spec.id, name: spec.name });
  }
}

/**
 * @param {{ id: string, label: string, panel: HTMLElement }} view
 */
function registerView(view) {
  if (!view?.id || !view?.label || !view?.panel) {
    throw new Error('View requires id, label, and panel element');
  }
  if (registeredViews.some((v) => v.id === view.id)) {
    throw new Error(`View already registered: ${view.id}`);
  }
  view.panel.setAttribute('data-view-panel', view.id);
  view.panel.classList.add('shell-view');
  view.panel.hidden = true;
  registeredViews.push(view);
  if (typeof emit === 'function') {
    emit('view:registered', { id: view.id, label: view.label });
  }
}

/** @type {() => object} */
let getPluginApi = () => ({});

function setPluginApiProvider(fn) {
  getPluginApi = fn;
}

function __resetForTests() {
  plugins.length = 0;
  registeredViews.length = 0;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    registerPlugin,
    registerView,
    getRegisteredViews,
    getPlugins,
    setPluginApiProvider,
    __resetForTests,
  };
}
