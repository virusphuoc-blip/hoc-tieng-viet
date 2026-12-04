import { useStore } from '../store';
import { liveStreak, MAX_HEARTS, nextHeartIn, today } from '../lib/gamification';

export function TopBar() {
  const { progress: p, settings } = useStore();
  const todayXp = p.daily[today()] ?? 0;
  const mins = Math.ceil(nextHeartIn(p) / 60_000);
  return (
    <header className="sticky top-0 z-30 border-b-2 border-ink-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2">
        <a href="#/learn" className="flex items-center gap-2 font-extrabold text-brand-500">
          <span className="text-2xl">🇻🇳</span>
          <span className="text-sm sm:text-base">Learning Vietnamese</span>
        </a>
        <div className="flex items-center gap-3 text-sm font-extrabold">
          <span title="Day streak" data-testid="streak" className="text-orange-500">🔥 {liveStreak(p)}</span>
          <span title={`Today: ${todayXp}/${settings.dailyGoal} XP`} data-testid="xp" className="text-gold-500">⭐ {p.xp}</span>
          <span title={p.hearts < MAX_HEARTS ? `Next heart in ${mins} min` : 'Hearts full'} data-testid="hearts" className="text-brand-500">
            ❤️ {p.hearts}
          </span>
        </div>
      </div>
    </header>
  );
}
