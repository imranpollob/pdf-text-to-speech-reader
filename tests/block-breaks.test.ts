import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText } from '../lib/text-normalizer';

interface Spec {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
  eol?: boolean;
}

const item = ({ str, x, y, w, h, eol = false }: Spec) => ({
  str,
  transform: [h, 0, 0, h, x, y],
  width: w,
  height: h,
  hasEOL: eol,
});

const texts = (items: unknown[]) => normalizeText(items, 1).map((s) => s.text);

describe('block boundaries from line geometry', () => {
  it('does not run a figure caption into the body text that follows it', () => {
    // Items 140-147 of page 1 of the benchmark paper: caption (8pt) then body (10pt).
    const segs = texts([
      item({ str: 'with its own recipient. [', x: 307, y: 522, w: 82, h: 8 }),
      item({ str: 'F1', x: 389, y: 522, w: 9, h: 8 }),
      item({ str: ': replace with a real, already-fixed audited', x: 398, y: 522, w: 144, h: 8, eol: true }),
      item({ str: 'case (dev split), with circuit, consumer and attack in three panels]', x: 307, y: 513, w: 218, h: 8 }),
      item({ str: '', x: 307, y: 482, w: 0, h: 0, eol: true }),
      item({ str: 'proofs are public once broadcast, so that submitter can be', x: 307, y: 482, w: 235, h: 10, eol: true }),
      item({ str: 'an attacker who copies a victim’s proof and changes one', x: 307, y: 471, w: 235, h: 10, eol: true }),
      item({ str: 'argument. Figure 1 shows the shape.', x: 307, y: 460, w: 235, h: 10, eol: true }),
    ]);

    const caption = segs.find((s) => s.includes('panels]'));
    assert.ok(caption);
    assert.ok(!caption.includes('proofs are public'));
    assert.ok(segs.some((s) => s.startsWith('proofs are public once broadcast')));
  });

  it('splits at a large vertical gap in the same column even without punctuation', () => {
    const segs = texts([
      item({ str: 'Section title without period', x: 50, y: 700, w: 150, h: 10, eol: true }),
      item({ str: 'Body text starts here.', x: 50, y: 680, w: 120, h: 10, eol: true }),
    ]);
    assert.deepEqual(segs, ['Section title without period', 'Body text starts here.']);
  });

  it('keeps a sentence running from one column into the next whole', () => {
    const segs = texts([
      item({ str: 'this sentence runs to the end of the left column and', x: 50, y: 100, w: 200, h: 10, eol: true }),
      item({ str: 'continues at the top of the right column.', x: 300, y: 700, w: 200, h: 10, eol: true }),
    ]);
    assert.deepEqual(segs, ['this sentence runs to the end of the left column and continues at the top of the right column.']);
  });

  it('keeps ordinary wrapped lines of one paragraph together', () => {
    const segs = texts([
      item({ str: 'a sentence that wraps over', x: 50, y: 700, w: 200, h: 10, eol: true }),
      item({ str: 'two lines of the same paragraph.', x: 50, y: 688.5, w: 200, h: 10, eol: true }),
    ]);
    assert.equal(segs.length, 1);
  });

  it('does not split inside a line that mixes small-caps and italic runs', () => {
    const segs = texts([
      item({ str: 'We present ', x: 50, y: 700, w: 60, h: 10 }),
      item({ str: 'B', x: 110, y: 700, w: 8, h: 10 }),
      item({ str: 'IND', x: 118, y: 700, w: 20, h: 7.5 }),
      item({ str: 'C', x: 138, y: 700, w: 8, h: 10 }),
      item({ str: 'HECK', x: 146, y: 700, w: 28, h: 7.5, eol: true }),
      item({ str: 'which drives an explicit ledger procedure.', x: 50, y: 688.5, w: 200, h: 10, eol: true }),
    ]);
    assert.equal(segs.length, 1);
  });

  it('produces no boundaries when items carry no geometry', () => {
    const segs = texts([{ str: 'no geometry here' }, { str: 'and more text.' }]);
    assert.equal(segs.length, 1);
  });
});
