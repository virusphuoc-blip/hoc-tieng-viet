// Tone helpers for display (same tone set as scripts/viet.mjs, which validates the data).
export type ToneId = 'ngang' | 'sac' | 'huyen' | 'hoi' | 'nga' | 'nang';

const MARKS: Record<string, ToneId> = { '\u0301': 'sac', '\u0300': 'huyen', '\u0309': 'hoi', '\u0303': 'nga', '\u0323': 'nang' };

export const TONE_INFO: Record<ToneId, { name: string; en: string; color: string; arrow: string }> = {
  ngang: { name: 'ngang', en: 'level', color: 'bg-slate-100 text-slate-700', arrow: '→' },
  sac: { name: 'sắc', en: 'rising', color: 'bg-sky-100 text-sky-800', arrow: '↗' },
  huyen: { name: 'huyền', en: 'falling', color: 'bg-violet-100 text-violet-800', arrow: '↘' },
  hoi: { name: 'hỏi', en: 'dipping', color: 'bg-amber-100 text-amber-800', arrow: '↘↗' },
  nga: { name: 'ngã', en: 'broken', color: 'bg-rose-100 text-rose-800', arrow: '~↗' },
  nang: { name: 'nặng', en: 'heavy', color: 'bg-emerald-100 text-emerald-800', arrow: '↓' },
};

export const TONE_ORDER: ToneId[] = ['ngang', 'sac', 'huyen', 'hoi', 'nga', 'nang'];

/** Tone of one syllable, read from its combining mark. */
export function toneOf(syllable: string): ToneId {
  for (const ch of syllable.normalize('NFD')) if (MARKS[ch]) return MARKS[ch];
  return 'ngang';
}

/** Splits text into Vietnamese syllables (letters only). */
export const syllablesOf = (text: string): string[] => text.match(/[\p{L}]+/gu) ?? [];

/** Lowercase, NFC, collapsed spaces, no trailing punctuation: for comparing typed answers. */
export const normalize = (s: string) =>
  s.normalize('NFC').toLowerCase().replace(/[.,!?;:…"“”]/g, '').replace(/\s+/g, ' ').trim();

/** True when both texts have the same letters and tones, whatever tone-mark placement (khỏe = khoẻ). */
export const sameVietnamese = (a: string, b: string) => canonical(a) === canonical(b);

/** Each syllable as letters-without-tone-mark + tone id; keeps â ê ô ơ ư ă đ. */
export const canonical = (s: string) =>
  syllablesOf(normalize(s))
    .map((syl) => syl.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC') + ':' + toneOf(syl))
    .join(' ');

/** Same as normalize but also drops tone marks and đ: used to tell "almost right (tone missing)". */
export const stripTones = (s: string) =>
  normalize(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
