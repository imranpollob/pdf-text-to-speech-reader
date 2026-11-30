import { createStore, get, set, del, type UseStore } from 'idb-keyval';

/**
 * The document that is open in the reader, kept in this browser (IndexedDB)
 * so a reload reopens it. It never leaves the device and is deleted when the
 * reader is closed.
 */
export type SavedDocument =
  | { kind: 'pdf'; file: Blob; name: string; type: string; lastModified: number }
  | { kind: 'text'; text: string; html: string | null; title: string };

export interface SavedPosition {
  segmentIndex: number;
}

/** localStorage flag read by the inline head script so a reload hides the homepage until the restore check is done. */
export const SESSION_FLAG_KEY = 'readaloud-open-document';

const DOC_KEY = 'document';
const POSITION_KEY = 'position';

let store: UseStore | null = null;
const sessionStore = () => {
  if (!store) store = createStore('readaloud-session', 'session');
  return store;
};

const setFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(SESSION_FLAG_KEY, '1');
    else localStorage.removeItem(SESSION_FLAG_KEY);
  } catch { }
};

export const hasSessionFlag = () => {
  try {
    return localStorage.getItem(SESSION_FLAG_KEY) === '1';
  } catch {
    return false;
  }
};

/** Saves the open document, replacing any earlier one. Returns false if the browser refused (quota, private mode). */
export async function saveDocument(doc: SavedDocument): Promise<boolean> {
  try {
    await set(DOC_KEY, doc, sessionStore());
    await del(POSITION_KEY, sessionStore());
    setFlag(true);
    return true;
  } catch (error) {
    console.warn('Could not keep the document for reload:', error);
    await clearSession();
    return false;
  }
}

export async function savePosition(position: SavedPosition): Promise<void> {
  try {
    await set(POSITION_KEY, position, sessionStore());
  } catch { }
}

export async function loadSession(): Promise<{ doc: SavedDocument; position: SavedPosition | null } | null> {
  const doc = await get<SavedDocument>(DOC_KEY, sessionStore());
  if (!doc) return null;
  const position = (await get<SavedPosition>(POSITION_KEY, sessionStore())) ?? null;
  return { doc, position };
}

export async function clearSession(): Promise<void> {
  setFlag(false);
  try {
    await del(DOC_KEY, sessionStore());
    await del(POSITION_KEY, sessionStore());
  } catch { }
}

export const savedDocumentName = (doc: SavedDocument) => (doc.kind === 'pdf' ? doc.name : doc.title);
