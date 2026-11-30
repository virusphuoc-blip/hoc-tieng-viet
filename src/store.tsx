import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Progress, Settings } from './types';
import { loadProgress, loadSettings, PROGRESS_KEY, saveProgress, saveSettings, SETTINGS_KEY } from './lib/storage';
import { checkAchievements, regenHearts, type Achievement } from './lib/gamification';

interface Store {
  progress: Progress;
  settings: Settings;
  update: (f: (p: Progress) => Progress) => void;
  setSettings: (s: Partial<Settings>) => void;
  toast: Achievement[];
  dismissToast: () => void;
}

const Ctx = createContext<Store | null>(null);

const FONT_PX: Record<Settings['fontSize'], string> = { sm: '14px', md: '16px', lg: '18px', xl: '20px' };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => regenHearts(loadProgress()));
  const [settings, setS] = useState<Settings>(loadSettings);
  const [toast, setToast] = useState<Achievement[]>([]);

  const update = useCallback((f: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const { progress: next, fresh } = checkAchievements(f(prev));
      if (fresh.length) setTimeout(() => setToast((t) => [...t, ...fresh]));
      return next;
    });
  }, []);

  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.style.setProperty('--font-scale', FONT_PX[settings.fontSize]);
  }, [settings]);
  useEffect(() => {
    const t = setInterval(() => setProgress((p) => regenHearts(p)), 30_000);
    const sync = (e: StorageEvent) => {
      if (e.key === PROGRESS_KEY) setProgress(regenHearts(loadProgress()));
      if (e.key === SETTINGS_KEY) setS(loadSettings());
    };
    window.addEventListener('storage', sync);
    return () => {
      clearInterval(t);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const value = useMemo<Store>(
    () => ({
      progress, settings, update, toast,
      setSettings: (s) => setS((prev) => ({ ...prev, ...s })),
      dismissToast: () => setToast((t) => t.slice(1)),
    }),
    [progress, settings, update, toast],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
