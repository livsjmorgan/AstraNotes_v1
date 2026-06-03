const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createLocalStorageMock } = require('./helpers/localStorageMock');
const vault = require('../src/secureVault');
const noteHistory = require('../src/noteHistory');
const {
  loadNotes,
  persistNotes,
  addNote,
  updateNote,
} = require('../src/noteStorage');
const {
  LOCKED_EXPORT_MESSAGE,
  resolveNoteForExport,
  buildPlainTextExport,
  buildJsonExport,
} = require('../src/noteExport');

describe('noteExport', () => {
  beforeEach(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-test-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    global.localStorage = createLocalStorageMock();
    Object.assign(global, {
      isVaultConfigured: vault.isVaultConfigured,
      isVaultUnlocked: vault.isVaultUnlocked,
      encryptContent: vault.encryptContent,
      decryptContent: vault.decryptContent,
      pushHistorySnapshot: noteHistory.pushHistorySnapshot,
      loadNotes,
      persistNotes,
    });
  });

  it('builds plain text export for normal notes', async () => {
    const notes = [
      { id: '1', title: 'First', content: 'Hello', createdAt: '2025-01-01T00:00:00.000Z' },
      { id: '2', title: 'Second', content: 'World', createdAt: '2025-01-02T00:00:00.000Z' },
    ];
    const text = await buildPlainTextExport(notes, {
      isVaultUnlocked: () => false,
    });
    assert.match(text, /First\n---\nHello/);
    assert.match(text, /Second\n---\nWorld/);
  });

  it('redacts locked secure note content in plain text export', async () => {
    const notes = [
      {
        id: '1',
        title: 'Secret',
        secure: true,
        ciphertext: 'abc',
        iv: 'def',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
    ];
    const text = await buildPlainTextExport(notes, {
      isVaultUnlocked: () => false,
    });
    assert.match(text, /Secret\n---\n\[Encrypted/);
    assert.doesNotMatch(text, /abc/);
  });

  it('builds JSON export with expected shape', async () => {
    const notes = [
      {
        id: '1',
        title: 'Note',
        content: 'Body',
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-02T00:00:00.000Z',
      },
    ];
    const json = await buildJsonExport(notes, { isVaultUnlocked: () => false });
    const parsed = JSON.parse(json);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, '1');
    assert.equal(parsed[0].title, 'Note');
    assert.equal(parsed[0].content, 'Body');
    assert.equal(parsed[0].secure, false);
    assert.equal(parsed[0].contentLocked, undefined);
  });

  it('marks locked secure notes with contentLocked in JSON export', async () => {
    const resolved = await resolveNoteForExport(
      {
        id: '1',
        title: 'Secret',
        secure: true,
        ciphertext: 'abc',
        iv: 'def',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      { isVaultUnlocked: () => false }
    );
    assert.equal(resolved.locked, true);
    assert.equal(resolved.content, null);

    const json = await buildJsonExport(
      [
        {
          id: '1',
          title: 'Secret',
          secure: true,
          ciphertext: 'abc',
          iv: 'def',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
      ],
      { isVaultUnlocked: () => false }
    );
    const parsed = JSON.parse(json);
    assert.equal(parsed[0].contentLocked, true);
    assert.equal(parsed[0].content, undefined);
  });

  it('includes decrypted content for unlocked secure notes', async () => {
    await vault.setMasterPassword('test-password-12');
    const saved = await addNote({
      title: 'Secret',
      content: 'Hidden body',
      secure: true,
    });

    const resolved = await resolveNoteForExport(saved, {
      isVaultUnlocked: vault.isVaultUnlocked,
      decryptContent: vault.decryptContent,
    });
    assert.equal(resolved.content, 'Hidden body');
    assert.equal(resolved.locked, false);
    vault.lockVault();
  });

  it('uses LOCKED_EXPORT_MESSAGE constant for redacted plain text', () => {
    assert.match(LOCKED_EXPORT_MESSAGE, /Encrypted/);
  });
});
