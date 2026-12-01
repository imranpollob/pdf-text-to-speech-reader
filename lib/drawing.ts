/**
 * Freehand drawing over PDF pages. Points are stored in PDF page units
 * (the page's size at zoom 1), so strokes stay aligned at any zoom level.
 */

export interface Stroke {
  id: string;
  color: string;
  /** Line width in page units. */
  width: number;
  /** Flat list of x, y pairs in page units. */
  points: number[];
}

/** Strokes per page number. */
export type PageStrokes = Record<number, Stroke[]>;

/** Identifies a PDF across reloads: the same file reopened gets its drawings back. */
export const drawingKey = (file: { name: string; size: number; lastModified: number }) =>
  `${file.name}:${file.size}:${file.lastModified}`;

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Appends a point unless it is closer than `minDistance` to the last one,
 * which keeps stored strokes small without visibly changing them.
 * Returns true when the point was added.
 */
export function appendPoint(points: number[], x: number, y: number, minDistance: number): boolean {
  const n = points.length;
  if (n >= 2) {
    const dx = x - points[n - 2];
    const dy = y - points[n - 1];
    if (dx * dx + dy * dy < minDistance * minDistance) return false;
  }
  points.push(round(x), round(y));
  return true;
}

/** SVG path data for a stroke; a single point becomes a dot. */
export function strokePath(points: number[]): string {
  if (points.length < 2) return '';
  let d = `M${points[0]} ${points[1]}`;
  if (points.length === 2) return `${d}l0.01 0`;
  for (let i = 2; i < points.length; i += 2) d += `L${points[i]} ${points[i + 1]}`;
  return d;
}

/** Squared distance from point p to segment a–b. */
function distToSegmentSq(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx - px;
  const cy = ay + t * dy - py;
  return cx * cx + cy * cy;
}

/** True when (x, y) is within `radius` of the stroke's line (its width included). */
export function hitsStroke(stroke: Stroke, x: number, y: number, radius: number): boolean {
  const r = radius + stroke.width / 2;
  const rSq = r * r;
  const p = stroke.points;
  if (p.length === 2) return distToSegmentSq(x, y, p[0], p[1], p[0], p[1]) <= rSq;
  for (let i = 2; i < p.length; i += 2) {
    if (distToSegmentSq(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]) <= rSq) return true;
  }
  return false;
}
