import { useStore } from '../store';
import { ACHIEVEMENTS, GOAL_OPTIONS, liveStreak, today } from '../lib/gamification';
import { countByStatus } from '../lib/srs';
import { hasVietnameseVoice, speak, speechSupported } from '../lib/speech';
import { resetAll } from '../lib/storage';
import { lessons } from '../data';
import type { Settings } from '../types';

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center justify-between py-2 font-bold">
      {label}
      <button role="switch" aria-checked={on} onClick={() => set(!on)} className={`h-7 w-12 rounded-full p-1 transition ${on ? 'bg-green-500' : 'bg-ink-300'}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition ${on ? 'translate-x-5' : ''}`} />
      </button>
    </label>
  );
}

export function ProfileScreen() {
  const { progress: p, settings, setSettings } = useStore();
  const c = countByStatus(p);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, xp: p.daily[today(d)] ?? 0 }; });
  const max = Math.max(settings.dailyGoal, ...week.map((w) => w.xp));
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <h1 className="text-2xl font-extrabold">Your progress</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['🔥', liveStreak(p), 'Day streak'], ['⭐', p.xp, 'Total XP'], ['📗', `${Object.keys(p.completed).length}/${lessons.length}`, 'Lessons'], ['🔤', Object.keys(p.words).length, 'Words seen']].map(([i, v, l]) => (
          <div key={l as string} className="card text-center"><p className="text-2xl">{i}</p><p className="text-xl font-extrabold">{v}</p><p className="text-xs font-bold text-ink-500">{l}</p></div>
        ))}
      </div>
      <div className="card">
        <p className="mb-2 font-extrabold">This week</p>
        <div className="flex h-28 items-end gap-2">
          {week.map(({ d, xp }) => (
            <div key={d.toISOString()} className="flex flex-1 flex-col items-center gap-1">
              <div className={`w-full rounded-t-lg ${xp >= settings.dailyGoal ? 'bg-gold-400' : 'bg-sky-300'}`} style={{ height: `${(xp / max) * 80}px` }} />
              <span className="text-xs font-bold text-ink-400">{d.toLocaleDateString('en', { weekday: 'narrow' })}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-500">Learning {c.learning} · known {c.known} · mastered {c.mastered} · best streak {p.bestStreak} days</p>
      </div>

      <h2 className="text-xl font-extrabold">Badges</h2>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" data-testid="badges">
        {ACHIEVEMENTS.map((a) => (
          <div key={a.id} className={`card p-2 text-center ${p.achievements[a.id] ? '' : 'opacity-40 grayscale'}`} title={a.desc}>
            <p className="text-3xl">{a.icon}</p><p className="text-xs font-extrabold">{a.title}</p><p className="text-[10px] text-ink-500">{a.desc}</p>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-extrabold">Settings</h2>
      <div className="card divide-y divide-ink-100">
        <div className="py-2">
          <p className="font-bold">Daily XP goal</p>
          <div className="mt-2 flex gap-2">{GOAL_OPTIONS.map((g) => <button key={g} onClick={() => setSettings({ dailyGoal: g })} className={`flex-1 rounded-xl border-2 py-2 font-bold ${settings.dailyGoal === g ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-ink-200'}`}>{g}</button>)}</div>
        </div>
        <Toggle label="🔊 Sound" on={settings.sound} set={(v) => setSettings({ sound: v })} />
        <div className="py-2">
          <p className="font-bold">Speech speed: {settings.rate.toFixed(2)}×</p>
          <input type="range" min={0.5} max={1.2} step={0.05} value={settings.rate} onChange={(e) => setSettings({ rate: Number(e.target.value) })} className="w-full" />
          <button className="btn-ghost mt-1 px-3 py-1 text-sm" onClick={() => speak('Xin chào, tôi học tiếng Việt.', settings.rate)}>🔊 Test voice</button>
          <p className="mt-1 text-xs text-ink-500">
            {!speechSupported() ? 'This browser has no speech synthesis — use the pronunciation guides.' : hasVietnameseVoice() ? '✅ Vietnamese (vi-VN) voice found.' : '⚠️ No Vietnamese voice found on this device. Install one (e.g. Android: Google TTS; Windows: Settings › Time & language › Speech) or use Chrome. Pronunciation guides are always shown.'}
          </p>
        </div>
        <div className="py-2">
          <p className="font-bold">Text size</p>
          <div className="mt-2 flex gap-2">{(['sm', 'md', 'lg', 'xl'] as Settings['fontSize'][]).map((f, i) => <button key={f} onClick={() => setSettings({ fontSize: f })} className={`flex-1 rounded-xl border-2 py-2 font-bold ${settings.fontSize === f ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-ink-200'}`} style={{ fontSize: 12 + i * 3 }}>Aa</button>)}</div>
        </div>
        <Toggle label="Show pronunciation guide" on={settings.showPron} set={(v) => setSettings({ showPron: v })} />
        <Toggle label="✏️ Allow editing answers in review" on={settings.editAnswers} set={(v) => setSettings({ editAnswers: v })} />
        <div className="py-3">
          <button className="text-sm font-bold text-red-500" onClick={() => { if (confirm('Delete all progress on this device?')) { resetAll(); location.reload(); } }}>Reset all progress</button>
          <p className="text-xs text-ink-400">Progress is saved only in this browser (no account needed).</p>
        </div>
      </div>
    </div>
  );
}
