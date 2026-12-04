// Free text-to-speech with the browser's Web Speech API (vi-VN voice). No API key, no server.
let viVoice: SpeechSynthesisVoice | null = null;
let voicesLoaded = false;
const listeners = new Set<() => void>();

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

function pickVoice() {
  const s = synth();
  if (!s) return;
  const voices = s.getVoices();
  if (voices.length) voicesLoaded = true;
  viVoice =
    voices.find((v) => v.lang === 'vi-VN' && /google|microsoft/i.test(v.name)) ??
    voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith('vi')) ??
    null;
  listeners.forEach((f) => f());
}

if (synth()) {
  pickVoice();
  synth()!.addEventListener?.('voiceschanged', pickVoice);
}

export const speechSupported = () => !!synth();
export const hasVietnameseVoice = () => !!viVoice;
export const voicesReady = () => voicesLoaded;
export const onVoicesChanged = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export function speak(text: string, rate = 0.85) {
  const s = synth();
  if (!s) return false;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'vi-VN';
  if (viVoice) u.voice = viVoice;
  u.rate = rate;
  s.speak(u);
  return true;
}
