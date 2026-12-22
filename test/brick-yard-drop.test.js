import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../src/games/brick-yard/data/puzzles.js';
import { resolveDrop, canLift, rackLeft, above } from '../src/games/brick-yard/engine/drop.js';

const perch = byId('perch'), house = byId('house'), seesaw = byId('seesaw'), ramp = byId('ramp'), gully = byId('gully');
const at = (p, pieces, kind, x, yb) => resolveDrop(p, pieces, kind, x + (kind === 'beam' ? 1 : 0.5), yb);

test('a brick falls to the highest flat surface under it that is not above the held height', () => {
  assert.deepEqual(at(perch, [], 'block', 3, 4), { x: 3, y: 0 });
  const two = [{ id: 'a', kind: 'block', x: 3, y: 0 }, { id: 'b', kind: 'block', x: 3, y: 1 }];
  assert.deepEqual(at(perch, two, 'block', 3, 5), { x: 3, y: 2 });
  assert.deepEqual(at(perch, two, 'block', 3, 0.1), { x: 3, y: 2 }, 'if every surface is above, the lowest');
});

test('snap steps, clamping at the sheet edge', () => {
  assert.equal(at(perch, [], 'block', 3.4, 3).x, 3); assert.equal(at(perch, [], 'block', -2, 3).x, 0); assert.equal(at(perch, [], 'block', 20, 3).x, 7);
  assert.equal(resolveDrop(byId('shelter'), [], 'post', 3.99, 3).x, 3.5);
});

test('keepout is respected: nothing lands under the seesaw board or in the pond', () => {
  assert.equal(resolveDrop(seesaw, [], 'block', 3, 0.1).y, 2, 'the ground under the board is keepout, so the brick lands on the board');
  assert.equal(resolveDrop(gully, [], 'block', 5, 1), null, 'above the gully there is no surface');
});

test('wedge slopes carry nothing', () => {
  const r = resolveDrop(ramp, [{ id: 'w', kind: 'wedge', x: 3, y: 0 }], 'block', 3.5, 3);
  assert.ok(!r || r.y === 0, 'a block never rests on a slope');
});

test('only a brick with nothing on it can be lifted, and above() lists what rests on it', () => {
  const p = [{ id: 'a', kind: 'block', x: 3, y: 0 }, { id: 'b', kind: 'block', x: 3, y: 1 }];
  assert.ok(!canLift(perch, p, 'a')); assert.ok(canLift(perch, p, 'b')); assert.deepEqual(above(perch, p, 'a').all, ['b']);
});

test('rackLeft counts what is placed; a mend counts its wreck against the rack', () => {
  assert.equal(rackLeft(perch, [{ kind: 'block', x: 3, y: 0 }])['block/white'], 3);
  const mend = byId('mend-perch'); assert.equal(rackLeft(mend, mend.start)['block/white'], 2);
});

test('nudging off a support lets a brick fall to the next surface', () => {
  const p = [{ id: 'a', kind: 'block', x: 3, y: 0 }, { id: 'b', kind: 'block', x: 3, y: 1 }];
  assert.deepEqual(resolveDrop(perch, p, 'block', 4.5, 1.2, { exclude: 'b' }), { x: 4, y: 0 });
});

test('the house roof drops onto the walls', () => {
  const walls = [{ id: 'a', kind: 'block', x: 2, y: 0 }, { id: 'b', kind: 'block', x: 5, y: 0 }];
  assert.deepEqual(resolveDrop(house, walls, 'plank', 4, 1.2), { x: 2, y: 1 });
});
