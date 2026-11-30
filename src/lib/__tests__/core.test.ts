import { describe, expect, it } from 'vitest';
import { lessons, levels, words } from '../../data';
import { buildLesson, buildReview, buildTest, distractors } from '../exercises';
import { updateWord, weakestWords, wordStatus, INTERVALS } from '../srs';
import { addXp, checkAchievements, emptyProgress, liveStreak, MAX_HEARTS, regenHearts, HEART_REGEN_MS } from '../gamification';
import { normalize, sameVietnamese, stripTones, toneOf } from '../viet';

describe('course data', () => {
  it('has A1–B2 levels, Parts and 12-word lessons with 1,000+ words', () => {
    expect(levels.map((l) => l.id)).toEqual(['A1', 'A2', 'B1', 'B2']);
    expect(levels.every((l) => l.parts.length > 0)).toBe(true);
    expect(lessons.every((l) => l.words.length === 12)).toBe(true);
    expect(words.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
  });
});

describe('tones', () => {
  it('reads the tone of each syllable', () => {
    expect(['ma', 'má', 'mà', 'mả', 'mã', 'mạ'].map(toneOf)).toEqual(['ngang', 'sac', 'huyen', 'hoi', 'nga', 'nang']);
    expect(toneOf('người')).toBe('huyen');
    expect(toneOf('Việt')).toBe('nang');
  });
  it('compares answers with and without tones', () => {
    expect(normalize(' Xin  Chào! ')).toBe('xin chào');
    expect(stripTones('Xin chào')).toBe(stripTones('xin chao'));
    expect(normalize('xin chao')).not.toBe(normalize('xin chào'));
    expect(sameVietnamese('khoẻ mạnh', 'khỏe mạnh')).toBe(true);
    expect(sameVietnamese('Hoà bình!', 'hòa bình')).toBe(true);
    expect(sameVietnamese('khỏe mảnh', 'khỏe mạnh')).toBe(false);
    expect(sameVietnamese('khong sao', 'không sao')).toBe(false);
    expect(sameVietnamese('di', 'đi')).toBe(false);
    expect(sameVietnamese('Cảm ơn', 'cám ơn')).toBe(false);
  });
});

describe('exercises', () => {
  const l = lessons[0];
  it('builds a lesson with several exercise types and every word introduced', () => {
    const ex = buildLesson(l.words, words);
    const kinds = new Set(ex.map((e) => e.kind));
    for (const k of ['intro', 'meaning', 'listen', 'reverse', 'match', 'fill', 'arrange']) expect(kinds).toContain(k);
    expect(ex.filter((e) => e.kind === 'intro')).toHaveLength(12);
  });
  it('distractors never repeat the answer', () => {
    for (const w of l.words) {
      const d = distractors(w, words, 3);
      expect(d).toHaveLength(3);
      expect(d.some((x) => x.vi === w.vi || x.en === w.en)).toBe(false);
    }
  });
  it('builds review and test sessions', () => {
    expect(buildReview(l.words.slice(0, 6), words).length).toBe(7);
    expect(buildTest(words, words, 20)).toHaveLength(20);
  });
});

describe('spaced repetition', () => {
  it('moves words up on success and back to box 0 on failure', () => {
    const now = 1_000_000;
    let w = updateWord(undefined, true, now);
    expect(w.box).toBe(1);
    expect(w.due).toBe(now + INTERVALS[1]);
    w = updateWord(updateWord(updateWord(w, true, now), true, now), true, now);
    expect(wordStatus(w)).toBe('mastered');
    w = updateWord(w, false, now);
    expect(w.box).toBe(0);
    expect(wordStatus(w)).toBe('learning');
  });
  it('puts the most-missed words first', () => {
    const p = emptyProgress();
    p.words = { a: updateWord(undefined, true), b: updateWord(updateWord(undefined, false), false), c: updateWord(undefined, true) };
    expect(weakestWords(p, 1)[0]).toBe('b');
  });
});

describe('gamification', () => {
  it('counts streaks over consecutive days and resets after a gap', () => {
    let p = addXp(emptyProgress(), 10, new Date(2026, 0, 1));
    p = addXp(p, 5, new Date(2026, 0, 2));
    expect(p.streak).toBe(2);
    expect(p.xp).toBe(15);
    expect(liveStreak(p, new Date(2026, 0, 3))).toBe(2);
    expect(liveStreak(p, new Date(2026, 0, 5))).toBe(0);
    p = addXp(p, 5, new Date(2026, 0, 5));
    expect(p.streak).toBe(1);
  });
  it('refills hearts over time', () => {
    const p = { ...emptyProgress(), hearts: 1, heartsAt: 0 };
    expect(regenHearts(p, HEART_REGEN_MS * 2).hearts).toBe(3);
    expect(regenHearts(p, HEART_REGEN_MS * 50).hearts).toBe(MAX_HEARTS);
  });
  it('unlocks badges once', () => {
    const p = { ...emptyProgress(), completed: { x: { best: 100, times: 1, at: 0 } } };
    const r = checkAchievements(p);
    expect(r.fresh.map((a) => a.id)).toContain('first-lesson');
    expect(checkAchievements(r.progress).fresh).toHaveLength(0);
  });
});
