/**
 * Renderer entry — connects the Create Note UI to note storage and list refresh.
 * UI concerns stay here; persistence lives in noteStorage.js.
 */

/* --- DOM references --- */

const noteTitleInput = document.getElementById('note-title');
const noteContentInput = document.getElementById('note-content');
const noteSecureCheckbox = document.getElementById('note-secure');
const secureNoteHint = document.getElementById('secure-note-hint');
const saveNoteButton = document.getElementById('save-note');
const saveFeedback = document.getElementById('save-feedback');
const noteSearchInput = document.getElementById('note-search');
const notesContainer = document.getElementById('notes-container');
const noteDetailPanel = document.getElementById('note-detail');
const noteDetailTitle = document.getElementById('note-detail-title');
const noteDetailMeta = document.getElementById('note-detail-meta');
const noteDetailBody = document.getElementById('note-detail-body');
const noteDetailView = document.getElementById('note-detail-view');
const noteDetailEditBtn = document.getElementById('note-detail-edit');
const noteDetailHistoryBtn = document.getElementById('note-detail-history');
const noteDetailEditHint = document.getElementById('note-detail-edit-hint');
const noteDetailEditForm = document.getElementById('note-detail-edit-form');
const noteDetailEditTitle = document.getElementById('note-detail-edit-title');
const noteDetailEditContent = document.getElementById('note-detail-edit-content');
const noteDetailHistoryPanel = document.getElementById('note-detail-history-panel');
const noteDetailHistoryList = document.getElementById('note-detail-history-list');
const noteDetailHistoryPreview = document.getElementById('note-detail-history-preview');
const noteDetailHistoryPreviewTitle = document.getElementById('note-detail-history-preview-title');
const noteDetailHistoryPreviewMeta = document.getElementById('note-detail-history-preview-meta');
const noteDetailHistoryPreviewBody = document.getElementById('note-detail-history-preview-body');
const exportFormatSelect = document.getElementById('export-format');
const exportSelectedBtn = document.getElementById('export-selected');
const exportAllBtn = document.getElementById('export-all');
const exportFeedback = document.getElementById('export-feedback');
const statTotalNotes = document.getElementById('stat-total-notes');
const statSecureNotes = document.getElementById('stat-secure-notes');
const noteDrawer = document.getElementById('note-drawer');
const noteDrawerTitle = document.getElementById('note-drawer-title');
const noteDrawerCloseBtn = document.getElementById('note-drawer-close');
const noteDrawerBackdrop = document.getElementById('note-drawer-backdrop');
const noteCreatorPanel = document.getElementById('note-creator');
const newNoteBtn = document.getElementById('new-note-btn');

/** How long the post-save confirmation stays visible (ms). */
const FEEDBACK_MS = 3500;
const SEARCH_DEBOUNCE_MS = 300;
const LIST_PAGE_SIZE = 100;
const PREVIEW_MAX_CHARS = 120;

let feedbackTimerId = null;
let exportFeedbackTimerId = null;
let searchDebounceTimerId = null;
/** @type {Map<string, string> | null} */
let cachedSearchIndex = null;
let listDisplayLimit = LIST_PAGE_SIZE;
/** @type {string | null} */
let selectedNoteId = null;
/** @type {'view' | 'edit' | 'history'} */
let detailMode = 'view';
let searchQuery = '';
/** @type {Set<string>} */
const selectedNoteIds = new Set();
/** @type {'closed' | 'create' | 'detail'} */
let drawerMode = 'closed';

/* --- UI helpers (presentation only) --- */

function clearCreateForm() {
  noteTitleInput.value = '';
  noteContentInput.value = '';
  noteSecureCheckbox.checked = false;
  noteTitleInput.focus();
  refreshSecureNoteUi();
}

function showSaveConfirmation(message, isError = false) {
  saveFeedback.textContent = message;
  saveFeedback.hidden = false;
  saveFeedback.classList.remove('feedback--success', 'feedback--error');
  saveFeedback.classList.add(isError ? 'feedback--error' : 'feedback--success');
  if (feedbackTimerId) clearTimeout(feedbackTimerId);
  feedbackTimerId = setTimeout(() => {
    saveFeedback.hidden = true;
    saveFeedback.textContent = '';
    feedbackTimerId = null;
  }, FEEDBACK_MS);
}

function showExportFeedback(message, isError = false) {
  exportFeedback.textContent = message;
  exportFeedback.hidden = false;
  exportFeedback.classList.remove('feedback--info', 'feedback--error');
  exportFeedback.classList.add(isError ? 'feedback--error' : 'feedback--info');
  if (exportFeedbackTimerId) clearTimeout(exportFeedbackTimerId);
  exportFeedbackTimerId = setTimeout(() => {
    exportFeedback.hidden = true;
    exportFeedback.textContent = '';
    exportFeedbackTimerId = null;
  }, FEEDBACK_MS);
}

function createEmptyState(icon, title, hint) {
  const li = document.createElement('li');
  li.className = 'empty-state';
  const iconEl = document.createElement('span');
  iconEl.className = 'empty-state__icon';
  iconEl.setAttribute('aria-hidden', 'true');
  iconEl.textContent = icon;
  const titleEl = document.createElement('p');
  titleEl.className = 'empty-state__title';
  titleEl.textContent = title;
  li.appendChild(iconEl);
  li.appendChild(titleEl);
  if (hint) {
    const hintEl = document.createElement('p');
    hintEl.className = 'empty-state__hint';
    hintEl.textContent = hint;
    li.appendChild(hintEl);
  }
  return li;
}

async function confirmAction(options) {
  if (typeof showConfirm === 'function') {
    return showConfirm(options);
  }
  return window.confirm(`${options.title}\n\n${options.message}`);
}

function truncatePreview(text) {
  const value = String(text || '');
  if (value.length <= PREVIEW_MAX_CHARS) return value;
  return `${value.slice(0, PREVIEW_MAX_CHARS)}…`;
}

function resetListPagination() {
  listDisplayLimit = LIST_PAGE_SIZE;
}

function getSearchIndexForNotes(notes) {
  if (typeof buildSearchIndex === 'function') {
    return buildSearchIndex(notes);
  }
  return cachedSearchIndex || new Map();
}

function invalidateSearchIndex() {
  cachedSearchIndex = null;
}

function formatCreatedAt(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoString;
  }
}

function formatNoteMeta(note) {
  let meta = `Created ${formatCreatedAt(note.createdAt)}`;
  if (note.updatedAt) {
    meta += ` · Updated ${formatCreatedAt(note.updatedAt)}`;
  }
  return meta;
}

function refreshSecureNoteUi() {
  const configured = isVaultConfigured();
  const unlocked = isVaultUnlocked();

  noteSecureCheckbox.disabled = !configured || !unlocked;
  if (!configured) {
    noteSecureCheckbox.checked = false;
    secureNoteHint.textContent =
      'Set a master password in Settings to enable secure notes.';
  } else if (!unlocked) {
    noteSecureCheckbox.checked = false;
    secureNoteHint.textContent =
      'Unlock the vault in Settings before saving or viewing secure notes.';
  } else {
    secureNoteHint.textContent =
      'Content will be encrypted. Title stays visible in the list.';
  }
}

function isNoteEditBlocked(note) {
  return note.secure && !isVaultUnlocked();
}

function setDetailMode(mode) {
  detailMode = mode;
  noteDetailView.hidden = mode !== 'view';
  noteDetailEditForm.hidden = mode !== 'edit';
  noteDetailHistoryPanel.hidden = mode !== 'history';
  noteDetailHistoryPreview.hidden = true;
}

function openCreateDrawer() {
  drawerMode = 'create';
  selectedNoteId = null;
  detailMode = 'view';
  if (noteDrawer) noteDrawer.hidden = false;
  document.body.classList.add('note-drawer-open');
  if (noteCreatorPanel) noteCreatorPanel.hidden = false;
  if (noteDetailPanel) noteDetailPanel.hidden = true;
  if (noteDrawerTitle) noteDrawerTitle.textContent = 'New note';
  clearCreateForm();
  refreshSecureNoteUi();
}

function openDetailDrawer() {
  drawerMode = 'detail';
  if (noteDrawer) noteDrawer.hidden = false;
  document.body.classList.add('note-drawer-open');
  if (noteCreatorPanel) noteCreatorPanel.hidden = true;
  if (noteDetailPanel) noteDetailPanel.hidden = false;
}

function closeDrawer() {
  drawerMode = 'closed';
  if (noteDrawer) noteDrawer.hidden = true;
  document.body.classList.remove('note-drawer-open');
  if (noteCreatorPanel) noteCreatorPanel.hidden = true;
  clearNoteDetail();
  clearCreateForm();
}

function clearNoteDetail() {
  selectedNoteId = null;
  detailMode = 'view';
  if (noteDetailPanel) noteDetailPanel.hidden = true;
  noteDetailTitle.textContent = '';
  noteDetailMeta.textContent = '';
  noteDetailBody.textContent = '';
  noteDetailEditHint.hidden = true;
  noteDetailEditHint.textContent = '';
  noteDetailHistoryList.innerHTML = '';
  setDetailMode('view');
}

function secureNoteDecryptError() {
  return (
    'Could not decrypt this note. If you reset your vault or changed your master password, ' +
    'older secure notes cannot be recovered. Delete the note and create a new secure one.'
  );
}

function secureNoteLockedMessage() {
  return 'This note is encrypted. Unlock the vault in Settings, then click the note again.';
}

async function decryptSecurePreview(note) {
  if (!note.ciphertext || !note.iv) {
    return 'Secure note is missing encrypted data.';
  }
  try {
    return await decryptContent(note.ciphertext, note.iv);
  } catch {
    return secureNoteDecryptError();
  }
}

async function resolveNoteBody(note) {
  if (note.secure) {
    if (!isVaultUnlocked()) return secureNoteLockedMessage();
    return decryptSecurePreview(note);
  }
  return note.content || '';
}

async function resolveHistoryBody(entry) {
  if (entry.secure) {
    if (!isVaultUnlocked()) return secureNoteLockedMessage();
    if (!entry.ciphertext || !entry.iv) return 'Secure version is missing encrypted data.';
    try {
      return await decryptContent(entry.ciphertext, entry.iv);
    } catch {
      return secureNoteDecryptError();
    }
  }
  return entry.content || '';
}

function scrollDetailIntoView() {
  if (noteDrawer && typeof noteDrawer.scrollIntoView === 'function') {
    noteDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function updateDetailActionButtons(note) {
  const blocked = isNoteEditBlocked(note);
  noteDetailEditBtn.disabled = blocked;
  noteDetailEditHint.hidden = !blocked;
  noteDetailEditHint.textContent = blocked
    ? 'Unlock the vault in Settings to edit this secure note.'
    : '';
}

async function renderDetailView(note) {
  setDetailMode('view');
  noteDetailTitle.textContent = note.title || '(Untitled)';
  noteDetailMeta.textContent = formatNoteMeta(note);
  updateDetailActionButtons(note);

  noteDetailBody.textContent = 'Loading…';
  noteDetailBody.textContent = await resolveNoteBody(note);
  scrollDetailIntoView();
}

async function enterEditMode(note) {
  if (isNoteEditBlocked(note)) return;

  setDetailMode('edit');
  noteDetailEditTitle.value = note.title || '';
  noteDetailEditContent.value = note.secure ? await decryptSecurePreview(note) : note.content || '';
  noteDetailEditTitle.focus();
}

async function renderHistoryList(note) {
  setDetailMode('history');
  noteDetailHistoryList.innerHTML = '';
  const history = getHistory(note);

  if (history.length === 0) {
    const empty = createEmptyState('🕐', 'No version history', 'Edits will appear here after you save changes.');
    noteDetailHistoryList.appendChild(empty);
    return;
  }

  history.forEach((entry, index) => {
    const li = document.createElement('li');
    li.className = 'note-detail-history-item';

    const label = document.createElement('span');
    label.textContent = `${formatCreatedAt(entry.changedAt)} — ${entry.title || '(Untitled)'}`;

    const actions = document.createElement('div');
    actions.className = 'note-detail-history-actions';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn btn--secondary btn--sm';
    viewBtn.textContent = 'View';
    viewBtn.addEventListener('click', async () => {
      noteDetailHistoryPreview.hidden = false;
      noteDetailHistoryPreviewTitle.textContent = entry.title || '(Untitled)';
      noteDetailHistoryPreviewMeta.textContent = formatCreatedAt(entry.changedAt);
      noteDetailHistoryPreviewBody.textContent = 'Loading…';
      noteDetailHistoryPreviewBody.textContent = await resolveHistoryBody(entry);
    });

    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'btn btn--danger btn--sm';
    restoreBtn.textContent = 'Restore';
    restoreBtn.disabled = isNoteEditBlocked(note);
    restoreBtn.addEventListener('click', async () => {
      const confirmed = await confirmAction({
        title: 'Restore version',
        message: `Restore "${entry.title || '(Untitled)'}" from ${formatCreatedAt(entry.changedAt)}? Your current content will be saved to history.`,
        confirmText: 'Restore',
        cancelText: 'Cancel',
        variant: 'danger',
      });
      if (!confirmed) return;

      if (note.secure && !isVaultUnlocked()) {
        showSaveConfirmation('Unlock the vault in Settings first.', true);
        return;
      }

      restoreVersion(note.id, index);
      await renderNotesList();
      showSaveConfirmation('Version restored.');
    });

    actions.appendChild(viewBtn);
    actions.appendChild(restoreBtn);
    li.appendChild(label);
    li.appendChild(actions);
    noteDetailHistoryList.appendChild(li);
  });
}

async function showNoteDetail(noteOrId) {
  const id = typeof noteOrId === 'string' ? noteOrId : noteOrId?.id;
  const note = getNoteById(id);
  if (!note) {
    if (drawerMode === 'detail') closeDrawer();
    else clearNoteDetail();
    return;
  }

  selectedNoteId = note.id;
  openDetailDrawer();
  if (noteDrawerTitle) noteDrawerTitle.textContent = note.title || '(Untitled)';

  if (detailMode === 'edit') {
    await enterEditMode(note);
    return;
  }
  if (detailMode === 'history') {
    noteDetailTitle.textContent = note.title || '(Untitled)';
    noteDetailMeta.textContent = formatNoteMeta(note);
    updateDetailActionButtons(note);
    await renderHistoryList(note);
    scrollDetailIntoView();
    return;
  }

  await renderDetailView(note);
}

function refreshSelectedNoteDetail() {
  if (selectedNoteId) {
    detailMode = 'view';
    showNoteDetail(selectedNoteId);
  }
}

function getSearchDeps(notes) {
  if (!cachedSearchIndex && notes && typeof buildSearchIndex === 'function') {
    cachedSearchIndex = buildSearchIndex(notes);
  }
  return {
    isVaultUnlocked,
    decryptContent,
    searchIndex: cachedSearchIndex || undefined,
  };
}

function getExportDeps() {
  return {
    isVaultUnlocked,
    decryptContent,
  };
}

function handleDeleteNote(note, event) {
  event.stopPropagation();
  const title = note.title || '(Untitled)';
  confirmAction({
    title: 'Delete note',
    message: `Delete "${title}"? This cannot be undone.`,
    confirmText: 'Delete',
    cancelText: 'Cancel',
    variant: 'danger',
  }).then((confirmed) => {
    if (!confirmed) return;

    deleteNote(note.id);
    selectedNoteIds.delete(note.id);
    invalidateSearchIndex();
    if (selectedNoteId === note.id) closeDrawer();
    renderNotesList();
  });
}

function toggleNoteSelection(noteId, checked) {
  if (checked) selectedNoteIds.add(noteId);
  else selectedNoteIds.delete(noteId);
}

async function handleExport(notes) {
  if (notes.length === 0) {
    showExportFeedback('No notes available to export.');
    return;
  }

  const format = exportFormatSelect.value;
  const deps = getExportDeps();

  if (format === 'json') {
    const content = await buildJsonExport(notes, deps);
    downloadExport('astranotes-export.json', content, 'application/json');
  } else {
    const content = await buildPlainTextExport(notes, deps);
    downloadExport('astranotes-export.txt', content, 'text/plain');
  }
}

function handleExportAll() {
  handleExport(loadNotes());
}

function handleExportSelected() {
  if (selectedNoteIds.size === 0) {
    showExportFeedback('Please select at least one note to export.');
    return;
  }

  const notes = loadNotes().filter((note) => selectedNoteIds.has(note.id));
  handleExport(notes);
}

async function handleSaveEdit(event) {
  event.preventDefault();
  if (!selectedNoteId) return;

  const title = noteDetailEditTitle.value.trim();
  const content = noteDetailEditContent.value.trim();

  if (!title && !content) {
    showSaveConfirmation('Add a title or some content before saving.', true);
    return;
  }

  try {
    await updateNote(selectedNoteId, {
      title: title || '(Untitled)',
      content,
    });
    detailMode = 'view';
    showSaveConfirmation('Note updated.');
    invalidateSearchIndex();
    await renderNotesList();
  } catch (error) {
    const message =
      error?.message === 'VAULT_LOCKED'
        ? 'Unlock the vault in Settings first.'
        : 'Could not save changes. Try again.';
    showSaveConfirmation(message, true);
  }
}

function handleCancelEdit() {
  detailMode = 'view';
  if (selectedNoteId) showNoteDetail(selectedNoteId);
}

/**
 * Renders saved notes from storage, optionally filtered by searchQuery.
 */
let notesListRenderQueue = Promise.resolve();

function updateNotesStats(notes) {
  if (!statTotalNotes) return;

  const total = notes.length;
  const secure = notes.filter((note) => note.secure).length;

  statTotalNotes.textContent = String(total);
  statSecureNotes.textContent = String(secure);
}

const SECURE_BADGE_ICON =
  '<svg class="note-secure-badge__icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

function renderNotesList() {
  notesListRenderQueue = notesListRenderQueue.then(() => renderNotesListInner());
  return notesListRenderQueue;
}

async function renderNotesListInner() {
  const allNotes = loadNotes();
  updateNotesStats(allNotes);
  notesContainer.innerHTML = '';

  const existingIds = new Set(allNotes.map((n) => n.id));
  for (const id of selectedNoteIds) {
    if (!existingIds.has(id)) selectedNoteIds.delete(id);
  }

  const selectedStillExists = allNotes.some((n) => n.id === selectedNoteId);
  if (!selectedStillExists && drawerMode === 'detail') closeDrawer();
  else if (!selectedStillExists) clearNoteDetail();

  if (allNotes.length === 0) {
    notesContainer.appendChild(
      createEmptyState('📝', 'No notes yet', 'Click + New Note to create your first note.')
    );
    return;
  }

  const sorted = [...allNotes].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  const visibleNotes = await filterNotesByQuery(
    sorted,
    searchQuery,
    getSearchDeps(allNotes)
  );

  if (visibleNotes.length === 0) {
    notesContainer.appendChild(
      createEmptyState('🔍', 'No matching notes', 'Try a different search term.')
    );
    return;
  }

  const pageNotes = visibleNotes.slice(0, listDisplayLimit);
  const hasMore = visibleNotes.length > listDisplayLimit;

  pageNotes.forEach((note) => {
    const li = document.createElement('li');
    li.className = 'note-item';
    if (note.id === selectedNoteId) li.classList.add('is-selected');
    if (note.secure) li.classList.add('note-item--secure');

    const selectRow = document.createElement('div');
    selectRow.className = 'note-item-select-row';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'note-item-checkbox';
    checkbox.checked = selectedNoteIds.has(note.id);
    checkbox.setAttribute('aria-label', `Select ${note.title || 'note'}`);
    checkbox.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleNoteSelection(note.id, checkbox.checked);
    });

    const headerEl = document.createElement('div');
    headerEl.className = 'note-item-header';

    const titleRow = document.createElement('div');
    titleRow.className = 'note-item-title-row';

    const titleEl = document.createElement('div');
    titleEl.className = 'note-item-title';
    titleEl.textContent = note.title || '(Untitled)';

    titleRow.appendChild(titleEl);

    if (note.secure) {
      const badge = document.createElement('span');
      badge.className = 'note-secure-badge';
      badge.innerHTML = `${SECURE_BADGE_ICON}<span class="note-secure-badge__text">Secure</span>`;
      badge.setAttribute('aria-label', 'Secure note');
      titleRow.appendChild(badge);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'note-delete-btn btn btn--ghost btn--sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', `Delete ${note.title || 'note'}`);
    deleteBtn.addEventListener('click', (event) => handleDeleteNote(note, event));

    headerEl.appendChild(titleRow);
    headerEl.appendChild(deleteBtn);

    selectRow.appendChild(checkbox);
    selectRow.appendChild(headerEl);
    li.appendChild(selectRow);

    const metaEl = document.createElement('div');
    metaEl.className = 'note-item-meta';
    metaEl.textContent = formatCreatedAt(note.createdAt);
    li.appendChild(metaEl);

    if (!note.secure && note.content) {
      const previewEl = document.createElement('div');
      previewEl.className = 'note-item-preview';
      previewEl.textContent = truncatePreview(note.content);
      li.appendChild(previewEl);
    } else if (note.secure) {
      const previewEl = document.createElement('div');
      previewEl.className = 'note-item-preview note-item-preview--locked';
      previewEl.textContent = isVaultUnlocked()
        ? 'Secure note — click to view content'
        : 'Encrypted — unlock vault in Settings, then click to view';
      li.appendChild(previewEl);
    }

    li.addEventListener('click', () => {
      selectedNoteId = note.id;
      detailMode = 'view';
      showNoteDetail(note.id);
      renderNotesList();
    });

    notesContainer.appendChild(li);
  });

  if (hasMore) {
    const loadMoreLi = document.createElement('li');
    loadMoreLi.className = 'notes-load-more';
    const loadMoreBtn = document.createElement('button');
    loadMoreBtn.type = 'button';
    loadMoreBtn.className = 'btn btn--secondary';
    loadMoreBtn.textContent = `Show more (${visibleNotes.length - listDisplayLimit} remaining)`;
    loadMoreBtn.addEventListener('click', () => {
      listDisplayLimit += LIST_PAGE_SIZE;
      renderNotesList();
    });
    loadMoreLi.appendChild(loadMoreBtn);
    notesContainer.appendChild(loadMoreLi);
  }

  const summary = document.createElement('li');
  summary.className = 'notes-list-summary';
  summary.textContent = `Showing ${pageNotes.length} of ${visibleNotes.length} notes (${allNotes.length} total)`;
  notesContainer.appendChild(summary);

  if (selectedNoteId && drawerMode === 'detail') {
    showNoteDetail(selectedNoteId);
  }
}

/* --- Save flow: validate → persist → feedback → list --- */

async function handleSaveNote() {
  const title = noteTitleInput.value.trim();
  const content = noteContentInput.value.trim();
  const secure = noteSecureCheckbox.checked;

  if (!title && !content) {
    showSaveConfirmation('Add a title or some content before saving.', true);
    return;
  }

  if (secure && !isVaultConfigured()) {
    showSaveConfirmation(
      'Set a master password in Settings before saving secure notes.',
      true
    );
    return;
  }

  if (secure && !isVaultUnlocked()) {
    showSaveConfirmation('Unlock the vault in Settings first.', true);
    return;
  }

  saveNoteButton.disabled = true;
  try {
    await addNote({
      title: title || '(Untitled)',
      content,
      secure,
    });
    clearCreateForm();
    showSaveConfirmation(
      secure ? 'Secure note saved.' : 'Note saved.'
    );
    invalidateSearchIndex();
    resetListPagination();
    closeDrawer();
    renderNotesList();
  } catch (error) {
    const message =
      error?.message === 'VAULT_LOCKED'
        ? 'Unlock the vault in Settings first.'
        : 'Could not save the note. Try again.';
    showSaveConfirmation(message, true);
  } finally {
    saveNoteButton.disabled = false;
  }
}

/* --- Boot --- */

saveNoteButton.addEventListener('click', () => {
  handleSaveNote();
});

if (newNoteBtn) {
  newNoteBtn.addEventListener('click', openCreateDrawer);
}

function handleDrawerClose() {
  closeDrawer();
  renderNotesList();
}

if (noteDrawerCloseBtn) {
  noteDrawerCloseBtn.addEventListener('click', handleDrawerClose);
}

if (noteDrawerBackdrop) {
  noteDrawerBackdrop.addEventListener('click', handleDrawerClose);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && drawerMode !== 'closed') {
    handleDrawerClose();
  }
});

noteSecureCheckbox.addEventListener('change', refreshSecureNoteUi);

noteSearchInput.addEventListener('input', () => {
  if (searchDebounceTimerId) clearTimeout(searchDebounceTimerId);
  searchDebounceTimerId = setTimeout(() => {
    searchQuery = noteSearchInput.value;
    resetListPagination();
    renderNotesList();
    searchDebounceTimerId = null;
  }, SEARCH_DEBOUNCE_MS);
});

noteDetailEditBtn.addEventListener('click', async () => {
  const note = getNoteById(selectedNoteId);
  if (!note || isNoteEditBlocked(note)) return;
  await enterEditMode(note);
});

noteDetailHistoryBtn.addEventListener('click', async () => {
  const note = getNoteById(selectedNoteId);
  if (!note) return;
  noteDetailTitle.textContent = note.title || '(Untitled)';
  noteDetailMeta.textContent = formatNoteMeta(note);
  updateDetailActionButtons(note);
  await renderHistoryList(note);
});

noteDetailEditForm.addEventListener('submit', handleSaveEdit);
document.getElementById('note-detail-cancel').addEventListener('click', handleCancelEdit);

exportAllBtn.addEventListener('click', handleExportAll);
exportSelectedBtn.addEventListener('click', handleExportSelected);

refreshSecureNoteUi();
renderNotesList();

if (typeof registerUiHooks === 'function') {
  registerUiHooks({
    renderNotesList,
    refreshSecureNoteUi,
    refreshSelectedNoteDetail,
  });
}

if (typeof emit === 'function') {
  emit('app:ready', window.AstraNotes);
}

window.refreshSecureNoteUi = refreshSecureNoteUi;
window.renderNotesList = renderNotesList;
window.refreshSelectedNoteDetail = refreshSelectedNoteDetail;
