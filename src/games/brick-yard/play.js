import { bindPress, hushPointers } from '../../press.js';
import { brickIcon } from './art.js';
import { JOBS, jobById, buildSample } from './jobs.js';
import { HINTS, LINES, hintLine } from './lines.js';
import {
  PINS,
  freshProgress,
  gestureAction,
  jobOpen,
  markPinsSeen,
  nextJobId,
  noteHold,
} from './logic.js';
import {
  clonePiece,
  gridPoint,
  liftPiece,
  pieceAt,
  placePiece,
  runTrial,
  snapOrigin,
} from './physics.js';
import { loadSession, saveSession } from './save.js';
import { createSpeech } from './speech.js';
import { playClear, playHolds, playKnock, playLift, playPlace, playWobble } from './sound.js';
import { actorTransform, markup, pieceMarkup, pieceTransform } from './view.js';

const NARROW = [0, 1, 2, 3].map((y) => ({ id: `n${y}`, kind: 'block', x: 3, y, turn: 0 }));

/**
 * The workshop. `dev` is a shortcut name from the dev server
 * (`play`, `shelf`, `free`, `pins`, `wobble`, `tipped`, `steady`, `holds`,
 * `crossed`, `done`, or a job id). Production always passes null.
 */
export function mountGame(root, { audio, onHome, dev = null, speech = null } = {}) {
  const voice = speech || createSpeech(audio);
  const host = globalThis.window || globalThis;
  const reduced = host.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const session = loadSession();
  let progress = session.progress || freshProgress();
  let drafts = session.drafts || {};
  let view = 'gate';
  let phase = 'build';
  let jobId = 'perch';
  let job = jobById('perch');
  let pieces = [];
  let selected = null;
  let trial = null;
  let frame = 0;
  let line = LINES.gate;
  let alive = true;
  let seq = 1;
  let raf = 0;
  let clearing = false;
  let clearTimer = 0;
  const pointers = new Map();

  const prepared = [
    ...Object.values(LINES),
    ...Object.values(HINTS),
  ];
  voice.prepare(prepared);

  function stopAnim() {
    if (raf) host.cancelAnimationFrame?.(raf);
    raf = 0;
  }

  function persist() {
    saveSession({ progress, drafts });
  }

  function remember() {
    if (!job) return;
    const saved = pieces.map(clonePiece);
    if (job.id === 'free') progress = { ...progress, free: saved };
    else drafts = { ...drafts, [job.id]: saved };
    persist();
  }

  function piecesFor(id) {
    if (id === 'free') return (progress.free || []).map(clonePiece);
    return (drafts[id] || []).map(clonePiece);
  }

  function freshId() {
    seq += 1;
    return `b${seq}`;
  }

  function actorsAtRest() {
    if (!job || phase !== 'build') return [];
    if (job.cart) return [{ kind: 'cart', x: job.cart.from, y: 0 }];
    if (job.marble) return [{ kind: 'marble', x: job.marble.x, y: job.marble.y }];
    if (job.crane) return [{ kind: 'bucket', x: 6.1, y: 0 }];
    return [];
  }

  function state() {
    return {
      view,
      phase,
      jobId,
      job,
      pieces,
      selected,
      trial,
      frame,
      line,
      progress,
      clearing,
      actors: actorsAtRest(),
    };
  }

  function render() {
    if (!alive) return;
    clearGhosts();
    root.innerHTML = markup(state());
    bind();
  }

  function clearGhosts() {
    for (const drag of pointers.values()) drag.ghost?.remove();
  }

  function hideGhost(drag) {
    drag.ghost?.remove();
    drag.ghost = null;
  }

  function showGhost(event, kind, turn) {
    if (!globalThis.document?.createElement) return null;
    const ghost = document.createElement('div');
    ghost.className = 'by-ghost';
    ghost.innerHTML = brickIcon(kind, turn);
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
    root.appendChild(ghost);
    return ghost;
  }

  function yardRect() {
    const el = root.querySelector?.('.by-yard svg') || root.querySelector?.('.by-yard');
    return el?.getBoundingClientRect?.() || null;
  }

  function overYard(x, y) {
    const rect = yardRect();
    if (!rect) return false;
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function knock() {
    playPlace(audio);
  }

  function dropNew(kind, turn, event) {
    const rect = yardRect();
    if (!rect || !job) return;
    const point = gridPoint(event.clientX || 0, event.clientY || 0, rect);
    const origin = snapOrigin(point.x, point.y, kind);
    const piece = { id: freshId(), kind, turn, ...origin };
    const out = placePiece(pieces, piece, job);
    if (out.result !== 'placed') return;
    pieces = out.pieces;
    selected = null;
    remember();
    knock();
    render();
  }

  function moveExisting(piece, event) {
    const rect = yardRect();
    if (!rect || !job) return;
    const point = gridPoint(event.clientX || 0, event.clientY || 0, rect);
    const origin = snapOrigin(point.x, point.y, piece.kind);
    const out = placePiece(pieces, { ...piece, ...origin }, job);
    if (out.result !== 'placed') return;
    pieces = out.pieces;
    remember();
    knock();
    render();
  }

  function openJob(id, speak) {
    const next = jobById(id) || jobById('perch');
    stopAnim();
    clearing = false;
    job = next;
    jobId = next.id;
    pieces = piecesFor(next.id);
    selected = null;
    trial = null;
    frame = 0;
    phase = 'build';
    view = 'yard';
    line = LINES[next.line] || LINES.free;
    if (speak) voice.speak(line);
    hushPointers(500);
    render();
  }

  function showTrial(result, speak, instant = false) {
    trial = result;
    frame = instant || reduced ? result.frames.length - 1 : 0;
    phase = result.outcome;
    if (result.outcome === 'holds') {
      const noted = noteHold(progress, job, result);
      progress = markPinsSeen(noted.progress, noted.fresh);
      line = job.id === 'free' && pieces.length === 0 ? LINES.ready : LINES.holds;
      playHolds(audio);
    } else {
      line = hintLine(result.hint);
      playWobble(audio);
    }
    if (speak) voice.speak(line);
    persist();
    render();
    if (!instant) animate();
  }

  let heard = -1;

  function paintFrame(snapshot) {
    if (!snapshot) return;
    const svg = root.querySelector?.('.by-svg');
    if (!svg?.querySelector) return;
    for (const piece of snapshot.pieces || []) {
      const el = svg.querySelector(`[data-id="${piece.id}"]`);
      if (el?.setAttribute) el.setAttribute('transform', pieceTransform(piece));
    }
    for (const actor of snapshot.actors || []) {
      const el = svg.querySelector(`[data-actor="${actor.kind}"]`);
      if (el?.setAttribute) el.setAttribute('transform', actorTransform(actor));
    }
    for (const hit of trial?.impacts || []) {
      if (hit.frame > heard && hit.frame <= frame) playKnock(audio, hit.strength);
    }
    heard = frame;
  }

  function animate() {
    stopAnim();
    heard = frame;
    if (!trial || trial.frames.length < 2) return;
    if (reduced) return;
    const step = 1000 / 60;
    const last = trial.frames.length - 1;
    let started = 0;
    const tick = (now) => {
      if (!alive || !trial) return;
      if (!started) started = now;
      const index = Math.max(0, Math.min(last, Math.floor((now - started) / step)));
      if (index !== frame) {
        frame = index;
        try {
          paintFrame(trial.frames[index]);
        } catch {
          // A knock must not freeze the picture.
        }
      }
      if (index < last) raf = host.requestAnimationFrame?.(tick) || 0;
    };
    raf = host.requestAnimationFrame?.(tick) || 0;
  }

  function onTry() {
    if (view !== 'yard' || !job || phase === 'holds') return;
    clearing = false;
    audio.unlockFromGesture();
    showTrial(runTrial(job, pieces), true);
  }

  /** Clear asks once: the first tap turns the button into "Clear all?", the second clears. */
  function onClear() {
    if (view !== 'yard' || phase !== 'build' || !pieces.length) return;
    host.clearTimeout?.(clearTimer);
    if (!clearing) {
      clearing = true;
      clearTimer = host.setTimeout?.(() => {
        clearing = false;
        if (alive) render();
      }, 3000) || 0;
      render();
      return;
    }
    clearing = false;
    pieces = [];
    selected = null;
    remember();
    line = LINES.ready;
    voice.speak(line);
    playClear(audio);
    render();
  }

  /** While a brick is dragged over the table, show where it would snap, and whether it fits. */
  function preview(drag, event) {
    const layer = root.querySelector?.('.by-preview');
    if (!layer) return;
    const x = event.clientX || 0;
    const y = event.clientY || 0;
    if (!overYard(x, y) || !job) {
      layer.innerHTML = '';
      return;
    }
    const point = gridPoint(x, y, yardRect());
    const kind = drag.piece?.kind || drag.kind;
    const origin = snapOrigin(point.x, point.y, kind);
    const piece = drag.piece
      ? { ...drag.piece, ...origin }
      : { id: 'preview', kind, turn: drag.turn, ...origin };
    const fits = placePiece(pieces, piece, job).result === 'placed';
    layer.setAttribute?.('class', `by-preview${fits ? ' is-fit' : ' is-no'}`);
    layer.innerHTML = pieceMarkup(piece);
  }

  function onBack() {
    stopAnim();
    trial = null;
    frame = 0;
    phase = 'build';
    line = LINES.back;
    voice.speak(line);
    render();
  }

  function onNext() {
    audio.unlockFromGesture();
    if (job?.id === 'free') {
      stopAnim();
      view = 'shelf';
      phase = 'build';
      trial = null;
      frame = 0;
      line = LINES.free;
      hushPointers(500);
      render();
      return;
    }
    openJob(nextJobId(progress), true);
  }

  function onPlay() {
    audio.unlockFromGesture();
    audio.ready?.();
    openJob(nextJobId(progress), true);
  }

  function onCard(id) {
    audio.unlockFromGesture();
    if (!jobOpen(progress, id)) {
      line = LINES.later;
      voice.speak(line);
      render();
      return;
    }
    openJob(id, true);
  }

  function onTrayDown(event) {
    if (view !== 'yard' || phase !== 'build') return;
    if (event.cancelable) event.preventDefault();
    audio.unlockFromGesture();
    const kind = event.currentTarget?.dataset?.kind;
    const turn = Number(event.currentTarget?.dataset?.turn || 0);
    if (!kind || event.pointerId == null) return;
    pointers.set(event.pointerId, {
      fromTray: true,
      kind,
      turn,
      x: event.clientX || 0,
      y: event.clientY || 0,
      ghost: showGhost(event, kind, turn),
    });
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onYardDown(event) {
    if (view !== 'yard' || phase !== 'build') return;
    const rect = yardRect();
    if (!rect || event.pointerId == null) return;
    const point = gridPoint(event.clientX || 0, event.clientY || 0, rect);
    const hit = pieceAt(pieces, point.x, point.y);
    if (hit) {
      if (event.cancelable) event.preventDefault();
      audio.unlockFromGesture();
      pointers.set(event.pointerId, {
        fromTray: false,
        piece: hit,
        x: event.clientX || 0,
        y: event.clientY || 0,
        ghost: showGhost(event, hit.kind, hit.turn),
      });
      event.currentTarget.setPointerCapture?.(event.pointerId);
      return;
    }
    if (!selected) return;
    if (event.cancelable) event.preventDefault();
    audio.unlockFromGesture();
    const drag = {
      fromTray: true,
      tapPlace: true,
      kind: selected.kind,
      turn: selected.turn,
      x: event.clientX || 0,
      y: event.clientY || 0,
      ghost: showGhost(event, selected.kind, selected.turn),
    };
    pointers.set(event.pointerId, drag);
    preview(drag, event);
  }

  function onMove(event) {
    const drag = pointers.get(event.pointerId);
    if (!drag?.ghost) return;
    drag.ghost.style.left = `${event.clientX || 0}px`;
    drag.ghost.style.top = `${event.clientY || 0}px`;
    preview(drag, event);
  }

  function onUp(event) {
    const drag = pointers.get(event.pointerId);
    if (!drag) return;
    pointers.delete(event.pointerId);
    hideGhost(drag);
    const layer = root.querySelector?.('.by-preview');
    if (layer) layer.innerHTML = '';
    const moved = Math.hypot((event.clientX || 0) - drag.x, (event.clientY || 0) - drag.y);
    const yard = overYard(event.clientX || 0, event.clientY || 0);
    if (drag.tapPlace && moved < 16 && yard) {
      dropNew(drag.kind, drag.turn, event);
      return;
    }
    const action = gestureAction({
      moved,
      overYard: yard,
      fromTray: drag.fromTray,
      cancelled: false,
    });
    if (action === 'none') {
      if (drag.fromTray && moved < 16) {
        const same = selected?.kind === drag.kind && selected?.turn === drag.turn;
        selected = same ? null : { kind: drag.kind, turn: drag.turn };
        render();
      }
      return;
    }
    if (action === 'return' && drag.piece) {
      pieces = liftPiece(pieces, drag.piece.id);
      remember();
      playLift(audio);
      render();
      return;
    }
    if (action === 'place' && drag.fromTray) dropNew(drag.kind, drag.turn, event);
    else if (action === 'place' && drag.piece) moveExisting(drag.piece, event);
  }

  function onCancel(event) {
    const drag = pointers.get(event.pointerId);
    if (!drag) return;
    pointers.delete(event.pointerId);
    hideGhost(drag);
    gestureAction({ cancelled: true });
  }

  function bind() {
    const press = (selector, fn) => {
      const button = root.querySelector(selector);
      if (!button) return;
      bindPress(button, (event) => {
        audio.unlockFromGesture();
        fn(event);
      });
    };
    press('.home-btn', () => {
      voice.cancel();
      onHome?.();
    });
    press('.by-play', onPlay);
    press('.by-speak', () => {
      voice.cancel();
      voice.speak(line);
    });
    press('.by-cards', () => {
      stopAnim();
      view = view === 'shelf' ? 'yard' : 'shelf';
      if (view === 'yard' && !job) openJob(nextJobId(progress), false);
      line = view === 'shelf' ? LINES.gate : (LINES[job?.line] || line);
      hushPointers(500);
      render();
    });
    press('.by-pins', () => {
      stopAnim();
      view = view === 'pins' ? 'yard' : 'pins';
      line = view === 'pins' ? LINES.pins : (LINES[job?.line] || line);
      hushPointers(500);
      render();
    });
    press('.by-job', () => {
      voice.cancel();
      const said = LINES[job?.line] || line;
      line = said;
      voice.speak(said);
    });
    press('.by-try', onTry);
    press('.by-back', onBack);
    press('.by-clear', onClear);
    press('.by-next', onNext);
    for (const button of root.querySelectorAll('.by-card')) {
      bindPress(button, () => onCard(button.dataset.job));
    }
    for (const button of root.querySelectorAll('.by-brick')) {
      button.addEventListener('pointerdown', onTrayDown);
    }
    const yard = root.querySelector('.by-yard');
    yard?.addEventListener('pointerdown', onYardDown);
  }

  function showSolved(id, sample) {
    const next = jobById(id);
    job = next;
    jobId = next.id;
    pieces = sample.map(clonePiece);
    view = 'yard';
    selected = null;
    showTrial(runTrial(next, pieces), false, true);
  }

  function applyDev(name) {
    if (!name) return;
    if (name === 'done') {
      progress = {
        ...progress,
        done: JOBS.map((item) => item.id),
        pins: PINS.map((pin) => pin.id),
      };
      view = 'shelf';
      line = LINES.holds;
      return;
    }
    if (name === 'shelf' || name === 'cards') {
      view = 'shelf';
      line = LINES.gate;
      return;
    }
    if (name === 'pins' || name === 'badges') {
      view = 'pins';
      line = LINES.pins;
      return;
    }
    if (name === 'wobble') {
      job = jobById('lookout');
      jobId = 'lookout';
      pieces = NARROW.map(clonePiece);
      view = 'yard';
      phase = 'build';
      line = LINES.lookout;
      return;
    }
    if (name === 'tipped') {
      showSolved('lookout', NARROW);
      return;
    }
    if (name === 'steady' || name === 'built') {
      job = jobById('lookout');
      jobId = 'lookout';
      pieces = buildSample(job);
      view = 'yard';
      phase = 'build';
      line = LINES.lookout;
      return;
    }
    if (name === 'holds' || name === 'stood') {
      const id = name === 'stood' ? 'perch' : 'lookout';
      showSolved(id, buildSample(jobById(id)));
      return;
    }
    if (name === 'crossed') {
      showSolved('bridge', buildSample(jobById('bridge')));
      return;
    }
    if (name === 'play') {
      const id = nextJobId(progress);
      job = jobById(id);
      jobId = job.id;
      pieces = piecesFor(job.id);
      view = 'yard';
      phase = 'build';
      line = LINES[job.line];
      return;
    }
    if (jobById(name)) {
      job = jobById(name);
      jobId = job.id;
      pieces = piecesFor(job.id);
      view = 'yard';
      phase = 'build';
      line = LINES[job.line] || LINES.free;
    }
  }

  host.addEventListener?.('pointermove', onMove);
  host.addEventListener?.('pointerup', onUp);
  host.addEventListener?.('pointercancel', onCancel);
  applyDev(dev);
  render();

  return {
    destroy() {
      alive = false;
      host.clearTimeout?.(clearTimer);
      stopAnim();
      clearGhosts();
      pointers.clear();
      voice.destroy();
      host.removeEventListener?.('pointermove', onMove);
      host.removeEventListener?.('pointerup', onUp);
      host.removeEventListener?.('pointercancel', onCancel);
      root.innerHTML = '';
    },
  };
}
