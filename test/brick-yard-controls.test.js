import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { jobById } from '../src/games/brick-yard/jobs.js';
import { freshProgress, trayButtons } from '../src/games/brick-yard/logic.js';
import { markup } from '../src/games/brick-yard/view.js';

function yardState(extra = {}) {
  const job = jobById('lookout');
  return {
    view: 'yard',
    phase: 'build',
    jobId: job.id,
    job,
    pieces: [],
    selected: null,
    trial: null,
    frame: 0,
    line: '',
    progress: freshProgress(),
    clearing: false,
    actors: [],
    ...extra,
  };
}

test('every tray brick names itself and shows how many are left', () => {
  const state = yardState();
  const html = markup(state);
  for (const button of trayButtons(state.job, state.pieces)) {
    assert.match(html, new RegExp(`class="by-brick-name">${button.short}<`), button.kind);
    assert.match(html, new RegExp(`class="by-count" aria-hidden="true">${button.left}<`), button.kind);
  }
  assert.match(html, /class="by-grid"/, 'the grid shows while building');
  assert.match(html, /class="by-preview"/);
  assert.match(html, />Try it</);
  assert.doesNotMatch(html, /by-clear/, 'an empty table has nothing to clear');
});

test('clear asks once, the tip shows for a picked brick, and actions are named', () => {
  const placed = [{ id: 'a', kind: 'block', x: 3, y: 0, turn: 0 }];
  assert.match(markup(yardState({ pieces: placed })), />Clear</);
  assert.match(markup(yardState({ pieces: placed, clearing: true })), />Clear all\?</);
  assert.match(markup(yardState({ selected: { kind: 'block', turn: 0 } })), /Tap the table/);
  assert.match(markup(yardState({ phase: 'wobbles', pieces: placed })), />Put back</);
  const held = markup(yardState({ phase: 'holds', pieces: placed }));
  assert.match(held, />Next</);
  assert.doesNotMatch(held, />Try it</);
  assert.doesNotMatch(held, /by-clear/);
  assert.doesNotMatch(held, /class="by-grid"/);
});

test('a picked brick can be put down with a second tap', () => {
  const play = readFileSync(new URL('../src/games/brick-yard/play.js', import.meta.url), 'utf8');
  assert.match(play, /selected = same \? null :/);
});
