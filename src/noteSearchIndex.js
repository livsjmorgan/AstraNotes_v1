/**
 * In-memory search index for plain notes — avoids scanning full content repeatedly.
 */

function buildPlainSearchText(note) {
  return `${note.title || ''}\n${note.content || ''}`.toLowerCase();
}

/**
 * @param {Array<{ id: string, title?: string, content?: string, secure?: boolean }>} notes
 * @returns {Map<string, string>}
 */
function buildSearchIndex(notes) {
  const index = new Map();
  for (const note of notes) {
    if (note.secure) continue;
    index.set(note.id, buildPlainSearchText(note));
  }
  return index;
}

function indexMatches(index, noteId, query) {
  const text = index.get(noteId);
  if (!text) return false;
  return text.includes(query);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildPlainSearchText, buildSearchIndex, indexMatches };
}
