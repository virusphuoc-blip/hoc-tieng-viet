import { useMemo, useState } from 'react';
import { lessonById, words } from '../data';
import { useStore } from '../store';
import { wordStatus } from '../lib/srs';
import { stripTones } from '../lib/viet';
import { SpeakButton } from '../components/SpeakButton';

const BADGE = { new: 'bg-ink-100 text-ink-500', learning: 'bg-sky-100 text-sky-700', known: 'bg-green-100 text-green-700', mastered: 'bg-gold-100 text-gold-500' };

export function WordsScreen() {
  const { progress: p, settings } = useStore();
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const list = useMemo(() => {
    const s = stripTones(q);
    return words.filter((w) => (level === 'all' || lessonById.get(w.lessonId)!.level === level) && (!s || stripTones(w.vi).includes(s) || w.en.toLowerCase().includes(q.toLowerCase())));
  }, [q, level]);
  return (
    <div className="mx-auto max-w-2xl space-y-3 px-4 pt-4">
      <h1 className="text-2xl font-extrabold">Dictionary · {words.length} words</h1>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Vietnamese or English (tone marks optional)" className="w-full rounded-2xl border-2 border-ink-200 px-4 py-3 font-semibold outline-none focus:border-sky-400" />
      <div className="flex gap-2">{['all', 'A1', 'A2', 'B1', 'B2'].map((l) => <button key={l} onClick={() => setLevel(l)} className={`rounded-xl border-2 px-3 py-1 text-sm font-bold ${level === l ? 'border-brand-500 text-brand-600' : 'border-ink-200 text-ink-500'}`}>{l === 'all' ? 'All' : l}</button>)}</div>
      <p className="text-xs text-ink-400">{list.length} results</p>
      <ul className="space-y-2">
        {list.slice(0, 200).map((w) => {
          const st = wordStatus(p.words[w.id]);
          return (
            <li key={w.id} className="card flex items-center gap-3 p-3">
              <SpeakButton text={w.vi} size="sm" />
              <div className="min-w-0 flex-1">
                <p><b lang="vi">{w.vi}</b> {settings.showPron && <span className="text-sm text-ink-400">/{w.pron}/</span>}</p>
                <p className="truncate text-sm text-ink-500">{w.en}</p>
              </div>
              <span className={`chip ${BADGE[st]}`}>{st}</span>
            </li>
          );
        })}
      </ul>
      {list.length > 200 && <p className="text-center text-sm text-ink-400">Showing the first 200 — refine your search.</p>}
    </div>
  );
}
