import type { Progress } from '../types';
import { countByStatus } from './srs';

export const XP_PER_CORRECT = 2;
export const LESSON_BONUS_XP = 5;
export const PERFECT_BONUS_XP = 5;
export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 30 * 60_000;
export const GOAL_OPTIONS = [10, 20, 30, 50];

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export const emptyProgress = (): Progress => ({
  xp: 0, daily: {}, streak: 0, bestStreak: 0, lastDay: null, hearts: MAX_HEARTS, heartsAt: Date.now(),
  completed: {}, words: {}, achievements: {}, perfect: 0, reviews: 0, toneDrills: 0, bestCombo: 0, tests: {},
});

/** Refills hearts over time (1 every 30 minutes). */
export function regenHearts(p: Progress, now = Date.now()): Progress {
  if (p.hearts >= MAX_HEARTS) return p.heartsAt === now ? p : { ...p, heartsAt: now };
  const gained = Math.floor((now - p.heartsAt) / HEART_REGEN_MS);
  if (gained <= 0) return p;
  const hearts = Math.min(MAX_HEARTS, p.hearts + gained);
  return { ...p, hearts, heartsAt: hearts >= MAX_HEARTS ? now : p.heartsAt + gained * HEART_REGEN_MS };
}

export const nextHeartIn = (p: Progress, now = Date.now()) =>
  p.hearts >= MAX_HEARTS ? 0 : Math.max(0, HEART_REGEN_MS - (now - p.heartsAt));

/** Adds XP for today and updates the streak (a day counts once any XP is earned). */
export function addXp(p: Progress, xp: number, now = new Date()): Progress {
  const d = today(now);
  let streak = p.streak;
  if (p.lastDay !== d) streak = p.lastDay && dayDiff(p.lastDay, d) === 1 ? p.streak + 1 : 1;
  return {
    ...p, xp: p.xp + xp, daily: { ...p.daily, [d]: (p.daily[d] ?? 0) + xp },
    streak, bestStreak: Math.max(p.bestStreak, streak), lastDay: d,
  };
}

/** Streak shown to the user: 0 if they skipped yesterday. */
export function liveStreak(p: Progress, now = new Date()) {
  if (!p.lastDay) return 0;
  return dayDiff(p.lastDay, today(now)) <= 1 ? p.streak : 0;
}

export interface Achievement { id: string; icon: string; title: string; desc: string; test: (p: Progress) => boolean }

const learned = (p: Progress) => Object.keys(p.words).length;
const lessonsDone = (p: Progress) => Object.keys(p.completed).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-lesson', icon: '🌱', title: 'First Step', desc: 'Finish your first lesson', test: (p) => lessonsDone(p) >= 1 },
  { id: 'lessons-10', icon: '📗', title: 'Bookworm', desc: 'Finish 10 lessons', test: (p) => lessonsDone(p) >= 10 },
  { id: 'lessons-30', icon: '📚', title: 'Scholar', desc: 'Finish 30 lessons', test: (p) => lessonsDone(p) >= 30 },
  { id: 'words-50', icon: '🔤', title: 'Word Collector', desc: 'Learn 50 words', test: (p) => learned(p) >= 50 },
  { id: 'words-100', icon: '💯', title: '100 Words', desc: 'Learn your first 100 words', test: (p) => learned(p) >= 100 },
  { id: 'words-500', icon: '🏮', title: 'Lantern of Words', desc: 'Learn 500 words', test: (p) => learned(p) >= 500 },
  { id: 'streak-3', icon: '🔥', title: 'On Fire', desc: '3-day streak', test: (p) => p.bestStreak >= 3 },
  { id: 'streak-7', icon: '🗓️', title: 'One Week', desc: 'Learn 7 days in a row', test: (p) => p.bestStreak >= 7 },
  { id: 'streak-30', icon: '🐉', title: 'Dragon Streak', desc: 'Learn 30 days in a row', test: (p) => p.bestStreak >= 30 },
  { id: 'xp-100', icon: '⭐', title: 'Rising Star', desc: 'Earn 100 XP', test: (p) => p.xp >= 100 },
  { id: 'xp-1000', icon: '🌟', title: 'Superstar', desc: 'Earn 1,000 XP', test: (p) => p.xp >= 1000 },
  { id: 'perfect', icon: '🎯', title: 'Perfect!', desc: 'Finish a lesson with no mistakes', test: (p) => p.perfect >= 1 },
  { id: 'combo-10', icon: '⚡', title: 'Combo x10', desc: '10 correct answers in a row', test: (p) => p.bestCombo >= 10 },
  { id: 'tones', icon: '🎵', title: 'Tone Master', desc: 'Finish 3 tone drills', test: (p) => p.toneDrills >= 3 },
  { id: 'review-5', icon: '🔁', title: 'Never Forget', desc: 'Finish 5 review sessions', test: (p) => p.reviews >= 5 },
  { id: 'mastered-50', icon: '🏆', title: 'Master', desc: 'Master 50 words', test: (p) => countByStatus(p).mastered >= 50 },
  { id: 'test-pass', icon: '🎓', title: 'Test Passed', desc: 'Pass a mock test', test: (p) => Object.values(p.tests).some((t) => t.best >= 70) },
];

/** Unlocks newly earned achievements. Returns the updated progress and the new ones. */
export function checkAchievements(p: Progress, now = Date.now()) {
  const fresh = ACHIEVEMENTS.filter((a) => !p.achievements[a.id] && a.test(p));
  if (!fresh.length) return { progress: p, fresh };
  const achievements = { ...p.achievements };
  for (const a of fresh) achievements[a.id] = now;
  return { progress: { ...p, achievements }, fresh };
}
