import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText } from '../lib/text-normalizer';

const items = (...strs: string[]) => strs.map((str) => ({ str }));

describe('normalizeText (PDF items)', () => {
  it('does not end a sentence at a colon', () => {
    const segs = normalizeText(items('proofs as permission to act:', 'they release funds.', 'Next sentence.'), 1);
    assert.deepEqual(
      segs.map((s) => s.text),
      ['proofs as permission to act: they release funds.', 'Next sentence.']
    );
  });
});
