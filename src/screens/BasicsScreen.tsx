import { useMemo, useState } from 'react';
import { alphabet, dialogues, grammar, tones } from '../data';
import { useStore } from '../store';
import { SpeakButton } from '../components/SpeakButton';
import { shuffle } from '../lib/exercises';
import { useSpeak } from '../lib/useSpeak';
import { addXp, XP_PER_CORRECT } from '../lib/gamification';
import { TONE_INFO, type ToneId } from '../lib/viet';
import { go } from '../router';

const TABS = [
  { id: 'alphabet', label: 'Alphabet' },
  { id: 'tones', label: '6 Tones' },
  { id: 'drill', label: 'Tone drill' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'dialogues', label: 'Dialogues' },
];

function Contour({ points }: { points: number[] }) {
  const d = points.map((y, i) => `${i ? 'L' : 'M'}${(i / (points.length - 1)) * 60 + 5},${45 - y * 8}`).join(' ');
  return <svg viewBox="0 0 70 50" className="h-12 w-16" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ToneDrill() {
  const { update } = useStore();
  const say = useSpeak();
  const pool = useMemo(() => tones.minimalSets.flatMap((s) => s.words.map((w) => ({ ...w, set: s }))), []);
  const [round, setRound] = useState(() => shuffle(pool).slice(0, 10));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const q = round[i];
  if (!q) {
    return (
      <div className="card space-y-3 text-center">
        <p className="text-5xl">🎵</p><p className="text-xl font-extrabold">Drill complete: {score}/{round.length}</p>
        <button className="btn-primary" onClick={() => { setRound(shuffle(pool).slice(0, 10)); setI(0); setScore(0); setPick(null); }}>Another drill</button>
      </div>
    );
  }
  const answer = (w: string) => {
    if (pick) return;
    setPick(w);
    const ok = w === q.vi;
    if (ok) { setScore(score + 1); update((p) => addXp(p, XP_PER_CORRECT)); }
    if (i === round.length - 1) update((p) => ({ ...p, toneDrills: p.toneDrills + 1 }));
  };
  return (
    <div className="card space-y-4" data-testid="tone-drill">
      <p className="text-sm font-bold text-ink-500">Question {i + 1}/{round.length} · Listen and choose the word you hear</p>
      <div className="flex justify-center gap-3"><SpeakButton text={q.vi} size="lg" label="Play the audio" /><SpeakButton text={q.vi} slow size="lg" label="Play the audio slowly" /></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {q.set.words.map((w) => (
          <button key={w.vi} lang="vi" onClick={() => answer(w.vi)}
            className={`option text-center ${pick ? (w.vi === q.vi ? 'option-correct' : w.vi === pick ? 'option-wrong' : '') : ''}`}>
            <span className="block text-2xl font-extrabold">{w.vi}</span>
            <span className="text-xs">{TONE_INFO[w.tone as ToneId].name}{pick ? ` · ${w.en}` : ''}</span>
          </button>
        ))}
      </div>
      {pick && <button className="btn-primary w-full" onClick={() => { setI(i + 1); setPick(null); if (round[i + 1]) setTimeout(() => say(round[i + 1].vi), 200); }}>Continue</button>}
    </div>
  );
}

export function BasicsScreen({ tab = 'alphabet' }: { tab?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const say = useSpeak();
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <h1 className="text-2xl font-extrabold">Sounds, tones & grammar</h1>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => go(`basics/${t.id}`)} className={`whitespace-nowrap rounded-2xl border-2 px-3 py-2 text-sm font-extrabold ${tab === t.id ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-ink-200 bg-white text-ink-500'}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'alphabet' && (
        <>
          <p className="text-ink-500">{alphabet.intro}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" data-testid="alphabet">
            {alphabet.letters.map((l) => (
              <button key={l.letter} onClick={() => { setOpen(open === l.letter ? null : l.letter); say(l.examples[0].vi); }} className={`card p-2 text-center ${open === l.letter ? 'border-brand-400' : ''}`}>
                <span className="block text-3xl font-extrabold" lang="vi">{l.letter.toUpperCase()}{l.letter}</span>
                <span className="text-xs text-ink-500">{l.say.split(' (')[0]}</span>
              </button>
            ))}
          </div>
          {alphabet.letters.filter((l) => l.letter === open).map((l) => (
            <div key={l.letter} className="card space-y-2 animate-pop">
              <p className="text-xl font-extrabold">{l.letter} — called “{l.name}”</p>
              <p><b>Sounds like:</b> {l.say}</p><p className="text-sm text-ink-500">{l.tip}</p>
              {l.examples.map((e) => <div key={e.vi} className="flex items-center gap-2"><SpeakButton text={e.vi} size="sm" /><b lang="vi">{e.vi}</b><span className="text-ink-500">{e.en}</span></div>)}
            </div>
          ))}
          <h2 className="pt-2 text-xl font-extrabold">Tricky sounds</h2>
          {alphabet.sounds.map((s) => (
            <div key={s.sound} className="card space-y-1">
              <p className="font-extrabold">{s.sound} <span className="font-semibold text-sky-700">→ {s.say}</span></p>
              <p className="text-sm text-ink-500">{s.tip}</p>
              <div className="flex flex-wrap gap-3">{s.examples.map((e) => <span key={e.vi} className="flex items-center gap-2"><SpeakButton text={e.vi} size="sm" /><b lang="vi">{e.vi}</b><span className="text-sm text-ink-500">{e.en}</span></span>)}</div>
            </div>
          ))}
        </>
      )}

      {tab === 'tones' && (
        <>
          <p className="text-ink-500">{tones.intro}</p>
          {tones.tones.map((t) => {
            const info = TONE_INFO[t.id as ToneId];
            return (
              <div key={t.id} className="card space-y-2" data-testid={`tone-${t.id}`}>
                <div className="flex items-center gap-3">
                  <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl font-extrabold ${info.color}`} lang="vi">{t.sample}</span>
                  <div className="flex-1"><p className="text-lg font-extrabold" lang="vi">{t.name} <span className="text-sm font-bold text-ink-500">· {t.en} · {t.mark}</span></p><p className="text-sm">{t.how}</p></div>
                  <span className={`rounded-xl p-1 ${info.color}`}><Contour points={t.contour} /></span>
                </div>
                <p className="text-xs font-semibold text-amber-700">🗺️ {t.south}</p>
                <div className="flex flex-wrap gap-3">{t.examples.map((e) => <span key={e.vi} className="flex items-center gap-2"><SpeakButton text={e.vi} size="sm" /><b lang="vi">{e.vi}</b><span className="text-sm text-ink-500">/{e.pron}/ {e.en}</span></span>)}</div>
              </div>
            );
          })}
          <h2 className="pt-2 text-xl font-extrabold">Same syllable, different tones</h2>
          {tones.minimalSets.map((s) => (
            <div key={s.base} className="card flex flex-wrap gap-2">
              {s.words.map((w) => <button key={w.vi} onClick={() => say(w.vi)} className={`chip px-3 py-2 text-sm ${TONE_INFO[w.tone as ToneId].color}`} lang="vi">🔊 <b>{w.vi}</b> {w.en}</button>)}
            </div>
          ))}
          <button className="btn-primary w-full" onClick={() => go('basics/drill')}>Practise: tone drill</button>
        </>
      )}

      {tab === 'drill' && <ToneDrill />}

      {tab === 'grammar' && grammar.topics.map((g) => (
        <details key={g.id} className="card group" open={g.id === 'word-order'}>
          <summary className="cursor-pointer list-none"><span className="chip mr-2 bg-ink-100 text-ink-700">{g.level}</span><b className="text-lg">{g.title}</b><p className="mt-1 text-sm font-bold text-sky-700">{g.pattern}</p></summary>
          <p className="mt-2 text-sm">{g.explain}</p>
          <div className="mt-3 space-y-2">{g.examples.map((e) => <div key={e.vi} className="flex items-start gap-2"><SpeakButton text={e.vi} size="sm" /><div><p className="font-bold" lang="vi">{e.vi}</p><p className="text-sm text-ink-500">{e.en}</p></div></div>)}</div>
        </details>
      ))}

      {tab === 'dialogues' && dialogues.dialogues.map((d) => (
        <details key={d.id} className="card" data-testid={`dialogue-${d.id}`}>
          <summary className="cursor-pointer list-none text-lg font-extrabold">{d.icon} {d.title} <span className="chip bg-ink-100 text-ink-700">{d.level}</span><p className="text-sm font-normal text-ink-500">{d.setting}</p></summary>
          <button className="btn-ghost mt-3 px-3 py-2 text-sm" onClick={() => say(d.lines.map((l) => l.vi).join(' '))}>▶️ Play whole dialogue</button>
          <div className="mt-3 space-y-3">
            {d.lines.map((l, k) => (
              <div key={k} className={`flex items-start gap-2 ${k % 2 ? 'flex-row-reverse text-right' : ''}`}>
                <SpeakButton text={l.vi} size="sm" />
                <div className={`rounded-2xl px-3 py-2 ${k % 2 ? 'bg-sky-50' : 'bg-ink-100'}`}><p className="text-xs font-bold text-ink-400">{l.who}</p><p className="font-bold" lang="vi">{l.vi}</p><p className="text-sm text-ink-500">{l.en}</p></div>
              </div>
            ))}
          </div>
          <h3 className="mt-4 font-extrabold">New words</h3>
          <div className="mt-2 space-y-2">{d.vocab.map((v) => <div key={v.vi} className="flex items-center gap-2"><SpeakButton text={v.vi} size="sm" /><b lang="vi">{v.vi}</b><span className="text-sm text-ink-500">{v.en}</span></div>)}</div>
        </details>
      ))}
    </div>
  );
}
