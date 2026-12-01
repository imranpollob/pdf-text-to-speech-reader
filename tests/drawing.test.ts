import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { appendPoint, strokePath, hitsStroke, drawingKey, type Stroke } from '../lib/drawing';

const stroke = (points: number[], width = 2): Stroke => ({ id: 's', color: '#000', width, points });

describe('appendPoint', () => {
  it('rounds to one decimal and skips points closer than the minimum gap', () => {
    const pts: number[] = [];
    assert.equal(appendPoint(pts, 10.04, 20.06, 1), true);
    assert.deepEqual(pts, [10, 20.1]);
    assert.equal(appendPoint(pts, 10.5, 20.1, 1), false);
    assert.equal(appendPoint(pts, 12, 20.1, 1), true);
    assert.deepEqual(pts, [10, 20.1, 12, 20.1]);
  });
});

describe('strokePath', () => {
  it('draws a dot for a single point and a polyline otherwise', () => {
    assert.equal(strokePath([]), '');
    assert.equal(strokePath([1, 2]), 'M1 2l0.01 0');
    assert.equal(strokePath([1, 2, 3, 4, 5, 6]), 'M1 2L3 4L5 6');
  });
});

describe('hitsStroke', () => {
  const line = stroke([0, 0, 100, 0]);
  it('hits near the line, including half its width', () => {
    assert.equal(hitsStroke(line, 50, 3.9, 3), true);
    assert.equal(hitsStroke(line, 50, 4.1, 3), false);
  });
  it('measures past the ends to the end points', () => {
    assert.equal(hitsStroke(line, 103, 0, 3), true);
    assert.equal(hitsStroke(line, 105, 0, 3), false);
  });
  it('handles a single-point stroke', () => {
    assert.equal(hitsStroke(stroke([5, 5]), 7, 5, 2), true);
    assert.equal(hitsStroke(stroke([5, 5]), 9, 5, 2), false);
  });
});

describe('drawingKey', () => {
  it('combines name, size and modification time', () => {
    assert.equal(drawingKey({ name: 'a.pdf', size: 10, lastModified: 5 }), 'a.pdf:10:5');
  });
});
