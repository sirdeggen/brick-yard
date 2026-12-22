import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, STREET_LINES } from '../src/games/brick-yard/data/story.js';
import { PUZZLES } from '../src/games/brick-yard/data/puzzles.js';
import { CAST } from '../src/cast.js';

const speakers = new Set(['narrator', ...Object.keys(CAST)]);

test('every spoken line is at most 12 words, has a known speaker and no emoji', () => {
  for (const [key, l] of [...Object.entries(LINES), ...Object.entries(STREET_LINES)]) {
    assert.ok(speakers.has(l.who), `${key}: speaker ${l.who}`);
    assert.ok(l.text.trim().split(/\s+/).length <= 12, `${key}: ${l.text}`);
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(l.text), key);
    assert.ok(l.text.length > 0, key);
  }
});

test('the lines the game calls for exist', () => {
  for (const k of ['TITLE', 'NEWGAME', 'OPEN1', 'OPEN2', 'OPEN3', 'LETGO', 'HOLDS_A', 'FALL_A', 'FALL_B', 'FALL_C', 'REWIND', 'REWOUND', 'HINT3', 'CLEAR', 'PAUSE', 'CHOICE2', 'CHOICE5', 'FREE_INTRO', 'SAVED', 'HOUSE_FREE', 'END1', 'END6', 'WAITED_MOMMY', 'CAME_LUKE', 'TIP_DRAG', 'TIP_LEVER']) assert.ok(LINES[k], k);
  for (const n of [1, 2, 3, 4, 5]) assert.ok(LINES[`CARD${n}`] && LINES[`REST${n}`], `sheet ${n}`);
  for (const p of PUZZLES) assert.ok(STREET_LINES[p.id], `street line for ${p.id}`);
});

test('Rivet never speaks', () => { for (const l of Object.values(LINES)) assert.notEqual(l.who, 'rivet'); });
