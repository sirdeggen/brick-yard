import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, byId } from '../src/games/brick-yard/data/puzzles.js';
import { closestSolution, nextStep, nextCube, closestHeights } from '../src/games/brick-yard/engine/hints.js';
import { check } from '../src/games/brick-yard/engine/drop.js';
import { matches } from '../src/games/brick-yard/engine/cubes.js';

const play = (p, start = []) => {
  let pieces = start.map((q, i) => ({ ...q, id: `s${i}` })); let n = 0; const steps = [];
  for (; n < 80; n++) { const st = nextStep(p, pieces); if (!st) break; steps.push(st); if (st.type === 'place') pieces.push({ kind: st.kind, mat: st.mat === 'white' ? undefined : st.mat, x: st.x, y: st.y, id: `n${n}` }); else pieces = pieces.filter((q) => q.id !== st.id); }
  return { pieces, steps };
};

test('from an empty sheet (or a wreck) the hint ladder always builds a passing layout, bottom up', () => {
  for (const p of PUZZLES.filter((q) => q.family === 'build')) {
    const { pieces, steps } = play(p, p.start || []);
    assert.ok(check(p, pieces).ok, `${p.id} ends passing`);
    const places = steps.filter((s) => s.type === 'place');
    if (!p.start) for (let i = 1; i < places.length; i++) assert.ok(places[i].y >= places[i - 1].y, `${p.id} bottom up`);
  }
});

test('lift comes first when a wrong brick is in the way, topmost first', () => {
  const p = byId('mend-perch'); const st = nextStep(p, p.start.map((q, i) => ({ ...q, id: `s${i}` })));
  assert.equal(st.type, 'lift'); assert.equal(st.y, 2);
});

test('the closest stored solution is the one that shares the most bricks', () => {
  const p = byId('lookout'); const s = p.solutions[2];
  assert.deepEqual(closestSolution(p, s.map((q, i) => ({ ...q, id: `x${i}` }))), s);
  assert.equal(nextStep(p, s.map((q, i) => ({ ...q, id: `x${i}` }))), null);
});

test('cube hints add far columns first and take extras off first', () => {
  const p = byId('treehouse'); const empty = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const st = nextCube(p, empty); assert.equal(st.type, 'add');
  let h = empty.map((r) => r.slice()); for (let g = 0; g < 30; g++) { const s = nextCube(p, h); if (!s) break; if (s.type === 'add') h[s.z][s.x] += 1; else h[s.z][s.x] -= 1; }
  assert.ok(matches(p, h));
  const wrong = [[3, 3, 3], [0, 0, 0], [0, 0, 0]]; assert.equal(nextCube(p, wrong).type, 'take');
  assert.ok(closestHeights(p, wrong));
});
