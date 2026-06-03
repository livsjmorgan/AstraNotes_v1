const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadRendererDom } = require('./helpers/loadRendererDom');

describe('renderer integration', () => {
  /** @type {Window} */
  let window;

  beforeEach(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-dom-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    window = loadRendererDom();
    window.showConfirm = async () => true;
  });

  function get(id) {
    return window.document.getElementById(id);
  }

  function seedNotes(notes) {
    window.invalidateNotesCache();
    window.persistNotes(notes);
    window.invalidateNotesCache();
  }

  function loadStoredNotes() {
    return window.loadNotes();
  }

  it('shows an empty-state message when there are no notes', async () => {
    await window.renderNotesList();
    const items = window.document.querySelectorAll('#notes-container li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /No notes yet/);
  });

  it('saves a note, shows confirmation, clears the form, and updates the list', async () => {
    get('note-title').value = 'My title';
    get('note-content').value = 'My content';
    get('save-note').click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const feedback = get('save-feedback');
    assert.equal(feedback.hidden, false);
    assert.equal(feedback.textContent, 'Note saved.');
    assert.ok(feedback.classList.contains('feedback--success'));
    assert.equal(get('note-title').value, '');
    assert.equal(get('note-content').value, '');

    const titleEl = window.document.querySelector('.note-item-title');
    assert.equal(titleEl.textContent, 'My title');
  });

  it('rejects save when title and content are both empty', async () => {
    get('save-note').click();

    const feedback = get('save-feedback');
    assert.equal(feedback.hidden, false);
    assert.match(
      feedback.textContent,
      /Add a title or some content before saving/
    );

    await window.renderNotesList();
    const items = window.document.querySelectorAll('#notes-container li');
    assert.match(items[0].textContent, /No notes yet/);
  });

  it('lists newer notes before older ones', async () => {
    seedNotes([
      {
        id: 'older',
        title: 'Older',
        content: '',
        createdAt: '2020-01-01T00:00:00.000Z',
      },
      {
        id: 'newer',
        title: 'Newer',
        content: '',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ]);

    await window.renderNotesList();

    const titles = [
      ...window.document.querySelectorAll('.note-item-title'),
    ].map((el) => el.textContent);
    assert.deepEqual(titles, ['Newer', 'Older']);
  });

  it('filters notes as the user types in the search box', async () => {
    seedNotes([
      {
        id: '1',
        title: 'Groceries',
        content: 'Buy apples',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      {
        id: '2',
        title: 'Work',
        content: 'Finish report',
        createdAt: '2025-01-02T00:00:00.000Z',
      },
    ]);

    get('note-search').value = 'apple';
    get('note-search').dispatchEvent(new window.Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));

    let titles = [
      ...window.document.querySelectorAll('.note-item-title'),
    ].map((el) => el.textContent);
    assert.deepEqual(titles, ['Groceries']);

    get('note-search').value = '';
    get('note-search').dispatchEvent(new window.Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));

    titles = [
      ...window.document.querySelectorAll('.note-item-title'),
    ].map((el) => el.textContent);
    assert.deepEqual(titles, ['Work', 'Groceries']);
  });

  it('shows a no-match message when search finds nothing', async () => {
    seedNotes([
      {
        id: '1',
        title: 'Groceries',
        content: 'Buy apples',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ]);

    get('note-search').value = 'zzzz';
    get('note-search').dispatchEvent(new window.Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));

    const items = window.document.querySelectorAll('#notes-container li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /No matching notes/);
  });

  it('deletes a note when the user confirms', async () => {
    seedNotes([
      {
        id: 'keep',
        title: 'Keep me',
        content: 'Stay',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      {
        id: 'remove',
        title: 'Remove me',
        content: 'Go',
        createdAt: '2025-01-02T00:00:00.000Z',
      },
    ]);

    window.showConfirm = async () => true;
    await window.renderNotesList();

    const deleteButtons = window.document.querySelectorAll('.note-delete-btn');
    assert.equal(deleteButtons.length, 2);
    deleteButtons[0].click();
    await new Promise((resolve) => setTimeout(resolve, 50));

    const titles = [
      ...window.document.querySelectorAll('.note-item-title'),
    ].map((el) => el.textContent);
    assert.deepEqual(titles, ['Keep me']);

    const stored = loadStoredNotes();
    assert.equal(stored.length, 1);
    assert.equal(stored[0].id, 'keep');
  });

  it('keeps a note when delete confirmation is cancelled', async () => {
    seedNotes([
      {
        id: 'only',
        title: 'Only note',
        content: 'Body',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ]);

    window.showConfirm = async () => false;
    await window.renderNotesList();

    window.document.querySelector('.note-delete-btn').click();
    await new Promise((resolve) => setTimeout(resolve, 50));

    const titles = [
      ...window.document.querySelectorAll('.note-item-title'),
    ].map((el) => el.textContent);
    assert.deepEqual(titles, ['Only note']);
    assert.equal(loadStoredNotes().length, 1);
  });

  it('updates a note from edit mode and refreshes the list', async () => {
    seedNotes([
      {
        id: 'edit-me',
        title: 'Before',
        content: 'Old content',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ]);

    await window.renderNotesList();
    window.document.querySelector('.note-item').click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    get('note-detail-edit').click();
    get('note-detail-edit-title').value = 'After';
    get('note-detail-edit-content').value = 'New content';
    get('note-detail-edit-form').dispatchEvent(
      new window.Event('submit', { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    const stored = loadStoredNotes();
    assert.equal(stored[0].title, 'After');
    assert.equal(stored[0].content, 'New content');

    const titleEl = window.document.querySelector('.note-item-title');
    assert.equal(titleEl.textContent, 'After');
  });

  it('shows export feedback when no notes exist', async () => {
    await window.renderNotesList();
    get('export-all').click();

    const feedback = get('export-feedback');
    assert.equal(feedback.hidden, false);
    assert.match(feedback.textContent, /No notes available to export/);
  });

  it('shows export feedback when exporting with nothing selected', async () => {
    seedNotes([
      {
        id: '1',
        title: 'Note',
        content: 'Body',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ]);

    await window.renderNotesList();
    get('export-selected').click();

    const feedback = get('export-feedback');
    assert.equal(feedback.hidden, false);
    assert.match(feedback.textContent, /select at least one note/);
  });

  it('restores a version from history and refreshes the UI', async () => {
    seedNotes([
      {
        id: 'hist',
        title: 'Current',
        content: 'Latest',
        createdAt: '2025-01-01T00:00:00.000Z',
        history: [
          {
            title: 'Previous',
            content: 'Older body',
            changedAt: '2025-01-02T00:00:00.000Z',
          },
        ],
      },
    ]);

    window.showConfirm = async () => true;
    await window.renderNotesList();
    window.document.querySelector('.note-item').click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    get('note-detail-history').click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const restoreBtn = window.document.querySelector(
      '.note-detail-history-actions button:last-child'
    );
    restoreBtn.click();
    await new Promise((resolve) => setTimeout(resolve, 50));

    const stored = loadStoredNotes();
    assert.equal(stored[0].title, 'Previous');
    assert.equal(stored[0].content, 'Older body');
  });
});
