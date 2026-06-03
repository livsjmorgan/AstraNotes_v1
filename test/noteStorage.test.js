const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createLocalStorageMock } = require('./helpers/localStorageMock');
const vault = require('../src/secureVault');
const noteHistory = require('../src/noteHistory');
const {
  STORAGE_KEY,
  loadNotes,
  addNote,
  buildNote,
  deleteNote,
  updateNote,
  getNoteById,
  invalidateNotesCache,
} = require('../src/noteStorage');
const { getNotesPath } = require('../src/storagePaths');

describe('noteStorage', () => {
  beforeEach(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-test-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    global.localStorage = createLocalStorageMock();
    invalidateNotesCache();
    Object.assign(global, {
      isVaultConfigured: vault.isVaultConfigured,
      isVaultUnlocked: vault.isVaultUnlocked,
      encryptContent: vault.encryptContent,
      decryptContent: vault.decryptContent,
      pushHistorySnapshot: noteHistory.pushHistorySnapshot,
    });
  });

  it('returns an empty array when storage is missing', () => {
    assert.deepEqual(loadNotes(), []);
  });

  it('trims fields and assigns id and createdAt on buildNote', () => {
    const note = buildNote({ title: '  Hi  ', content: '  Body  ' });
    assert.equal(note.title, 'Hi');
    assert.equal(note.content, 'Body');
    assert.match(note.id, /^[0-9a-f-]{36}$/i);
    assert.doesNotThrow(() => new Date(note.createdAt).toISOString());
  });

  it('omits plaintext content when building a secure note', () => {
    const note = buildNote({ title: 'Secret', content: 'Hidden', secure: true });
    assert.equal(note.secure, true);
    assert.equal(note.content, undefined);
  });

  it('persists and reloads a note via addNote', async () => {
    const saved = await addNote({ title: 'T', content: 'C' });
    const notes = loadNotes();
    assert.equal(notes.length, 1);
    assert.deepEqual(notes[0], saved);
  });

  it('stores encrypted content for secure notes', async () => {
    await vault.setMasterPassword('test-password-12');
    const saved = await addNote({
      title: 'Secret',
      content: 'Hidden body',
      secure: true,
    });
    assert.equal(saved.secure, true);
    assert.ok(saved.ciphertext);
    assert.ok(saved.iv);
    assert.equal(saved.content, undefined);

    const plaintext = await vault.decryptContent(saved.ciphertext, saved.iv);
    assert.equal(plaintext, 'Hidden body');
    vault.lockVault();
  });

  it('returns an empty array when storage contains invalid JSON', () => {
    fs.writeFileSync(getNotesPath(), 'not-json');
    assert.deepEqual(loadNotes(), []);
  });

  it('returns an empty array when storage is not an array', () => {
    fs.writeFileSync(getNotesPath(), '{"foo":1}');
    assert.deepEqual(loadNotes(), []);
  });

  it('removes a note by id via deleteNote', async () => {
    const first = await addNote({ title: 'Keep', content: 'Stay' });
    const second = await addNote({ title: 'Remove', content: 'Go' });
    const remaining = deleteNote(second.id);
    assert.equal(remaining, 1);
    const notes = loadNotes();
    assert.equal(notes.length, 1);
    assert.equal(notes[0].id, first.id);
  });

  it('leaves storage unchanged when deleting a missing id', async () => {
    await addNote({ title: 'Only', content: 'One' });
    const remaining = deleteNote('missing-id');
    assert.equal(remaining, 1);
    assert.equal(loadNotes().length, 1);
  });

  it('returns a note by id via getNoteById', async () => {
    const saved = await addNote({ title: 'Find me', content: 'Here' });
    const found = getNoteById(saved.id);
    assert.deepEqual(found, saved);
    assert.equal(getNoteById('missing'), null);
  });

  it('updates a note and persists changes with history snapshot', async () => {
    const saved = await addNote({ title: 'Original', content: 'First' });
    const updated = await updateNote(saved.id, {
      title: 'Updated',
      content: 'Second',
    });
    assert.equal(updated.title, 'Updated');
    assert.equal(updated.content, 'Second');
    assert.ok(updated.updatedAt);

    const reloaded = getNoteById(saved.id);
    assert.equal(reloaded.content, 'Second');
    assert.equal(reloaded.history.length, 1);
    assert.equal(reloaded.history[0].title, 'Original');
    assert.equal(reloaded.history[0].content, 'First');
  });

  it('re-encrypts secure notes on update when vault is unlocked', async () => {
    await vault.setMasterPassword('test-password-12');
    const saved = await addNote({
      title: 'Secret',
      content: 'Old body',
      secure: true,
    });

    const updated = await updateNote(saved.id, {
      title: 'Secret',
      content: 'New body',
    });
    assert.equal(updated.secure, true);
    assert.equal(updated.content, undefined);
    assert.ok(updated.ciphertext);

    const plaintext = await vault.decryptContent(updated.ciphertext, updated.iv);
    assert.equal(plaintext, 'New body');
    vault.lockVault();
  });

  it('throws VAULT_LOCKED when updating a secure note with locked vault', async () => {
    await vault.setMasterPassword('test-password-12');
    const saved = await addNote({
      title: 'Secret',
      content: 'Body',
      secure: true,
    });
    vault.lockVault();

    await assert.rejects(
      () => updateNote(saved.id, { title: 'Secret', content: 'Changed' }),
      (error) => error.message === 'VAULT_LOCKED'
    );
  });
});
