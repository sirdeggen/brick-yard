// Reference rules for Brick Yard (docs/DESIGN.md section 3 and 4). Pure functions, no DOM.
// The shipped game copies this file to src/games/brick-yard/statics.js unchanged except for lint.
// Units: cells. x to the right, y up, ground top is y = 0. Mass: 1 per cell of white brick.

export const GRIP = 1 / 16;      // every contact patch is shrunk by this on each side (bricks have rounded edges)
export const MU = 0.6;           // friction
const EPS = 1e-9;

export const KINDS = {
  block: { w: 1, h: 1 }, beam: { w: 2, h: 1 }, long: { w: 3, h: 1 }, plank: { w: 4, h: 1 }, board: { w: 6, h: 1 },
  post: { w: 1, h: 2 }, wedge: { w: 2, h: 1, tri: 'R' }, wedgeL: { w: 2, h: 1, tri: 'L' },
  bucket: { w: 1, h: 1, mass: 3 }, sign: { w: 1, h: 1, mass: 3 }, lamp: { w: 1, h: 1, mass: 1 },
  rider: { w: 1, h: 1.5, mass: 3, noTop: true },
  cart: { w: 0, h: 0.5, mass: 2, noTop: true },
};
export const DENSITY = { white: 1, gold: 2, orange: 0.5 };

/** A body from a layout item {kind, mat, x, y}. */
export function body(item, i = 0) {
  const k = KINDS[item.kind];
  if (!k) throw new Error(`unknown kind ${item.kind}`);
  const area = k.tri ? (k.w * k.h) / 2 : k.w * k.h;
  const mass = item.mass ?? k.mass ?? area * (DENSITY[item.mat || 'white'] ?? 1);
  let cx = item.x + k.w / 2, cy = item.y + k.h / 2;
  if (k.tri === 'R') { cx = item.x + (2 * k.w) / 3; cy = item.y + k.h / 3; }
  if (k.tri === 'L') { cx = item.x + k.w / 3; cy = item.y + k.h / 3; }
  return { id: item.id ?? `b${i}`, kind: item.kind, mat: item.mat || 'white', x: item.x, y: item.y, w: k.w, h: k.h, tri: k.tri || null, noTop: !!k.noTop, area, mass, cx, cy };
}

// ---------- tiny exact-enough simplex (phase 1 only): is {A x = b, x >= 0} feasible? ----------
export function feasible(A, b) {
  const m = A.length, n = A[0]?.length ?? 0;
  if (!m) return true;
  const T = A.map((row, i) => { const s = b[i] < 0 ? -1 : 1; return [...row.map((v) => v * s), ...Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)), b[i] * s]; });
  const cols = n + m;
  const basis = Array.from({ length: m }, (_, i) => n + i);
  // objective row: minimise sum of artificials => reduced costs
  const z = new Array(cols + 1).fill(0);
  for (let i = 0; i < m; i++) for (let j = 0; j <= cols; j++) if (j < n || j === cols) z[j] -= T[i][j];
  for (let it = 0; it < 20000; it++) {
    let e = -1;
    for (let j = 0; j < cols; j++) if (z[j] < -1e-9) { e = j; break; } // Bland
    if (e < 0) break;
    let r = -1, best = Infinity;
    for (let i = 0; i < m; i++) if (T[i][e] > 1e-9) { const q = T[i][cols] / T[i][e]; if (q < best - 1e-12 || (Math.abs(q - best) <= 1e-12 && basis[i] < basis[r])) { best = q; r = i; } }
    if (r < 0) break;
    const pv = T[r][e]; for (let j = 0; j <= cols; j++) T[r][j] /= pv;
    for (let i = 0; i < m; i++) if (i !== r && Math.abs(T[i][e]) > 0) { const f = T[i][e]; for (let j = 0; j <= cols; j++) T[i][j] -= f * T[r][j]; }
    const f = z[e]; for (let j = 0; j <= cols; j++) z[j] -= f * T[r][j];
    basis[r] = e;
  }
  return -z[cols] < 1e-7; // z[cols] holds minus the objective value
}

// ---------- contacts and the force LP ----------
function flatTops(bodies, solids) {
  const s = solids.map((q, i) => ({ id: `#s${i}`, x: q.x, w: q.w, top: q.y + q.h, solid: true }));
  for (const b of bodies) if (!b.tri && !b.noTop) s.push({ id: b.id, x: b.x, w: b.w, top: b.y + b.h, solid: false });
  return s;
}

export function contacts(bodies, solids) {
  const tops = flatTops(bodies, solids); const out = [];
  for (const b of bodies) for (const s of tops) {
    if (s.id === b.id || Math.abs(s.top - b.y) > EPS) continue;
    let lo, hi;
    if (b.w === 0) { if (s.w === 0 || b.x < s.x - EPS || b.x > s.x + s.w + EPS) continue; lo = hi = b.x; }
    else if (s.w === 0) { if (s.x < b.x - EPS || s.x > b.x + b.w + EPS) continue; lo = hi = s.x; }
    else { lo = Math.max(b.x, s.x); hi = Math.min(b.x + b.w, s.x + s.w); if (hi - lo < EPS) continue; }
    let a = lo, c = hi;
    if (hi - lo >= 2 * GRIP) { a = lo + GRIP; c = hi - GRIP; } else if (hi > lo) { a = c = (lo + hi) / 2; }
    out.push({ upper: b.id, lower: s.solid ? null : s.id, y: b.y, ends: a === c ? [a] : [a, c] });
  }
  return out;
}

/** Wind: horizontal force g * area at the centre of mass of each body. */
export function stands(bodies, solids, { gust = 0 } = {}) {
  if (!bodies.length) return true;
  const cs = contacts(bodies, solids);
  const idx = new Map(bodies.map((b, i) => [b.id, i]));
  // variables per end: n, p, m, s
  const vars = []; for (const c of cs) for (const x of c.ends) vars.push({ c, x });
  const nv = vars.length * 4, rows = bodies.length * 3;
  const A = Array.from({ length: rows }, () => new Array(nv + 0).fill(0)); const b = new Array(rows).fill(0);
  const fr = []; // friction rows: p + m + s - MU n = 0
  vars.forEach((v, k) => {
    const o = k * 4, n = o, p = o + 1, m = o + 2, s = o + 3;
    const fric = new Array(nv).fill(0); fric[p] = 1; fric[m] = 1; fric[s] = 1; fric[n] = -MU; fr.push(fric);
    const apply = (bi, sign) => { // force on body bi: +n up, +(p-m) along x, at (x, y)
      const r = bi * 3; // rows: fx, fy, moment
      A[r][p] += sign; A[r][m] -= sign;
      A[r + 1][n] += sign;
      A[r + 2][n] += sign * v.x; A[r + 2][p] -= sign * v.c.y; A[r + 2][m] += sign * v.c.y;
    };
    apply(idx.get(v.c.upper), 1);
    if (v.c.lower != null) apply(idx.get(v.c.lower), -1);
  });
  bodies.forEach((bd, i) => {
    const w = gust * bd.area, r = i * 3;
    b[r] = -w;                 // sum of x forces + wind = 0
    b[r + 1] = bd.mass;        // sum of n up = weight
    b[r + 2] = bd.mass * bd.cx + w * bd.cy; // moments: sum(x n - y t) - m cx - w cy = 0
  });
  return feasible([...A, ...fr], [...b, ...fr.map(() => 0)]);
}

/** Lowest failing body and everything it carries. Used for the collapse picture. */
export function explain(bodies, solids, opts = {}) {
  if (stands(bodies, solids, opts)) return null;
  const cs = contacts(bodies, solids);
  const above = new Map(bodies.map((b) => [b.id, []]));
  for (const c of cs) if (c.lower != null) above.get(c.lower).push(c.upper);
  const closure = (id) => { const seen = new Set([id]); const st = [id]; while (st.length) { const q = st.pop(); for (const u of above.get(q)) if (!seen.has(u)) { seen.add(u); st.push(u); } } return seen; };
  const order = [...bodies].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const b of order) {
    const U = closure(b.id);
    const sub = bodies.filter((q) => U.has(q.id));
    const ex = [...solids, ...bodies.filter((q) => !U.has(q.id)).map((q) => ({ x: q.x, y: q.y, w: q.w, h: q.h }))];
    if (!stands(sub, ex, opts)) return { first: b.id, moving: [...U] };
  }
  return { first: order[0].id, moving: order.map((q) => q.id) };
}

/** The live plumb line for the selected body: its carried assembly's centre of mass, and the grip bracket below it. */
export function plumb(bodies, solids, id, { gust = 0 } = {}) {
  const cs = contacts(bodies, solids);
  const above = new Map(bodies.map((b) => [b.id, []]));
  for (const c of cs) if (c.lower != null) above.get(c.lower).push(c.upper);
  const seen = new Set([id]); const st = [id]; while (st.length) { const q = st.pop(); for (const u of above.get(q)) if (!seen.has(u)) { seen.add(u); st.push(u); } }
  const U = bodies.filter((q) => seen.has(q.id));
  const M = U.reduce((s, q) => s + q.mass, 0);
  const cx = U.reduce((s, q) => s + q.mass * q.cx, 0) / M, cy = U.reduce((s, q) => s + q.mass * q.cy, 0) / M;
  const W = gust * U.reduce((s, q) => s + q.area, 0);
  const own = cs.filter((c) => c.upper === id);
  const xs = own.flatMap((c) => c.ends);
  const base = body_y(bodies, id);
  const hit = cx + (W / M) * (cy - base); // where the leaning line meets the base level
  return { cx, cy, hit, left: xs.length ? Math.min(...xs) : null, right: xs.length ? Math.max(...xs) : null, inside: xs.length > 0 && hit >= Math.min(...xs) - EPS && hit <= Math.max(...xs) + EPS };
}
const body_y = (bodies, id) => bodies.find((b) => b.id === id).y;
