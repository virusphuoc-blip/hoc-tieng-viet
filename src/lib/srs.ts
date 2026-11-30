// Adaptive spaced repetition (Leitner boxes). Wrong answers send a word back to box 0 so it comes back soon and often.
import type { Progress, WordProgress } from '../types';

const HOUR = 3600_000;
export const INTERVALS = [0, 4 * HOUR, 24 * HOUR, 72 * HOUR, 7 * 24 * HOUR, 14 * 24 * HOUR, 30 * 24 * HOUR];
export const MASTERED_BOX = 4;

export function updateWord(wp: WordProgress | undefined, correct: boolean, now = Date.now()): WordProgress {
  const w = wp ?? { box: 0, due: now, seen: 0, right: 0, wrong: 0, last: now };
  const box = correct ? Math.min(w.box + 1, INTERVALS.length - 1) : 0;
  return {
    box,
    due: now + INTERVALS[box],
    seen: w.seen + 1,
    right: w.right + (correct ? 1 : 0),
    wrong: w.wrong + (correct ? 0 : 1),
    last: now,
  };
}

export type WordStatus = 'new' | 'learning' | 'known' | 'mastered';
export function wordStatus(wp?: WordProgress): WordStatus {
  if (!wp) return 'new';
  if (wp.box >= MASTERED_BOX) return 'mastered';
  if (wp.box >= 2) return 'known';
  return 'learning';
}

/** Words to review: overdue first, then the ones with the most mistakes and the lowest box. */
export function weakestWords(p: Progress, limit: number, now = Date.now()): string[] {
  return Object.entries(p.words)
    .map(([id, w]) => ({ id, score: (w.due <= now ? 100 : 0) + w.wrong * 6 - w.right * 2 - w.box * 10 + (now - w.last) / (24 * HOUR) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.id);
}

export const dueCount = (p: Progress, now = Date.now()) => Object.values(p.words).filter((w) => w.due <= now).length;

export function countByStatus(p: Progress) {
  const c = { learning: 0, known: 0, mastered: 0 };
  for (const w of Object.values(p.words)) {
    const s = wordStatus(w);
    if (s !== 'new') c[s]++;
  }
  return c;
}
