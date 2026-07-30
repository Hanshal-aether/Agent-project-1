import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chunkText } from './chunk.ts';

test('chunkText: empty input produces zero chunks', () => {
  assert.deepEqual(chunkText(''), []);
});

test('chunkText: short text under one chunk size produces exactly one chunk', () => {
  const text = 'one two three four five';
  const chunks = chunkText(text, 100);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0], text);
});

test('chunkText: long text produces multiple overlapping chunks, none empty', () => {
  const words = Array.from({ length: 500 }, (_, i) => `word${i}`).join(' ');
  const chunks = chunkText(words, 100, 0.15);
  assert.ok(chunks.length > 1, 'expected more than one chunk for 500 words at chunkSize 100');
  for (const c of chunks) assert.ok(c.trim().length > 0, 'no chunk should be empty');
});

test('chunkText: adjacent chunks actually overlap (last words of one appear in the next)', () => {
  const words = Array.from({ length: 50 }, (_, i) => `w${i}`).join(' ');
  const chunks = chunkText(words, 20, 0.2); // overlap = 4 words
  const firstChunkWords = chunks[0].split(' ');
  const secondChunkWords = chunks[1].split(' ');
  const overlapCandidate = firstChunkWords.slice(-4);
  assert.deepEqual(secondChunkWords.slice(0, 4), overlapCandidate);
});
