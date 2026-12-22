// Brute-force enumeration of layouts reachable by the drop rule. Used to count solutions of small puzzles.
import { KINDS, body } from '../../src/games/brick-yard/engine/statics.js';
import { check, collides, flat } from '../../src/games/brick-yard/engine/rules.js';

const E = 1e-9;
function resting(puzzle, bodies, kind, x) {
  const k = KINDS[kind]; const out = new Set();
  const surf = [...puzzle.solids.map((s) => ({ x: s.x, w: s.w, top: s.y + s.h })), ...bodies.filter(flat).map((b) => ({ x: b.x, w: b.w, top: b.y + b.h }))];
  for (const s of surf) { const ok = s.w === 0 ? s.x >= x - E && s.x <= x + k.w + E : Math.min(x + k.w, s.x + s.w) - Math.max(x, s.x) > E; if (ok && !collides(puzzle, bodies, { kind, x, y: s.top })) out.add(s.top); }
  return [...out];
}

export function enumerate(puzzle, { maxStates = 400000, maxPieces = 99, onOk, prune } = {}) {
  const given = (puzzle.given || []).map((g, i) => ({ ...body(g, i), id: g.id || `g${i}` }));
  const rack = []; for (const r of puzzle.rack) for (let i = 0; i < r.n; i++) rack.push({ kind: r.kind, mat: r.mat || 'white' });
  const counts = {}; for (const r of puzzle.rack) counts[`${r.kind}/${r.mat || 'white'}`] = r.n;
  const kinds = Object.keys(counts);
  const seen = new Set(); const ok = []; let states = 0; let truncated = false;
  const snap = puzzle.snap || 1;
  const key = (L) => L.map((p) => `${p.kind}/${p.mat}@${p.x},${p.y}`).sort().join('|');
  const dfs = (L) => {
    if (truncated) return; const k = key(L); if (seen.has(k)) return; seen.add(k);
    if (++states > maxStates) { truncated = true; return; }
    if (L.length && check(puzzle, L).ok) { ok.push(L); onOk?.(L); }
    if (L.length >= maxPieces) return; if (prune && prune(L)) return;
    const used = {}; for (const p of L) used[`${p.kind}/${p.mat}`] = (used[`${p.kind}/${p.mat}`] || 0) + 1;
    const bodies = [...given, ...L.map((p, i) => ({ ...body(p, i), id: `p${i}` }))];
    for (const kk of kinds) {
      if ((used[kk] || 0) >= counts[kk]) continue; const [kind, mat] = kk.split('/');
      for (let x = 0; x + KINDS[kind].w <= puzzle.grid.w + E; x += snap) for (const y of resting(puzzle, bodies, kind, x)) dfs([...L, { kind, mat, x, y }]);
    }
  };
  dfs([]);
  return { ok, states, truncated };
}

/** Level-wise enumeration: every distinct layout with exactly k pieces, k = 1..K. Returns ok layouts per level. */
export function levels(puzzle, K, { maxLevel = 400000 } = {}) {
  const given = (puzzle.given || []).map((g, i) => ({ ...body(g, i), id: g.id || `g${i}` }));
  const counts = {}; for (const r of puzzle.rack) counts[`${r.kind}/${r.mat || 'white'}`] = r.n;
  const kinds = Object.keys(counts); const snap = puzzle.snap || 1;
  const key = (L) => L.map((p) => `${p.kind}/${p.mat}@${p.x},${p.y}`).sort().join('|');
  let cur = new Map([['', []]]); const report = [];
  for (let k = 1; k <= K; k++) {
    const next = new Map();
    for (const L of cur.values()) {
      const used = {}; for (const p of L) used[`${p.kind}/${p.mat}`] = (used[`${p.kind}/${p.mat}`] || 0) + 1;
      const bodies = [...given, ...L.map((p, i) => ({ ...body(p, i), id: `p${i}` }))];
      for (const kk of kinds) {
        if ((used[kk] || 0) >= counts[kk]) continue; const [kind, mat] = kk.split('/');
        for (let x = 0; x + KINDS[kind].w <= puzzle.grid.w + E; x += snap) for (const y of resting(puzzle, bodies, kind, x)) { const N = [...L, { kind, mat, x, y }]; const kk2 = key(N); if (!next.has(kk2)) next.set(kk2, N); }
      }
      if (next.size > maxLevel) break;
    }
    const ok = []; for (const L of next.values()) if (check(puzzle, L).ok) ok.push(L);
    report.push({ k, layouts: next.size, ok });
    cur = next; if (next.size > maxLevel) { report.at(-1).truncated = true; break; }
  }
  return report;
}
