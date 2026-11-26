export interface TextPosition {
  /** Index into the list of DOM text chunks. */
  chunk: number;
  /** Character offset inside that chunk. */
  offset: number;
}

export interface WordSpan {
  start: TextPosition;
  /** Position of the word's last character. */
  end: TextPosition;
}

const isSpace = (ch: string) => /\s/.test(ch);

/**
 * Map a spoken word back to the page text it came from.
 *
 * `spoken` is the sentence text handed to the speech engine, and
 * (`wordStart`, `wordLength`) is the word the engine reported inside it.
 * `chunks` is the text of the sentence's DOM pieces in reading order.
 *
 * The spoken text is normalized (spaces collapsed, line-break hyphens
 * removed), the page text is not, so the two are aligned on their non-space
 * characters, skipping hyphens that exist only in the page text. Returns null
 * when the texts can't be aligned; callers then just don't draw a word.
 */
export function mapSpokenWord(
  spoken: string,
  chunks: string[],
  wordStart: number,
  wordLength: number
): WordSpan | null {
  if (wordLength <= 0 || wordStart < 0 || wordStart >= spoken.length) return null;

  // Non-space characters of the spoken text, and where the word sits in them.
  const spokenChars: string[] = [];
  let firstWordChar = -1;
  let lastWordChar = -1;
  for (let i = 0; i < spoken.length; i++) {
    if (isSpace(spoken[i])) continue;
    if (i >= wordStart && firstWordChar < 0) firstWordChar = spokenChars.length;
    if (i < wordStart + wordLength) lastWordChar = spokenChars.length;
    spokenChars.push(spoken[i]);
  }
  if (firstWordChar < 0 || lastWordChar < firstWordChar) return null;

  // Non-space characters of the page text with their positions.
  const dom: { ch: string; pos: TextPosition }[] = [];
  chunks.forEach((text, chunk) => {
    for (let offset = 0; offset < text.length; offset++) {
      if (!isSpace(text[offset])) dom.push({ ch: text[offset], pos: { chunk, offset } });
    }
  });

  // Greedy alignment: equal characters pair up; a page-only hyphen is skipped.
  const positions: TextPosition[] = [];
  let j = 0;
  for (let i = 0; i <= lastWordChar; i++) {
    while (j < dom.length && dom[j].ch !== spokenChars[i] && dom[j].ch === '-') j++;
    if (j >= dom.length || dom[j].ch !== spokenChars[i]) return null;
    positions.push(dom[j].pos);
    j++;
  }

  return { start: positions[firstWordChar], end: positions[lastWordChar] };
}
