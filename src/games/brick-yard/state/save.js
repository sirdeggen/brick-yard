import { PUZZLES, byId } from '../data/puzzles.js';
import { PLACEABLE } from '../engine/drop.js';

export const SAVE_KEY = 'sparkle-brick-yard';
export const VERSION = 2;
const SCREENS = ['street', 'puzzle', 'bench', 'ending'];
const MATS = ['white', 'gold', 'orange'];
const TIPS = ['drag', 'tap', 'scaffold', 'lever', 'plumb', 'nudge'];
const PLAIN = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const quarter = (n) => Math.round(n * 4) / 4;
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? quarter(v) : null);
export const BENCHES = ['elev', 'cubes', 'rivet'];

export function freshSession() {
  return {
    v: VERSION,
    scene: { screen: 'street', sheet: 1, puzzle: null, bench: null },
    built: {}, draft: {}, choices: { ch2: null, ch5: [] },
    seen: { opening: false, ending: false, tips: [] },
    plans: [], rivet: null, settings: { sound: true, voice: true },
  };
}

export function cleanPieces(raw, limit = 40) {
  const out = []; const used = new Set();
  if (!Array.isArray(raw)) return out;
  for (const it of raw) {
    if (out.length >= limit) break;
    const d = PLAIN(it); if (!d || !PLACEABLE.includes(d.kind)) continue;
    const x = num(d.x, 0, 10); const y = num(d.y, -4, 7); if (x == null || y == null) continue;
    let id = typeof d.id === 'string' && d.id.length > 0 && d.id.length < 24 ? d.id : `b${out.length}`;
    if (used.has(id)) id = `b${out.length}x${used.size}`;
    used.add(id);
    const piece = { id, kind: d.kind, x, y };
    if (MATS.includes(d.mat) && d.mat !== 'white') piece.mat = d.mat;
    out.push(piece);
  }
  return out;
}

export function cleanHeights(raw) {
  if (!Array.isArray(raw)) return null;
  const n = raw.length; if (n !== 3 && n !== 4) return null;
  const h = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length !== n) return null;
    const r = row.map((v) => (Number.isInteger(v) && v >= 0 && v <= 4 ? v : NaN));
    if (r.some(Number.isNaN)) return null;
    h.push(r);
  }
  return h;
}

function cleanLayout(raw) {
  const d = PLAIN(raw);
  if (d && has(d, 'h')) { const h = cleanHeights(d.h); return h ? { h } : null; }
  const l = cleanPieces(raw).map(({ id, ...rest }) => rest); return l.length ? l : null;
}

function cleanPlan(raw, used) {
  const d = PLAIN(raw); if (!d) return null;
  const id = typeof d.id === 'string' && d.id.length < 24 && !used.has(d.id) ? d.id : `q${used.size + 1}`;
  if (d.kind === 'cubes') { const h = cleanHeights(d.h); return h ? { id, kind: 'cubes', h } : null; }
  if (d.kind !== 'elev') return null;
  const pieces = cleanPieces(d.pieces); if (!pieces.length) return null;
  const snap = [1, 0.5, 0.25].includes(d.snap) ? d.snap : 1;
  const gust = [0, 0.15, 0.3].includes(d.gust) ? d.gust : 0;
  return { id, kind: 'elev', pieces, snap, gust };
}

/** One saved draft: an elevation puzzle, a bench or a cube sheet. */
function cleanDraft(key, raw) {
  const d = PLAIN(raw); if (!d) return null;
  const rung = Number.isInteger(d.rung) && d.rung >= 0 && d.rung <= 3 ? d.rung : 0;
  const plumb = d.plumb === true;
  const out = { rung, plumb };
  const p = byId(key);
  if (key === 'bench:cubes' || p?.family === 'cubes') { const h = cleanHeights(d.h); if (!h) return null; out.h = h; }
  else {
    out.pieces = cleanPieces(d.pieces);
    if (key === 'bench:elev' || key === 'rivet') {
      out.snap = [1, 0.5, 0.25].includes(d.snap) ? d.snap : 1;
      out.gust = [0, 0.15, 0.3].includes(d.gust) ? d.gust : 0;
    }
  }
  return out;
}

/** v1 payloads: done[], pins, free pieces on an 8x5 grid, drafts. */
function migrate(data) {
  const body = PLAIN(data.progress) || data; const s = freshSession();
  const done = Array.isArray(body.done) ? body.done : [];
  const map = { perch: 'perch', lookout: 'lookout', house: 'house', crane: 'crane', bridge: 'footbridge', 'long-bridge': 'footbridge' };
  let top = 1;
  for (const id of done) {
    const to = typeof id === 'string' && has(map, id) ? map[id] : null; if (!to || has(s.built, to)) continue;
    const p = byId(to); s.built[to] = { layout: p.solutions[0].map((q) => ({ ...q })), helped: false, migrated: true };
    top = Math.max(top, p.chapter);
  }
  const free = []; const kinds = { block: 'block', beam: 'beam', long: 'long', plank: 'plank', post: 'post' };
  if (Array.isArray(body.free)) for (const it of body.free) {
    const d = PLAIN(it); if (!d) continue;
    let kind = typeof d.kind === 'string' && has(kinds, d.kind) ? kinds[d.kind] : null;
    if (d.kind === 'ramp') kind = d.turn === 1 ? 'wedgeL' : 'wedge';
    if (!kind) continue;
    const x = Number.isInteger(d.x) && d.x >= 0 && d.x <= 7 ? d.x : null; const y = Number.isInteger(d.y) && d.y >= 0 && d.y <= 4 ? d.y : null;
    if (x == null || y == null || free.length >= 24) continue;
    free.push({ id: `b${free.length}`, kind, x, y });
  }
  if (free.length) s.plans.push({ id: 'q1', kind: 'elev', pieces: free, snap: 1, gust: 0 });
  s.scene = { screen: 'street', sheet: top, puzzle: null, bench: null };
  s.seen.opening = true;
  return s;
}

/** Junk, partial and hostile saves become a fresh session. Never throws. */
export function parseSave(raw) {
  let data = raw;
  if (typeof raw === 'string') { if (raw.length > 2_000_000) return freshSession(); try { data = JSON.parse(raw); } catch { return freshSession(); } }
  const d = PLAIN(data); if (!d) return freshSession();
  try {
    if (d.v === 1 || (Array.isArray(d.done) && !d.scene) || (PLAIN(d.progress) && Array.isArray(d.progress.done))) return migrate(d);
    if (d.v !== VERSION) return freshSession();
    const s = freshSession();
    const sc = PLAIN(d.scene) || {};
    s.scene.screen = SCREENS.includes(sc.screen) ? sc.screen : 'street';
    s.scene.sheet = Number.isInteger(sc.sheet) && sc.sheet >= 1 && sc.sheet <= 5 ? sc.sheet : 1;
    s.scene.puzzle = typeof sc.puzzle === 'string' && byId(sc.puzzle) ? sc.puzzle : null;
    s.scene.bench = BENCHES.includes(sc.bench) ? sc.bench : null;
    if (s.scene.screen === 'puzzle' && !s.scene.puzzle) s.scene.screen = 'street';
    if (s.scene.screen === 'bench' && !s.scene.bench) s.scene.screen = 'street';
    for (const p of PUZZLES) {
      const b = PLAIN(PLAIN(d.built)?.[p.id]); if (!b) continue;
      const layout = cleanLayout(b.layout); if (!layout) continue;
      if ((p.family === 'cubes') !== !!(layout && has(layout, 'h'))) continue;
      s.built[p.id] = { layout, helped: b.helped === true, migrated: b.migrated === true };
    }
    const dr = PLAIN(d.draft) || {}; let n = 0;
    for (const key of [...PUZZLES.map((p) => p.id), 'bench:elev', 'bench:cubes', 'rivet']) {
      if (n >= 24 || !has(dr, key)) continue; const c = cleanDraft(key, dr[key]); if (c) { s.draft[key] = c; n += 1; }
    }
    const ch = PLAIN(d.choices) || {};
    s.choices.ch2 = ch.ch2 === 'mommy' || ch.ch2 === 'luke' ? ch.ch2 : null;
    s.choices.ch5 = Array.isArray(ch.ch5) ? ch.ch5.filter((x, i, a) => ['mend-perch', 'mend-shelter', 'mend-bridge'].includes(x) && a.indexOf(x) === i) : [];
    const se = PLAIN(d.seen) || {};
    s.seen.opening = se.opening === true; s.seen.ending = se.ending === true;
    s.seen.tips = Array.isArray(se.tips) ? se.tips.filter((t, i, a) => TIPS.includes(t) && a.indexOf(t) === i) : [];
    const used = new Set();
    if (Array.isArray(d.plans)) for (const it of d.plans) { if (s.plans.length >= 6) break; const q = cleanPlan(it, used); if (q) { used.add(q.id); s.plans.push(q); } }
    const rv = cleanPieces(d.rivet); s.rivet = rv.length ? rv : null;
    const st = PLAIN(d.settings) || {};
    s.settings.sound = st.sound !== false; s.settings.voice = st.voice !== false;
    return s;
  } catch { return freshSession(); }
}

export function loadSession(store = globalThis.localStorage) {
  try { if (!store) return freshSession(); return parseSave(store.getItem(SAVE_KEY)); } catch { return freshSession(); }
}

export function saveSession(session, store = globalThis.localStorage) {
  try { if (!store) return false; store.setItem(SAVE_KEY, JSON.stringify(parseSave(session))); return true; } catch { return false; }
}
