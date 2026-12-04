import { useMemo, useState } from 'react';
import { wordById, words as allWords } from '../data';
import { useStore } from '../store';
import { buildReview } from '../lib/exercises';
import { countByStatus, dueCount, updateWord, weakestWords } from '../lib/srs';
import { addXp, MAX_HEARTS, XP_PER_CORRECT } from '../lib/gamification';
import { Player } from '../components/Player';
import { go } from '../router';
import { Result } from './LessonScreen';
import type { Word } from '../types';

export function ReviewScreen() {
  const { progress: p, update } = useStore();
  const [session, setSession] = useState<Word[] | null>(null);
  const [done, setDone] = useState<null | { correct: number; wrong: number }>(null);
  const exercises = useMemo(() => (session ? buildReview(session, allWords) : []), [session]);
  const c = countByStatus(p);
  const due = dueCount(p);

  if (done) {
    return (
      <Result icon="🔁" title="Review done!" lines={[`${done.correct} correct · ${done.wrong} to practise again`, p.hearts < MAX_HEARTS ? '+1 ❤️ heart restored' : 'Hearts are full']}>
        <button className="btn-primary" onClick={() => { setDone(null); setSession(null); }}>More review</button>
        <button className="btn-ghost" onClick={() => go('learn')}>Back to path</button>
      </Result>
    );
  }
  if (session) {
    return (
      <Player exercises={exercises} mode="review" onQuit={() => setSession(null)}
        onAnswer={(ws, ok) => update((prev) => {
          const words = { ...prev.words };
          for (const w of ws) words[w.id] = updateWord(words[w.id], ok);
          return ok ? addXp({ ...prev, words }, XP_PER_CORRECT) : { ...prev, words };
        })}
        onFinish={(s) => {
          update((prev) => ({ ...prev, reviews: prev.reviews + 1, hearts: Math.min(MAX_HEARTS, prev.hearts + 1), bestCombo: Math.max(prev.bestCombo, s.bestCombo) }));
          setDone(s);
        }} />
    );
  }
  const ids = weakestWords(p, 10);
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <h1 className="text-2xl font-extrabold">Review</h1>
      <p className="text-ink-500">Spaced repetition: words you get wrong come back sooner and more often. Finishing a review restores 1 heart.</p>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="card"><p className="text-2xl font-extrabold text-sky-600">{c.learning}</p><p className="text-xs font-bold text-ink-500">Learning</p></div>
        <div className="card"><p className="text-2xl font-extrabold text-green-600">{c.known}</p><p className="text-xs font-bold text-ink-500">Known</p></div>
        <div className="card"><p className="text-2xl font-extrabold text-gold-500">{c.mastered}</p><p className="text-xs font-bold text-ink-500">Mastered</p></div>
      </div>
      {ids.length < 4 ? (
        <div className="card text-center"><p className="text-4xl">🌱</p><p className="font-bold">Finish a lesson first — your words will appear here.</p></div>
      ) : (
        <button className="btn-primary w-full" onClick={() => setSession(ids.map((i) => wordById.get(i)!).filter(Boolean))} data-testid="start-review">
          Start review ({ids.length} words{due ? ` · ${due} due` : ''})
        </button>
      )}
      <button className="card w-full text-left hover:bg-ink-100" onClick={() => go('test')}>
        <p className="font-extrabold">📝 Mock tests</p><p className="text-sm text-ink-500">Optional, timed tests for A1, A2, B1 and B2. Not required to unlock lessons.</p>
      </button>
    </div>
  );
}
