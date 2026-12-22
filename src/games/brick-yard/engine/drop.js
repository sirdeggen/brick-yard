// The drop rule (docs/DESIGN.md 3.3) and helpers shared by the drag code, the hints and the tests. Pure, no DOM.
import { KINDS, body, contacts, plumb as plumbOf } from './statics.js';
import { dropY, check, collides } from './rules.js';

export const MAX_PIECES = 40;
export const PLACEABLE = ['block', 'beam', 'long', 'plank', 'board', 'post', 'wedge', 'wedgeL', 'sign', 'bucket', 'lamp'];
export const keyOf = (p) => `${p.kind}/${p.mat || 'white'}`;
export const sizeOf = (kind) => KINDS[kind];

/** Bodies of a puzzle with the given pieces and her pieces (ids kept). */
export function bodiesFor(puzzle, pieces) {
  const given = (puzzle.given || []).map((g, i) => ({ ...body(g, i), given: true, id: g.id || `g${i}` }));
  const mine = pieces.map((it, i) => ({ ...body(it, i), id: it.id ?? `p${i}` }));
  return { given, mine, all: [...given, ...mine] };
}

/**
 * Where does a brick come to rest? `cx` is the x of the ghost centre in cells, `yb` the height of the ghost bottom in
 * cells. Returns { x, y } or null when there is no place within 1.5 cells.
 */
export function resolveDrop(puzzle, pieces, kind, cx, yb, { exclude = null } = {}) {
  const k = KINDS[kind]; const snap = puzzle.snap || 1;
  const rest = exclude == null ? pieces : pieces.filter((p) => p.id !== exclude);
  const { all } = bodiesFor(puzzle, rest);
  const hi = puzzle.grid.w - k.w;
  const base = Math.min(hi, Math.max(0, Math.round((cx - k.w / 2) / snap) * snap));
  const tryX = (x) => { if (x < -1e-9 || x > hi + 1e-9) return null; const y = dropY(puzzle, all, kind, x, yb); return y == null ? null : { x, y }; };
  let r = tryX(base); if (r) return r;
  for (let d = snap; d <= 1.5 + 1e-9; d += snap) { r = tryX(base - d) || tryX(base + d); if (r) return r; }
  return null;
}

/** Pieces that rest on piece `id` (transitively), and whether anything rests directly on it. */
export function above(puzzle, pieces, id) {
  const { all } = bodiesFor(puzzle, pieces);
  const cs = contacts(all, puzzle.solids);
  const up = new Map(all.map((b) => [b.id, []]));
  for (const c of cs) if (c.lower != null) up.get(c.lower)?.push(c.upper);
  const seen = new Set(); const st = [id];
  while (st.length) { const q = st.pop(); for (const u of up.get(q) || []) if (!seen.has(u)) { seen.add(u); st.push(u); } }
  return { direct: (up.get(id) || []).length, all: [...seen] };
}
export const canLift = (puzzle, pieces, id) => above(puzzle, pieces, id).direct === 0;

/** What is left in the rack: rack entries minus placed pieces, keyed kind/mat. */
export function rackLeft(puzzle, pieces) {
  const out = {};
  for (const r of puzzle.rack) out[`${r.kind}/${r.mat || 'white'}`] = r.n;
  for (const p of pieces) { const k = keyOf(p); if (k in out) out[k] -= 1; }
  return out;
}

export function livePlumb(puzzle, pieces, id) {
  const { all } = bodiesFor(puzzle, pieces);
  if (!all.some((b) => b.id === id)) return null;
  return plumbOf(all, puzzle.solids, id, { gust: puzzle.gust || 0 });
}

export { check, collides };
