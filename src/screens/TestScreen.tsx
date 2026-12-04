import { useEffect, useMemo, useState } from 'react';
import { levels, wordsOfLevel } from '../data';
import { useStore } from '../store';
import { buildTest } from '../lib/exercises';
import { Player } from '../components/Player';
import { go } from '../router';
import { Result } from './LessonScreen';
import type { Level } from '../types';

export function TestScreen() {
  const { progress: p, update } = useStore();
  const [lv, setLv] = useState<Level | null>(null);
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(0);
  const [score, setScore] = useState<null | number>(null);
  const exercises = useMemo(() => (lv ? buildTest(wordsOfLevel(lv.id), wordsOfLevel(lv.id), lv.test.questions) : []), [lv]);
  const [tally, setTally] = useState({ c: 0, n: 0 });

  const finish = (c: number, n: number) => {
    if (!lv) return;
    const pct = Math.round((c / Math.max(1, lv.test.questions)) * 100);
    void n;
    update((prev) => ({ ...prev, tests: { ...prev.tests, [lv.id]: { best: Math.max(pct, prev.tests[lv.id]?.best ?? 0), at: Date.now() } } }));
    setScore(pct);
  };

  // Time left comes from a fixed deadline, so a suspended tab cannot gain extra time.
  useEffect(() => {
    if (!lv || score !== null) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    const t = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [lv, score, deadline]);

  useEffect(() => {
    if (lv && score === null && deadline && left <= 0) finish(tally.c, tally.n);
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  if (lv && score !== null) {
    const pass = score >= lv.test.pass;
    return (
      <Result icon={pass ? '🎓' : '📘'} title={pass ? 'Passed!' : 'Keep practising'} lines={[`${lv.id} mock test: ${score}%`, `Pass mark: ${lv.test.pass}%`]}>
        <button className="btn-primary" onClick={() => { setLv(null); setScore(null); }}>Back to tests</button>
        <button className="btn-ghost" onClick={() => go('learn')}>Back to path</button>
      </Result>
    );
  }
  if (lv) {
    return <Player exercises={exercises} mode="test" timeLeft={left} onQuit={() => setLv(null)}
      onAnswer={(_, ok) => { if (Date.now() <= deadline) setTally((t) => ({ c: t.c + (ok ? 1 : 0), n: t.n + 1 })); }}
      onFinish={(s) => finish(Date.now() <= deadline ? s.correct : tally.c, s.correct + s.wrong)} />;
  }
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <h1 className="text-2xl font-extrabold">📝 Mock tests</h1>
      <p className="text-ink-500">Optional and separate from your learning path. Multiple-choice questions on meaning, listening and missing words, with a timer. No hearts are lost.</p>
      {levels.map((l) => (
        <div key={l.id} className="card flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl font-extrabold text-white" style={{ background: l.color }}>{l.id}</span>
          <div className="flex-1">
            <p className="font-extrabold">{l.title}</p>
            <p className="text-xs text-ink-500">{l.test.questions} questions · {l.test.minutes} min · pass {l.test.pass}%{p.tests[l.id] ? ` · best ${p.tests[l.id].best}%` : ''}</p>
          </div>
          <button className="btn-primary px-4 py-2" data-testid={`start-test-${l.id}`} onClick={() => { setTally({ c: 0, n: 0 }); setLeft(l.test.minutes * 60); setDeadline(Date.now() + l.test.minutes * 60_000); setScore(null); setLv(l); }}>Start</button>
        </div>
      ))}
    </div>
  );
}
