import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { portrait } from '../src/kit/wood.js';
import { GRID_H, GRID_W, JOBS, buildSample, jobById } from '../src/games/brick-yard/jobs.js';
import { IPAD_VIEWS, MIN_TAP, cardBox, controlBox } from '../src/games/brick-yard/layout.js';
import {
  canLose,
  freshProgress,
  gestureAction,
  jobOpen,
  nextJobId,
  noteHold,
} from '../src/games/brick-yard/logic.js';
import { mountGame } from '../src/games/brick-yard/play.js';
import {
  KINDS,
  liftPiece,
  placePiece,
  restore,
  runTrial,
} from '../src/games/brick-yard/physics.js';
import { games } from '../src/games/registry.js';
import { freshSession, loadSession, parseSave, saveSession } from '../src/games/brick-yard/save.js';

const rootDir = new URL('../src/games/brick-yard/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function narrowTower() {
  return [0, 1, 2, 3].map((y) => ({ id: `n${y}`, kind: 'block', x: 3, y, turn: 0 }));
}

test('the hub lists Brick Yard once, just before Band Room', () => {
  const hits = games.filter((game) => game.id === 'brick-yard');
  assert.equal(hits.length, 1);
  const yard = games.findIndex((game) => game.id === 'brick-yard');
  assert.equal(hits[0].name, 'Build');
  assert.equal(hits[0].tone, 'oak');
  assert.match(String(hits[0].load), /brick-yard\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#C9A77C/);
  assert.match(metaSource, /#C98A6A/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti|lego|stud/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /yard/);
  assert.match(gameSource, /brick/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over|lego/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle|confetti/i);
});

test('save and load keep finished jobs, and junk cannot invent a build', () => {
  assert.equal(parseSave('nope').progress.done.length, 0);
  assert.equal(parseSave(null).progress.pins.length, 0);
  assert.deepEqual(parseSave('[]'), freshSession());
  const junk = parseSave(JSON.stringify({
    done: ['nope', 'perch', 'perch', 4],
    pins: ['strong-base', 'nope', 'strong-base'],
    seenPins: 'later',
    coins: 40,
    free: [
      { kind: 'rocket', x: 0, y: 0 },
      { kind: 'block', x: -2, y: 0 },
      { id: 'ok', kind: 'block', x: 1, y: 1, turn: 1 },
    ],
    drafts: {
      lookout: [
        { id: 'a', kind: 'block', x: 0, y: 0 },
        { id: 'a', kind: 'block', x: 0, y: 0 },
        { kind: 'wheel', x: 2, y: 0 },
      ],
      nope: [{ kind: 'block', x: 1, y: 1 }],
    },
  }));
  assert.deepEqual(junk.progress.done, ['perch']);
  assert.deepEqual(junk.progress.pins, ['strong-base']);
  assert.deepEqual(junk.progress.seenPins, []);
  assert.equal(junk.progress.free.length, 1);
  assert.equal(junk.progress.free[0].kind, 'block');
  assert.equal(junk.progress.free[0].turn, 1);
  assert.equal(junk.drafts.lookout.length, 1);
  assert.equal(junk.drafts.nope, undefined);
  assert.equal(junk.progress.coins, undefined);

  const store = memory();
  const progress = {
    ...freshProgress(),
    done: ['perch', 'lookout'],
    pins: ['strong-base'],
    free: [{ id: 'f1', kind: 'beam', x: 2, y: 0, turn: 0 }],
  };
  saveSession({
    progress,
    drafts: { bridge: [{ id: 'd1', kind: 'long', x: 2, y: 0, turn: 0 }] },
  }, store);
  const loaded = loadSession(store);
  assert.deepEqual(loaded.progress.done, ['perch', 'lookout']);
  assert.deepEqual(loaded.progress.pins, ['strong-base']);
  assert.equal(loaded.progress.free[0].kind, 'beam');
  assert.equal(loaded.drafts.bridge[0].kind, 'long');
});

test('every job can hold, a narrow tower only wobbles, and nothing is a loss', () => {
  assert.equal(canLose(), false);
  assert.deepEqual(freshProgress().done, []);
  for (const job of JOBS) {
    assert.equal(jobOpen(freshProgress(), job.id), job.id === 'perch', job.id);
    const trial = runTrial(job, buildSample(job));
    assert.equal(trial.outcome, 'holds', job.id);
    assert.equal(trial.hint, null, job.id);
    assert.ok(trial.frames.length >= 1, job.id);
  }
  const lookout = jobById('lookout');
  const before = narrowTower();
  const snapshot = before.map((piece) => ({ ...piece }));
  const tipped = runTrial(lookout, before);
  assert.equal(tipped.outcome, 'wobbles');
  assert.equal(tipped.hint, 'base');
  assert.equal(tipped.wide, false);
  assert.deepEqual(before, snapshot);
  assert.deepEqual(restore(snapshot).map((piece) => piece.y), snapshot.map((piece) => piece.y));
  const pile = tipped.frames.at(-1).pieces;
  assert.equal(pile.length, before.length);
  for (const piece of pile) {
    const kind = KINDS[piece.kind];
    assert.ok(piece.y >= 0 && piece.y + kind.h <= GRID_H, `${piece.id} stays on the table`);
    assert.ok(piece.x >= 0 && piece.x + kind.w <= GRID_W, `${piece.id} stays in the picture`);
  }
  assert.ok(pile.some((piece) => Math.abs(piece.tilt) > 24), 'the pile leans over');
  const empty = runTrial(lookout, []);
  assert.equal(empty.outcome, 'wobbles');
  assert.match(empty.hint, /higher/);
  const oneSide = runTrial(jobById('bridge'), [{ id: 'b', kind: 'beam', x: 2, y: 0, turn: 0 }]);
  assert.equal(oneSide.outcome, 'wobbles');
  assert.equal(oneSide.hint, 'span');
  const bareArm = runTrial(jobById('crane'), [{ id: 'arm', kind: 'long', x: 2, y: 2, turn: 0 }]);
  assert.equal(bareArm.outcome, 'wobbles');
  assert.equal(bareArm.hint, 'balance');
  const flat = runTrial(jobById('marble'), []);
  assert.equal(flat.outcome, 'wobbles');
  assert.equal(flat.hint, 'slope');
  const free = runTrial(jobById('free'), []);
  assert.equal(free.outcome, 'holds');
  for (const name of [tipped.outcome, empty.outcome, oneSide.outcome, bareArm.outcome, 'holds']) {
    assert.doesNotMatch(name, /fail|lost|miss|gameover|wrong/);
  }
});

test('pins stay quiet, jobs open in order, and a cancelled finger places nothing', () => {
  let progress = freshProgress();
  const perch = noteHold(progress, jobById('perch'), { outcome: 'holds', wide: false });
  progress = perch.progress;
  assert.deepEqual(perch.fresh, []);
  assert.ok(jobOpen(progress, 'lookout'));
  assert.equal(jobOpen(progress, 'house'), false);
  const look = noteHold(progress, jobById('lookout'), { outcome: 'holds', wide: true });
  progress = look.progress;
  assert.deepEqual(look.fresh, ['strong-base']);
  const narrow = noteHold(freshProgress(), jobById('lookout'), { outcome: 'holds', wide: false });
  assert.deepEqual(narrow.fresh, []);
  const wobble = noteHold(progress, jobById('lookout'), { outcome: 'wobbles', wide: true });
  assert.deepEqual(wobble.progress.pins, progress.pins);
  progress = noteHold(progress, jobById('house'), { outcome: 'holds', wide: true }).progress;
  assert.ok(progress.pins.includes('steady-hands'));
  progress = noteHold(progress, jobById('bridge'), { outcome: 'holds', wide: true }).progress;
  assert.ok(progress.pins.includes('bridge-builder'));
  assert.equal(nextJobId(progress), 'garden');
  assert.equal(gestureAction({ cancelled: true, overYard: true, fromTray: true, moved: 40 }), 'none');
  assert.equal(gestureAction({ fromTray: true, overYard: false, moved: 4 }), 'none');
  assert.equal(gestureAction({ fromTray: true, overYard: true, moved: 30 }), 'place');
  assert.equal(gestureAction({ fromTray: false, overYard: true, moved: 4 }), 'return');
  assert.equal(gestureAction({ fromTray: false, overYard: false, moved: 20 }), 'return');
  const park = placePiece([], { id: 'p', kind: 'block', x: 2, y: 0, turn: 0 }, jobById('perch'));
  assert.equal(park.result, 'placed');
  const overlap = placePiece(park.pieces, { id: 'q', kind: 'block', x: 2, y: 0, turn: 0 }, jobById('perch'));
  assert.equal(overlap.result, 'none');
  assert.equal(liftPiece(park.pieces, 'p').length, 0);
});

test('tray buttons, job cards, and the try control stay large on an iPad', () => {
  for (const [width, height, insets] of IPAD_VIEWS) {
    for (const kinds of [4, 9]) {
      const box = controlBox(width, height, insets, kinds);
      assert.ok(box.tray >= MIN_TAP, `tray ${width}x${height} kinds ${kinds}`);
      assert.ok(box.try >= MIN_TAP, `try ${width}x${height}`);
      assert.ok(box.bar >= MIN_TAP, `bar ${width}x${height}`);
      assert.ok(box.cell >= 80, `cell ${width}x${height} ${box.cell}`);
    }
    const cards = cardBox(width, height, insets, 10);
    assert.ok(cards.card >= MIN_TAP, `card ${width}x${height} ${cards.card}`);
  }
});

test('everyone keeps their own hair, and grown-ups stand taller', () => {
  const view = readFileSync(new URL('../src/games/brick-yard/view.js', import.meta.url), 'utf8');
  assert.match(view, /portrait\(/);
  for (const id of Object.keys(CAST)) {
    const svg = portrait(id, { id: `by-${id}` });
    assert.match(svg, new RegExp(CAST[id].hair), id);
    assert.match(svg, new RegExp(SKIN), id);
    assert.doesNotMatch(svg, /#8D5524|#C68642|#FFDBAC|#E0AC69|#F1C27D/i, id);
  }
  assert.match(portrait('mommy', { id: 'by-mommy' }), /height="104"/);
  assert.match(portrait('audrey', { id: 'by-audrey' }), /height="84"/);
});

function createEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    className: '',
    attrs: {},
    dataset: {},
    style: {},
    text: '',
    hidden: false,
    isConnected: true,
    listeners: {},
  };
  const names = () => el.className.split(/\s+/).filter(Boolean);
  el.classList = {
    contains: (name) => names().includes(name),
    add(...list) {
      const set = new Set(names());
      for (const name of list) set.add(name);
      el.className = [...set].join(' ');
    },
    remove(...list) {
      const drop = new Set(list);
      el.className = names().filter((name) => !drop.has(name)).join(' ');
    },
  };
  el.addEventListener = (type, fn) => {
    (el.listeners[type] ||= []).push(fn);
  };
  el.removeEventListener = (type, fn) => {
    el.listeners[type] = (el.listeners[type] || []).filter((item) => item !== fn);
  };
  el.setPointerCapture = () => {};
  el.releasePointerCapture = () => {};
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 570, right: 800, bottom: 570 });
  el.focus = () => {};
  el.appendChild = (child) => {
    child.parent = el;
    child.isConnected = true;
    el.children.push(child);
    return child;
  };
  el.remove = () => {
    if (el.parent) el.parent.children = el.parent.children.filter((child) => child !== el);
    el.parent = null;
    el.isConnected = false;
  };
  Object.defineProperty(el, 'textContent', {
    get() {
      return `${el.text}${el.children.map((child) => child.textContent).join('')}`.trim();
    },
    set(value) {
      el.text = String(value);
      el.children = [];
    },
  });
  Object.defineProperty(el, 'innerHTML', {
    set(html) {
      el.children = parseChildren(String(html));
      for (const child of el.children) child.parent = el;
      el.text = '';
    },
  });
  el.querySelector = (selector) => queryAll(el, selector)[0] || null;
  el.querySelectorAll = (selector) => queryAll(el, selector);
  return el;
}

function applyAttrs(el, raw) {
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw))) {
    const key = match[1];
    if (key === '/') continue;
    const value = match[2] ?? '';
    el.attrs[key] = value;
    if (key === 'class') el.className = value;
    else if (key === 'hidden') el.hidden = true;
    else if (key.startsWith('data-')) {
      const name = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      el.dataset[name] = value;
    }
  }
}

function parseChildren(html) {
  const holder = createEl('div');
  const stack = [holder];
  const re = /<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)([^>]*?)>|([^<]+)/g;
  let match;
  while ((match = re.exec(html))) {
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === match[1].toUpperCase()) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const el = createEl(match[2]);
      applyAttrs(el, match[3] || '');
      stack[stack.length - 1].children.push(el);
      el.parent = stack[stack.length - 1];
      if (!/\/\s*$/.test(match[3] || '')) stack.push(el);
    } else if (match[4] && match[4].trim()) {
      stack[stack.length - 1].text += match[4].trim();
    }
  }
  return holder.children;
}

function selectorMatches(el, selector) {
  let rest = selector;
  const tag = /^[a-zA-Z0-9]+/.exec(rest);
  if (tag) {
    if (el.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  const classes = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((item) => item[1]);
  for (const name of classes) {
    if (!el.classList.contains(name)) return false;
  }
  const attrs = [...rest.matchAll(/\[([A-Za-z0-9_-]+)="([^"]*)"\]/g)];
  for (const [, key, value] of attrs) {
    const have = key.startsWith('data-')
      ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
      : el.attrs[key];
    if (String(have ?? '') !== value) return false;
  }
  return Boolean(tag || classes.length || attrs.length);
}

function queryAll(el, selector) {
  const parts = selector.trim().split(/\s+/);
  let layer = [el];
  for (const part of parts) {
    const next = [];
    const visit = (node) => {
      for (const child of node.children || []) {
        if (selectorMatches(child, part)) next.push(child);
        visit(child);
      }
    };
    for (const node of layer) visit(node);
    layer = next;
  }
  return layer;
}

function hostCount(type) {
  return (globalThis.listeners?.get(type) || []).length;
}

function installHost() {
  const listeners = new Map();
  globalThis.listeners = listeners;
  const add = (type, fn) => {
    const list = listeners.get(type) || [];
    list.push(fn);
    listeners.set(type, list);
  };
  const remove = (type, fn) => {
    listeners.set(type, (listeners.get(type) || []).filter((item) => item !== fn));
  };
  globalThis.addEventListener = add;
  globalThis.removeEventListener = remove;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.document = { createElement: (tag) => createEl(tag) };
  globalThis.localStorage = memory();
  globalThis.performance = { now: () => Date.now() };
}

function fire(el, type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    target: el,
    currentTarget: el,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(el.listeners[type] || [])]) fn(event);
}

test('mount opens the workshop from one tap and destroy drops its listeners', () => {
  installHost();
  const audio = {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() {},
    chime() { this.calls.push('chime'); },
    golden() {},
    ready() { this.calls.push('ready'); },
    celebrate() {},
    pop() {},
  };
  const speech = {
    said: [],
    dead: false,
    speak(text, who = 'narrator') {
      this.said.push({ text, who });
      return Promise.resolve({ how: 'none', done: true });
    },
    prepare() {},
    cancel() {},
    destroy() { this.dead = true; },
  };
  let homes = 0;
  const moveBefore = hostCount('pointermove');
  const cancelBefore = hostCount('pointercancel');
  const root = createEl('div');
  const game = mountGame(root, {
    audio,
    onHome() { homes += 1; },
    speech,
  });
  assert.equal(root.querySelector('.by').dataset.view, 'gate');
  assert.ok(root.querySelector('.by-play'));
  assert.equal(hostCount('pointermove'), moveBefore + 1);
  assert.ok(hostCount('pointercancel') > cancelBefore);

  fire(root.querySelector('.by-play'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.ok(audio.calls.includes('ready'));
  assert.equal(root.querySelector('.by').dataset.view, 'yard');
  assert.equal(root.querySelector('.by').dataset.job, 'perch');
  assert.ok(speech.said.at(-1).text.includes('perch') || speech.said.at(-1).text.includes('bluebird'));

  fire(root.querySelector('.home-btn'), 'pointerdown');
  assert.equal(homes, 1);

  game.destroy();
  assert.equal(speech.dead, true);
  assert.equal(root.querySelector('.by'), null);
  assert.equal(hostCount('pointermove'), moveBefore);
  assert.doesNotThrow(() => game.destroy());
});

test('a narrow tower wobbles, put back keeps the bricks, and dev shortcuts skip the gate', () => {
  installHost();
  const audio = {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() { this.calls.push('tone'); },
    chime() { this.calls.push('chime'); },
    golden() {},
    ready() {},
    celebrate() {},
    pop() {},
  };
  const speech = {
    said: [],
    speak(text) {
      this.said.push(text);
      return Promise.resolve({ how: 'none', done: true });
    },
    prepare() {},
    cancel() {},
    destroy() {},
  };
  const root = createEl('div');
  const game = mountGame(root, { audio, onHome() {}, dev: 'wobble', speech });
  assert.equal(root.querySelector('.by').dataset.view, 'yard');
  assert.equal(root.querySelector('.by').dataset.phase, 'build');
  assert.equal(root.querySelector('.by-yard').dataset.count, '4');
  assert.ok(root.querySelector('.by-try'));
  fire(root.querySelector('.by-try'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.equal(root.querySelector('.by').dataset.phase, 'wobbles');
  assert.match(root.querySelector('.by-line').textContent, /wider base/);
  assert.equal(root.querySelector('.by-play'), null);
  assert.doesNotMatch(root.querySelector('.by-line').textContent, /fail|lost|game over/i);
  fire(root.querySelector('.by-back'), 'pointerdown');
  assert.equal(root.querySelector('.by').dataset.phase, 'build');
  assert.equal(root.querySelector('.by-yard').dataset.count, '4');
  assert.match(speech.said.at(-1), /Back on the table/);
  game.destroy();

  const shelf = createEl('div');
  const cards = mountGame(shelf, { audio, onHome() {}, dev: 'shelf', speech });
  assert.equal(shelf.querySelector('.by').dataset.view, 'shelf');
  assert.ok(shelf.querySelectorAll('.by-card').length >= 10);
  cards.destroy();

  const held = createEl('div');
  const success = mountGame(held, { audio, onHome() {}, dev: 'crossed', speech });
  assert.equal(held.querySelector('.by').dataset.phase, 'holds');
  assert.match(held.querySelector('.by-line').textContent, /holds/i);
  assert.ok(held.querySelector('.by-next'));
  assert.equal(held.querySelector('.by-try'), null);
  success.destroy();
});
