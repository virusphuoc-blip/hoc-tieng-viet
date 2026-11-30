// Loads all course content from the JSON files in this folder. Edit the JSON, not this file.
import levelsJson from './levels.json';
import type { Level, LevelId, Lesson, Part, Word } from '../types';

export { default as alphabet } from './alphabet.json';
export { default as tones } from './tones.json';
export { default as grammar } from './grammar.json';
export { default as dialogues } from './dialogues.json';

interface PartFile {
  level: LevelId;
  part: number;
  title: string;
  desc: string;
  lessons: { id: string; title: string; icon: string; words: Omit<Word, 'id' | 'lessonId'>[] }[];
}

const files = import.meta.glob<PartFile>('./vocab/*.json', { eager: true, import: 'default' });
const ORDER: LevelId[] = ['A1', 'A2', 'B1', 'B2'];
const partFiles = Object.values(files).sort(
  (a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.part - b.part,
);

export const lessons: Lesson[] = [];
export const words: Word[] = [];
const parts: Part[] = partFiles.map((f) => ({
  level: f.level,
  part: f.part,
  title: f.title,
  desc: f.desc,
  lessons: f.lessons.map((l) => {
    const lesson: Lesson = {
      id: l.id,
      title: l.title,
      icon: l.icon,
      level: f.level,
      part: f.part,
      index: lessons.length,
      words: l.words.map((w, i) => ({ ...w, id: `${l.id}-w${i + 1}`, lessonId: l.id })),
    };
    lessons.push(lesson);
    words.push(...lesson.words);
    return lesson;
  }),
}));

export const levels: Level[] = levelsJson.levels.map((l) => ({
  ...l,
  id: l.id as LevelId,
  parts: parts.filter((p) => p.level === l.id),
}));

export const lessonById = new Map(lessons.map((l) => [l.id, l]));
export const wordById = new Map(words.map((w) => [w.id, w]));
export const wordsOfLevel = (id: LevelId) => words.filter((w) => lessonById.get(w.lessonId)?.level === id);
