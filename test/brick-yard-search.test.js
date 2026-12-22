import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../src/games/brick-yard/data/puzzles.js';
import { histogram } from '../src/games/brick-yard/engine/cubes.js';
import { levels } from './helpers/search.js';

// The counts quoted in docs/DESIGN.md section 4.2 are re-run here so that they cannot rot.
const run = (id, K) => levels(byId(id), K, { maxLevel: 400000 });

test('perch: exactly 9 layouts of up to four blocks reach the bird (1 of three, 8 of four)', () => {
  const rep = run('perch', 4);
  assert.equal(rep[2].ok.length, 1);
  assert.equal(rep[3].ok.length, 8);
});

test('house: 16 builds of three bricks, none of two, and a roof can stand on one wall', () => {
  const rep = run('house', 3);
  assert.equal(rep[1].ok.length, 0);
  assert.equal(rep[2].ok.length, 16);
  assert.ok(rep[2].ok.some((l) => l.filter((q) => q.kind === 'block').length === 2 && l.some((q) => q.kind === 'plank' && q.x === 1)));
});

test('shelter: one build with two bricks, post at 3.5 under a plank at 2', () => {
  const rep = run('shelter', 2);
  assert.equal(rep[1].ok.length, 1);
  assert.ok(rep[1].ok[0].some((q) => q.kind === 'post' && q.x === 3.5));
});

test('seesaw: four builds with three bricks', () => { assert.equal(run('seesaw', 3)[2].ok.length, 4); });

test('cube counts: treehouse 275, den 68 (two at twelve), plan 583 (one at eighteen)', () => {
  const total = (id) => { const h = histogram({ ...byId(id), stock: null, count: null }); return [Object.values(h).reduce((a, b) => a + b, 0), h]; };
  assert.equal(total('treehouse')[0], 275);
  const [d, hd] = total('den'); assert.equal(d, 68); assert.equal(hd[12], 2);
  const [pl, hp] = total('plan'); assert.equal(pl, 583); assert.equal(hp[18], 1);
});
