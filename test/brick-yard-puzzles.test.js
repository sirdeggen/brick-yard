import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUZZLES, byId, bySheet } from '../src/games/brick-yard/data/puzzles.js';
import { check } from '../src/games/brick-yard/engine/rules.js';
import { matches, histogram, countOf } from '../src/games/brick-yard/engine/cubes.js';
import { LINES } from '../src/games/brick-yard/data/story.js';
import { levels } from './helpers/search.js';

test('the data file is exactly the verified JSON in docs/DESIGN.md', () => {
  const doc = readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
  const json = JSON.parse(doc.match(/```json puzzles\n([\s\S]*?)\n```/)[1]);
  assert.deepEqual(PUZZLES, json);
});

test('eighteen jobs in five sheets, unique ids, difficulty 1..10, every job has a story', () => {
  assert.equal(PUZZLES.length, 18);
  assert.equal(new Set(PUZZLES.map((p) => p.id)).size, 18);
  assert.equal(new Set(PUZZLES.map((p) => p.chapter)).size, 5);
  for (const p of PUZZLES) {
    assert.ok(p.difficulty >= 1 && p.difficulty <= 10, p.id);
    assert.ok(p.solutions.length >= 1, p.id);
    for (const key of ['NOTE', 'HINT1', 'HINT2', 'DONE', 'THANKS', 'TEACH']) assert.ok(LINES[`${p.id}.${key}`], `${p.id}.${key}`);
  }
});

test('difficulty never falls inside a sheet, except where two jobs are a declared choice', () => {
  const choice = new Set(['sign', 'seesaw']);
  for (let n = 1; n <= 5; n++) {
    const list = bySheet(n).filter((p) => !choice.has(p.id)); const mends = ['mend-perch', 'mend-shelter', 'mend-bridge'];
    const rest = n === 5 ? list.filter((p) => !mends.includes(p.id)) : list;
    for (let i = 1; i < rest.length; i++) assert.ok(rest[i].difficulty >= rest[i - 1].difficulty, `${rest[i].id} after ${rest[i - 1].id}`);
  }
});

test('every stored solution passes check', () => {
  for (const p of PUZZLES.filter((q) => q.family === 'build')) p.solutions.forEach((s, i) => assert.ok(check(p, s).ok, `${p.id} solution ${i}: ${JSON.stringify(check(p, s))}`));
});

test('every trap fails for the stated reason, and every mend starts broken', () => {
  for (const p of PUZZLES.filter((q) => q.family === 'build')) {
    for (const t of p.traps) { const r = check(p, t.layout); assert.ok(!r.ok, `${p.id}: ${t.name}`); assert.ok(`${r.why}`.startsWith(t.fails), `${p.id}: ${t.name} fails as ${r.why}, not ${t.fails}`); }
    if (p.start) assert.ok(!check(p, p.start).ok, `${p.id} start`);
  }
});

test('minPieces is true: no smaller build meets the goals', () => {
  for (const p of PUZZLES.filter((q) => q.family === 'build' && q.minPieces > 1 && q.minPieces <= 4 && ['perch', 'house', 'shelter', 'sign', 'seesaw', 'ramp'].includes(q.id))) {
    const rep = levels(p, p.minPieces - 1, { maxLevel: 120000 });
    assert.ok(!rep.some((r) => r.ok.length), `${p.id} has a smaller build`);
    assert.ok(Math.min(...p.solutions.map((s) => s.length)) >= p.minPieces, p.id);
  }
});

test('cube jobs: solutions match, traps do not, stock is the fewest the drawings allow where the story says so', () => {
  for (const p of PUZZLES.filter((q) => q.family === 'cubes')) {
    p.solutions.forEach((h) => assert.ok(matches(p, h), `${p.id} solution`));
    for (const t of p.traps) assert.ok(!matches(p, t.layout), `${p.id}: ${t.name}`);
    const hist = histogram({ ...p, stock: null, count: null }); const least = Math.min(...Object.keys(hist).map(Number));
    assert.ok(p.stock >= least, `${p.id} stock ${p.stock} below ${least}`);
    for (const h of p.solutions) assert.ok(countOf(h) <= p.stock);
  }
  const den = byId('den'), plan = byId('plan');
  assert.equal(Math.min(...Object.keys(histogram({ ...den, stock: null })).map(Number)), den.stock);
  assert.equal(Math.min(...Object.keys(histogram({ ...plan, stock: null })).map(Number)), plan.stock);
});
