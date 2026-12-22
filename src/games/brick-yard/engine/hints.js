// Hint rung 3 and the test hook's nextStep: the stored solution closest to what she has, placed bottom-up (docs 3.9).
import { KINDS } from './statics.js';
import { collides } from './rules.js';
import { keyOf, resolveDrop, above, rackLeft } from './drop.js';

const spot = (p) => `${keyOf(p)}@${p.x},${p.y}`;

/** The stored solution that shares the most pieces with the layout (ties: the one with fewer pieces to place). */
export function closestSolution(puzzle, pieces) {
  const have = new Map(); for (const p of pieces) have.set(spot(p), (have.get(spot(p)) || 0) + 1);
  let best = null; let bestScore = -Infinity;
  for (const sol of puzzle.solutions) {
    const left = new Map(have); let hit = 0;
    for (const s of sol) { const n = left.get(spot(s)) || 0; if (n > 0) { hit += 1; left.set(spot(s), n - 1); } }
    const extras = pieces.length - hit;
    const score = hit * 4 - extras * 2 - (sol.length - hit);
    if (score > bestScore) { best = sol; bestScore = score; }
  }
  return best ? best.map((s) => ({ ...s })) : null;
}

/** Split the layout into pieces that belong to the solution and extras. */
function sides(solution, pieces) {
  const want = new Map(); for (const s of solution) want.set(spot(s), (want.get(spot(s)) || 0) + 1);
  const keep = []; const extras = [];
  for (const p of pieces) { const n = want.get(spot(p)) || 0; if (n > 0) { want.set(spot(p), n - 1); keep.push(p); } else extras.push(p); }
  const missing = [];
  for (const s of solution) { const n = want.get(spot(s)) || 0; if (n > 0) { want.set(spot(s), n - 1); missing.push(s); } }
  missing.sort((a, b) => a.y - b.y || a.x - b.x);
  return { keep, extras, missing };
}

/** One step: place the next solution brick, or lift a brick that is in the way. null when the layout is complete. */
export function nextStep(puzzle, pieces) {
  const sol = closestSolution(puzzle, pieces); if (!sol) return null;
  const { extras, missing } = sides(sol, pieces);
  if (!missing.length && !extras.length) return null;
  const left = rackLeft(puzzle, pieces);
  const fits = (m) => {
    if ((left[keyOf(m)] ?? 0) <= 0) return false;
    const k = KINDS[m.kind]; const r = resolveDrop(puzzle, pieces, m.kind, m.x + k.w / 2, m.y + 0.2);
    return !!r && r.x === m.x && r.y === m.y;
  };
  const placeStep = (m) => ({ type: 'place', kind: m.kind, mat: m.mat || 'white', x: m.x, y: m.y });
  if (missing.length && fits(missing[0])) return placeStep(missing[0]);
  if (!extras.length) { const m = missing.find(fits); return m ? placeStep(m) : null; }
  // blocked: lift an extra, topmost first (anything resting on it must come off before it)
  const box = (e) => [{ x: e.x, y: e.y, w: KINDS[e.kind].w, h: KINDS[e.kind].h }];
  const blocker = extras.find((e) => missing.some((m) => collides(puzzle, box(e), { kind: m.kind, x: m.x, y: m.y }))) || extras[0];
  const stack = above(puzzle, pieces, blocker.id).all;
  const target = stack.length ? [...pieces].filter((p) => stack.includes(p.id)).sort((a, b) => b.y - a.y || a.x - b.x).find((p) => above(puzzle, pieces, p.id).direct === 0) || blocker : blocker;
  return { type: 'lift', id: target.id, kind: target.kind, mat: target.mat || 'white', x: target.x, y: target.y };
}

/** Cube sheets: the closest stored height map, and the next cube to add (far columns first). */
export function closestHeights(puzzle, h) {
  let best = null; let bestD = Infinity;
  for (const s of puzzle.solutions) {
    let d = 0; s.forEach((row, z) => row.forEach((v, x) => { d += Math.abs(v - (h[z]?.[x] ?? 0)); }));
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}
export function nextCube(puzzle, h) {
  const sol = closestHeights(puzzle, h); if (!sol) return null;
  const n = sol.length; const cols = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) cols.push({ x, z, key: x - z });
  cols.sort((a, b) => a.key - b.key || a.z - b.z);
  for (const c of cols) if ((h[c.z]?.[c.x] ?? 0) > sol[c.z][c.x]) return { type: 'take', x: c.x, z: c.z };
  for (const c of cols) if ((h[c.z]?.[c.x] ?? 0) < sol[c.z][c.x]) return { type: 'add', x: c.x, z: c.z, to: (h[c.z]?.[c.x] ?? 0) + 1 };
  return null;
}
