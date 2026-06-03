const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeQuery,
  matchesPartial,
  noteMatchesQuery,
  filterNotesByQuery,
} = require('../src/noteSearch');

describe('noteSearch', () => {
  const normalNote = {
    id: '1',
    title: 'Shopping List',
    content: 'Buy milk and eggs',
    createdAt: '2025-01-01T00:00:00.000Z',
  };

  const secureNote = {
    id: '2',
    title: 'Secret Plans',
    secure: true,
    ciphertext: 'abc',
    iv: 'def',
    createdAt: '2025-01-02T00:00:00.000Z',
  };

  it('normalizes queries to lowercase trimmed strings', () => {
    assert.equal(normalizeQuery('  Hello '), 'hello');
    assert.equal(normalizeQuery(''), '');
  });

  it('matches partial text case-insensitively', () => {
    assert.equal(matchesPartial('Buy MILK today', 'milk'), true);
    assert.equal(matchesPartial('Buy eggs', 'milk'), false);
  });

  it('matches normal notes by title or content', async () => {
    assert.equal(await noteMatchesQuery(normalNote, 'shopping'), true);
    assert.equal(await noteMatchesQuery(normalNote, 'EGGS'), true);
    assert.equal(await noteMatchesQuery(normalNote, 'banana'), false);
  });

  it('returns all notes when the query is empty', async () => {
    const notes = [normalNote, secureNote];
    const filtered = await filterNotesByQuery(notes, '', {});
    assert.deepEqual(filtered, notes);
    assert.equal(await noteMatchesQuery(normalNote, '   ', {}), true);
  });

  it('matches secure notes by title only when the vault is locked', async () => {
    const deps = {
      isVaultUnlocked: () => false,
      decryptContent: async () => 'top secret payload',
    };
    assert.equal(await noteMatchesQuery(secureNote, 'secret', deps), true);
    assert.equal(await noteMatchesQuery(secureNote, 'payload', deps), false);
  });

  it('matches secure note content when the vault is unlocked', async () => {
    const deps = {
      isVaultUnlocked: () => true,
      decryptContent: async () => 'top secret payload',
    };
    assert.equal(await noteMatchesQuery(secureNote, 'payload', deps), true);
  });

  it('filters notes by query', async () => {
    const filtered = await filterNotesByQuery(
      [normalNote, secureNote],
      'shopping',
      { isVaultUnlocked: () => false }
    );
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, '1');
  });
});
