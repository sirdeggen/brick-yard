import { CHAPTERS, JOBS, jobById } from './jobs.js';
import { canLose, placePiece, remaining } from './physics.js';

export { canLose };

export const PINS = [
  { id: 'steady-hands', name: 'Steady Hands', say: 'steady' },
  { id: 'strong-base', name: 'Strong Base', say: 'strong' },
  { id: 'bridge-builder', name: 'Bridge Builder', say: 'builder' },
];

const PIN_IDS = PINS.map((pin) => pin.id);

export function freshProgress() {
  return {
    done: [],
    pins: [],
    seenPins: [],
    free: [],
  };
}

export function jobOpen(progress, id) {
  if (id === 'free') return true;
  const index = JOBS.findIndex((job) => job.id === id);
  if (index < 0) return false;
  if (index === 0) return true;
  return progress.done.includes(JOBS[index - 1].id);
}

export function nextJobId(progress) {
  const next = JOBS.find((job) => !progress.done.includes(job.id));
  return next ? next.id : 'free';
}

export function noteHold(progress, job, trial) {
  if (!job || job.id === 'free' || trial?.outcome !== 'holds') {
    return { progress, fresh: [] };
  }
  const done = progress.done.includes(job.id) ? progress.done.slice() : [...progress.done, job.id];
  const pins = progress.pins.slice();
  const add = (id) => {
    if (!pins.includes(id)) pins.push(id);
  };
  if (done.length >= 3) add('steady-hands');
  if (job.id === 'lookout' && trial.wide) add('strong-base');
  if (job.id === 'bridge') add('bridge-builder');
  const ordered = PIN_IDS.filter((id) => pins.includes(id));
  const fresh = ordered.filter((id) => !progress.pins.includes(id));
  return {
    progress: { ...progress, done, pins: ordered },
    fresh,
  };
}

export function markPinsSeen(progress, ids) {
  const seen = progress.seenPins.slice();
  for (const id of ids) {
    if (PIN_IDS.includes(id) && !seen.includes(id)) seen.push(id);
  }
  return { ...progress, seenPins: seen };
}

/** A drag from the tray places on the table. A cancelled finger places nothing. */
export function gestureAction({ cancelled = false, moved = 0, overYard = false, fromTray = false } = {}) {
  if (cancelled) return 'none';
  if (fromTray) return overYard ? 'place' : 'none';
  if (!overYard) return 'return';
  if (moved < 16) return 'return';
  return 'place';
}

export function trayButtons(job, pieces) {
  if (!job) return [];
  const buttons = [];
  for (const kind of job.kinds) {
    const left = remaining(job, pieces, kind);
    if (job.id !== 'free' && left <= 0) continue;
    if (kind === 'ramp') {
      buttons.push({ kind, turn: 0, left, label: 'Ramp', short: 'Ramp' });
      buttons.push({ kind, turn: 1, left, label: 'Ramp the other way', short: 'Ramp' });
    } else {
      const label = KINDS_NAME[kind] || kind;
      buttons.push({ kind, turn: 0, left, label, short: label === 'Long beam' ? 'Long' : label });
    }
  }
  return buttons;
}

const KINDS_NAME = {
  block: 'Block',
  beam: 'Beam',
  long: 'Long beam',
  plank: 'Plank',
  post: 'Post',
  arch: 'Arch',
  wheel: 'Wheel',
};

export function chapterJobs(id) {
  const chapter = CHAPTERS.find((item) => item.id === id);
  return (chapter?.jobs || []).map((jobId) => jobById(jobId)).filter(Boolean);
}

export function tryPlace(pieces, piece, job) {
  return placePiece(pieces, piece, job);
}
