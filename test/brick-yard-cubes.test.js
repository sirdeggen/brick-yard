import test from 'node:test';
import assert from 'node:assert/strict';
import { frontOf, sideOf, topOf, countOf, matches, histogram, allSolutions } from '../src/games/brick-yard/engine/cubes.js';
import { proj } from '../src/games/brick-yard/view/iso.js';

const h = [[2, 0, 1], [0, 3, 0], [1, 0, 0]]; // h[z][x], z = 0 is the front row

test('projections: front reads columns, side reads rows front to back, top marks occupied columns', () => {
  assert.deepEqual(frontOf(h), [2, 3, 1]);
  assert.deepEqual(sideOf(h), [2, 3, 1]);
  assert.deepEqual(topOf(h), [[1, 0, 1], [0, 1, 0], [1, 0, 0]]);
  assert.equal(countOf(h), 7);
});

test('matches checks the views, the stock and the height cap', () => {
  const p = { views: { front: [2, 3, 1], side: [2, 3, 1] }, maxH: 3, stock: 7 };
  assert.ok(matches(p, h));
  assert.ok(!matches({ ...p, stock: 6 }, h));
  assert.ok(!matches({ ...p, maxH: 2 }, h));
  assert.ok(!matches({ ...p, views: { front: [2, 3, 2], side: [2, 3, 1] } }, h));
});

test('histogram agrees with brute force on a 3 x 3 base', () => {
  const p = { views: { front: [3, 1, 2], side: [2, 3, 1] }, maxH: 3 };
  const brute = {}; for (const s of allSolutions(p)) brute[countOf(s)] = (brute[countOf(s)] || 0) + 1;
  assert.deepEqual(histogram(p), brute);
});

test('isometric axes: x goes right and down, z right and up, height up; nearer columns have a larger x - z', () => {
  const o = { x: 0, y: 0 }; const a = proj(o, 100, 1, 0, 0), b = proj(o, 100, 0, 1, 0), c = proj(o, 100, 0, 0, 1);
  assert.ok(a.x > 0 && a.y > 0); assert.ok(b.x > 0 && b.y < 0); assert.equal(c.x, 0); assert.equal(c.y, -100);
});
