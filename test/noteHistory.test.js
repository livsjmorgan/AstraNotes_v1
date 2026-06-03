const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createLocalStorageMock } = require('./helpers/localStorageMock');
const noteHistory = require('../src/noteHistory');
const {
  MAX_VERSIONS,
  createSnapshot,
  pushHistorySnapshot,
  getHistory,
  restoreVersion,
} = noteHistory;
const { loadNotes, persistNotes } = require('../src/noteStorage');

describe('noteHistory', () => {
  beforeEach(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-test-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    global.localStorage = createLocalStorageMock();
    Object.assign(global, require('../src/noteStorage'));
    Object.assign(global, {
      pushHistorySnapshot: noteHistory.pushHistorySnapshot,
      getHistory: noteHistory.getHistory,
      restoreVersion: noteHistory.restoreVersion,
    });
  });

  it('creates a snapshot for a normal note', () => {
    const snapshot = createSnapshot({
      title: 'Title',
      content: 'Body',
      createdAt: '2025-01-01T00:00:00.000Z',
    });
    assert.equal(snapshot.title, 'Title');
    assert.equal(snapshot.content, 'Body');
    assert.match(snapshot.changedAt, /^\d{4}-/);
  });

  it('creates a snapshot for a secure note with ciphertext', () => {
    const snapshot = createSnapshot({
      title: 'Secret',
      secure: true,
      ciphertext: 'abc',
      iv: 'def',
    });
    assert.equal(snapshot.secure, true);
    assert.equal(snapshot.ciphertext, 'abc');
    assert.equal(snapshot.iv, 'def');
    assert.equal(snapshot.content, undefined);
  });

  it('caps history at MAX_VERSIONS entries', () => {
    const note = { title: 'T', content: 'v0' };
    for (let i = 0; i < MAX_VERSIONS + 3; i += 1) {
      note.content = `v${i}`;
      pushHistorySnapshot(note);
    }
    assert.equal(note.history.length, MAX_VERSIONS);
    assert.equal(note.history[0].content, `v${MAX_VERSIONS + 2}`);
  });

  it('restores a previous version and pushes the current state to history', () => {
    const note = {
      id: 'n1',
      title: 'Original',
      content: 'First',
      createdAt: '2025-01-01T00:00:00.000Z',
    };
    persistNotes([note]);

    note.title = 'Updated';
    note.content = 'Second';
    pushHistorySnapshot(note);
    note.title = 'Latest';
    note.content = 'Third';
    persistNotes([note]);

    const restored = restoreVersion('n1', 0);
    assert.equal(restored.title, 'Updated');
    assert.equal(restored.content, 'Second');

    const notes = loadNotes();
    assert.equal(notes[0].title, 'Updated');
    assert.equal(getHistory(notes[0]).length, 2);
  });

  it('returns an empty array when no history exists', () => {
    assert.deepEqual(getHistory({ title: 'T', content: 'C' }), []);
  });
});
