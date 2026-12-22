import { createVoice } from '../../sound.js';

/**
 * Brick Yard's voice: the shared computer voice, with the workshop host as narrator.
 * Call speak() inside the tap that asked for the line. A newer line or cancel()
 * stops the one before. speak() never rejects.
 */
export function createSpeech(audio = null) {
  const voice = createVoice({ audio, game: 'brick-yard' });
  return {
    speak: (text, who = 'narrator') => voice.speak(text, { who }),
    prepare: (texts) => voice.prepare(texts || []),
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
  };
}
