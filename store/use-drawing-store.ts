import { create } from 'zustand';
import { createStore, get as idbGet, set as idbSet, del as idbDel, type UseStore } from 'idb-keyval';
import type { PageStrokes, Stroke } from '../lib/drawing';

export type DrawTool = 'pen' | 'eraser';

export const PEN_COLORS = ['#e5484d', '#f5c400', '#2f81f7', '#1f9d55', '#111111'] as const;

/** One undo step: the page's strokes before the change. */
interface HistoryEntry {
  page: number;
  prev: Stroke[];
}

interface DrawingStore {
  /** The open PDF's key (see drawingKey); null when none is loaded. */
  docKey: string | null;
  pages: PageStrokes;
  history: HistoryEntry[];
  tool: DrawTool;
  color: string;
  setTool: (tool: DrawTool) => void;
  setColor: (color: string) => void;
  /** Loads the saved drawings for a PDF (empty if it has none). */
  load: (docKey: string) => Promise<void>;
  addStroke: (page: number, stroke: Stroke) => void;
  removeStroke: (page: number, id: string) => void;
  clearPage: (page: number) => void;
  undo: () => void;
}

let idb: UseStore | null = null;
const drawingsDb = () => {
  if (!idb) idb = createStore('readaloud-drawings', 'drawings');
  return idb;
};

const MAX_HISTORY = 100;

export const useDrawingStore = create<DrawingStore>((set, get) => {
  const persist = () => {
    const { docKey, pages } = get();
    if (!docKey) return;
    const empty = Object.values(pages).every((s) => s.length === 0);
    (empty ? idbDel(docKey, drawingsDb()) : idbSet(docKey, pages, drawingsDb())).catch((e) =>
      console.warn('Could not save drawings:', e)
    );
  };

  /** Replaces one page's strokes, recording the old ones for undo, and saves. */
  const changePage = (page: number, next: Stroke[]) => {
    const prev = get().pages[page] ?? [];
    set((state) => ({
      pages: { ...state.pages, [page]: next },
      history: [...state.history, { page, prev }].slice(-MAX_HISTORY),
    }));
    persist();
  };

  return {
    docKey: null,
    pages: {},
    history: [],
    tool: 'pen',
    color: PEN_COLORS[0],
    setTool: (tool) => set({ tool }),
    setColor: (color) => set({ color, tool: 'pen' }),

    load: async (docKey) => {
      if (get().docKey === docKey) return;
      set({ docKey, pages: {}, history: [] });
      try {
        const saved = await idbGet<PageStrokes>(docKey, drawingsDb());
        if (saved && get().docKey === docKey) set({ pages: saved });
      } catch (e) {
        console.warn('Could not load drawings:', e);
      }
    },

    addStroke: (page, stroke) => changePage(page, [...(get().pages[page] ?? []), stroke]),

    removeStroke: (page, id) => {
      const strokes = get().pages[page] ?? [];
      if (!strokes.some((s) => s.id === id)) return;
      changePage(page, strokes.filter((s) => s.id !== id));
    },

    clearPage: (page) => {
      if (!(get().pages[page]?.length)) return;
      changePage(page, []);
    },

    undo: () => {
      const { history } = get();
      const last = history[history.length - 1];
      if (!last) return;
      set((state) => ({
        pages: { ...state.pages, [last.page]: last.prev },
        history: state.history.slice(0, -1),
      }));
      persist();
    },
  };
});
