import { createVoice } from '../../sound.js';
import { RESPELL } from './data/story.js';

/**
 * Brick Yard's voice: the shared computer voice, with the workshop host as narrator and the neighbours by name.
 * Call speak() inside the tap that asked for the line. A newer line or cancel() stops the one before.
 * speak() never rejects.
 */
export function createSpeech(audio = null) {
  const voice = createVoice({ audio, game: 'brick-yard' });
  return {
    speak: (text, who = 'narrator') => voice.speak(text, { who, respell: RESPELL }),
    prepare: (texts) => { try { voice.prepare((texts || []).map((t) => (typeof t === 'string' ? { text: t, who: 'narrator', respell: RESPELL } : { ...t, respell: RESPELL }))); } catch { /* the voice is optional */ } },
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
  };
}
