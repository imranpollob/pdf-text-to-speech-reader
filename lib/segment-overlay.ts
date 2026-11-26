import { mergeLineRects, pointInRects, tileLineRects, type Rect } from './line-rects';

export type HighlightKind = 'hover' | 'playing';

const LAYER_CLASS = 'pdf-highlight-layer';

interface Measured {
  page: HTMLElement;
  /** Merged line boxes in page-local coordinates. */
  rects: Rect[];
}

function measureSegment(index: string | number): Measured | null {
  const els = document.querySelectorAll<HTMLElement>(`nr-sentence.nr-s${index}`);
  if (els.length === 0) return null;
  const page = els[0].closest<HTMLElement>('[data-page-number]');
  if (!page) return null;

  const pageBox = page.getBoundingClientRect();
  const raw: Rect[] = Array.from(els, (el) => {
    const b = el.getBoundingClientRect();
    return {
      left: b.left - pageBox.left,
      top: b.top - pageBox.top,
      right: b.right - pageBox.left,
      bottom: b.bottom - pageBox.top,
    };
  });
  return { page, rects: tileLineRects(mergeLineRects(raw)) };
}

/**
 * Paint a sentence highlight as one box per visual line in an overlay layer
 * under the text layer. Boxes are computed from measured positions rather than
 * painted on the inline <nr-sentence> elements, so they stay glued together
 * across the gaps pdf.js leaves between absolutely positioned spans.
 * Passing `null` clears that kind of highlight.
 */
export function paintSegmentHighlight(kind: HighlightKind, index: string | number | null): void {
  document.querySelectorAll(`.nr-hl-${kind}`).forEach((el) => el.remove());
  if (index === null) return;

  const measured = measureSegment(index);
  if (!measured) return;

  let layer = measured.page.querySelector<HTMLElement>(`:scope > .${LAYER_CLASS}`);
  if (!layer) {
    layer = document.createElement('div');
    layer.className = LAYER_CLASS;
    measured.page.appendChild(layer);
  }

  for (const r of measured.rects) {
    const box = document.createElement('div');
    box.className = `nr-hl nr-hl-${kind}`;
    // Horizontal padding only: vertical edges are already tiled so lines
    // meet exactly, and padding there would overlap them again.
    box.style.left = `${r.left - 1}px`;
    box.style.top = `${r.top}px`;
    box.style.width = `${r.right - r.left + 2}px`;
    box.style.height = `${r.bottom - r.top}px`;
    layer.appendChild(box);
  }
}

/** True when the pointer is inside the merged highlight area of a sentence (gaps included). */
export function isPointInSegment(index: string | number, clientX: number, clientY: number): boolean {
  const measured = measureSegment(index);
  if (!measured) return false;
  const pageBox = measured.page.getBoundingClientRect();
  return pointInRects(clientX - pageBox.left, clientY - pageBox.top, measured.rects);
}
