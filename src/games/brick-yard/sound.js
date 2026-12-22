import { withMix } from '../../sound.js';

/**
 * Wooden knocks for the yard. A short body, a softer partial, and a tiny
 * band-passed click. Notes walk a calm scale so a tumble sounds like blocks,
 * and a second knock inside a few dozen milliseconds is skipped.
 */

const SCALE = [196, 220, 246.94, 261.63, 293.66, 329.63];
let step = 0;
let lastKnock = 0;
let noise = null;
let noiseCtx = null;

function clickBuffer(ctx) {
  if (noise && noiseCtx === ctx) return noise;
  const rate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(rate * 0.04));
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const env = (1 - i / length) ** 2;
    data[i] = (Math.random() * 2 - 1) * env;
  }
  noise = buffer;
  noiseCtx = ctx;
  return buffer;
}

/** One wood-on-wood knock. `strength` is about 0 to 1. */
export function playKnock(audio, strength = 0.4) {
  if (!audio) return;
  const now = Date.now();
  if (now - lastKnock < 55) return;
  lastKnock = now;
  const amount = Math.max(0.12, Math.min(1, Number(strength) || 0.4));
  const freq = SCALE[step % SCALE.length];
  step = (step + 1) % SCALE.length;
  const body = 0.016 + amount * 0.028;
  audio.tone?.({ freq, dur: 0.09, type: 'triangle', gain: body, slideTo: freq * 0.62 });
  audio.tone?.({ freq: freq * 2.01, dur: 0.04, type: 'sine', gain: body * 0.26, delay: 0.004 });
  withMix(audio, (ctx, dest, time) => {
    const src = ctx.createBufferSource();
    src.buffer = clickBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720 + amount * 380, time);
    filter.Q.setValueAtTime(0.7, time);
    const amp = ctx.createGain();
    const peak = 0.01 + amount * 0.018;
    amp.gain.setValueAtTime(peak, time);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(dest);
    src.start(time);
    src.stop(time + 0.05);
  });
}

export function playPlace(audio) {
  playKnock(audio, 0.42);
}

export function playLift(audio) {
  audio?.tone?.({ freq: 330, dur: 0.07, type: 'sine', gain: 0.018, slideTo: 420 });
}

/** The build stayed up. Two quiet notes, not a fanfare. */
export function playHolds(audio) {
  audio?.tone?.({ freq: 392, dur: 0.18, type: 'sine', gain: 0.028 });
  audio?.tone?.({ freq: 493.88, dur: 0.22, type: 'triangle', gain: 0.018, delay: 0.08 });
}

export function playWobble(audio) {
  audio?.tone?.({ freq: 220, dur: 0.2, type: 'triangle', gain: 0.026, slideTo: 146 });
}

export function playClear(audio) {
  audio?.tone?.({ freq: 174, dur: 0.12, type: 'sine', gain: 0.02, slideTo: 130 });
}
