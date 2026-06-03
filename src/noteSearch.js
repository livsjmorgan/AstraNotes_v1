/**
 * Note search helpers — case-insensitive partial match, secure-note aware.
 * Uses a search index for plain notes and lazy decrypt for secure notes.
 */

function normalizeQuery(query) {
  return String(query || '').trim().toLowerCase();
}

function matchesPartial(text, query) {
  const normalized = normalizeQuery(query);
  if (!normalized) return true;
  return String(text || '').toLowerCase().includes(normalized);
}

async function noteMatchesQuery(note, query, deps = {}) {
  const normalized = normalizeQuery(query);
  if (!normalized) return true;

  const isVaultUnlocked =
    typeof deps.isVaultUnlocked === 'function' ? deps.isVaultUnlocked : () => false;
  const decryptContent =
    typeof deps.decryptContent === 'function' ? deps.decryptContent : null;
  const searchIndex = deps.searchIndex;

  if (matchesPartial(note.title, normalized)) return true;

  if (note.secure) {
    if (!isVaultUnlocked() || !decryptContent || !note.ciphertext || !note.iv) {
      return false;
    }
    try {
      const plaintext = await decryptContent(note.ciphertext, note.iv);
      return matchesPartial(plaintext, normalized);
    } catch {
      return false;
    }
  }

  if (searchIndex && typeof indexMatches === 'function') {
    return indexMatches(searchIndex, note.id, normalized);
  }

  return matchesPartial(note.content, normalized);
}

async function filterNotesByQuery(notes, query, deps = {}) {
  const normalized = normalizeQuery(query);
  if (!normalized) return notes;

  const searchIndex = deps.searchIndex;
  const isVaultUnlocked =
    typeof deps.isVaultUnlocked === 'function' ? deps.isVaultUnlocked : () => false;
  const decryptContent =
    typeof deps.decryptContent === 'function' ? deps.decryptContent : null;

  const matched = [];
  const secureNeedDecrypt = [];

  for (const note of notes) {
    if (matchesPartial(note.title, normalized)) {
      matched.push(note);
      continue;
    }

    if (note.secure) {
      if (!isVaultUnlocked() || !decryptContent) continue;
      secureNeedDecrypt.push(note);
      continue;
    }

    if (searchIndex && typeof indexMatches === 'function') {
      if (indexMatches(searchIndex, note.id, normalized)) matched.push(note);
    } else if (matchesPartial(note.content, normalized)) {
      matched.push(note);
    }
  }

  if (secureNeedDecrypt.length === 0) return matched;

  const decryptResults = await Promise.all(
    secureNeedDecrypt.map(async (note) => ({
      note,
      matches: await noteMatchesQuery(note, query, deps),
    }))
  );

  for (const entry of decryptResults) {
    if (entry.matches) matched.push(entry.note);
  }

  return matched;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    normalizeQuery,
    matchesPartial,
    noteMatchesQuery,
    filterNotesByQuery,
  };
}
