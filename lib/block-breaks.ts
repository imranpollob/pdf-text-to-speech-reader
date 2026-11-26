/**
 * Detect block boundaries (caption vs body text, heading vs paragraph, footnote
 * vs column text, ...) in pdf.js text items from line geometry, so sentences
 * can't run across blocks that merely lack a closing period.
 *
 * Geometry is optional: items without `transform`/`height` (plain `{ str }`
 * objects) produce no boundaries.
 */

interface GeoItem {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
  width?: number;
  height?: number;
}

export interface TextLine {
  /** Index of the first non-empty item on the line. */
  first: number;
  /** Baseline y (PDF space, larger = higher on the page). */
  y: number;
  /** Dominant text height: that of the widest non-space item on the line. */
  height: number;
  xMin: number;
  xMax: number;
}

export interface LineBreakInfo {
  /** Item index of the first item of the later line. */
  index: number;
  heightChange: number;
  /** Baseline gap / text height when both lines share a column, else null. */
  gapRatio: number | null;
}

export const HEIGHT_CHANGE_THRESHOLD = 0.1;
// Measured on a two-column IEEE-style paper: ordinary line steps are 1.1-1.3x
// the text height (~290 of ~330 same-column breaks on pages 1, 3, 9); paragraph
// gaps, headings, captions and table rows are 1.4x and above.
export const GAP_RATIO_THRESHOLD = 1.4;

export function buildLines(items: unknown[]): TextLine[] {
  const lines: TextLine[] = [];

  let first = -1;
  let best: { width: number; height: number; y: number } | null = null;
  let xMin = Infinity;
  let xMax = -Infinity;

  const flush = () => {
    if (first >= 0 && best) {
      lines.push({ first, y: best.y, height: best.height, xMin, xMax });
    }
    first = -1;
    best = null;
    xMin = Infinity;
    xMax = -Infinity;
  };

  items.forEach((raw, idx) => {
    const item = raw as GeoItem | null;
    const str = typeof item?.str === 'string' ? item.str : '';

    if (str.length > 0) {
      if (first < 0) first = idx;

      const height = item?.height;
      const transform = item?.transform;
      const width = item?.width ?? 0;
      // Whitespace items report height 0 and are skipped here.
      if (
        typeof height === 'number' &&
        height > 0 &&
        Array.isArray(transform) &&
        transform.length >= 6 &&
        str.trim().length > 0
      ) {
        if (!best || width > best.width) {
          best = { width, height, y: transform[5] };
        }
        xMin = Math.min(xMin, transform[4]);
        xMax = Math.max(xMax, transform[4] + width);
      }
    }

    // An item with hasEOL (even an empty one) ends the visual line.
    if (item?.hasEOL) flush();
  });
  flush();

  return lines;
}

export function lineBreakInfos(lines: TextLine[]): LineBreakInfo[] {
  const infos: LineBreakInfo[] = [];

  for (let i = 1; i < lines.length; i++) {
    const a = lines[i - 1];
    const b = lines[i];

    const heightChange = Math.abs(b.height - a.height) / Math.max(a.height, b.height);

    const overlap = Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin);
    const minWidth = Math.min(a.xMax - a.xMin, b.xMax - b.xMin);
    const sameColumn = minWidth > 0 && overlap >= 0.5 * minWidth;

    const drop = a.y - b.y; // positive when b is below a
    const gapRatio = sameColumn && drop > 0 ? drop / Math.max(a.height, b.height) : null;

    infos.push({ index: b.first, heightChange, gapRatio });
  }

  return infos;
}

/**
 * Item indices that start a new block: the line's text height changed, or the
 * line sits well below the previous one in the same column. A column jump
 * alone is NOT a boundary, so a sentence running from the bottom of one column
 * to the top of the next stays whole.
 */
export function findBlockBreaks(items: unknown[]): Set<number> {
  const breaks = new Set<number>();
  for (const info of lineBreakInfos(buildLines(items))) {
    if (
      info.heightChange > HEIGHT_CHANGE_THRESHOLD ||
      (info.gapRatio !== null && info.gapRatio > GAP_RATIO_THRESHOLD)
    ) {
      breaks.add(info.index);
    }
  }
  return breaks;
}
