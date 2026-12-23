import test from 'node:test';
import assert from 'node:assert/strict';
import { benchPuzzle } from '../src/games/brick-yard/view/puzzle.js';
import { check } from '../src/games/brick-yard/engine/drop.js';
import { nextStep } from '../src/games/brick-yard/engine/hints.js';

test("Rivet's house has a stored solution that stands, and the hint ladder can walk it", () => {
  const p = benchPuzzle('rivet');
  let pieces = [];
  for (let i = 0; i < 6; i++) {
    const st = nextStep(p, pieces); if (!st) break;
    assert.equal(st.type, 'place');
    pieces = [...pieces, { id: `r${i}`, kind: st.kind, mat: st.mat, x: st.x, y: st.y }];
  }
  assert.equal(pieces.length, 3);
  assert.equal(check(p, pieces).ok, true);
  assert.equal(nextStep(p, pieces), null);
});
