export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Merge the per-fragment boxes of one sentence into one box per visual line.
 *
 * `rects` must be in reading order (the order the sentence's fragments appear
 * in the document). A rect joins the current line when it overlaps it
 * vertically and starts no further than `maxGapFactor` line-heights to its
 * right. Anything else (next line, other column, jump backwards) starts a new
 * line, so a sentence that spans both columns never gets a bar across the
 * gutter.
 *
 * Each merged line takes the union top/bottom of its members, so boxes from
 * italic, bold or superscript fragments line up instead of being ragged.
 */
export function mergeLineRects(rects: Rect[], maxGapFactor = 1.25): Rect[] {
  const lines: Rect[] = [];
  let current: Rect | null = null;

  for (const r of rects) {
    const height = r.bottom - r.top;
    if (!(r.right - r.left > 0) || !(height > 0)) continue;

    if (current) {
      const curHeight = current.bottom - current.top;
      const overlap = Math.min(current.bottom, r.bottom) - Math.max(current.top, r.top);
      const sameLine = overlap >= 0.5 * Math.min(curHeight, height);
      const lineHeight = Math.max(curHeight, height);
      const gap = r.left - current.right;
      const adjacent = gap <= lineHeight * maxGapFactor && gap >= -lineHeight * 0.5;

      if (sameLine && adjacent) {
        current = {
          left: Math.min(current.left, r.left),
          top: Math.min(current.top, r.top),
          right: Math.max(current.right, r.right),
          bottom: Math.max(current.bottom, r.bottom),
        };
        continue;
      }
      lines.push(current);
    }
    current = { ...r };
  }

  if (current) lines.push(current);
  return lines;
}

/**
 * Make vertically adjacent lines of the same column meet exactly at the
 * midpoint between them. Text boxes are shorter or taller than the line pitch,
 * which leaves thin gaps (the pointer is over nothing, so hover flickers) or
 * overlaps (a translucent highlight is painted twice and shows a darker band).
 * Lines in different columns, or far apart, are left alone.
 */
export function tileLineRects(lines: Rect[]): Rect[] {
  const tiled = lines.map((l) => ({ ...l }));

  for (let i = 1; i < tiled.length; i++) {
    const a = tiled[i - 1];
    const b = tiled[i];

    const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const minWidth = Math.min(a.right - a.left, b.right - b.left);
    const sameColumn = minWidth > 0 && overlapX >= 0.5 * minWidth;

    const height = Math.max(a.bottom - a.top, b.bottom - b.top);
    const seam = b.top - a.bottom; // > 0 gap, < 0 overlap
    const nextLine = b.top > a.top && Math.abs(seam) <= height * 0.5;

    if (sameColumn && nextLine) {
      const mid = (a.bottom + b.top) / 2;
      a.bottom = mid;
      b.top = mid;
    }
  }

  return tiled;
}

export function pointInRects(x: number, y: number, rects: Rect[], pad = 0): boolean {
  return rects.some(
    (r) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad
  );
}
