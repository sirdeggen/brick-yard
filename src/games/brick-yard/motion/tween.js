// Small motion helpers. Everything respects prefers-reduced-motion (durations x 0.4) and stops when the page is hidden.
export const ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  smooth: (t) => t * t * (3 - 2 * t),
};
export const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const dur = (ms) => (reduced() ? ms * 0.4 : ms);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Run fn(t 0..1) over ms. Returns { cancel }. onDone runs once at the end (not when cancelled). */
export function tween(ms, fn, { ease: e = ease.outCubic, onDone, scaled = true } = {}) {
  const total = scaled ? dur(ms) : ms; let raf = 0; let dead = false; let t0 = 0;
  const step = (now) => {
    if (dead) return; if (!t0) t0 = now;
    const t = total <= 0 ? 1 : Math.min(1, (now - t0) / total);
    fn(e(t));
    if (t < 1) raf = requestAnimationFrame(step); else { dead = true; onDone?.(); }
  };
  raf = requestAnimationFrame(step);
  return { cancel() { dead = true; cancelAnimationFrame(raf); } };
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** One frame loop that stops while the page is hidden. */
export function loop(fn) {
  let raf = 0; let on = true; let last = 0;
  const step = (now) => { if (!on) return; if (!document.hidden) { fn(now, last ? now - last : 16); } last = now; raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
  return { stop() { on = false; cancelAnimationFrame(raf); } };
}
