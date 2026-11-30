import { syllablesOf, toneOf, TONE_INFO } from '../lib/viet';

/** Shows every syllable with its tone name, e.g. xin (ngang) chào (huyền). */
export function ToneTags({ text }: { text: string }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5" data-testid="tone-tags">
      {syllablesOf(text).map((s, i) => {
        const t = TONE_INFO[toneOf(s)];
        return (
          <span key={i} className={`chip ${t.color}`} title={`${t.name} tone (${t.en})`}>
            <span className="font-extrabold">{s}</span>
            <span className="font-semibold opacity-80">{t.arrow} {t.name}</span>
          </span>
        );
      })}
    </div>
  );
}
