import { GRID_H, GRID_W, jobById } from './jobs.js';
import { KINDS } from './kinds.js';
import { simulate } from './rigid.js';

/**
 * Where a brick may sit on the grid, and the one trial that asks the
 * rigid-body world whether the build stands. Nothing here is a loss.
 */

export { KINDS };

const FREE_CAP = 24;

export function canLose() {
  return false;
}

export function clonePiece(piece) {
  return {
    id: piece.id,
    kind: piece.kind,
    x: piece.x,
    y: piece.y,
    turn: piece.turn === 1 ? 1 : 0,
  };
}

export function cellsOf(piece) {
  const kind = KINDS[piece.kind];
  const cells = [];
  if (!kind) return cells;
  if (piece.kind === 'arch') {
    for (let dy = 0; dy < 2; dy += 1) {
      for (let dx = 0; dx < 3; dx += 1) {
        if (dx === 1 && dy === 0) continue;
        cells.push({ x: piece.x + dx, y: piece.y + dy, foot: dy === 0 });
      }
    }
    return cells;
  }
  for (let dy = 0; dy < kind.h; dy += 1) {
    for (let dx = 0; dx < kind.w; dx += 1) {
      cells.push({ x: piece.x + dx, y: piece.y + dy, foot: dy === 0 });
    }
  }
  return cells;
}

export function footCells(piece) {
  return cellsOf(piece).filter((cell) => cell.foot);
}

export function groundSolid(job, x) {
  if (!job || x < 0 || x >= GRID_W) return false;
  return Boolean(job.ground[x]);
}

function solidsMap(pieces, job) {
  const map = new Map();
  for (let x = 0; x < GRID_W; x += 1) {
    if (groundSolid(job, x)) map.set(`${x},-1`, 'ground');
  }
  for (const piece of job.fixed || []) {
    for (const cell of cellsOf(piece)) map.set(`${cell.x},${cell.y}`, piece.id);
  }
  for (const piece of pieces) {
    for (const cell of cellsOf(piece)) map.set(`${cell.x},${cell.y}`, piece.id);
  }
  return map;
}

function columnSupported(x, y, map) {
  return map.has(`${x},${y - 1}`);
}

export function isSupported(piece, map) {
  const feet = footCells(piece);
  if (!feet.length) return false;
  const supported = feet.filter((cell) => columnSupported(cell.x, cell.y, map));
  if (!supported.length) return false;
  const left = Math.min(...feet.map((cell) => cell.x));
  const right = Math.max(...feet.map((cell) => cell.x));
  if (supported.some((cell) => cell.x === left) && supported.some((cell) => cell.x === right)) return true;
  const com = piece.x + KINDS[piece.kind].w / 2;
  return supported.some((cell) => com >= cell.x && com < cell.x + 1);
}

export function fits(piece, pieces, job) {
  const kind = KINDS[piece.kind];
  if (!kind || !job) return false;
  if (piece.x < 0 || piece.y < 0) return false;
  if (piece.x + kind.w > GRID_W || piece.y + kind.h > GRID_H) return false;
  const taken = new Set();
  for (const other of [...(job.fixed || []), ...pieces]) {
    if (other.id === piece.id) continue;
    for (const cell of cellsOf(other)) taken.add(`${cell.x},${cell.y}`);
  }
  return cellsOf(piece).every((cell) => !taken.has(`${cell.x},${cell.y}`));
}

export function remaining(job, pieces, kind) {
  if (!job || !KINDS[kind]) return 0;
  if (job.id === 'free') return pieces.length >= FREE_CAP ? 0 : 1;
  const have = pieces.filter((piece) => piece.kind === kind).length;
  return Math.max(0, (job.tray[kind] || 0) - have);
}

export function placePiece(pieces, piece, job) {
  if (!piece || !KINDS[piece.kind]) return { pieces, result: 'none' };
  const next = pieces.filter((item) => item.id !== piece.id);
  const fromBoard = pieces.some((item) => item.id === piece.id);
  if (!fromBoard && remaining(job, next, piece.kind) <= 0) return { pieces, result: 'none' };
  const placed = clonePiece(piece);
  if (!fits(placed, next, job)) return { pieces, result: 'none' };
  return { pieces: [...next, placed], result: 'placed' };
}

export function liftPiece(pieces, id) {
  return pieces.filter((piece) => piece.id !== id);
}

function topPiece(pieces, col, row) {
  let found = null;
  for (const piece of pieces) {
    if (!cellsOf(piece).some((cell) => cell.x === col && cell.y === row)) continue;
    if (!found || piece.y >= found.y) found = piece;
  }
  return found;
}

/** The brick under a finger, with a little slop so a near miss still counts. */
export function pieceAt(pieces, x, y) {
  const direct = topPiece(pieces, Math.floor(x), Math.floor(y));
  if (direct) return direct;
  let found = null;
  for (const piece of pieces) {
    const near = cellsOf(piece).some((cell) => {
      const dx = x - (cell.x + 0.5);
      const dy = y - (cell.y + 0.5);
      return dx * dx + dy * dy <= 0.72 * 0.72;
    });
    if (!near) continue;
    if (!found || piece.y >= found.y) found = piece;
  }
  return found;
}

/** Map a finger on the yard SVG into grid space. y grows up from the table. */
export function gridPoint(clientX, clientY, rect) {
  const width = rect?.width || 1;
  const height = rect?.height || 1;
  const gridPortion = GRID_H / (GRID_H + 0.7);
  const gx = ((clientX - (rect?.left || 0)) / width) * GRID_W;
  const relY = (clientY - (rect?.top || 0)) / height;
  const gy = GRID_H - (relY / gridPortion) * GRID_H;
  return { x: gx, y: gy };
}

export function snapOrigin(x, y, kind) {
  const size = KINDS[kind] || KINDS.block;
  return {
    x: Math.round(x - size.w / 2),
    y: Math.round(y - size.h / 2),
  };
}

function heightOf(pieces) {
  let top = 0;
  for (const piece of pieces) top = Math.max(top, piece.y + KINDS[piece.kind].h);
  return top;
}

function shelterOk(job, pieces) {
  const room = job.goal.room || [];
  for (const x of room) {
    if (pieces.some((piece) => cellsOf(piece).some((cell) => cell.x === x && cell.y === 0))) return false;
  }
  return pieces.some((piece) => {
    const cols = new Set(cellsOf(piece).filter((cell) => cell.y >= job.goal.roof).map((cell) => cell.x));
    return room.every((x) => cols.has(x));
  });
}

function openingOk(job, pieces) {
  const path = job.goal.path || [];
  for (const x of path) {
    if (pieces.some((piece) => cellsOf(piece).some((cell) => cell.x === x && cell.y === 0))) return false;
  }
  return pieces.some((piece) => cellsOf(piece).some((cell) => path.includes(cell.x) && cell.y >= 1));
}

function goalOk(job, pieces, actorOk) {
  const goal = job.goal || { type: 'free' };
  if (goal.type === 'free') return true;
  if (goal.type === 'height') return heightOf(pieces) >= goal.n;
  if (goal.type === 'shelter') return shelterOk(job, pieces);
  if (goal.type === 'opening') return openingOk(job, pieces);
  if (goal.type === 'cross' || goal.type === 'marble' || goal.type === 'wheels' || goal.type === 'crane') return actorOk;
  return false;
}

function baseWidth(pieces, job) {
  const cols = new Set();
  for (const piece of pieces) {
    if (piece.y !== 0) continue;
    for (const cell of footCells(piece)) {
      if (groundSolid(job, cell.x)) cols.add(cell.x);
    }
  }
  return cols.size;
}

/**
 * Ask the rigid-body world to try the build. `outcome` is `holds` or `wobbles`.
 * The pieces passed in are not changed.
 */
export function runTrial(job, pieces) {
  const input = pieces.map(clonePiece);
  if (!job) {
    return { outcome: 'wobbles', hint: 'support', wide: false, frames: [{ pieces: [], actors: [] }], impacts: [] };
  }
  if (job.goal?.type === 'free' && input.length === 0) {
    return { outcome: 'holds', hint: null, wide: false, frames: [{ pieces: [], actors: [] }], impacts: [] };
  }
  const sim = simulate(job, input);
  const standing = input.filter((piece) => !(sim.fallenIds || []).includes(piece.id));
  let hint = null;
  if (sim.failed === 'tipped') hint = job.hint.base;
  else if (sim.failed === 'dropped') hint = job.hint.support;
  else if (sim.failed === 'actor') hint = sim.actorHint || job.hint.actor || job.hint.goal;
  else if (!goalOk(job, input, true)) hint = job.hint.goal;
  const holds = !hint;
  const frames = sim.frames?.length
    ? sim.frames
    : [{ pieces: input.map((piece) => ({ ...piece, tilt: 0 })), actors: [] }];
  return {
    outcome: holds ? 'holds' : 'wobbles',
    hint: holds ? null : hint,
    wide: baseWidth(standing, job) >= 2,
    frames,
    impacts: sim.impacts || [],
  };
}

export function restore(snapshot) {
  return snapshot.map(clonePiece);
}

export function jobOrFree(id) {
  return jobById(id);
}

