const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { createLocalStorageMock } = require('./helpers/localStorageMock');
const noteHistory = require('../src/noteHistory');
const {
  loadNotes,
  persistNotes,
  getNoteById,
  addNote,
  invalidateNotesCache,
} = require('../src/noteStorage');
const { buildSearchIndex } = require('../src/noteSearchIndex');
const { filterNotesByQuery } = require('../src/noteSearch');
const { buildPlainTextExport } = require('../src/noteExport');

const NOTE_COUNT = Number(process.env.BENCHMARK_NOTE_COUNT || 10000);
const SLA_MS = Number(process.env.BENCHMARK_SLA_MS || 2000);

function buildFixtureNotes(count) {
  const notes = [];
  for (let i = 0; i < count; i += 1) {
    notes.push({
      id: `bench-note-${i}`,
      title: `Note ${i}`,
      content: `Content for note ${i} keyword alpha${i % 250}`,
      createdAt: new Date(Date.UTC(2020, 0, 1) + i * 1000).toISOString(),
    });
  }
  return notes;
}

async function measureAsync(label, fn) {
  const start = performance.now();
  await fn();
  const elapsed = performance.now() - start;
  return { label, elapsed };
}

describe('performance benchmark', { timeout: 120_000 }, () => {
  before(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-bench-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    global.localStorage = createLocalStorageMock();
    Object.assign(global, require('../src/noteStorage'));
    Object.assign(global, {
      pushHistorySnapshot: noteHistory.pushHistorySnapshot,
    });

    invalidateNotesCache();
    persistNotes(buildFixtureNotes(NOTE_COUNT));
    invalidateNotesCache();
  });

  it(`retrieves a note by id within ${SLA_MS}ms at ${NOTE_COUNT} notes`, async () => {
    const { elapsed } = await measureAsync('getNoteById', async () => {
      const note = getNoteById(`bench-note-${Math.floor(NOTE_COUNT / 2)}`);
      assert.ok(note);
    });
    assert.ok(
      elapsed < SLA_MS,
      `getNoteById took ${elapsed.toFixed(1)}ms (limit ${SLA_MS}ms)`
    );
  });

  it(`creates a note within ${SLA_MS}ms at ${NOTE_COUNT} notes`, async () => {
    invalidateNotesCache();
    loadNotes();

    const { elapsed } = await measureAsync('addNote', async () => {
      await addNote({
        title: 'Benchmark new note',
        content: 'Created during benchmark',
      });
    });
    assert.ok(
      elapsed < SLA_MS,
      `addNote took ${elapsed.toFixed(1)}ms (limit ${SLA_MS}ms)`
    );
  });

  it(`searches notes within ${SLA_MS}ms at ${NOTE_COUNT} notes`, async () => {
    const notes = loadNotes();
    const searchIndex = buildSearchIndex(notes);

    const { elapsed } = await measureAsync('filterNotesByQuery', async () => {
      const results = await filterNotesByQuery(notes, 'alpha42', {
        isVaultUnlocked: () => false,
        searchIndex,
      });
      assert.ok(results.length > 0);
    });
    assert.ok(
      elapsed < SLA_MS,
      `filterNotesByQuery took ${elapsed.toFixed(1)}ms (limit ${SLA_MS}ms)`
    );
  });

  it(`exports notes within ${SLA_MS}ms at ${NOTE_COUNT} notes`, async () => {
    const notes = loadNotes();

    const { elapsed } = await measureAsync('buildPlainTextExport', async () => {
      const text = await buildPlainTextExport(notes, {
        isVaultUnlocked: () => false,
      });
      assert.ok(text.length > 0);
    });
    assert.ok(
      elapsed < SLA_MS,
      `buildPlainTextExport took ${elapsed.toFixed(1)}ms (limit ${SLA_MS}ms)`
    );
  });

  it(`loads all notes within ${SLA_MS}ms at ${NOTE_COUNT} notes`, async () => {
    invalidateNotesCache();
    const { elapsed } = await measureAsync('loadNotes', async () => {
      const notes = loadNotes();
      assert.equal(notes.length, NOTE_COUNT + 1);
    });
    assert.ok(
      elapsed < SLA_MS,
      `loadNotes took ${elapsed.toFixed(1)}ms (limit ${SLA_MS}ms)`
    );
  });
});
