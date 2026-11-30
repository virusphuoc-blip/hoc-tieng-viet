import { speak } from '../lib/speech';
import { useStore } from '../store';

export function SpeakButton({ text, size = 'md', slow = false, label }: { text: string; size?: 'sm' | 'md' | 'lg'; slow?: boolean; label?: string }) {
  const { settings } = useStore();
  const cls = { sm: 'h-8 w-8 text-sm', md: 'h-11 w-11 text-lg', lg: 'h-16 w-16 text-3xl' }[size];
  return (
    <button
      type="button"
      aria-label={label ?? `Play "${text}"`}
      title={slow ? 'Play slowly' : 'Play'}
      data-testid="speak"
      onClick={(e) => {
        e.stopPropagation();
        if (settings.sound) speak(text, slow ? 0.55 : settings.rate);
      }}
      className={`${cls} inline-flex shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-btn transition hover:bg-sky-600 active:translate-y-0.5 disabled:opacity-40`}
      disabled={!settings.sound}
    >
      {slow ? '🐢' : '🔊'}
    </button>
  );
}
