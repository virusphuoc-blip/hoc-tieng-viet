import { useCallback } from 'react';
import { speak } from './speech';
import { useStore } from '../store';

/** speak() that respects the Sound and speech-speed settings. */
export function useSpeak() {
  const { settings } = useStore();
  return useCallback((text: string, slow = false) => {
    if (settings.sound) speak(text, slow ? 0.55 : settings.rate);
  }, [settings.sound, settings.rate]);
}
