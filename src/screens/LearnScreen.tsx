import { useState } from 'react';
import { levels, lessons } from '../data';
import { useStore } from '../store';
import { today } from '../lib/gamification';
import { dueCount } from '../lib/srs';
import { go } from '../router';
import { isUnlocked } from '../lib/unlock';
import type { LevelId } from '../types';


export function LearnScreen() {
  const { progress: p, settings } = useStore();
  const current = lessons.find((l) => !p.completed[l.id]) ?? lessons[lessons.length - 1];
  const [level, setLevel] = useState<LevelId>(current.level);
  const lv = levels.find((l) => l.id === level)!;
  const todayXp = p.daily[today()] ?? 0;
  const due = dueCount(p);
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <div className="card flex items-center gap-4">
        <div className="text-4xl">🎯</div>
        <div className="flex-1">
          <p className="font-extrabold">Daily goal: {Math.min(todayXp, settings.dailyGoal)}/{settings.dailyGoal} XP</p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink-200">
            <div className="h-full rounded-full bg-gold-400" style={{ width: `${Math.min(100, (todayXp / settings.dailyGoal) * 100)}%` }} />
          </div>
        </div>
        {todayXp >= settings.dailyGoal && <span className="chip bg-green-100 text-green-700">Done!</span>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button className="card text-left hover:bg-ink-100" onClick={() => go('review')}>
          <p className="text-2xl">🔁</p><p className="font-extrabold">Review</p><p className="text-xs text-ink-500">{due} word{due === 1 ? '' : 's'} due</p>
        </button>
        <button className="card text-left hover:bg-ink-100" onClick={() => go('test')} data-testid="mock-test-card">
          <p className="text-2xl">📝</p><p className="font-extrabold">Mock test</p><p className="text-xs text-ink-500">Optional · test any level</p>
        </button>
      </div>

      <div className="card flex items-center gap-3 bg-gradient-to-r from-brand-50 to-gold-100">
        <span className="text-3xl">🎵</span>
        <div className="flex-1"><p className="font-extrabold">New here? Start with sounds & tones</p><p className="text-xs text-ink-500">29 letters, tricky sounds and the 6 tones</p></div>
        <button className="btn-ghost px-3 py-2 text-sm" onClick={() => go('basics')}>Open</button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {levels.map((l) => (
          <button key={l.id} role="tab" aria-selected={l.id === level} onClick={() => setLevel(l.id)}
            className={`rounded-2xl border-2 px-4 py-2 font-extrabold ${l.id === level ? 'border-transparent text-white' : 'border-ink-200 bg-white text-ink-500'}`}
            style={l.id === level ? { background: l.color } : undefined}>
            {l.id}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-500"><b>{lv.id} · {lv.title}</b> — {lv.desc}</p>

      {lv.parts.map((part) => {
        const done = part.lessons.filter((l) => p.completed[l.id]).length;
        return (
          <section key={part.part} className="space-y-3">
            <div className="rounded-3xl p-4 text-white" style={{ background: lv.color }}>
              <p className="text-xs font-bold uppercase opacity-80">{lv.id} · Part {part.part}</p>
              <h2 className="text-xl font-extrabold">{part.title}</h2>
              <p className="text-sm opacity-90">{part.desc}</p>
              <p className="mt-1 text-xs font-bold">{done}/{part.lessons.length} lessons · {part.lessons.length * 12} words</p>
            </div>
            <div className="flex flex-col items-center gap-3 py-2">
              {part.lessons.map((l, k) => {
                const open = isUnlocked(l.index, p.completed);
                const complete = !!p.completed[l.id];
                const isCurrent = l.id === current.id;
                return (
                  <button key={l.id} disabled={!open} onClick={() => go(`lesson/${l.id}`)} data-testid={`lesson-${l.id}`}
                    style={{ marginLeft: `${Math.sin(k * 1.1) * 120}px` }}
                    className={`relative flex h-20 w-20 flex-col items-center justify-center rounded-full border-b-8 text-3xl transition active:translate-y-1 ${complete ? 'border-gold-500 bg-gold-400' : open ? 'border-green-700 bg-green-500' : 'border-ink-300 bg-ink-200 grayscale'} ${isCurrent ? 'ring-4 ring-green-300' : ''}`}
                    aria-label={`${l.title}${complete ? ' (completed)' : open ? '' : ' (locked)'}`}>
                    {open ? l.icon : '🔒'}
                    <span className="absolute -bottom-6 w-32 text-center text-xs font-bold text-ink-700">{l.title}</span>
                  </button>
                );
              })}
            </div>
            <div className="h-4" />
          </section>
        );
      })}
    </div>
  );
}
