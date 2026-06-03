const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { buildSearchIndex, indexMatches } = require('../src/noteSearchIndex');
const { filterNotesByQuery } = require('../src/noteSearch');

describe('noteSearchIndex', () => {
  const notes = [
    { id: '1', title: 'Groceries', content: 'Buy apples' },
    { id: '2', title: 'Work', content: 'Finish report' },
    { id: '3', title: 'Secret', secure: true },
  ];

  it('builds an index for plain notes only', () => {
    const index = buildSearchIndex(notes);
    assert.equal(index.size, 2);
    assert.ok(indexMatches(index, '1', 'apple'));
    assert.equal(index.has('3'), false);
  });

  it('filters plain notes using the index', async () => {
    const index = buildSearchIndex(notes);
    const results = await filterNotesByQuery(notes, 'report', {
      isVaultUnlocked: () => false,
      searchIndex: index,
    });
    assert.deepEqual(
      results.map((note) => note.id),
      ['2']
    );
  });
});
