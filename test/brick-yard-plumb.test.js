import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../src/games/brick-yard/data/puzzles.js';
import { groupPlumb } from '../src/games/brick-yard/engine/drop.js';

test('a roof over two walls is one build: its balance point is judged against both feet', () => {
  const house = byId('house'); const s = house.solutions[0].map((q, i) => ({ ...q, id: `b${i}` }));
  const a = groupPlumb(house, s, 'b0'), b = groupPlumb(house, s, 'b1');
  assert.equal(a.group, b.group, 'both walls and the roof are in one group');
  assert.equal(a.left, 2.0625); assert.equal(a.right, 5.9375);
  assert.ok(a.inside && b.inside, 'it stands, so the line is inside the bracket');
});

test('a tower in the wind: the line leans out of the bracket, a wide foot brings it back', () => {
  const p = byId('lookout'); const tall = [0, 1, 2, 3, 4].map((y) => ({ id: `b${y}`, kind: 'block', x: 1, y }));
  assert.equal(groupPlumb(p, tall, 'b4').inside, false);
  const wide = p.solutions[0].map((q, i) => ({ ...q, id: `w${i}` }));
  assert.equal(groupPlumb(p, wide, 'w0').inside, true);
});

test('a roof on one post: the line lands on the post only at the middle', () => {
  const p = byId('shelter');
  const mk = (px) => [{ id: 'a', kind: 'post', x: px, y: 0 }, { id: 'b', kind: 'plank', x: 2, y: 2 }];
  assert.equal(groupPlumb(p, mk(3.5), 'a').inside, true);
  assert.equal(groupPlumb(p, mk(2), 'a').inside, false);
});
