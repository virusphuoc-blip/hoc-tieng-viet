import { go } from '../router';

const TABS = [
  { id: 'learn', icon: '🏠', label: 'Learn' },
  { id: 'basics', icon: '🔤', label: 'Sounds' },
  { id: 'review', icon: '🔁', label: 'Review' },
  { id: 'words', icon: '📖', label: 'Words' },
  { id: 'profile', icon: '👤', label: 'Profile' },
];

export function BottomNav({ active }: { active: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink-200 bg-white/95 backdrop-blur" aria-label="Main">
      <div className="mx-auto flex max-w-2xl">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => go(t.id)}
            className={`flex flex-1 flex-col items-center py-2 text-xs font-bold ${active === t.id ? 'text-brand-500' : 'text-ink-400'}`}
            aria-current={active === t.id ? 'page' : undefined}
          >
            <span className="text-2xl">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
