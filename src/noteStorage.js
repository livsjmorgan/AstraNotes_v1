/**
 * Note persistence layer — reads/writes notes to notes.json on disk.
 * In-memory cache avoids repeated full-file reads during a session.
 * Falls back to localStorage when Node file APIs are unavailable (tests).
 */

const STORAGE_KEY = 'astranotes:notes';

/** @type {Array<object> | null} */
let notesCache = null;

function invalidateNotesCache() {
  notesCache = null;
}

function canUseFileStorage() {
  try {
    require('./storagePaths');
    require('fs');
    return true;
  } catch {
    return false;
  }
}

function loadNotesFromFile() {
  const fs = require('fs');
  const { getNotesPath, ensureDataDir } = require('./storagePaths');
  try {
    ensureDataDir();
    const filePath = getNotesPath();
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistNotesToFile(notes) {
  const fs = require('fs');
  const { getNotesPath, ensureDataDir } = require('./storagePaths');
  ensureDataDir();
  fs.writeFileSync(getNotesPath(), JSON.stringify(notes), 'utf8');
}

function readNotesFromStorage() {
  if (canUseFileStorage()) {
    return loadNotesFromFile();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * @returns {Array<{
 *   id: string,
 *   title: string,
 *   content?: string,
 *   secure?: boolean,
 *   ciphertext?: string,
 *   iv?: string,
 *   createdAt: string
 * }>}
 */
function loadNotes() {
  if (notesCache === null) {
    notesCache = readNotesFromStorage();
  }
  return notesCache;
}

function persistNotes(notes) {
  notesCache = notes;
  if (canUseFileStorage()) {
    persistNotesToFile(notes);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

/**
 * Builds a note record. Timestamps use ISO strings for stable serialization.
 */
function buildNote({ title, content, secure = false }) {
  const note = {
    id: crypto.randomUUID(),
    title: title.trim(),
    createdAt: new Date().toISOString(),
  };
  if (secure) {
    note.secure = true;
  } else {
    note.content = content.trim();
  }
  return note;
}

/**
 * Appends a note and persists. Returns the saved note.
 * Secure notes require an unlocked vault; content is encrypted before save.
 */
async function addNote({ title, content, secure = false }) {
  const note = buildNote({
    title,
    content: secure ? '' : content,
    secure,
  });

  if (secure) {
    if (!isVaultUnlocked()) {
      throw new Error('VAULT_LOCKED');
    }
    if (!isVaultConfigured()) {
      throw new Error('VAULT_NOT_CONFIGURED');
    }
    const encrypted = await encryptContent(content.trim());
    note.ciphertext = encrypted.ciphertext;
    note.iv = encrypted.iv;
  }

  const notes = loadNotes();
  notes.push(note);
  persistNotes(notes);

  if (typeof emit === 'function') {
    emit('note:created', { note });
  }

  return note;
}

function deleteNote(id) {
  const notes = loadNotes();
  const next = notes.filter((note) => note.id !== id);
  if (next.length === notes.length) return notes.length;
  persistNotes(next);

  if (typeof emit === 'function') {
    emit('note:deleted', { id });
  }

  return next.length;
}

function getNoteById(id) {
  return loadNotes().find((note) => note.id === id) || null;
}

async function updateNote(id, { title, content }) {
  const notes = loadNotes();
  const index = notes.findIndex((note) => note.id === id);
  if (index === -1) throw new Error('NOTE_NOT_FOUND');

  const note = notes[index];
  pushHistorySnapshot(note);

  note.title = (title || '(Untitled)').trim();
  note.updatedAt = new Date().toISOString();

  if (note.secure) {
    if (!isVaultUnlocked()) throw new Error('VAULT_LOCKED');
    if (!isVaultConfigured()) throw new Error('VAULT_NOT_CONFIGURED');
    const encrypted = await encryptContent((content || '').trim());
    note.ciphertext = encrypted.ciphertext;
    note.iv = encrypted.iv;
    delete note.content;
  } else {
    note.content = (content || '').trim();
    delete note.secure;
    delete note.ciphertext;
    delete note.iv;
  }

  notes[index] = note;
  persistNotes(notes);

  if (typeof emit === 'function') {
    emit('note:updated', { note });
  }

  return note;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    STORAGE_KEY,
    loadNotes,
    persistNotes,
    buildNote,
    addNote,
    deleteNote,
    getNoteById,
    updateNote,
    invalidateNotesCache,
    canUseFileStorage,
    loadNotesFromFile,
    persistNotesToFile,
  };
}
