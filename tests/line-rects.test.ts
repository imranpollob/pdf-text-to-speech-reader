import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mergeLineRects, pointInRects } from '../lib/line-rects';

const r = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe('mergeLineRects', () => {
  it('glues words on one line across justified gaps into a single box', () => {
    const merged = mergeLineRects([r(0, 0, 40, 12), r(50, 0, 90, 12), r(104, 0, 150, 12)]);
    assert.deepEqual(merged, [r(0, 0, 150, 12)]);
  });

  it('equalises height when italic or superscript fragments differ', () => {
    const merged = mergeLineRects([r(0, 1, 40, 12), r(42, 0, 80, 13), r(82, 0, 90, 6)]);
    assert.deepEqual(merged, [r(0, 0, 90, 13)]);
  });

  it('keeps separate lines separate', () => {
    const merged = mergeLineRects([r(0, 0, 100, 12), r(0, 14, 80, 26)]);
    assert.equal(merged.length, 2);
  });

  it('does not bridge a wide gap such as a column gutter', () => {
    const merged = mergeLineRects([r(0, 0, 100, 12), r(180, 0, 280, 12)]);
    assert.equal(merged.length, 2);
  });

  it('starts a new line when reading order jumps back to the left', () => {
    const merged = mergeLineRects([r(200, 0, 300, 12), r(0, 0, 100, 12)]);
    assert.equal(merged.length, 2);
  });

  it('ignores empty rects', () => {
    assert.deepEqual(mergeLineRects([r(0, 0, 0, 12), r(5, 0, 50, 12)]), [r(5, 0, 50, 12)]);
    assert.deepEqual(mergeLineRects([]), []);
  });
});

describe('pointInRects', () => {
  it('hits inside a merged box including the former gaps', () => {
    const merged = mergeLineRects([r(0, 0, 40, 12), r(50, 0, 90, 12)]);
    assert.equal(pointInRects(45, 6, merged), true);
    assert.equal(pointInRects(45, 30, merged), false);
  });
});
