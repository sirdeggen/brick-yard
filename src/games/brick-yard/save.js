import { FREE_JOB, JOBS, jobById } from './jobs.js';
import { PINS, freshProgress } from './logic.js';
import { KINDS, fits } from './physics.js';

export const SAVE_KEY = 'sparkle-brick-yard';

const JOB_IDS = new Set(JOBS.map((job) => job.id));
const PIN_IDS = new Set(PINS.map((pin) => pin.id));

function whole(value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const n = Math.floor(value);
  if (n < min || n > max) return null;
  return n;
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanIdList(raw, allowed) {
  const ids = [];
  if (!Array.isArray(raw)) return ids;
  for (const id of raw) {
    if (allowed.has(id) && !ids.includes(id)) ids.push(id);
  }
  return [...allowed].filter((id) => ids.includes(id));
}

function cleanPiece(raw, used) {
  const data = plain(raw);
  if (!data || !KINDS[data.kind]) return null;
  const x = whole(data.x, 0, 7);
  const y = whole(data.y, 0, 4);
  if (x == null || y == null) return null;
  let id = typeof data.id === 'string' && data.id.length > 0 && data.id.length < 40 ? data.id : '';
  if (!id || used.has(id)) id = `p${used.size}-${x}-${y}`;
  used.add(id);
  return { id, kind: data.kind, x, y, turn: data.turn === 1 ? 1 : 0 };
}

function cleanPieces(raw, job) {
  const pieces = [];
  const used = new Set();
  if (!Array.isArray(raw) || !job) return pieces;
  for (const item of raw) {
    if (pieces.length >= 24) break;
    const piece = cleanPiece(item, used);
    if (!piece) continue;
    if (job.id !== 'free' && !job.kinds.includes(piece.kind)) continue;
    const count = pieces.filter((item) => item.kind === piece.kind).length;
    if (job.id !== 'free' && count >= (job.tray[piece.kind] || 0)) continue;
    if (!fits(piece, pieces, job)) continue;
    pieces.push(piece);
  }
  return pieces;
}

export function freshSession() {
  return {
    progress: freshProgress(),
    drafts: {},
  };
}

/** Junk, partial, and hostile saves become an empty workshop. Finished jobs stay when they are real. */
export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const body = plain(data.progress) || data;
  const drafts = {};
  const stored = plain(data.drafts) || {};
  for (const id of JOB_IDS) {
    const pieces = cleanPieces(stored[id], jobById(id));
    if (pieces.length) drafts[id] = pieces;
  }
  return {
    progress: {
      done: cleanIdList(body.done, JOB_IDS),
      pins: cleanIdList(body.pins, PIN_IDS),
      seenPins: cleanIdList(body.seenPins, PIN_IDS),
      free: cleanPieces(body.free, FREE_JOB),
    },
    drafts,
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...clean.progress, drafts: clean.drafts }));
  } catch {
    // Private mode and a full disk still leave the workshop playable.
  }
}
