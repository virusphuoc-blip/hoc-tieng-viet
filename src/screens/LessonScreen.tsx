import { useMemo, useState } from 'react';
import { lessonById, lessons, words as allWords } from '../data';
import { useStore } from '../store';
import { buildLesson } from '../lib/exercises';
import { updateWord } from '../lib/srs';
import { addXp, LESSON_BONUS_XP, PERFECT_BONUS_XP, XP_PER_CORRECT, nextHeartIn } from '../lib/gamification';
import { Player } from '../components/Player';
import { go } from '../router';
import { isUnlocked } from '../lib/unlock';
import type { Word } from '../types';

export function Result({ icon, title, lines, children }: { icon: string; title: string; lines: string[]; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-10 text-center animate-pop">
      <div className="text-7xl">{icon}</div>
      <h1 className="text-3xl font-extrabold">{title}</h1>
      {lines.map((l) => <p key={l} className="font-bold text-ink-500">{l}</p>)}
      <div className="flex flex-col gap-3 pt-4">{children}</div>
    </div>
  );
}

export function LessonScreen({ id }: { id: string }) {
  const { progress: p, update } = useStore();
  const lesson = lessonById.get(id);
  const pool = useMemo(() => (lesson ? allWords.filter((w) => lessonById.get(w.lessonId)!.level === lesson.level) : []), [lesson]);
  const exercises = useMemo(() => (lesson ? buildLesson(lesson.words, pool) : []), [lesson, pool]);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState<null | { correct: number; wrong: number; xp: number; out: boolean }>(null);

  if (!lesson) return <Result icon="🤔" title="Lesson not found" lines={[]}><button className="btn-primary" onClick={() => go('learn')}>Back</button></Result>;
  if (!isUnlocked(lesson.index, p.completed)) return <Result icon="🔒" title="Locked" lines={['Finish the previous lesson first.']}><button className="btn-primary" onClick={() => go('learn')}>Back</button></Result>;
  if (p.hearts <= 0 && !done) {
    return (
      <Result icon="💔" title="Out of hearts" lines={[`Next heart in ${Math.ceil(nextHeartIn(p) / 60_000)} min.`, 'Practise in Review to win a heart back now.']}>
        <button className="btn-primary" onClick={() => go('review')}>Review to earn a heart</button>
        <button className="btn-ghost" onClick={() => go('learn')}>Back</button>
      </Result>
    );
  }

  if (done) {
    const next = lessons[lesson.index + 1];
    const acc = Math.round((done.correct / Math.max(1, done.correct + done.wrong)) * 100);
    return done.out ? (
      <Result icon="💔" title="Out of hearts" lines={[`You earned ${done.xp} XP.`, 'Review your words to get a heart back, then try again.']}>
        <button className="btn-primary" onClick={() => go('review')}>Review</button>
        <button className="btn-ghost" onClick={() => go('learn')}>Back to path</button>
      </Result>
    ) : (
      <Result icon={done.wrong === 0 ? '🏆' : '🎉'} title={done.wrong === 0 ? 'Perfect lesson!' : 'Lesson complete!'} lines={[`+${done.xp} XP`, `Accuracy ${acc}%`]}>
        {next && <button className="btn-primary" onClick={() => go(`lesson/${next.id}`)} data-testid="next-lesson">Next lesson: {next.title}</button>}
        <button className="btn-ghost" onClick={() => go('learn')} data-testid="back-to-path">Back to path</button>
      </Result>
    );
  }

  const onAnswer = (ws: Word[], ok: boolean) => {
    if (!ws.length) return;
    update((prev) => {
      const words = { ...prev.words };
      for (const w of ws) words[w.id] = updateWord(words[w.id], ok);
      let next = { ...prev, words, hearts: ok ? prev.hearts : Math.max(0, prev.hearts - 1), heartsAt: !ok && prev.hearts >= 5 ? Date.now() : prev.heartsAt };
      if (ok) next = addXp(next, XP_PER_CORRECT);
      return next;
    });
    if (ok) setEarned((e) => e + XP_PER_CORRECT);
  };

  return (
    <Player exercises={exercises} mode="lesson" hearts={p.hearts} onAnswer={onAnswer} onQuit={() => go('learn')}
      onFinish={(s) => {
        const out = p.hearts <= 0;
        let bonus = 0;
        if (!out) {
          bonus = LESSON_BONUS_XP + (s.wrong === 0 ? PERFECT_BONUS_XP : 0);
          const acc = Math.round((s.correct / Math.max(1, s.correct + s.wrong)) * 100);
          update((prev) => {
            const c = prev.completed[lesson.id];
            return addXp({
              ...prev,
              completed: { ...prev.completed, [lesson.id]: { best: Math.max(acc, c?.best ?? 0), times: (c?.times ?? 0) + 1, at: Date.now() } },
              perfect: prev.perfect + (s.wrong === 0 ? 1 : 0),
              bestCombo: Math.max(prev.bestCombo, s.bestCombo),
            }, bonus);
          });
        }
        setDone({ correct: s.correct, wrong: s.wrong, xp: earned + bonus, out });
      }} />
  );
}
