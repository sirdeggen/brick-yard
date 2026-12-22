import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUZZLES } from '../src/games/brick-yard/data/puzzles.js';
import { KINDS } from '../src/games/brick-yard/engine/statics.js';
import { resolveDrop, check } from '../src/games/brick-yard/engine/drop.js';
import { nextStep } from '../src/games/brick-yard/engine/hints.js';
import { screenLayout } from '../src/games/brick-yard/layout.js';

// The hook's nextStep gives a screen drag. Replaying it through the pointer arithmetic of the drop rule must give back
// exactly the stored brick, for every job, in both orientations.
for (const [W, H] of [[1024, 768], [768, 1024]]) {
  test(`nextStep replays every job through the drop rule at ${W}x${H}`, () => {
    for (const p of PUZZLES.filter((q) => q.family === 'build')) {
      const lay = screenLayout(W, H, {}, { mode: 'puzzle', kinds: p.rack.length, grid: p.grid, auto: p.plumb === 'auto' });
      const X = (x) => lay.x0 + x * lay.cell; const Y = (y) => lay.groundY - y * lay.cell;
      let pieces = (p.start || []).map((q, i) => ({ ...q, id: `s${i}` })); let n = 0;
      for (; n < 80; n++) {
        const st = nextStep(p, pieces); if (!st) break; const k = KINDS[st.kind];
        if (st.type === 'lift') { pieces = pieces.filter((q) => q.id !== st.id); continue; }
        const to = { x: X(st.x + k.w / 2), y: Y(st.y + 0.2 + k.h / 2) + 0.9 * lay.cell };
        const cx = (to.x - lay.x0) / lay.cell; const cyc = to.y - 0.9 * lay.cell; const yb = (lay.groundY - (cyc + (k.h * lay.cell) / 2)) / lay.cell;
        const r = resolveDrop(p, pieces, st.kind, cx, yb);
        assert.deepEqual(r, { x: st.x, y: st.y }, `${p.id} step ${n}`);
        pieces.push({ kind: st.kind, mat: st.mat === 'white' ? undefined : st.mat, x: r.x, y: r.y, id: `n${n}` });
      }
      assert.ok(check(p, pieces).ok, p.id);
    }
  });
}

test('the hook exposes the documented read-only surface and nothing that plays', () => {
  const src = readFileSync(new URL('../src/games/brick-yard/app.js', import.meta.url), 'utf8');
  for (const name of ['state', 'solution', 'nextStep', 'point', 'cell', 'sheet']) assert.match(src, new RegExp(`${name}: `));
  const hook = src.slice(src.indexOf('window.__sparkleTest = {'), src.indexOf('/* ---- layout changes ---- */'));
  assert.ok(!/\.(place|release|undo|liftPiece|commit|click|dispatchEvent)\(/.test(hook), 'the hook never moves a piece or taps');
  assert.match(hook, /JSON\.parse\(JSON\.stringify/, 'state is a copy');
});
