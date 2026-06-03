/**
 * Per-note version history — snapshots before edits/restores, max 10 versions.
 */

const MAX_VERSIONS = 10;

function createSnapshot(note) {
  const snapshot = {
    title: note.title,
    changedAt: new Date().toISOString(),
  };

  if (note.secure) {
    snapshot.secure = true;
    snapshot.ciphertext = note.ciphertext;
    snapshot.iv = note.iv;
  } else {
    snapshot.content = note.content || '';
  }

  return snapshot;
}

function pushHistorySnapshot(note) {
  if (!note.history) note.history = [];
  note.history.unshift(createSnapshot(note));
  if (note.history.length > MAX_VERSIONS) {
    note.history = note.history.slice(0, MAX_VERSIONS);
  }
}

function getHistory(note) {
  return Array.isArray(note?.history) ? note.history : [];
}

function applySnapshotToNote(note, snapshot) {
  note.title = snapshot.title;
  note.updatedAt = new Date().toISOString();

  if (snapshot.secure) {
    note.secure = true;
    note.ciphertext = snapshot.ciphertext;
    note.iv = snapshot.iv;
    delete note.content;
  } else {
    note.content = snapshot.content || '';
    delete note.secure;
    delete note.ciphertext;
    delete note.iv;
  }
}

function restoreVersion(noteId, versionIndex) {
  const notes = loadNotes();
  const index = notes.findIndex((note) => note.id === noteId);
  if (index === -1) return null;

  const note = notes[index];
  const history = getHistory(note);
  if (versionIndex < 0 || versionIndex >= history.length) return null;

  const snapshotToRestore = history[versionIndex];
  pushHistorySnapshot(note);
  applySnapshotToNote(note, snapshotToRestore);
  persistNotes(notes);
  return note;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MAX_VERSIONS,
    createSnapshot,
    pushHistorySnapshot,
    getHistory,
    applySnapshotToNote,
    restoreVersion,
  };
}
