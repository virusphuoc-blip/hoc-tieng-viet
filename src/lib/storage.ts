import type { Progress, Settings } from '../types';
import { emptyProgress } from './gamification';

export const PROGRESS_KEY = 'htv-progress-v1';
export const SETTINGS_KEY = 'htv-settings-v1';

export const defaultSettings: Settings = { dailyGoal: 20, sound: true, rate: 0.85, fontSize: 'md', showPron: true, editAnswers: true };

function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage full or blocked: progress stays in memory */
  }
};

export const loadProgress = () => load<Progress>(PROGRESS_KEY, emptyProgress());
export const saveProgress = (p: Progress) => save(PROGRESS_KEY, p);
export const loadSettings = () => load<Settings>(SETTINGS_KEY, defaultSettings);
export const saveSettings = (s: Settings) => save(SETTINGS_KEY, s);
export const resetAll = () => {
  localStorage.removeItem(PROGRESS_KEY);
  localStorage.removeItem(SETTINGS_KEY);
};
