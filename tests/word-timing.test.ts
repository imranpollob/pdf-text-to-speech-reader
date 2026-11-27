import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { wordAtProgress, wordEndFractions } from '../lib/word-timing';

const text = 'Smart contracts accept zero-knowledge proofs, as permission to act.';

describe('wordAtProgress', () => {
  it('starts on the first word and ends on the last', () => {
    assert.deepEqual(wordAtProgress(text, 0), { start: 0, length: 5 });
    const last = wordAtProgress(text, 1)!;
    assert.equal(text.slice(last.start, last.start + last.length), 'act.');
  });

  it('moves forward monotonically as playback progresses', () => {
    let prev = -1;
    for (let f = 0; f <= 1; f += 0.02) {
      const w = wordAtProgress(text, f)!;
      assert.ok(w.start >= prev, `went backwards at ${f}`);
      prev = w.start;
    }
  });

  it('visits every word', () => {
    const seen = new Set<number>();
    for (let f = 0; f <= 1; f += 0.005) seen.add(wordAtProgress(text, f)!.start);
    assert.equal(seen.size, text.split(' ').length);
  });

  it('clamps out-of-range progress', () => {
    assert.deepEqual(wordAtProgress(text, -1), wordAtProgress(text, 0));
    assert.deepEqual(wordAtProgress(text, 5), wordAtProgress(text, 1));
  });

  it('returns null for empty text', () => {
    assert.equal(wordAtProgress('   ', 0.5), null);
  });

  it('holds the word before a comma a little longer (pause after punctuation)', () => {
    const plain = wordEndFractions('one two three four');
    const comma = wordEndFractions('one two, three four');
    const dur = (arr: typeof plain, i: number) => arr[i].endFraction - (i ? arr[i - 1].endFraction : 0);
    // "two," takes a larger share of the sentence than "two".
    assert.ok(dur(comma, 1) > dur(plain, 1));
  });
});
