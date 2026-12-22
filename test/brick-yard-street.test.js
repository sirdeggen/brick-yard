import test from 'node:test';
import assert from 'node:assert/strict';
import { PlansScene } from '../src/games/brick-yard/view/street.js';
import { resumeLabel } from '../src/games/brick-yard/state/session.js';
import { freshSession } from '../src/games/brick-yard/state/save.js';
import { screenLayout } from '../src/games/brick-yard/layout.js';
import { bloomTone, TONES, modelSvg } from '../src/games/brick-yard/view/iso.js';
import { nameOf } from '../src/games/brick-yard/view/bricks.js';

test('the plans chest draws a thumbnail for an elevation plan and a cube plan without throwing', () => {
  const scene = new PlansScene({ session: freshSession() }, {});
  const elev = { kind: 'elev', pieces: [{ kind: 'block', x: 2, y: 0 }, { kind: 'block', x: 5, y: 0 }, { kind: 'plank', x: 2, y: 1 }, { kind: 'post', x: 7, y: 0 }] };
  const cubes = { kind: 'cubes', h: [[2, 1, 0], [1, 3, 1], [0, 1, 2]] };
  for (const plan of [elev, cubes]) { const svg = scene.thumb(plan, 10, 10, 280, 240); assert.ok(svg.includes('<path'), plan.kind); assert.ok(!svg.includes('NaN'), plan.kind); }
});

test('a finished model blooms into orange and sunflower, never stays plain white', () => {
  assert.equal(bloomTone({ kind: 'plank', x: 0, y: 1 }), TONES.orange);
  assert.equal(bloomTone({ kind: 'post', x: 0, y: 0 }), TONES.sun);
  assert.equal(bloomTone({ kind: 'block', mat: 'gold', x: 0, y: 0 }), TONES.sun);
  assert.notEqual(bloomTone({ kind: 'block', x: 1, y: 0 }), TONES.white);
  const parts = modelSvg({ x: 0, y: 0 }, 40, [{ kind: 'block', x: 0, y: 0 }], { tx: 0, tz: 0, s: 0.4, depth: 1.6, colour: true });
  assert.ok(/#FF6A13|#FFC20E/.test(parts[0].fill));
});

test('a heavy block and a light block are named in the rack, not only told apart by a swatch', () => {
  assert.equal(nameOf('block', 'white'), 'block');
  assert.equal(nameOf('block', 'gold'), 'heavy block');
  assert.equal(nameOf('block', 'orange'), 'light block');
  assert.notEqual(nameOf('wedge'), nameOf('wedgeL'));
});

test('Continue says where she was: the job, the bench or the lot', () => {
  const s = freshSession();
  assert.match(resumeLabel(s), /Sheet 1/);
  s.scene = { screen: 'puzzle', sheet: 1, puzzle: 'perch', bench: null }; assert.match(resumeLabel(s), /perch/i);
  s.scene = { screen: 'bench', sheet: 1, puzzle: null, bench: 'elev' }; assert.match(resumeLabel(s), /bench/i);
  s.scene = { screen: 'ending', sheet: 5, puzzle: null, bench: null }; assert.match(resumeLabel(s), /Rivet/);
});

test('every job screen has a STREET control that clears the other controls on a phone and a tablet', () => {
  for (const [W, H] of [[390, 844], [1024, 768], [768, 1024]]) {
    const lay = screenLayout(W, H, {}, { mode: 'puzzle', kinds: 4, grid: { w: 8, h: 6, y0: -1 } });
    const st = lay.ctl.street; assert.ok(st && st.w >= 64 && st.h >= 64, `${W}x${H}`);
    for (const [n, r] of Object.entries(lay.ctl)) { if (n === 'street') continue; const hit = st.x < r.x + r.w && r.x < st.x + st.w && st.y < r.y + r.h && r.y < st.y + st.h; assert.ok(!hit, `${W}x${H} street overlaps ${n}`); }
  }
});

test('on a phone the sheet keeps at least a third of the height and the lever sits beside the piece buttons', () => {
  const lay = screenLayout(390, 844, {}, { mode: 'puzzle', kinds: 3, grid: { w: 8, h: 6, y0: -1 } });
  assert.ok(lay.sheet.h >= 844 / 3, `sheet ${lay.sheet.h}`);
  assert.equal(lay.lever.y, lay.piece.left.y);
  assert.ok(lay.lever.w >= 64 && lay.lever.x + lay.lever.w <= 390);
  assert.equal(lay.title, null);
});
