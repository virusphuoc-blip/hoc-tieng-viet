import { useEffect } from 'react';
import { useRoute } from './router';
import { useStore } from './store';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { Footer } from './components/Footer';
import { LearnScreen } from './screens/LearnScreen';
import { LessonScreen } from './screens/LessonScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { TestScreen } from './screens/TestScreen';
import { BasicsScreen } from './screens/BasicsScreen';
import { WordsScreen } from './screens/WordsScreen';
import { ProfileScreen } from './screens/ProfileScreen';

function Toast() {
  const { toast, dismissToast } = useStore();
  const a = toast[0];
  useEffect(() => {
    if (!a) return;
    const t = setTimeout(dismissToast, 3500);
    return () => clearTimeout(t);
  }, [a, dismissToast]);
  if (!a) return null;
  return (
    <button onClick={dismissToast} className="fixed inset-x-4 top-16 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-3xl bg-ink-900 p-4 text-left text-white shadow-xl animate-pop" data-testid="toast">
      <span className="text-4xl">{a.icon}</span>
      <span><b className="block text-gold-300">Badge unlocked!</b>{a.title} — {a.desc}</span>
    </button>
  );
}

export default function App() {
  const [page, arg] = useRoute();
  const focus = page === 'lesson' || page === 'test';
  return (
    <div className="min-h-screen">
      <TopBar />
      <Toast />
      <main>
        {page === 'lesson' ? <LessonScreen key={arg} id={arg} />
          : page === 'review' ? <ReviewScreen />
          : page === 'test' ? <TestScreen />
          : page === 'basics' ? <BasicsScreen tab={arg} />
          : page === 'words' ? <WordsScreen />
          : page === 'profile' ? <ProfileScreen />
          : <LearnScreen />}
      </main>
      {!focus && <Footer />}
      {!focus && <BottomNav active={page} />}
      {focus && (
        <div className="pb-4 text-center text-[10px] text-ink-300">
          <p>© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.</p>
          <p>Liên hệ: <a href="mailto:lienhe@vhphuoc.io.vn" className="underline hover:text-brand-500">lienhe@vhphuoc.io.vn</a></p>
        </div>
      )}
    </div>
  );
}
