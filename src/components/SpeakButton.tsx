import { speak } from '../lib/speech';
import { useStore } from '../store';

export function SpeakButton({ text, size = 'md', slow = false, label }: { text: string; size?: 'sm' | 'md' | 'lg'; slow?: boolean; label?: string }) {
  const { settings } = useStore();
  const cls = { sm: 'h-8 w-8 text-sm', md: 'h-11 w-11 text-lg', lg: 'h-16 w-16 text-3xl' }[size];
  return (
    <button
      type="button"
      aria-label={label ?? `Play "${text}"${slow ? ' slowly' : ''}`}
      title={slow ? 'Play slowly' : 'Play'}
      data-testid="speak"
      onClick={(e) => {
        e.stopPropagation();
        if (settings.sound) speak(text, slow ? 0.55 : settings.rate);
      }}
      className={`${cls} inline-flex shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-btn transition hover:bg-sky-600 active:translate-y-0.5 disabled:opacity-40`}
      disabled={!settings.sound}
    >
      {slow ? (
        <span className="text-xs font-extrabold">0.5×</span>
      ) : (
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="currentColor" aria-hidden>
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
        </svg>
      )}
    </button>
  );
}
