/**
 * Central application API — well-defined interfaces for core modules and plugins.
 */

/** @type {{ renderNotesList?: Function, refreshSecureNoteUi?: Function, refreshSelectedNoteDetail?: Function }} */
const uiHooks = {};

function registerUiHooks(hooks) {
  Object.assign(uiHooks, hooks);
}

function createCoreApi() {
  return {
    events: typeof on === 'function' ? { on, off, emit } : {},
    plugins: {
      register: typeof registerPlugin === 'function' ? registerPlugin : () => {},
      registerView: typeof registerView === 'function' ? registerView : () => {},
      list: typeof getPlugins === 'function' ? getPlugins : () => [],
      listViews: typeof getRegisteredViews === 'function' ? getRegisteredViews : () => [],
    },
    storage: {
      loadNotes: typeof loadNotes === 'function' ? loadNotes : () => [],
      persistNotes: typeof persistNotes === 'function' ? persistNotes : () => {},
      getNoteById: typeof getNoteById === 'function' ? getNoteById : () => null,
      addNote: typeof addNote === 'function' ? addNote : async () => {},
      updateNote: typeof updateNote === 'function' ? updateNote : async () => {},
      deleteNote: typeof deleteNote === 'function' ? deleteNote : () => 0,
      invalidateCache:
        typeof invalidateNotesCache === 'function' ? invalidateNotesCache : () => {},
    },
    search: {
      filterNotesByQuery:
        typeof filterNotesByQuery === 'function' ? filterNotesByQuery : async () => [],
      buildSearchIndex:
        typeof buildSearchIndex === 'function' ? buildSearchIndex : () => new Map(),
      normalizeQuery: typeof normalizeQuery === 'function' ? normalizeQuery : (q) => q,
    },
    export: {
      buildPlainTextExport:
        typeof buildPlainTextExport === 'function' ? buildPlainTextExport : async () => '',
      buildJsonExport: typeof buildJsonExport === 'function' ? buildJsonExport : async () => '[]',
    },
    vault: {
      isConfigured: typeof isVaultConfigured === 'function' ? isVaultConfigured : () => false,
      isUnlocked: typeof isVaultUnlocked === 'function' ? isVaultUnlocked : () => false,
    },
    ui: {
      renderNotesList: (...args) => uiHooks.renderNotesList?.(...args),
      refreshSecureNoteUi: (...args) => uiHooks.refreshSecureNoteUi?.(...args),
      refreshSelectedNoteDetail: (...args) => uiHooks.refreshSelectedNoteDetail?.(...args),
    },
  };
}

if (typeof setPluginApiProvider === 'function') {
  setPluginApiProvider(createCoreApi);
}

const coreApi = createCoreApi();
window.AstraNotes = coreApi;

if (typeof emit === 'function') {
  emit('core:ready', coreApi);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createCoreApi, registerUiHooks };
}
