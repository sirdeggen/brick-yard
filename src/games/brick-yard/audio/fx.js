// The drafting-room sound table (docs section 7). Everything goes through withMix; every event uses at most five voices,
// nothing is louder than 0.035, and nothing throws. The page decides whether effects are on.
import { withMix } from '../../../sound.js';

const LADDER = [262, 294, 330, 392, 440, 523, 587, 659];
export function createFx(audio, { enabled = () => true } = {}) {
  let lastTak = -1e9; let amb = null;
  const run = (fn) => { if (!enabled()) return; try { withMix(audio, fn); } catch { /* sound must not break play */ } };
  const tone = (ctx, dest, t, { f, to, dur, type = 'sine', gain = 0.02, delay = 0 }) => {
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; const s = t + delay;
    o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(gain, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g); g.connect(dest); o.start(s); o.stop(s + dur + 0.05);
  };
  const noise = (ctx, dest, t, { dur, type = 'bandpass', f = 2200, to, q = 1.2, gain = 0.016, delay = 0 }) => {
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur)); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t + delay); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + delay + dur); fl.Q.value = q;
    const g = ctx.createGain(); g.gain.value = gain; src.connect(fl); fl.connect(g); g.connect(dest); src.start(t + delay);
  };
  const T = (o) => (ctx, dest, t) => tone(ctx, dest, t, o);
  const fx = {
    pick: () => run((c, d, t) => { noise(c, d, t, { dur: 0.06, f: 1800, to: 3200, gain: 0.02 }); tone(c, d, t, { f: 660, to: 760, dur: 0.07, gain: 0.012 }); }),
    tak: (top = 0) => { const now = performance.now(); if (now - lastTak < 55) return; lastTak = now; const f = LADDER[Math.max(0, Math.min(7, Math.round(top)))]; run((c, d, t) => { tone(c, d, t, { f, to: f * 0.6, dur: 0.07, type: 'triangle', gain: 0.028 }); noise(c, d, t, { dur: 0.025, type: 'highpass', f: 2500, gain: 0.016 }); }); },
    bwup: () => run(T({ f: 180, to: 140, dur: 0.12, gain: 0.02 })),
    tick: () => run((c, d, t) => noise(c, d, t, { dur: 0.018, f: 2200, gain: 0.014 })),
    plumb: () => run((c, d, t) => { tone(c, d, t, { f: 1200, dur: 0.08, gain: 0.02 }); tone(c, d, t, { f: 1500, dur: 0.06, gain: 0.02, delay: 0.05 }); }),
    lever: () => run((c, d, t) => { for (let i = 0; i < 6; i++) noise(c, d, t, { dur: 0.008, f: 2200, gain: 0.02, delay: i * 0.06 }); noise(c, d, t, { dur: 0.35, type: 'lowpass', f: 900, to: 300, gain: 0.012, delay: 0.36 }); }),
    stands: (slow = 1) => run((c, d, t) => { [262, 330, 392, 494].forEach((f, i) => tone(c, d, t, { f, dur: 0.7, type: 'triangle', gain: 0.03, delay: i * 0.09 * slow })); tone(c, d, t, { f: 1319, dur: 0.9, gain: 0.008, delay: 0.4 }); }),
    thanks: () => run((c, d, t) => { [330, 392, 494, 659].forEach((f, i) => tone(c, d, t, { f, dur: 0.5, type: 'triangle', gain: 0.022, delay: i * 0.08 })); }),
    needs: () => run((c, d, t) => { tone(c, d, t, { f: 392, dur: 0.22, gain: 0.02 }); tone(c, d, t, { f: 330, dur: 0.22, gain: 0.02, delay: 0.24 }); }),
    falls: () => run((c, d, t) => { [0, 0.12, 0.21, 0.34, 0.52].forEach((o, i) => tone(c, d, t, { f: 220 - i * 16, to: 140, dur: 0.06, type: 'triangle', gain: 0.02, delay: o })); tone(c, d, t, { f: 330, to: 220, dur: 0.6, gain: 0.016, delay: 0.7 }); }),
    rewind: () => run((c, d, t) => { const o = c.createOscillator(); const g = c.createGain(); const f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1200; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(800, t + 0.4); g.gain.setValueAtTime(0.012, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + 0.45); for (let i = 0; i < 5; i++) noise(c, d, t, { dur: 0.012, f: 2400, gain: 0.014, delay: i * 0.08 }); }),
    yip: (twice = false) => { run(T({ f: 700, to: 900, dur: 0.09, gain: 0.018 })); if (twice) run((c, d, t) => tone(c, d, t, { f: 700, to: 900, dur: 0.09, gain: 0.018, delay: 0.11 })); },
    cube: (h = 1) => run((c, d, t) => { const f = 262 * 2 ** (h / 12); tone(c, d, t, { f: f * 1.5, to: f, dur: 0.05, type: 'triangle', gain: 0.026 }); }),
    arrive: () => run(T({ f: 392, dur: 0.3, gain: 0.015 })),
    rest: () => fx.stands(1.8),
    ending: () => run((c, d, t) => { [262, 330, 392, 494].forEach((f, i) => tone(c, d, t, { f, dur: 0.7, type: 'triangle', gain: 0.03, delay: i * 0.09 })); [262, 294, 330, 349, 392, 440, 494, 523].forEach((f, i) => tone(c, d, t, { f, dur: 0.3, gain: 0.015, delay: 0.9 + i * 0.3 })); }),
    // ambience: one bed per sheet, started by the first tap on a sheet
    ambience(sheet) {
      fx.stopAmbience(); if (!enabled()) return; let alive = true; const timers = []; amb = { stop() { alive = false; timers.forEach(clearTimeout); } };
      const r = () => Math.random(); const every = (fnc, lo, hi) => { const go = () => { if (!alive) return; if (!document.hidden) fnc(); timers.push(setTimeout(go, (lo + r() * (hi - lo)) * 1000)); }; timers.push(setTimeout(go, 800)); };
      if (sheet === 1) every(() => run((c, d, t) => { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) tone(c, d, t, { f: 2600, to: 3800, dur: 0.07, gain: 0.008, delay: i * 0.12 }); }), 6, 12);
      if (sheet === 2) every(() => run((c, d, t) => { noise(c, d, t, { dur: 0.8, f: 1200, q: 0.5, gain: 0.01 }); }), 0.7, 1.4);
      if (sheet === 3) every(() => run((c, d, t) => { tone(c, d, t, { f: 110, dur: 2.2, type: 'triangle', gain: 0.003 }); noise(c, d, t, { dur: 1.5, type: 'highpass', f: 4500, gain: 0.003 }); }), 2, 2.4);
      if (sheet === 4) every(() => run((c, d, t) => { for (let i = 0; i < 3; i++) tone(c, d, t, { f: 4400, dur: 0.04, gain: 0.005, delay: i * 0.09 }); }), 1.6, 2);
      if (sheet === 5) { every(() => run((c, d, t) => { noise(c, d, t, { dur: 2.4, type: 'lowpass', f: 250, to: 600, gain: 0.01 }); }), 2, 2.4); every(() => run((c, d, t) => noise(c, d, t, { dur: 2.2, type: 'lowpass', f: 120, gain: 0.01 })), 40, 60); }
    },
    stopAmbience() { amb?.stop(); amb = null; },
  };
  return fx;
}
