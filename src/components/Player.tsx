import { useEffect, useMemo, useState } from 'react';
import type { Exercise } from '../lib/exercises';
import { shuffle } from '../lib/exercises';
import type { Word } from '../types';
import { canonical, sameVietnamese, stripTones } from '../lib/viet';
import { hasVietnameseVoice, speak, speechSupported } from '../lib/speech';
import { useStore } from '../store';
import { SpeakButton } from './SpeakButton';
import { ToneTags } from './ToneTags';

export type Mode = 'lesson' | 'review' | 'test';

interface Props {
  exercises: Exercise[];
  mode: Mode;
  hearts?: number;
  onAnswer: (words: Word[], correct: boolean) => void;
  onFinish: (stats: { correct: number; wrong: number; bestCombo: number }) => void;
  onQuit: () => void;
  timeLeft?: number;
}

const PROMPT: Record<Exercise['kind'], string> = {
  intro: 'New word',
  meaning: 'What does this mean?',
  reverse: 'Choose the Vietnamese word',
  listen: 'Listen and choose what you hear',
  match: 'Match the pairs',
  arrange: 'Put the words in order',
  fill: 'Fill in the missing word',
  type: 'Type what you hear',
  speak: 'Say it out loud',
};

export function WordInfo({ w, big = false }: { w: Word; big?: boolean }) {
  const { settings } = useStore();
  return (
    <div className="space-y-2 text-center">
      <div className="flex items-center justify-center gap-3">
        <SpeakButton text={w.vi} size={big ? 'lg' : 'md'} />
        <span className={`${big ? 'text-4xl' : 'text-2xl'} font-extrabold`} lang="vi">{w.vi}</span>
        <SpeakButton text={w.vi} size="sm" slow />
      </div>
      {settings.showPron && <p className="font-semibold text-ink-500" data-testid="pron">/{w.pron}/</p>}
      <ToneTags text={w.vi} />
      <p className="text-lg font-bold text-ink-700">{w.en}</p>
      {w.note && <p className="text-xs font-semibold text-amber-700">🗺️ {w.note}</p>}
    </div>
  );
}

function Match({ words, onDone }: { words: Word[]; onDone: (mistakes: number, wrongWords: Word[]) => void }) {
  const left = useMemo(() => shuffle(words), [words]);
  const right = useMemo(() => shuffle(words), [words]);
  const [pick, setPick] = useState<{ side: 'l' | 'r'; id: string } | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [bad, setBad] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Word[]>([]);
  const { settings } = useStore();
  const tap = (side: 'l' | 'r', w: Word) => {
    if (done.has(w.id)) return;
    if (side === 'l' && settings.sound) speak(w.vi, settings.rate);
    if (!pick || pick.side === side) return setPick({ side, id: w.id });
    if (pick.id === w.id) {
      const next = new Set(done).add(w.id);
      setDone(next);
      setPick(null);
      if (next.size === words.length) setTimeout(() => onDone(wrong.length, wrong), 300);
    } else {
      const ww = words.find((x) => x.id === pick.id)!;
      setWrong((a) => (a.includes(ww) ? a : [...a, ww]));
      setBad(w.id);
      setPick(null);
      setTimeout(() => setBad(null), 500);
    }
  };
  const cls = (side: 'l' | 'r', w: Word) =>
    `option text-center ${done.has(w.id) ? 'opacity-30' : ''} ${pick?.side === side && pick.id === w.id ? 'option-selected' : ''} ${bad === w.id ? 'option-wrong' : ''}`;
  return (
    <div className="grid grid-cols-2 gap-3" data-testid="match">
      <div className="space-y-3">{left.map((w) => <button key={w.id} lang="vi" className={cls('l', w)} onClick={() => tap('l', w)}>{w.vi}</button>)}</div>
      <div className="space-y-3">{right.map((w) => <button key={w.id} className={cls('r', w)} onClick={() => tap('r', w)}>{w.en}</button>)}</div>
    </div>
  );
}

function SpeakTask({ w, onResult }: { w: Word; onResult: (heard: string | null) => void }) {
  const [state, setState] = useState<'idle' | 'listening' | 'none'>('idle');
  const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
  const listen = () => {
    if (!SR) return setState('none');
    const r = new SR();
    r.lang = 'vi-VN';
    r.interimResults = false;
    r.onresult = (e) => onResult(e.results[0][0].transcript);
    r.onerror = () => setState('none');
    r.onend = () => setState((s) => (s === 'listening' ? 'idle' : s));
    setState('listening');
    r.start();
  };
  return (
    <div className="space-y-4 text-center">
      <WordInfo w={w} big />
      <p className="text-sm text-ink-500">Listen, then repeat the word out loud.</p>
      <div className="flex flex-wrap justify-center gap-3">
        {SR && <button className="btn-ghost" onClick={listen}>{state === 'listening' ? '🎙️ Listening…' : '🎤 Check my pronunciation'}</button>}
        <button className="btn-ghost" onClick={() => onResult(null)}>✅ I said it</button>
      </div>
      {state === 'none' && <p className="text-xs text-ink-400">Speech recognition is not available. Say it out loud and tap “I said it”.</p>}
    </div>
  );
}
/** Audio prompt for listening tasks; labels never reveal the answer, and muted/voiceless learners get the pronunciation guide instead. */
function ListenPrompt({ w }: { w: Word }) {
  const { settings } = useStore();
  return (
    <div className="mb-6 space-y-2 text-center">
      <div className="flex justify-center gap-3">
        <SpeakButton text={w.vi} size="lg" label="Play the audio" />
        <SpeakButton text={w.vi} slow size="lg" label="Play the audio slowly" />
      </div>
      {(!settings.sound || !speechSupported() || !hasVietnameseVoice()) && (
        <p className="text-sm font-bold text-ink-500" data-testid="muted-fallback">{settings.sound ? 'No Vietnamese voice on this device' : '🔇 Sound is off'} — read the pronunciation: <span className="text-sky-700">/{w.pron}/</span></p>
      )}
    </div>
  );
}
interface SpeechRec { lang: string; interimResults: boolean; start(): void; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onerror: () => void; onend: () => void }

export function Player({ exercises, mode, hearts, onAnswer, onFinish, onQuit, timeLeft }: Props) {
  const { settings } = useStore();
  const [i, setI] = useState(0);
  const [value, setValue] = useState<string>('');
  const [tiles, setTiles] = useState<number[]>([]);
  const [result, setResult] = useState<null | { ok: boolean; msg?: string }>(null);
  const [stats, setStats] = useState({ correct: 0, wrong: 0, combo: 0, bestCombo: 0 });
  const [retry, setRetry] = useState(false);
  const ex = exercises[i];

  useEffect(() => {
    setValue('');
    setTiles([]);
    setResult(null);
    setRetry(false);
    if (ex && settings.sound && ['intro', 'listen', 'type'].includes(ex.kind) && 'word' in ex) speak(ex.word.vi, settings.rate);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ex) return null;

  const record = (ok: boolean, words: Word[], msg?: string) => {
    setResult({ ok, msg });
    if (!retry) {
      onAnswer(words, ok);
      setStats((s) => {
        const combo = ok ? s.combo + 1 : 0;
        return { correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1), combo, bestCombo: Math.max(s.bestCombo, combo) };
      });
    }
    if (mode !== 'test' && 'word' in ex && settings.sound && ex.kind !== 'listen') speak(ex.kind === 'arrange' || ex.kind === 'fill' ? ex.word.ex.vi : ex.word.vi, settings.rate);
  };

  const check = () => {
    if (ex.kind === 'intro' || ex.kind === 'match' || ex.kind === 'speak') return;
    const w = ex.word;
    if (ex.kind === 'meaning') return record(value === w.en, [w]);
    if (ex.kind === 'reverse' || ex.kind === 'listen' || ex.kind === 'fill') return record(value === w.id, [w]);
    if (ex.kind === 'arrange') return record(tiles.map((t) => ex.tiles[t]).join(' ') === ex.answer.join(' '), [w]);
    if (ex.kind === 'type') {
      const ok = sameVietnamese(value, w.vi);
      const close = !ok && stripTones(value) === stripTones(w.vi);
      return record(ok, [w], close ? 'Almost! Check the tone marks and accents.' : undefined);
    }
  };

  const next = () => {
    if (i + 1 >= exercises.length || (mode === 'lesson' && hearts !== undefined && hearts <= 0)) {
      onFinish({ correct: stats.correct, wrong: stats.wrong, bestCombo: stats.bestCombo });
    } else setI(i + 1);
  };

  const canCheck = ex.kind === 'arrange' ? tiles.length === ex.tiles.length : !!value.trim();
  const selected = (v: string) => (result ? (v === ('word' in ex && ex.kind === 'meaning' ? ex.word.en : 'word' in ex ? ex.word.id : '') ? 'option-correct' : v === value ? 'option-wrong' : '') : v === value ? 'option-selected' : '');

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-2xl flex-col px-4 pb-6 pt-3">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onQuit} aria-label="Quit" className="text-2xl text-ink-400 hover:text-ink-700">✕</button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-ink-200">
          <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${(i / exercises.length) * 100}%` }} />
        </div>
        {mode === 'lesson' && <span className="font-extrabold text-brand-500" data-testid="player-hearts">❤️ {hearts}</span>}
        {mode === 'test' && timeLeft !== undefined && <span className="font-extrabold text-ink-700">⏱ {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>}
        {stats.combo >= 3 && <span className="chip bg-gold-100 text-gold-500">⚡{stats.combo}</span>}
      </div>

      <h2 className="mb-4 text-xl font-extrabold" data-testid="prompt">{PROMPT[ex.kind]}</h2>

      <div className="flex-1 animate-pop" key={ex.id}>
        {ex.kind === 'intro' && (
          <div className="card space-y-4 py-6">
            <WordInfo w={ex.word} big />
            <div className="rounded-2xl bg-ink-50 p-3 text-center">
              <div className="flex items-center justify-center gap-2">
                <SpeakButton text={ex.word.ex.vi} size="sm" />
                <p className="font-bold" lang="vi">{ex.word.ex.vi}</p>
              </div>
              <p className="text-sm text-ink-500">{ex.word.ex.en}</p>
            </div>
          </div>
        )}

        {ex.kind === 'meaning' && (
          <>
            <div className="mb-6 flex items-center justify-center gap-3">
              <SpeakButton text={ex.word.vi} />
              <span className="text-3xl font-extrabold" lang="vi">{ex.word.vi}</span>
            </div>
            {settings.showPron && mode !== 'test' && <p className="-mt-4 mb-4 text-center text-ink-500">/{ex.word.pron}/</p>}
            <div className="grid gap-3">
              {ex.options.map((o) => <button key={o} disabled={!!result} className={`option ${selected(o)}`} onClick={() => setValue(o)}>{o}</button>)}
            </div>
          </>
        )}

        {(ex.kind === 'reverse' || ex.kind === 'listen') && (
          <>
            {ex.kind === 'reverse' ? <p className="mb-6 text-center text-2xl font-extrabold">“{ex.word.en}”</p> : (
              <ListenPrompt w={ex.word} />
            )}
            <div className="grid grid-cols-2 gap-3">
              {ex.options.map((o) => (
                <button key={o.id} disabled={!!result} lang="vi" className={`option text-center text-lg ${selected(o.id)}`} onClick={() => { setValue(o.id); if (settings.sound && ex.kind === 'reverse') speak(o.vi, settings.rate); }}>
                  {o.vi}
                </button>
              ))}
            </div>
          </>
        )}

        {ex.kind === 'fill' && (
          <>
            <div className="card mb-6 text-center">
              <p className="text-xl font-bold leading-relaxed" lang="vi">
                {ex.before}<span className="mx-1 inline-block min-w-[4rem] border-b-4 border-sky-400 text-sky-700">{ex.options.find((o) => o.id === value)?.vi ?? ' '}</span>{ex.after}
              </p>
              <p className="mt-2 text-sm text-ink-500">{ex.word.ex.en}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {ex.options.map((o) => <button key={o.id} disabled={!!result} lang="vi" className={`option text-center ${selected(o.id)}`} onClick={() => setValue(o.id)}>{o.vi}</button>)}
            </div>
          </>
        )}

        {ex.kind === 'arrange' && (
          <>
            <div className="card mb-4 text-center"><p className="font-bold">{ex.word.ex.en}</p></div>
            <div className="mb-4 flex min-h-[3.5rem] flex-wrap gap-2 rounded-2xl border-2 border-dashed border-ink-300 p-2" data-testid="arrange-answer">
              {tiles.map((t, k) => <button key={k} disabled={!!result} lang="vi" className="rounded-xl border-2 border-ink-200 bg-white px-3 py-2 font-bold shadow-btn" onClick={() => setTiles(tiles.filter((_, j) => j !== k))}>{ex.tiles[t]}</button>)}
            </div>
            <div className="flex flex-wrap justify-center gap-2" data-testid="arrange-tiles">
              {ex.tiles.map((t, k) => (
                <button key={k} disabled={!!result || tiles.includes(k)} lang="vi" className="rounded-xl border-2 border-ink-200 bg-white px-3 py-2 font-bold shadow-btn disabled:opacity-30" onClick={() => setTiles([...tiles, k])}>{t}</button>
              ))}
            </div>
          </>
        )}

        {ex.kind === 'type' && (
          <>
            <ListenPrompt w={ex.word} />
            <p className="mb-3 text-center text-ink-500">Meaning: <b>{ex.word.en}</b></p>
            <input
              autoFocus disabled={!!result} lang="vi" value={value} onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && canCheck && !result && check()}
              placeholder="Type in Vietnamese (with tone marks)"
              className="w-full rounded-2xl border-2 border-ink-200 px-4 py-3 text-lg font-bold outline-none focus:border-sky-400"
            />
            <p className="mt-2 text-xs text-ink-400">Tip: use a Vietnamese keyboard (Telex: s = sắc, f = huyền, r = hỏi, x = ngã, j = nặng).</p>
          </>
        )}

        {ex.kind === 'match' && <Match words={ex.words} onDone={(m, wrongWords) => { if (wrongWords.length) onAnswer(wrongWords, false); onAnswer(ex.words.filter((w) => !wrongWords.includes(w)), true); setResult({ ok: m === 0, msg: m ? `${m} mismatch${m > 1 ? 'es' : ''}` : undefined }); setStats((s) => (m ? { ...s, wrong: s.wrong + 1, combo: 0 } : { ...s, correct: s.correct + 1, combo: s.combo + 1, bestCombo: Math.max(s.bestCombo, s.combo + 1) })); }} />}

        {ex.kind === 'speak' && !result && (
          <SpeakTask w={ex.word} onResult={(heard) => {
            const ok = heard === null || canonical(heard).includes(canonical(ex.word.vi));
            setResult({ ok, msg: heard === null ? undefined : ok ? `We heard “${heard}”. Great!` : `We heard “${heard}”. Listen again and keep practising the tones.` });
            if (ok) onAnswer([ex.word], true);
            else setStats((s) => ({ ...s, wrong: s.wrong + 1, combo: 0 }));
          }} />
        )}
      </div>

      <div className={`-mx-4 mt-6 border-t-2 px-4 pt-4 ${result ? (result.ok ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50') : 'border-transparent'}`} data-testid="feedback">
        {result && mode !== 'test' && 'word' in ex && ex.kind !== 'intro' && (
          <div className="mb-3">
            <p className={`text-lg font-extrabold ${result.ok ? 'text-green-700' : 'text-red-600'}`}>{result.ok ? '✅ Correct!' : '❌ Correct answer:'}</p>
            {result.msg && <p className="text-sm font-bold text-amber-700">{result.msg}</p>}
            <div className="mt-1 flex items-center gap-2">
              <SpeakButton text={ex.kind === 'arrange' || ex.kind === 'fill' ? ex.word.ex.vi : ex.word.vi} size="sm" />
              <p className="font-bold" lang="vi">{ex.kind === 'arrange' || ex.kind === 'fill' ? ex.word.ex.vi : ex.word.vi}</p>
              <span className="text-sm text-ink-500">— {ex.kind === 'arrange' || ex.kind === 'fill' ? ex.word.ex.en : `${ex.word.en} · /${ex.word.pron}/`}</span>
            </div>
          </div>
        )}
        {result && ex.kind === 'match' && <p className="mb-3 text-lg font-extrabold text-green-700">✅ All matched!{result.msg ? ` (${result.msg})` : ''}</p>}
        {result && mode === 'test' && <p className={`mb-3 font-extrabold ${result.ok ? 'text-green-700' : 'text-red-600'}`}>{result.ok ? '✅ Correct' : '❌ Wrong'}</p>}
        <div className="flex gap-3">
          {result && !result.ok && mode === 'review' && settings.editAnswers && ex.kind !== 'match' && (
            <button className="btn-ghost" data-testid="edit-answer" onClick={() => { setResult(null); setRetry(true); }}>✏️ Edit answer</button>
          )}
          {ex.kind === 'intro' ? (
            <button className="btn-primary flex-1" onClick={next} data-testid="continue">Continue</button>
          ) : result ? (
            <button className={`flex-1 ${result.ok ? 'btn-primary' : 'btn bg-red-500 text-white shadow-btn'}`} onClick={next} data-testid="continue">Continue</button>
          ) : ex.kind === 'match' || ex.kind === 'speak' ? (
            <button className="btn-ghost flex-1" onClick={next}>Skip</button>
          ) : (
            <button className="btn-primary flex-1" disabled={!canCheck} onClick={check} data-testid="check">Check</button>
          )}
        </div>
      </div>
    </div>
  );
}
