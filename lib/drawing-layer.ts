import { appendPoint, hitsStroke, strokePath, type Stroke } from './drawing';
import { useDrawingStore } from '../store/use-drawing-store';

const SVG_NS = 'http://www.w3.org/2000/svg';
export const DRAW_LAYER_CLASS = 'pdf-draw-layer';

/** Pen width in page units (about 2px at the usual zoom). */
const PEN_WIDTH = 1.2;
/** Eraser reach in screen pixels. */
const ERASER_RADIUS_PX = 8;
/** Skip points closer than this many screen pixels to the previous one. */
const MIN_POINT_GAP_PX = 1.5;

/** The strokes array each layer last painted, so repaints skip unchanged pages. */
const painted = new WeakMap<SVGSVGElement, Stroke[]>();

const makePath = (stroke: Pick<Stroke, 'color' | 'width' | 'points'>) => {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', strokePath(stroke.points));
  path.setAttribute('stroke', stroke.color);
  path.setAttribute('stroke-width', String(stroke.width));
  return path;
};

/** Redraws a page's layer from the store if its strokes changed. */
export function paintDrawingLayer(svg: SVGSVGElement) {
  const page = Number(svg.dataset.page);
  const strokes = useDrawingStore.getState().pages[page] ?? [];
  if (painted.get(svg) === strokes) return;
  painted.set(svg, strokes);
  svg.replaceChildren(...strokes.map(makePath));
}

/** Repaints every drawing layer currently in the document. */
export function paintAllDrawingLayers(root: ParentNode = document) {
  root.querySelectorAll<SVGSVGElement>(`svg.${DRAW_LAYER_CLASS}`).forEach(paintDrawingLayer);
}

/**
 * Adds a drawing layer over a rendered PDF page. Its viewBox is the page at
 * zoom 1, so strokes need no conversion when the zoom changes. It only takes
 * pointer input while the viewer is in draw mode (see `.pdf-draw-mode` CSS).
 */
export function createDrawingLayer(pageNum: number, baseWidth: number, baseHeight: number): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add(DRAW_LAYER_CLASS);
  svg.dataset.page = String(pageNum);
  svg.setAttribute('viewBox', `0 0 ${baseWidth} ${baseHeight}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');

  let live: { pointerId: number; points: number[]; path: SVGPathElement | null; color: string } | null = null;

  /** Pointer position in page units, plus how many page units one screen pixel is. */
  const toPage = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const unitsPerPx = baseWidth / r.width;
    return {
      x: (e.clientX - r.left) * unitsPerPx,
      y: (e.clientY - r.top) * (baseHeight / r.height),
      unitsPerPx,
    };
  };

  const eraseAt = (e: PointerEvent) => {
    const { x, y, unitsPerPx } = toPage(e);
    const store = useDrawingStore.getState();
    const hit = (store.pages[pageNum] ?? []).find((s) => hitsStroke(s, x, y, ERASER_RADIUS_PX * unitsPerPx));
    if (hit) store.removeStroke(pageNum, hit.id);
  };

  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || live) return;
    e.preventDefault();
    e.stopPropagation();
    svg.setPointerCapture(e.pointerId);
    const { tool, color } = useDrawingStore.getState();
    live = { pointerId: e.pointerId, points: [], path: null, color };
    if (tool === 'eraser') {
      eraseAt(e);
      return;
    }
    const { x, y } = toPage(e);
    appendPoint(live.points, x, y, 0);
    live.path = makePath({ color, width: PEN_WIDTH, points: live.points });
    svg.appendChild(live.path);
  });

  svg.addEventListener('pointermove', (e) => {
    if (!live || e.pointerId !== live.pointerId) return;
    if (!live.path) {
      eraseAt(e);
      return;
    }
    // Coalesced events keep fast strokes smooth.
    const events = e.getCoalescedEvents?.() ?? [e];
    let changed = false;
    for (const ev of events.length ? events : [e]) {
      const { x, y, unitsPerPx } = toPage(ev);
      changed = appendPoint(live.points, x, y, MIN_POINT_GAP_PX * unitsPerPx) || changed;
    }
    if (changed) live.path.setAttribute('d', strokePath(live.points));
  });

  const finish = (e: PointerEvent) => {
    if (!live || e.pointerId !== live.pointerId) return;
    const { points, path, color } = live;
    live = null;
    if (!path) return;
    path.remove();
    if (e.type === 'pointercancel' || points.length < 2) return;
    useDrawingStore.getState().addStroke(pageNum, {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      color,
      width: PEN_WIDTH,
      points,
    });
  };
  svg.addEventListener('pointerup', finish);
  svg.addEventListener('pointercancel', finish);

  // The sentence click-to-read handler listens on document; keep taps here.
  svg.addEventListener('click', (e) => e.stopPropagation());

  paintDrawingLayer(svg);
  return svg;
}
