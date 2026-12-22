// Placement, goals and the whole-puzzle check. Reference for src/games/brick-yard/rules.js.
import { KINDS, body, stands, explain } from './statics.mjs';

const E = 1e-9;
export const flat = (b) => !b.tri && !b.noTop;

/** Highest flat surface under the footprint [x, x+w] (the drop rule). Optional ceiling y (finger height). */
export function dropY(puzzle, bodies, kind, x, ceiling = Infinity) {
  const k = KINDS[kind]; let best = -Infinity; const cands = [];
  const surf = [...puzzle.solids.map((s) => ({ x: s.x, w: s.w, top: s.y + s.h })), ...bodies.filter(flat).map((b) => ({ x: b.x, w: b.w, top: b.y + b.h }))];
  for (const s of surf) {
    const lo = Math.max(x, s.x), hi = Math.min(x + k.w, s.x + s.w);
    if ((s.w === 0 ? s.x >= x - E && s.x <= x + k.w + E : hi - lo > E)) cands.push(s.top);
  }
  const ys = [...new Set(cands)].sort((a, b) => b - a).filter((y) => !collides(puzzle, bodies, { kind, x, y }));
  if (!ys.length) return null;
  return ys.find((y) => y <= ceiling + 0.5) ?? ys[ys.length - 1]; // highest resting height at or below the held height, else the lowest
}
export function collides(puzzle, bodies, item) {
  const k = KINDS[item.kind]; const a = { x: item.x, y: item.y, w: k.w, h: k.h };
  const hit = (b) => a.x < b.x + b.w - E && b.x < a.x + a.w - E && a.y < b.y + b.h - E && b.y < a.y + a.h - E;
  return puzzle.solids.some((s) => s.w > 0 && hit(s)) || (puzzle.keepout || []).some(hit) || bodies.some(hit) || a.x < -E || a.x + a.w > puzzle.grid.w + E || a.y < puzzle.grid.y0 - E || a.y + a.h > puzzle.grid.y0 + puzzle.grid.h + E; // inside the sheet, both ways
}

function bodiesOf(puzzle, layout) {
  const given = (puzzle.given || []).map((g, i) => ({ ...body(g, i), given: true, id: g.id || `g${i}` }));
  const mine = layout.map((it, i) => ({ ...body(it, i), id: it.id || `p${i}` }));
  return { given, mine, all: [...given, ...mine] };
}

function legal(puzzle, layout) {
  const errs = []; const used = {};
  for (const it of layout) { const key = `${it.kind}/${it.mat || 'white'}`; used[key] = (used[key] || 0) + 1; }
  const rack = {}; for (const r of puzzle.rack) rack[`${r.kind}/${r.mat || 'white'}`] = r.n;
  for (const [k, n] of Object.entries(used)) if (n > (rack[k] || 0)) errs.push(`too many ${k}: ${n} > ${rack[k] || 0}`);
  const { given, mine } = bodiesOf(puzzle, layout);
  const placed = [...given];
  for (const m of [...mine].sort((a, b) => a.y - b.y || a.x - b.x)) { // bottom up, so the order of the list never matters
    const q = Math.round(m.x / (puzzle.snap || 1) * 1e6) / 1e6; if (Math.abs(q - Math.round(q)) > 1e-6) errs.push(`${m.id} off snap`);
    if (collides(puzzle, placed, m)) errs.push(`${m.id} overlaps`);
    if (m.tri && false) errs.push('');
    // resting: touches a flat top with positive overlap
    const surf = [...puzzle.solids.map((s) => ({ x: s.x, w: s.w, top: s.y + s.h })), ...placed.filter(flat).map((b) => ({ x: b.x, w: b.w, top: b.y + b.h }))];
    const rests = surf.some((s) => Math.abs(s.top - m.y) < E && (s.w === 0 ? s.x >= m.x - E && s.x <= m.x + m.w + E : Math.min(m.x + m.w, s.x + s.w) - Math.max(m.x, s.x) > E));
    if (!rests) errs.push(`${m.id} floats`);
    placed.push(m);
  }
  return errs;
}

// ---- walking surfaces ----
function segments(puzzle, bodies) {
  const seg = [];
  const flatTops = [...puzzle.solids.filter((s) => s.w > 0).map((s) => ({ x0: s.x, x1: s.x + s.w, y: s.y + s.h })), ...bodies.filter(flat).map((b) => ({ x0: b.x, x1: b.x + b.w, y: b.y + b.h }))];
  // a top is walkable only where nothing at least half a brick high stands on it
  for (const t of flatTops) {
    let free = [[t.x0, t.x1]];
    for (const b of bodies) if (Math.abs(b.y - t.y) < E && b.h >= 0.5 && b.w > 0) free = free.flatMap(([a, c]) => { const lo = Math.max(a, b.x), hi = Math.min(c, b.x + b.w); return hi - lo > E ? [[a, lo], [hi, c]].filter(([p, q]) => q - p > E) : [[a, c]]; });
    for (const [a, c] of free) seg.push({ x0: a, x1: c, y0: t.y, y1: t.y });
  }
  for (const b of bodies) if (b.tri === 'R') seg.push({ x0: b.x, x1: b.x + b.w, y0: b.y, y1: b.y + b.h }); else if (b.tri === 'L') seg.push({ x0: b.x, x1: b.x + b.w, y0: b.y + b.h, y1: b.y });
  return seg;
}
export function walkable(puzzle, bodies, { from, to, maxStep = 0, maxSlope = 0.5, gap = 0, minY = -Infinity }) {
  // minY: the water line. A walker never goes below it, so a plank lying on a creek bed is a ford, not a bridge.
  const seg = segments(puzzle, bodies).filter((s) => Math.abs((s.y1 - s.y0) / (s.x1 - s.x0)) <= maxSlope + E && Math.min(s.y0, s.y1) >= minY - E);
  const yAt = (s, x) => s.y0 + ((s.y1 - s.y0) * (x - s.x0)) / (s.x1 - s.x0);
  const near = (a, b) => { // can walk from a to b: they touch or lie within the gap, and the step is small enough
    const xs = [a.x0, a.x1, b.x0, b.x1].filter((x) => x >= Math.max(a.x0, b.x0) - E && x <= Math.min(a.x1, b.x1) + E);
    if (xs.length && Math.min(...xs.map((x) => Math.abs(yAt(a, x) - yAt(b, x)))) <= maxStep + E) return true; // overlap or touching
    const [l, r] = a.x1 <= b.x0 + E ? [a, b] : [b, a];
    if (l.x1 > r.x0 + E) return false;
    return r.x0 - l.x1 <= gap + E && Math.abs(yAt(l, l.x1) - yAt(r, r.x0)) <= maxStep + E;
  };
  const start = seg.findIndex((s) => from[0] >= s.x0 - E && from[0] <= s.x1 + E && Math.abs(yAt(s, Math.min(s.x1, Math.max(s.x0, from[0]))) - from[1]) <= E);
  const goal = (i) => { const s = seg[i]; return to[0] >= s.x0 - E && to[0] <= s.x1 + E && Math.abs(yAt(s, to[0]) - to[1]) <= E; };
  if (start < 0) return false; const seen = new Set([start]); const q = [start];
  while (q.length) { const i = q.shift(); if (goal(i)) return true; for (let j = 0; j < seg.length; j++) if (!seen.has(j) && near(seg[i], seg[j])) { seen.add(j); q.push(j); } }
  return false;
}

// ---- goals ----
function goalOk(g, puzzle, all, mine) {
  const nonTri = all.filter(flat);
  switch (g.type) {
    case 'reach': return nonTri.some((b) => b.y + b.h >= g.y - E && b.x <= g.x[0] + E && b.x + b.w >= g.x[1] - E);
    case 'room': {
      const [a, c] = g.x, [y0, y1] = g.y;
      const clear = !all.some((b) => b.x < c - E && a < b.x + b.w - E && b.y < y1 - E && y0 < b.y + b.h - E);
      const roof = nonTri.some((b) => b.y >= y1 - E && b.x <= a + E && b.x + b.w >= c - E && (g.roofMax == null || b.y <= g.roofMax + E));
      return clear && roof;
    }
    case 'roof': return nonTri.some((b) => b.y >= g.minY - E && b.x <= g.x[0] + E && b.x + b.w >= g.x[1] - E);
    case 'place': return mine.some((b) => b.kind === g.kind && b.x >= g.x[0] - E && b.x + b.w <= g.x[1] + E && (g.minY == null || b.y >= g.minY - E));
    case 'walk': return walkable(puzzle, all, g);
    case 'overhang': return mine.some((b) => b.x + b.w >= g.x - E && b.y >= (g.minY ?? -Infinity) - E);
    case 'use': return mine.length >= g.min;
    default: throw new Error(`goal ${g.type}`);
  }
}

/** Positions of a rolling load along the walk, tested with the same force rules. */
function carryOk(puzzle, all, c, gust) {
  for (let x = c.from; x <= c.to + E; x += 0.25) {
    const tops = [...puzzle.solids.filter((s) => s.w > 0).map((s) => ({ x: s.x, w: s.w, top: s.y + s.h })), ...all.filter(flat).map((b) => ({ x: b.x, w: b.w, top: b.y + b.h }))].filter((s) => x >= s.x - E && x <= s.x + s.w + E);
    if (!tops.length) return { ok: false, at: x };
    const y = Math.max(...tops.map((s) => s.top));
    const cart = body({ id: 'cart', kind: 'cart', x, y, mass: c.mass });
    if (!stands([...all, cart], puzzle.solids, { gust: 0 })) return { ok: false, at: x };
  }
  return { ok: true };
}

export function check(puzzle, layout, { quiet = false } = {}) {
  const errs = legal(puzzle, layout);
  if (errs.length) return { ok: false, why: 'illegal', errs };
  const { all, mine } = bodiesOf(puzzle, layout);
  const gust = puzzle.gust || 0;
  if (!stands(all, puzzle.solids, { gust })) { const ex = explain(all, puzzle.solids, { gust }); return { ok: false, why: 'falls', first: ex?.first, moving: ex?.moving }; }
  for (const g of puzzle.goals) if (!goalOk(g, puzzle, all, mine)) return { ok: false, why: `goal:${g.type}` };
  if (puzzle.carry) { const r = carryOk(puzzle, all, puzzle.carry, gust); if (!r.ok) return { ok: false, why: 'carry', at: r.at }; }
  return { ok: true };
}
