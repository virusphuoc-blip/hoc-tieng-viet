import type { Word } from '../types';

export type Exercise =
  | { id: string; kind: 'intro'; word: Word }
  | { id: string; kind: 'meaning'; word: Word; options: string[] }
  | { id: string; kind: 'reverse'; word: Word; options: Word[] }
  | { id: string; kind: 'listen'; word: Word; options: Word[] }
  | { id: string; kind: 'match'; words: Word[] }
  | { id: string; kind: 'arrange'; word: Word; tiles: string[]; answer: string[] }
  | { id: string; kind: 'fill'; word: Word; before: string; after: string; options: Word[] }
  | { id: string; kind: 'type'; word: Word }
  | { id: string; kind: 'speak'; word: Word };

export type Rng = () => number;

export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** n distractors that differ from the target in Vietnamese and in meaning. */
export function distractors(target: Word, pool: Word[], n: number, rng: Rng = Math.random): Word[] {
  const seen = new Set([target.vi.toLowerCase(), target.en.toLowerCase()]);
  const out: Word[] = [];
  for (const w of shuffle(pool, rng)) {
    if (out.length >= n) break;
    if (seen.has(w.vi.toLowerCase()) || seen.has(w.en.toLowerCase())) continue;
    seen.add(w.vi.toLowerCase());
    seen.add(w.en.toLowerCase());
    out.push(w);
  }
  return out;
}

/** Sentence tiles: split on spaces, keep punctuation attached to the word. */
export const sentenceTiles = (s: string) => s.split(/\s+/).filter(Boolean);

let uid = 0;
const id = () => `ex${++uid}`;

const choice = (kind: 'reverse' | 'listen', w: Word, pool: Word[], rng: Rng): Exercise => ({
  id: id(), kind, word: w, options: shuffle([w, ...distractors(w, pool, 3, rng)], rng),
});

export function makeFill(w: Word, pool: Word[], rng: Rng = Math.random): Exercise | null {
  const at = w.ex.vi.toLowerCase().indexOf(w.vi.toLowerCase());
  if (at < 0) return null;
  return {
    id: id(), kind: 'fill', word: w,
    before: w.ex.vi.slice(0, at), after: w.ex.vi.slice(at + w.vi.length),
    options: shuffle([w, ...distractors(w, pool, 3, rng)], rng),
  };
}

export function makeArrange(w: Word, rng: Rng = Math.random): Exercise | null {
  const answer = sentenceTiles(w.ex.vi);
  if (answer.length < 3 || answer.length > 10) return null;
  return { id: id(), kind: 'arrange', word: w, answer, tiles: shuffle(answer, rng) };
}

/** One exercise for a word, rotating through the different kinds. */
export function exerciseFor(w: Word, k: number, pool: Word[], rng: Rng = Math.random, speaking = true): Exercise {
  const kinds = ['meaning', 'listen', 'reverse', 'fill', 'arrange', 'type', ...(speaking ? ['speak'] : [])];
  const kind = kinds[k % kinds.length];
  if (kind === 'meaning') return { id: id(), kind, word: w, options: shuffle([w.en, ...distractors(w, pool, 3, rng).map((d) => d.en)], rng) };
  if (kind === 'fill') return makeFill(w, pool, rng) ?? choice('reverse', w, pool, rng);
  if (kind === 'arrange') return makeArrange(w, rng) ?? choice('listen', w, pool, rng);
  if (kind === 'type') return { id: id(), kind, word: w };
  if (kind === 'speak') return { id: id(), kind, word: w };
  return choice(kind as 'reverse' | 'listen', w, pool, rng);
}

/**
 * A lesson (about 5–10 minutes): each of the 12 words is introduced, then practised with
 * mixed exercise types, plus two matching rounds. `pool` supplies wrong options.
 */
export function buildLesson(words: Word[], pool: Word[], rng: Rng = Math.random): Exercise[] {
  const out: Exercise[] = [];
  const halves = [words.slice(0, Math.ceil(words.length / 2)), words.slice(Math.ceil(words.length / 2))];
  let k = 0;
  for (const half of halves) {
    for (const w of half) {
      out.push({ id: id(), kind: 'intro', word: w });
      out.push(exerciseFor(w, k++, pool, rng));
    }
    if (half.length >= 3) out.push({ id: id(), kind: 'match', words: shuffle(half, rng).slice(0, 5) });
    for (const w of shuffle(half, rng).slice(0, 3)) out.push(exerciseFor(w, k++ + 2, pool, rng));
  }
  return out;
}

/** Review session for weak words: no intro cards, mixed types. */
export function buildReview(words: Word[], pool: Word[], rng: Rng = Math.random): Exercise[] {
  const out = words.map((w, i) => exerciseFor(w, i, pool, rng, false));
  if (words.length >= 4) out.splice(Math.min(4, out.length), 0, { id: id(), kind: 'match', words: shuffle(words, rng).slice(0, 5) });
  return out;
}

/** Mock test: multiple-choice questions only (meaning, reverse, listening, fill-in). */
export function buildTest(words: Word[], pool: Word[], n: number, rng: Rng = Math.random): Exercise[] {
  return shuffle(words, rng).slice(0, n).map((w, i) => {
    const kind = ['meaning', 'reverse', 'listen', 'fill'][i % 4];
    if (kind === 'meaning') return { id: id(), kind, word: w, options: shuffle([w.en, ...distractors(w, pool, 3, rng).map((d) => d.en)], rng) };
    if (kind === 'fill') return makeFill(w, pool, rng) ?? choice('reverse', w, pool, rng);
    return choice(kind as 'reverse' | 'listen', w, pool, rng);
  });
}
