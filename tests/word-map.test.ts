import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mapSpokenWord } from '../lib/word-map';

describe('mapSpokenWord', () => {
  it('maps a word in single-chunk text', () => {
    const r = mapSpokenWord('Smart contracts accept', ['Smart contracts accept'], 6, 9);
    assert.deepEqual(r, { start: { chunk: 0, offset: 6 }, end: { chunk: 0, offset: 14 } });
  });

  it('maps across chunks split per word with whitespace chunks between', () => {
    const chunks = ['Smart', ' ', 'contracts', ' ', 'accept'];
    const r = mapSpokenWord('Smart contracts accept', chunks, 16, 6);
    assert.deepEqual(r, { start: { chunk: 4, offset: 0 }, end: { chunk: 4, offset: 5 } });
  });

  it('ignores extra page whitespace that the spoken text collapsed', () => {
    const chunks = ['proofs  ', 'as   permission'];
    const r = mapSpokenWord('proofs as permission', chunks, 10, 10);
    assert.deepEqual(r, { start: { chunk: 1, offset: 5 }, end: { chunk: 1, offset: 14 } });
  });

  it('skips a line-break hyphen that only exists in the page text', () => {
    const chunks = ['mint cre-', 'dentials, and'];
    const spoken = 'mint credentials, and';
    // "credentials," starts at 5 and is 12 chars long.
    const r = mapSpokenWord(spoken, chunks, 5, 12);
    assert.deepEqual(r, { start: { chunk: 0, offset: 5 }, end: { chunk: 1, offset: 8 } });
  });

  it('keeps a real hyphen that the speech text also has', () => {
    const chunks = ['zero-knowledge proofs'];
    const r = mapSpokenWord('zero-knowledge proofs', chunks, 0, 14);
    assert.deepEqual(r, { start: { chunk: 0, offset: 0 }, end: { chunk: 0, offset: 13 } });
  });

  it('returns null when the texts do not match', () => {
    assert.equal(mapSpokenWord('hello world', ['something else'], 0, 5), null);
  });

  it('returns null for an invalid word range', () => {
    assert.equal(mapSpokenWord('hello', ['hello'], 0, 0), null);
    assert.equal(mapSpokenWord('hello', ['hello'], 9, 2), null);
  });
});
