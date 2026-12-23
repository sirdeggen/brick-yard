import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../src/games/brick-yard/data/puzzles.js';
import { screenLayout, rects } from '../src/games/brick-yard/layout.js';

const VIEWS = [[1024, 768], [768, 1024], [744, 1133], [1133, 744], [1366, 1024], [1024, 1366], [390, 844]];
const insetsFor = (W, H) => [{}, W > H ? { top: 20, bottom: 20, left: 44, right: 44 } : { top: 24, bottom: 20, left: 0, right: 0 }];

test('every control is at least 64 px, nothing overflows, and the cell is at least 64 px', () => {
  for (const [W, H] of VIEWS) for (const ins of insetsFor(W, H)) {
    for (const p of PUZZLES) {
      const cubes = p.family === 'cubes';
      const lay = screenLayout(W, H, ins, { mode: cubes ? 'cubes' : 'puzzle', kinds: cubes ? 1 : p.rack.length, grid: cubes ? null : p.grid, auto: p.plumb === 'auto' });
      for (const [name, r] of Object.entries(rects(lay))) {
        const hint = name === 'hint';
        assert.ok(r.w >= (hint ? 84 : name.startsWith('drawer') ? 84 : 64) && r.h >= 64, `${p.id} ${W}x${H} ${name} ${r.w}x${r.h}`);
        assert.ok(r.x >= (ins.left || 0) && r.y >= (ins.top || 0) && r.x + r.w <= W - (ins.right || 0) + 0.5 && r.y + r.h <= H - (ins.bottom || 0) + 0.5, `${p.id} ${W}x${H} ${name} off screen`);
      }
      if (!cubes && W >= 600 && W <= 768) assert.ok(lay.cell >= 64, `${p.id} cell ${lay.cell} at ${W}x${H}`);
      assert.ok(lay.sheet.w > 0 && lay.sheet.h > 0);
    }
  }
});

test('no two controls overlap on a puzzle screen', () => {
  for (const [W, H] of VIEWS) for (const p of PUZZLES.filter((q) => q.family === 'build')) {
    const lay = screenLayout(W, H, {}, { mode: 'puzzle', kinds: p.rack.length, grid: p.grid, auto: p.plumb === 'auto' }); const all = Object.entries(rects(lay));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const [na, a] = all[i], [nb, b] = all[j]; const hit = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; assert.ok(!hit, `${p.id} ${W}x${H}: ${na} overlaps ${nb}`); }
  }
});

test('the bench keeps its nine controls on the sheet, wrapping to a second row when it must', () => {
  for (const [W, H] of VIEWS) { const lay = screenLayout(W, H, {}, { mode: 'bench', kinds: 11, grid: { w: 10, h: 7, y0: -1 } }); for (const n of ['save', 'plans', 'mat', 'snap', 'wind', 'clear', 'undo', 'plumb', 'sound']) assert.ok(lay.ctl[n], n); assert.ok(lay.drawers.length === 11); assert.ok(lay.cell >= (W >= 600 ? 48 : 24)); }
});

test('HOME and STREET keep the top left corner on every layout', () => {
  for (const [W, H] of VIEWS) for (const mode of ['puzzle', 'cubes', 'bench', 'benchCubes']) {
    const lay = screenLayout(W, H, {}, { mode, kinds: mode === 'bench' ? 11 : 4, grid: { w: 10, h: 7, y0: -1 } });
    assert.ok(lay.ctl.home.x <= 20 && lay.ctl.home.y <= 20, `${mode} ${W}x${H} home at ${lay.ctl.home.x},${lay.ctl.home.y}`);
    assert.ok(lay.ctl.street.y === lay.ctl.home.y && lay.ctl.street.x === lay.ctl.home.x + 84, `${mode} ${W}x${H} street`);
  }
});
