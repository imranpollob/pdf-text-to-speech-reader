/**
 * Estimate which word of a sentence is being spoken from how far through the
 * audio playback is. Used for voices that give no word timings (the local
 * Kokoro server returns a finished audio file).
 *
 * It is deliberately simple: each word gets a weight of its length, plus a
 * little extra for the pause that follows punctuation. Playback progress is
 * then mapped onto the cumulative weights. It's approximate, not aligned.
 */

export interface WordRange {
  start: number;
  length: number;
}

// Pause after punctuation, in "characters of speech". Measured on real Kokoro
// output (about 17 characters per second): commas pause ~0.3s, colons ~0.5s.
const PAUSE_WEIGHT: Record<string, number> = {
  ',': 5,
  ';': 8,
  ':': 9,
  '.': 8,
  '!': 8,
  '?': 8,
  '—': 5, // em dash
  '–': 3, // en dash
};

interface Weighted {
  start: number;
  length: number;
  /** Cumulative weight at the end of this word. */
  end: number;
}

export function weighWords(text: string): Weighted[] {
  const words: Weighted[] = [];
  let total = 0;
  for (const m of text.matchAll(/\S+/g)) {
    const word = m[0];
    const last = word[word.length - 1];
    total += word.length + (PAUSE_WEIGHT[last] ?? 0);
    words.push({ start: m.index ?? 0, length: word.length, end: total });
  }
  return words;
}

/** The word being spoken at `fraction` (0..1) of the way through the audio. */
export function wordAtProgress(text: string, fraction: number): WordRange | null {
  const words = weighWords(text);
  if (words.length === 0) return null;

  const total = words[words.length - 1].end;
  const target = Math.min(Math.max(fraction, 0), 0.999999) * total;
  const hit = words.find((w) => target < w.end) ?? words[words.length - 1];
  return { start: hit.start, length: hit.length };
}

/** Time (as a fraction of the audio) at which each word finishes. Used to check calibration. */
export function wordEndFractions(text: string): { start: number; length: number; endFraction: number }[] {
  const words = weighWords(text);
  const total = words.length ? words[words.length - 1].end : 1;
  return words.map((w) => ({ start: w.start, length: w.length, endFraction: w.end / total }));
}
