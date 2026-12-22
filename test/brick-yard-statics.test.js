import test from 'node:test';
import assert from 'node:assert/strict';
import { body, stands, explain, plumb, GRIP } from '../src/games/brick-yard/engine/statics.js';

const ground = [{ x: 0, y: -1, w: 10, h: 1 }];
const b = (kind, x, y, mat) => body({ kind, x, y, mat });
const bodies = (items) => items.map((it, i) => ({ ...body(it, i), id: `p${i}` }));

test('a column of blocks stands in calm air and tips in a gust at the height the doc says', () => {
  const col = (n) => bodies(Array.from({ length: n }, (_, i) => ({ kind: 'block', x: 3, y: i })));
  assert.ok(stands(col(5), ground, { gust: 0 }));
  assert.ok(stands(col(2), ground, { gust: 0.3 }));
  assert.ok(!stands(col(5), ground, { gust: 0.3 }), 'five blocks fall in the big wind');
});

test('a wide foot lets a tall build stand in the wind', () => {
  const wide = bodies([{ kind: 'plank', x: 0, y: 0 }, { kind: 'beam', x: 0, y: 1 }, { kind: 'beam', x: 0, y: 2 }, { kind: 'block', x: 0, y: 3 }, { kind: 'block', x: 1, y: 3 }, { kind: 'block', x: 0, y: 4 }, { kind: 'block', x: 1, y: 4 }]);
  assert.ok(stands(wide, ground, { gust: 0.3 }));
  const narrow = bodies([{ kind: 'plank', x: 0, y: 0 }, ...[1, 2, 3, 4].map((y) => ({ kind: 'block', x: 1, y }))]);
  assert.ok(!stands(narrow, ground, { gust: 0.3 }), 'a narrow column on a wide base tips off its own foot');
});

test('an exact seesaw balances, a hair off does not', () => {
  const fulcrum = [...ground, { x: 4, y: 0, w: 0, h: 1 }];
  const board = { kind: 'board', x: 1, y: 1, id: 'board' }; const luke = { kind: 'rider', mass: 4, x: 1, y: 2, id: 'luke' };
  const load = (x) => ({ kind: 'block', mat: 'gold', x, y: 2 });
  const mk = (extra) => [board, luke, ...extra].map((it, i) => ({ ...body(it, i), id: it.id || `p${i}` }));
  // Luke 4 at x 1.5 (centre), 2.5 from the middle: weight 10 at 2.5 balances with gold (2) plus two whites on one block column: mass 4 at 2.5
  const solution = mk([{ kind: 'block', mat: 'gold', x: 6, y: 2 }, { kind: 'block', x: 6, y: 3 }, { kind: 'block', x: 6, y: 4 }]);
  assert.ok(stands(solution, fulcrum, { gust: 0 }), 'the lever law balances Luke');
  assert.ok(!stands(mk([load(4.5)]), fulcrum, { gust: 0 }), 'gold close to the middle does not');
  assert.ok(!stands(mk([]), fulcrum, { gust: 0 }), 'nothing on the right falls');
});

test('overhang stacks: one plank reaches half, the harmonic build reaches a whole plank', () => {
  const table = [{ x: 0, y: -1, w: 4, h: 1 }];
  assert.ok(stands(bodies([{ kind: 'plank', x: 1.75, y: 0 }]), table), 'just under half a plank over the edge stands');
  assert.ok(!stands(bodies([{ kind: 'plank', x: 2, y: 0 }]), table), 'half a plank is the edge: the grip margin makes it fall');
  assert.ok(!stands(bodies([{ kind: 'plank', x: 2.25, y: 0 }]), table), 'more than half falls');
  const five = bodies([{ kind: 'plank', x: 0.25, y: 0 }, { kind: 'plank', x: 0.75, y: 1 }, { kind: 'plank', x: 1.25, y: 2 }, { kind: 'plank', x: 2.25, y: 3 }, { kind: 'plank', x: 4, y: 4 }]);
  assert.ok(stands(five, table));
});

test('the grip margin makes an edge tie fail', () => {
  const table = [{ x: 0, y: -1, w: 4, h: 1 }];
  assert.ok(GRIP > 0);
  assert.ok(!stands(bodies([{ kind: 'plank', x: 2 + GRIP * 2, y: 0 }]), table));
});

test('wedge centre of mass sits two thirds along its low side', () => {
  assert.equal(body({ kind: 'wedge', x: 3, y: 0 }).cx, 3 + 4 / 3);
  assert.equal(body({ kind: 'wedgeL', x: 3, y: 0 }).cx, 3 + 2 / 3);
  assert.equal(body({ kind: 'wedge', x: 0, y: 0 }).area, 1);
});

test('explain names the lowest failing assembly and plumb sees the line leave the bracket', () => {
  const tower = bodies(Array.from({ length: 5 }, (_, i) => ({ kind: 'block', x: 3, y: i })));
  const ex = explain(tower, ground, { gust: 0.3 });
  assert.ok(ex && ex.moving.length >= 1 && tower.find((t) => t.id === ex.first));
  assert.equal(explain(tower.slice(0, 2), ground, { gust: 0.3 }), null);
  const pl = plumb(tower, ground, 'p0', { gust: 0.3 });
  assert.equal(pl.inside, false);
  assert.equal(plumb(tower.slice(0, 2), ground, 'p0', { gust: 0.3 }).inside, true);
});
