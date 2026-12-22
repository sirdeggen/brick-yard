// Cube puzzles (chapter 4). A build is a height map h[z][x], z = 0 front row, x = 0 left column. No floating cubes by construction.
export const frontOf = (h) => h[0].map((_, x) => Math.max(...h.map((row) => row[x])));
export const sideOf = (h) => h.map((row) => Math.max(...row));
export const topOf = (h) => h.map((row) => row.map((v) => (v > 0 ? 1 : 0)));
export const countOf = (h) => h.flat().reduce((a, b) => a + b, 0);
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export function matches(p, h) {
  if (!eq(frontOf(h), p.views.front) || !eq(sideOf(h), p.views.side)) return false;
  if (p.views.top && !p.views.top.every((row, z) => row.every((v, x) => v === (h[z][x] > 0 ? 1 : 0)))) return false;
  const c = countOf(h);
  if (p.count != null && c !== p.count) return false;
  if (p.stock != null && c > p.stock) return false;
  return h.flat().every((v) => v <= p.maxH);
}

/** Every height map that matches the views and the stock or count. */
export function allSolutions(p) {
  const n = p.views.front.length; const f = p.views.front, s = p.views.side; const out = [];
  const h = Array.from({ length: n }, () => new Array(n).fill(0));
  const cap = (z, x) => Math.min(f[x], s[z], p.maxH);
  const rec = (i) => {
    if (i === n * n) { if (matches(p, h)) out.push(h.map((r) => r.slice())); return; }
    const z = Math.floor(i / n), x = i % n;
    for (let v = 0; v <= cap(z, x); v++) {
      if (p.views.top && (p.views.top[z][x] ? v === 0 : v > 0)) continue;
      h[z][x] = v; rec(i + 1);
    }
    h[z][x] = 0;
  };
  rec(0); return out;
}
/** Histogram of total cube counts over all height maps matching only the front and side views (and top when given). */
export function countsByTotal(p) { const q = { ...p, count: null, stock: null }; const m = {}; for (const h of allSolutions(q)) { const c = countOf(h); m[c] = (m[c] || 0) + 1; } return m; }

// ---- counting by dynamic programming over rows (works for 4 x 4 and 5 x 5) ----
function rowsFor(p, z, n) {
  const rows = []; const f = p.views.front, s = p.views.side; const r = new Array(n).fill(0);
  const rec = (x) => {
    if (x === n) { if (Math.max(...r) === s[z]) rows.push(r.slice()); return; }
    const cap = Math.min(f[x], s[z], p.maxH);
    for (let v = 0; v <= cap; v++) { if (p.views.top && (p.views.top[z][x] ? v === 0 : v > 0)) continue; r[x] = v; rec(x + 1); }
    r[x] = 0;
  };
  rec(0); return rows;
}
/** { total: number of solutions } for the views (and top) alone. */
export function histogram(p) {
  const n = p.views.front.length; const R = Array.from({ length: n }, (_, z) => rowsFor(p, z, n)); const memo = new Map();
  const go = (z, cm) => {
    const key = `${z}|${cm.join('')}`; if (memo.has(key)) return memo.get(key);
    let out = {};
    if (z === n) { if (cm.every((v, x) => v === p.views.front[x])) out = { 0: 1 }; }
    else for (const row of R[z]) { const sub = go(z + 1, cm.map((v, x) => Math.max(v, row[x]))); const add = row.reduce((a, b) => a + b, 0); for (const [t, c] of Object.entries(sub)) out[+t + add] = (out[+t + add] || 0) + c; }
    memo.set(key, out); return out;
  };
  return go(0, new Array(n).fill(0));
}
/** All height maps with the given total (for small answers). */
export function solutionsWithTotal(p, total, limit = 50) {
  const n = p.views.front.length; const R = Array.from({ length: n }, (_, z) => rowsFor(p, z, n)); const memo = new Map(); const out = [];
  const feas = (z, cm, left) => { const key = `${z}|${cm.join('')}|${left}`; if (memo.has(key)) return memo.get(key); let ok = false;
    if (z === n) ok = left === 0 && cm.every((v, x) => v === p.views.front[x]);
    else for (const row of R[z]) { const a = row.reduce((s, v) => s + v, 0); if (a <= left && feas(z + 1, cm.map((v, x) => Math.max(v, row[x])), left - a)) { ok = true; break; } }
    memo.set(key, ok); return ok; };
  const rec = (z, cm, left, acc) => { if (out.length >= limit) return; if (z === n) { out.push(acc.map((r) => r.slice())); return; }
    for (const row of R[z]) { const a = row.reduce((s, v) => s + v, 0); const nc = cm.map((v, x) => Math.max(v, row[x])); if (a <= left && feas(z + 1, nc, left - a)) rec(z + 1, nc, left - a, [...acc, row]); } };
  rec(0, new Array(n).fill(0), total, []); return out;
}
