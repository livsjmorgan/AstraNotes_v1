/**
 * Note export helpers — plain text and JSON, secure-note aware.
 */

const LOCKED_EXPORT_MESSAGE =
  '[Encrypted — unlock vault to export content]';

async function resolveNoteForExport(note, deps = {}) {
  const isVaultUnlocked =
    typeof deps.isVaultUnlocked === 'function' ? deps.isVaultUnlocked : () => false;
  const decryptContent =
    typeof deps.decryptContent === 'function' ? deps.decryptContent : null;

  const resolved = {
    id: note.id,
    title: note.title || '(Untitled)',
    secure: Boolean(note.secure),
    locked: false,
    content: note.content || '',
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };

  if (note.secure) {
    if (!isVaultUnlocked() || !decryptContent || !note.ciphertext || !note.iv) {
      resolved.locked = true;
      resolved.content = null;
      return resolved;
    }
    try {
      resolved.content = await decryptContent(note.ciphertext, note.iv);
    } catch {
      resolved.locked = true;
      resolved.content = null;
    }
  }

  return resolved;
}

async function buildPlainTextExport(notes, deps = {}) {
  const resolved = await Promise.all(
    notes.map((note) => resolveNoteForExport(note, deps))
  );
  const blocks = resolved.map((entry) => {
    const body = entry.locked ? LOCKED_EXPORT_MESSAGE : entry.content || '';
    return `${entry.title}\n---\n${body}`;
  });
  return blocks.join('\n\n');
}

async function buildJsonExport(notes, deps = {}) {
  const resolved = await Promise.all(
    notes.map((note) => resolveNoteForExport(note, deps))
  );
  const exported = resolved.map((entry) => {
    const row = {
      id: entry.id,
      title: entry.title,
      secure: entry.secure,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
    if (entry.locked) {
      row.contentLocked = true;
    } else {
      row.content = entry.content || '';
    }
    return row;
  });
  return JSON.stringify(exported, null, 2);
}

function downloadExport(filename, content, mimeType) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LOCKED_EXPORT_MESSAGE,
    resolveNoteForExport,
    buildPlainTextExport,
    buildJsonExport,
    downloadExport,
  };
}
