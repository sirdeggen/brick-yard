import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, loadSession, saveSession, freshSession, SAVE_KEY } from '../src/games/brick-yard/state/save.js';
import { byId } from '../src/games/brick-yard/data/puzzles.js';

const fresh = JSON.stringify(freshSession());

test('a session survives a round trip', () => {
  const s = freshSession(); s.built.perch = { layout: byId('perch').solutions[0], helped: true, migrated: false };
  s.built.treehouse = { layout: { h: byId('treehouse').solutions[0] }, helped: false, migrated: false };
  s.draft.lookout = { pieces: [{ id: 'b1', kind: 'beam', mat: 'gold', x: 0, y: 0 }], plumb: true, rung: 2 };
  s.plans.push({ id: 'q1', kind: 'elev', pieces: [{ id: 'b0', kind: 'block', x: 1, y: 0 }], snap: 0.5, gust: 0.15 });
  s.plans.push({ id: 'q2', kind: 'cubes', h: [[1, 0, 0], [0, 2, 0], [0, 0, 3]] });
  s.scene = { screen: 'puzzle', sheet: 1, puzzle: 'lookout', bench: null }; s.choices = { ch2: 'luke', ch5: ['mend-perch'] }; s.settings.voice = false;
  assert.deepEqual(parseSave(JSON.stringify(s)), s);
});

test('junk of every kind gives a fresh session and never throws', () => {
  const big = JSON.stringify({ v: 2, built: Object.fromEntries(Array.from({ length: 100000 }, (_, i) => [`k${i}`, 1])) });
  const bad = [undefined, null, '', 'null', '[]', '12', 'true', '"x"', '{"v":99,"x":[1,', '{"v":2,"chapter":"zz","done":7,"progress":null}', '{"__proto__":{"v":2}}', '{"v":3}', '{"constructor":{"prototype":{"x":1}}}', [], 7, { v: 2, scene: 5, built: 'no' }];
  for (const j of bad) { const s = parseSave(j); assert.equal(s.v, 2); assert.deepEqual(s.built, {}); assert.equal(s.scene.screen, 'street'); }
  const s = parseSave(big); assert.deepEqual(s.built, {}); assert.equal(Object.prototype.polluted, undefined);
  assert.equal(JSON.stringify(parseSave('x'.repeat(3_000_000))), fresh);
});

test('fields are cleaned: unknown puzzles, bad kinds, off-grid numbers, wrong cube sizes, too many pieces', () => {
  const s = parseSave({ v: 2, scene: { screen: 'puzzle', puzzle: 'nope' }, built: { nope: { layout: [] }, perch: { layout: [{ kind: 'rider', x: 0, y: 0 }] } },
    draft: { lookout: { pieces: [{ kind: 'block', x: 99, y: 0 }, { kind: 'wheel', x: 1, y: 0 }, { kind: 'block', x: 1.13, y: 0.9 }, ...Array.from({ length: 80 }, (_, i) => ({ kind: 'block', x: i % 8, y: 0 }))] }, treehouse: { h: [[1, 2], [3, 4]] } },
    plans: Array.from({ length: 12 }, () => ({ kind: 'cubes', h: [[1, 1, 1], [1, 1, 1], [1, 1, 9]] })) });
  assert.equal(s.scene.screen, 'street'); assert.equal(s.scene.puzzle, null); assert.deepEqual(s.built, {});
  assert.ok(s.draft.lookout.pieces.length === 40); assert.equal(s.draft.lookout.pieces[0].x, 1.25); assert.equal(s.draft.lookout.pieces[0].y, 1);
  assert.ok(!s.draft.treehouse); assert.equal(s.plans.length, 0);
  assert.equal(parseSave({ v: 2, plans: Array.from({ length: 9 }, () => ({ kind: 'cubes', h: [[1, 1, 1], [1, 1, 1], [1, 1, 4]] })) }).plans.length, 6);
});

test('v1 migration, row by row', () => {
  const v1 = { v: 1, done: ['perch', 'lookout', 'house', 'crane', 'bridge', 'long-bridge', 'garden', 'marble', 'wheels'], pins: ['a'], seenPins: ['b'], drafts: { perch: [{ kind: 'block', x: 1, y: 0 }] },
    free: [{ kind: 'block', x: 1, y: 0 }, { kind: 'ramp', x: 2, y: 0, turn: 0 }, { kind: 'ramp', x: 4, y: 0, turn: 1 }, { kind: 'arch', x: 0, y: 0 }, { kind: 'wheel', x: 0, y: 1 }, { kind: 'beam', x: 9, y: 0 }] };
  const s = parseSave(v1);
  assert.deepEqual(Object.keys(s.built).sort(), ['crane', 'footbridge', 'house', 'lookout', 'perch']);
  for (const id of Object.keys(s.built)) { assert.equal(s.built[id].migrated, true); assert.deepEqual(s.built[id].layout, byId(id).solutions[0]); }
  assert.deepEqual(s.plans[0].pieces.map((p) => p.kind), ['block', 'wedge', 'wedgeL']);
  assert.equal(s.plans[0].snap, 1); assert.equal(s.scene.sheet, 5); assert.equal(s.seen.opening, true); assert.deepEqual(s.draft, {}); assert.equal(s.settings.sound, true);
  assert.equal(parseSave({ progress: { done: ['perch'] }, done: undefined }).built.perch.migrated, true);
  assert.equal(parseSave({ done: ['perch'], free: [{ kind: 'arch', x: 0, y: 0 }] }).plans.length, 0);
});

test('storage that throws, or is missing, leaves the game playable', () => {
  const boom = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual(loadSession(boom), freshSession()); assert.equal(saveSession(freshSession(), boom), false);
  assert.deepEqual(loadSession(null), freshSession()); assert.equal(saveSession(freshSession(), null), false);
  const mem = new Map(); const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(saveSession(freshSession(), store), true); assert.ok(mem.has(SAVE_KEY)); assert.equal(SAVE_KEY, 'sparkle-brick-yard');
});
