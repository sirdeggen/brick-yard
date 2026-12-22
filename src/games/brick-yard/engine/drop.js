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

/**
 * The plumb line for the whole structure a brick belongs to: a roof over two walls is one build, so its balance point is
 * judged against the outer edges of both walls. Returns { cx, cy, hit, left, right, inside, base, group } or null.
 */
export function groupPlumb(puzzle, pieces, id) {
  const { all } = bodiesFor(puzzle, pieces); const by = new Map(all.map((b) => [b.id, b])); if (!by.has(id)) return null;
  const cs = contacts(all, puzzle.solids);
  const lowers = new Map(all.map((b) => [b.id, []])); const uppers = new Map(all.map((b) => [b.id, []]));
  for (const c of cs) if (c.lower != null) { lowers.get(c.upper).push(c.lower); uppers.get(c.lower).push(c.upper); }
  const onSolid = new Set(cs.filter((c) => c.lower == null).map((c) => c.upper));
  const rootOf = (b) => { let cur = b; const seen = new Set(); while (cur && !seen.has(cur)) { seen.add(cur); if (onSolid.has(cur)) return cur; const l = lowers.get(cur)[0]; if (l == null) return cur; cur = l; } return cur; };
  const closure = (start) => { const seen = new Set(); const st = [...start]; while (st.length) { const q = st.pop(); if (seen.has(q)) continue; seen.add(q); for (const u of uppers.get(q) || []) st.push(u); } return seen; };
  let roots = new Set([rootOf(id)]); let group = closure(roots);
  for (let guard = 0; guard < 20; guard++) { let grew = false; for (const g of group) for (const l of lowers.get(g)) { const r = rootOf(l); if (!roots.has(r)) { roots.add(r); grew = true; } } if (!grew) break; group = closure(roots); }
  const U = [...group].map((g) => by.get(g)); const M = U.reduce((s, q) => s + q.mass, 0); if (!M) return null;
  const cx = U.reduce((s, q) => s + q.mass * q.cx, 0) / M, cy = U.reduce((s, q) => s + q.mass * q.cy, 0) / M;
  const W = (puzzle.gust || 0) * U.reduce((s, q) => s + q.area, 0);
  const xs = cs.filter((c) => roots.has(c.upper) && c.lower == null).flatMap((c) => c.ends);
  const base = Math.min(...[...roots].map((r) => by.get(r).y));
  const hit = cx + (W / M) * (cy - base);
  const left = xs.length ? Math.min(...xs) : null, right = xs.length ? Math.max(...xs) : null;
  return { cx, cy, hit, left, right, base, inside: xs.length > 0 && hit >= left - 1e-9 && hit <= right + 1e-9, group: [...roots].sort().join('|') };
}

export function livePlumb(puzzle, pieces, id) {
  const { all } = bodiesFor(puzzle, pieces);
  if (!all.some((b) => b.id === id)) return null;
  return plumbOf(all, puzzle.solids, id, { gust: puzzle.gust || 0 });
}

export { check, collides };
