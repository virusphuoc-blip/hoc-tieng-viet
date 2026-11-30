export type LevelId = 'A1' | 'A2' | 'B1' | 'B2';

export interface Example { vi: string; en: string }

export interface Word {
  id: string;
  vi: string;
  en: string;
  pron: string;
  ex: Example;
  note?: string;
  lessonId: string;
}

export interface Lesson {
  id: string;
  title: string;
  icon: string;
  words: Word[];
  level: LevelId;
  part: number;
  /** position in the whole course, 0-based (unlock order) */
  index: number;
}

export interface Part { level: LevelId; part: number; title: string; desc: string; lessons: Lesson[] }

export interface Level {
  id: LevelId;
  title: string;
  desc: string;
  color: string;
  test: { questions: number; minutes: number; pass: number };
  parts: Part[];
}

export interface WordProgress {
  box: number;
  due: number;
  seen: number;
  right: number;
  wrong: number;
  last: number;
}

export interface Settings {
  dailyGoal: number;
  sound: boolean;
  rate: number;
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  showPron: boolean;
  editAnswers: boolean;
}

export interface Progress {
  xp: number;
  daily: Record<string, number>;
  streak: number;
  bestStreak: number;
  lastDay: string | null;
  hearts: number;
  heartsAt: number;
  completed: Record<string, { best: number; times: number; at: number }>;
  words: Record<string, WordProgress>;
  achievements: Record<string, number>;
  perfect: number;
  reviews: number;
  toneDrills: number;
  bestCombo: number;
  tests: Record<string, { best: number; at: number }>;
}
