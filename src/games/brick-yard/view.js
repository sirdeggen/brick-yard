import { VOICE_CREDIT } from '../../sound.js';
import { PALETTE, portrait } from '../../kit/wood.js';
import { BACK, CARDS, CLEAR, HOME, NEXT, PIN, SPEAKER, TRY, brickIcon, cardSvg, gateArt } from './art.js';
import { CHAPTERS, GRID_H, GRID_W, JOBS } from './jobs.js';
import { LINES } from './lines.js';
import { PINS, jobOpen, trayButtons } from './logic.js';
import { KINDS, cellsOf } from './physics.js';

const INK = PALETTE.walnut;
const FILL = {
  block: PALETTE.clay,
  beam: PALETTE.oak,
  long: PALETTE.birch,
  plank: PALETTE.sage,
  post: PALETTE.sky,
  arch: PALETTE.oak,
  ramp: PALETTE.ochre,
  wheel: PALETTE.walnut,
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

function sy(y, h = 0) {
  return GRID_H - (y + h);
}

function num(value) {
  return Math.round(value * 100) / 100;
}

/** Center of a brick in the yard SVG, then its lean. The shape itself is drawn at 0,0. */
export function pieceTransform(piece) {
  const kind = KINDS[piece.kind];
  if (!kind) return '';
  const cx = piece.x + kind.w / 2;
  const cy = GRID_H - (piece.y + kind.h / 2);
  return `translate(${num(cx)} ${num(cy)}) rotate(${num(piece.tilt || 0)})`;
}

export function actorTransform(actor) {
  if (!actor) return '';
  if (actor.kind === 'marble' || actor.kind === 'bucket') {
    return `translate(${num(actor.x)} ${num(GRID_H - actor.y)})`;
  }
  const drop = actor.fell ? 0.28 : 0;
  return `translate(${num(actor.x)} ${num(GRID_H - actor.y + drop)})`;
}

/** A wooden block centered on 0,0. y grows down, the same way the yard SVG does. */
function woodFace(w, h, fill) {
  const rx = Math.min(0.1, w / 4, h / 4);
  const lip = Math.min(0.16, h * 0.26);
  const cap = Math.min(0.16, w * 0.18);
  return `
    <ellipse cx="0.04" cy="${h / 2 + 0.07}" rx="${w * 0.4}" ry="0.075" fill="${INK}" opacity="0.16"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="url(#by-grain)"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${lip}" rx="${rx}" fill="#ffffff" opacity="0.38"/>
    <rect x="${w / 2 - cap}" y="${-h / 2 + 0.04}" width="${cap - 0.02}" height="${h - 0.08}" rx="${rx * 0.6}" fill="${INK}" opacity="0.13"/>
    <path d="M${-w / 2 + 0.08} ${-h / 2 + h * 0.42} H${w / 2 - cap - 0.04}" fill="none" stroke="${INK}" stroke-opacity="0.22" stroke-width="0.02"/>
    <path d="M${-w / 2 + 0.12} ${-h / 2 + h * 0.62} H${w / 2 - cap - 0.08}" fill="none" stroke="${PALETTE.oak}" stroke-opacity="0.35" stroke-width="0.016"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${INK}" stroke-width="0.035"/>
  `;
}

function woodShape(piece, kind) {
  const fill = FILL[piece.kind] || FILL.block;
  const w = kind.w - 0.06;
  const h = kind.h - 0.06;
  if (piece.kind === 'wheel') {
    return `
      <ellipse cx="0.03" cy="0.42" rx="0.32" ry="0.07" fill="${INK}" opacity="0.16"/>
      <circle r="0.4" fill="${PALETTE.walnut}"/>
      <circle r="0.4" fill="url(#by-grain)"/>
      <circle r="0.3" fill="none" stroke="${PALETTE.birch}" stroke-width="0.045" opacity="0.85"/>
      <path d="M0 -0.22 V0.22 M-0.22 0 H0.22" stroke="${PALETTE.birch}" stroke-width="0.04" stroke-linecap="round"/>
      <circle r="0.12" fill="${PALETTE.birch}"/>
      <circle cx="-0.12" cy="-0.14" r="0.08" fill="#ffffff" opacity="0.4"/>
      <circle r="0.4" fill="none" stroke="${INK}" stroke-width="0.035"/>
    `;
  }
  if (piece.kind === 'ramp') {
    const left = piece.turn === 1 ? h * 0.34 : -h / 2;
    const right = piece.turn === 1 ? -h / 2 : h * 0.34;
    const points = `${-w / 2},${h / 2} ${w / 2},${h / 2} ${w / 2},${right} ${-w / 2},${left}`;
    return `
      <polygon points="${points}" fill="${fill}"/>
      <polygon points="${points}" fill="url(#by-grain)"/>
      <polygon points="${-w / 2 + 0.08},${left + 0.08} ${w / 2 - 0.08},${right + 0.08} ${w / 2 - 0.08},${right + 0.16} ${-w / 2 + 0.08},${left + 0.16}" fill="#ffffff" opacity="0.35"/>
      <polygon points="${points}" fill="none" stroke="${INK}" stroke-width="0.035" stroke-linejoin="round"/>
    `;
  }
  if (piece.kind === 'arch') {
    return `
      <g transform="translate(-1 0.5)">${woodFace(0.9, 0.9, fill)}</g>
      <g transform="translate(1 0.5)">${woodFace(0.9, 0.9, fill)}</g>
      <g transform="translate(0 -0.5)">${woodFace(2.86, 0.9, fill)}</g>
    `;
  }
  return woodFace(w, h, fill);
}

export function pieceMarkup(piece) {
  const kind = KINDS[piece.kind];
  if (!kind) return '';
  const id = piece.id ? ` data-id="${esc(piece.id)}"` : '';
  return `<g class="by-piece"${id} transform="${pieceTransform(piece)}">${woodShape(piece, kind)}</g>`;
}

function actorMarkup(actor) {
  if (!actor) return '';
  const spin = actorTransform(actor);
  if (actor.kind === 'marble') {
    return `
      <g class="by-actor" data-actor="marble" transform="${spin}">
        <circle r="0.2" fill="${PALETTE.ochre}"/>
        <circle r="0.2" fill="url(#by-grain)"/>
        <circle cx="-0.06" cy="-0.07" r="0.06" fill="#ffffff" opacity="0.55"/>
        <circle r="0.2" fill="none" stroke="${INK}" stroke-width="0.03"/>
      </g>`;
  }
  if (actor.kind === 'bucket') {
    return `
      <g class="by-actor" data-actor="bucket" transform="${spin}">
        <path d="M-0.22 -0.16 H0.22 L0.16 0.2 H-0.16 Z" fill="${PALETTE.clay}" stroke="${INK}" stroke-width="0.03" stroke-linejoin="round"/>
        <path d="M-0.16 -0.16 H0.16" stroke="#ffffff" stroke-opacity="0.45" stroke-width="0.03"/>
        <path d="M-0.18 -0.2 H0.18" fill="none" stroke="${INK}" stroke-width="0.03" stroke-linecap="round"/>
      </g>`;
  }
  return `
    <g class="by-actor" data-actor="cart" transform="${spin}">
      <rect x="0.08" y="-0.62" width="1.05" height="0.36" rx="0.08" fill="${PALETTE.clay}"/>
      <rect x="0.08" y="-0.62" width="1.05" height="0.1" rx="0.05" fill="#ffffff" opacity="0.28"/>
      <rect x="0.08" y="-0.62" width="1.05" height="0.36" rx="0.08" fill="none" stroke="${INK}" stroke-width="0.03"/>
      <circle cx="0.32" cy="-0.18" r="0.16" fill="${INK}"/>
      <circle cx="0.88" cy="-0.18" r="0.16" fill="${INK}"/>
      <circle cx="0.32" cy="-0.18" r="0.05" fill="${PALETTE.birch}"/>
      <circle cx="0.88" cy="-0.18" r="0.05" fill="${PALETTE.birch}"/>
    </g>
  `;
}

function cellTaken(pieces, x, y) {
  return pieces.some((piece) => cellsOf(piece).some((cell) => cell.x === x && cell.y === y));
}

function scenery(job, pieces) {
  const parts = [];
  const floor = GRID_H + 0.7;
  parts.push(`<rect x="0" y="0" width="8" height="${floor}" fill="${PALETTE.paper}"/>`);
  parts.push(`<rect x="0" y="0" width="8" height="2.4" fill="url(#by-sky)"/>`);
  parts.push(`
    <g>
      <rect x="6.4" y="0.12" width="1.28" height="0.78" rx="0.06" fill="${PALETTE.oak}"/>
      <rect x="6.5" y="0.2" width="1.08" height="0.58" fill="${PALETTE.sky}" opacity="0.55"/>
      <rect x="6.5" y="0.2" width="1.08" height="0.16" fill="#ffffff" opacity="0.28"/>
      <path d="M7.04 0.2 V0.78 M6.5 0.49 H7.58" stroke="${PALETTE.oak}" stroke-width="0.035"/>
      <rect x="6.32" y="0.86" width="1.44" height="0.08" rx="0.03" fill="${PALETTE.walnut}" opacity="0.55"/>
    </g>`);
  parts.push(`
    <ellipse cx="4" cy="4.62" rx="2.7" ry="0.46" fill="${PALETTE.sage}" opacity="0.34"/>
    <ellipse cx="4" cy="4.6" rx="2.15" ry="0.28" fill="${PALETTE.birch}" opacity="0.28"/>
    <ellipse cx="4" cy="4.62" rx="2.7" ry="0.46" fill="none" stroke="${PALETTE.oak}" stroke-width="0.028" opacity="0.55"/>
  `);
  for (let x = 0; x < GRID_W; x += 1) {
    if (job.ground[x]) continue;
    parts.push(`
      <path d="M${x + 0.02} 4.86
        C${x + 0.18} 5.22 ${x + 0.82} 5.28 ${x + 0.98} 4.88
        C${x + 0.9} 5.48 ${x + 0.68} 5.58 ${x + 0.5} 5.5
        C${x + 0.28} 5.58 ${x + 0.08} 5.42 ${x + 0.02} 4.86 Z" fill="${PALETTE.sky}"/>
      <path d="M${x + 0.18} 5.1 Q${x + 0.5} 4.98 ${x + 0.82} 5.12" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="0.028" stroke-linecap="round"/>
      <path d="M${x + 0.24} 5.28 Q${x + 0.5} 5.18 ${x + 0.76} 5.3" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.02" stroke-linecap="round"/>
    `);
  }
  let run = null;
  for (let x = 0; x <= GRID_W; x += 1) {
    const solid = x < GRID_W && job.ground[x];
    if (solid && run == null) run = x;
    if (!solid && run != null) {
      const w = x - run;
      parts.push(`
        <rect x="${run}" y="5.04" width="${w}" height="0.4" fill="${PALETTE.oak}"/>
        <rect x="${run}" y="5.04" width="${w}" height="0.4" fill="url(#by-grain)"/>
        <rect x="${run}" y="4.96" width="${w}" height="0.14" fill="${PALETTE.birch}"/>
        <rect x="${run}" y="4.96" width="${w}" height="0.14" fill="url(#by-grain)"/>
        <rect x="${run}" y="4.96" width="${w}" height="0.035" fill="#ffffff" opacity="0.42"/>
        <rect x="${run}" y="5.36" width="${w}" height="0.08" fill="${PALETTE.walnut}" opacity="0.28"/>
      `);
      run = null;
    }
  }
  for (let x = 0; x < GRID_W; x += 1) {
    if (!job.ground[x]) continue;
    const leftGap = x > 0 && !job.ground[x - 1];
    const rightGap = x < GRID_W - 1 && !job.ground[x + 1];
    if (leftGap || rightGap) {
      const cx = leftGap ? x + 0.22 : x + 0.78;
      parts.push(`<ellipse cx="${cx}" cy="4.92" rx="0.16" ry="0.08" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.025"/>`);
    }
  }
  if (job.id === 'perch') {
    const feet = sy(job.goal.n, 0);
    parts.push(`
      <g transform="translate(7.25 ${feet - 0.42})">
        <ellipse cx="0.04" cy="0.06" rx="0.2" ry="0.13" fill="${PALETTE.sky}" stroke="${INK}" stroke-width="0.025"/>
        <circle cx="-0.14" cy="-0.02" r="0.09" fill="${PALETTE.sky}" stroke="${INK}" stroke-width="0.025"/>
        <circle cx="-0.17" cy="-0.04" r="0.016" fill="${INK}"/>
        <path d="M-0.22 -0.01 L-0.36 0.02 L-0.22 0.05 Z" fill="${PALETTE.ochre}" stroke="${INK}" stroke-width="0.018" stroke-linejoin="round"/>
        <path d="M0.16 0.02 L0.34 -0.08 L0.32 0.08 Z" fill="${PALETTE.sky}" stroke="${INK}" stroke-width="0.02" stroke-linejoin="round"/>
        <path d="M-0.02 0.06 Q0.08 0.14 0.14 0.04" fill="none" stroke="${INK}" stroke-width="0.016"/>
        <path d="M-0.06 0.18 L-0.08 0.28 M0.08 0.18 L0.1 0.28" stroke="${INK}" stroke-width="0.02" stroke-linecap="round"/>
      </g>`);
  }
  if (job.id === 'lookout') {
    parts.push(`<path d="M0.35 ${sy(4)} H6.15" fill="none" stroke="${INK}" stroke-width="0.03" stroke-dasharray="0.16 0.12" stroke-linecap="round" opacity="0.7"/>`);
  }
  if (job.goal?.type === 'shelter') {
    for (const x of job.goal.room) {
      if (cellTaken(pieces, x, 0)) continue;
      const cx = x + 0.5;
      const hy = sy(0, 0.22);
      parts.push(`
        <g transform="translate(${cx} ${hy})">
          <ellipse cx="0" cy="0.06" rx="0.2" ry="0.1" fill="${PALETTE.oak}" stroke="${INK}" stroke-width="0.025"/>
          <path d="M-0.1 0 L-0.14 -0.1 M-0.02 -0.02 L-0.04 -0.12 M0.06 -0.02 L0.08 -0.12" stroke="${INK}" stroke-width="0.018" stroke-linecap="round"/>
          <circle cx="0.12" cy="0.02" r="0.055" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.02"/>
          <circle cx="0.135" cy="0.01" r="0.012" fill="${INK}"/>
          <circle cx="-0.08" cy="0.12" r="0.025" fill="${PALETTE.walnut}"/>
          <circle cx="0.02" cy="0.13" r="0.025" fill="${PALETTE.walnut}"/>
        </g>`);
    }
  }
  if (job.goal?.type === 'opening') {
    for (const x of job.goal.path) {
      if (cellTaken(pieces, x, 0)) continue;
      const cx = x + 0.5;
      const ly = sy(0, 0.16);
      parts.push(`
        <g transform="translate(${cx} ${ly})">
          <ellipse cx="0" cy="0.08" rx="0.16" ry="0.1" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.025"/>
          <circle cx="0.02" cy="-0.06" r="0.07" fill="${PALETTE.skin}" stroke="${INK}" stroke-width="0.02"/>
          <ellipse cx="-0.04" cy="-0.12" rx="0.03" ry="0.04" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.015"/>
          <ellipse cx="0.06" cy="-0.11" rx="0.025" ry="0.035" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.015"/>
          <circle cx="-0.005" cy="-0.06" r="0.01" fill="${INK}"/>
          <circle cx="0.04" cy="-0.055" r="0.01" fill="${INK}"/>
        </g>`);
    }
  }
  if (job.marble) {
    const cup = Math.floor(job.marble.cup);
    const cupY = sy(0, 0.42);
    parts.push(`
      <path d="M${cup + 0.12} ${cupY + 0.08}
        H${cup + 0.88}
        L${cup + 0.74} ${cupY + 0.4}
        H${cup + 0.26} Z" fill="${PALETTE.birch}" stroke="${INK}" stroke-width="0.03" stroke-linejoin="round"/>
      <path d="M${cup + 0.2} ${cupY + 0.14} H${cup + 0.8}" stroke="#ffffff" stroke-opacity="0.5" stroke-width="0.025" stroke-linecap="round"/>
    `);
  }
  if (job.wheels) {
    const barn = sy(0, 1.15);
    parts.push(`
      <g transform="translate(7.5 ${barn + 0.55})">
        ${woodFace(0.86, 1.05, PALETTE.oak)}
      </g>
      <path d="M7.15 ${barn} H7.85" stroke="${INK}" stroke-width="0.035" stroke-linecap="round"/>
    `);
  }
  return parts.join('');
}

/** Faint cell lines, so a brick's landing spot is easy to judge. Only while building. */
function gridLines() {
  const lines = [];
  for (let x = 1; x < GRID_W; x += 1) lines.push(`M${x} 0 V${GRID_H}`);
  for (let y = 1; y < GRID_H; y += 1) lines.push(`M0 ${y} H${GRID_W}`);
  return `<path class="by-grid" d="${lines.join(' ')}" fill="none" stroke="${INK}" stroke-width="0.02" opacity="0.14"/>`;
}

function yardDefs() {
  return `
    <defs>
      <linearGradient id="by-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${PALETTE.sky}" stop-opacity="0.34"/>
        <stop offset="1" stop-color="${PALETTE.sky}" stop-opacity="0"/>
      </linearGradient>
      <pattern id="by-grain" width="0.28" height="0.18" patternUnits="userSpaceOnUse">
        <path d="M0 0.05 Q0.14 0.02 0.28 0.05" fill="none" stroke="${INK}" stroke-opacity="0.28" stroke-width="0.016"/>
        <path d="M0 0.12 Q0.14 0.09 0.28 0.12" fill="none" stroke="${PALETTE.oak}" stroke-opacity="0.4" stroke-width="0.012"/>
      </pattern>
    </defs>`;
}

export function yardSvg(job, pieces, actors, building = false) {
  const fixed = (job.fixed || []).map((piece) => pieceMarkup({ ...piece, id: piece.id || `fixed-${piece.x}-${piece.y}` })).join('');
  const bricks = pieces.map((piece) => pieceMarkup(piece)).join('');
  const moving = (actors || []).map((actor) => actorMarkup(actor)).join('');
  return `
    <svg class="by-svg" viewBox="0 0 ${GRID_W} ${GRID_H + 0.7}" preserveAspectRatio="xMidYMax meet">
      ${yardDefs()}
      ${scenery(job, pieces)}
      ${building ? gridLines() : ''}
      ${fixed}
      ${bricks}
      ${moving}
      ${building ? '<g class="by-preview"></g>' : ''}
    </svg>
  `;
}

function tray(state) {
  if (state.view !== 'yard') return '';
  const buttons = trayButtons(state.job, state.pieces);
  const building = state.phase === 'build';
  const bricks = buttons.map((button) => {
    const on = state.selected?.kind === button.kind && state.selected?.turn === button.turn;
    const count = state.job.id === 'free' ? '' : `<span class="by-count" aria-hidden="true">${button.left}</span>`;
    return `
      <button class="by-brick${on ? ' is-on' : ''}" type="button" data-kind="${button.kind}" data-turn="${button.turn}" aria-label="${esc(button.label)}" aria-pressed="${on}"${building ? '' : ' disabled'}>
        <span class="by-brick-art">${brickIcon(button.kind, button.turn)}</span>
        <span class="by-brick-name">${esc(button.short || button.label)}</span>
        ${count}
      </button>
    `;
  }).join('');
  const action = (cls, label, icon, extra = '') => `
    <button class="by-act ${cls}" type="button" aria-label="${esc(label)}"${extra}>${icon}<span>${esc(label)}</span></button>
  `;
  const clear = building && state.pieces.length ? action(
    `by-clear${state.clearing ? ' is-sure' : ''}`,
    state.clearing ? 'Clear all?' : 'Clear',
    CLEAR,
  ) : '';
  const back = state.phase === 'wobbles' ? action('by-back', 'Put back', BACK) : '';
  const tryBtn = state.phase === 'holds' ? '' : action('by-try', 'Try it', TRY);
  const next = state.phase === 'holds' ? action('by-next', 'Next', NEXT) : '';
  const cols = buttons.length > 6 ? 3 : 2;
  return `
    <div class="by-tray" data-cols="${cols}">
      <div class="by-bricks">${bricks}</div>
      <div class="by-actions">${clear}${back}${tryBtn}${next}</div>
    </div>
  `;
}

function yard(state) {
  const frame = state.trial?.frames?.[state.frame] || null;
  const pieces = frame?.pieces || state.pieces;
  const actors = frame?.actors || state.actors || [];
  const building = state.phase === 'build' && !frame;
  const tip = building && state.selected ? '<p class="by-tip" aria-hidden="true">Tap the table to place it</p>' : '';
  return `
    <div class="by-work">
      <div class="by-stage">
        <div class="by-yard" data-count="${state.pieces.length}">
          ${yardSvg(state.job, pieces, actors, building)}
          ${tip}
        </div>
      </div>
      ${tray(state)}
    </div>
  `;
}

function shelf(state) {
  const chapters = CHAPTERS.map((chapter) => {
    const cards = chapter.jobs.map((id) => {
      const job = JOBS.find((item) => item.id === id);
      const open = jobOpen(state.progress, id);
      const done = state.progress.done.includes(id);
      return `
        <button class="by-card${done ? ' is-done' : ''}${open ? '' : ' is-wait'}" type="button" data-job="${id}" aria-label="${esc(LINES[job.line])}" aria-disabled="${open ? 'false' : 'true'}">
          ${cardSvg(id)}
          ${done ? '<span class="by-dot" aria-hidden="true"></span>' : ''}
        </button>
      `;
    }).join('');
    return `<div class="by-chapter">${cards}</div>`;
  }).join('');
  const freeDone = state.progress.free?.length ? ' is-done' : '';
  return `
    <div class="by-shelf">
      ${chapters}
      <button class="by-card by-free${freeDone}" type="button" data-job="free" aria-label="${esc(LINES.free)}">
        ${cardSvg('free')}
      </button>
    </div>
  `;
}

function pins(state) {
  const items = PINS.map((pin) => {
    const on = state.progress.pins.includes(pin.id);
    return `
      <div class="by-pin${on ? ' is-on' : ''}" aria-label="${esc(pin.name)}">
        ${PIN}
        <span>${esc(pin.name)}</span>
      </div>
    `;
  }).join('');
  return `<div class="by-pinboard">${items}<p class="by-credit">${VOICE_CREDIT}</p></div>`;
}

function gate() {
  return `
    <div class="by-gate">
      <button class="by-play" type="button" aria-label="Tap to play">
        ${gateArt()}
        <span class="by-gate-audrey">${portrait('audrey', { id: 'by-gate-audrey' })}</span>
      </button>
    </div>
  `;
}

function body(state) {
  if (state.view === 'shelf') return shelf(state);
  if (state.view === 'pins') return pins(state);
  if (state.view === 'yard') return yard(state);
  return gate();
}

export function markup(state) {
  const playing = state.view !== 'gate';
  const jobLabel = state.view === 'yard' ? LINES[state.job?.line] || state.line : '';
  return `
    <section class="screen by" data-game="brick-yard" data-view="${esc(state.view)}" data-phase="${esc(state.phase)}" data-job="${esc(state.jobId || '')}" aria-label="Brick Yard">
      <header class="by-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        ${state.view === 'yard' ? `<button class="by-icon by-job" type="button" aria-label="${esc(jobLabel)}">${cardSvg(state.jobId)}</button>` : ''}
        <span class="by-audrey" aria-hidden="true">${portrait(state.view === 'yard' ? (state.job?.friend || 'audrey') : 'audrey', { id: 'by-friend' })}</span>
        <span class="by-grow"></span>
        ${playing ? `<button class="by-icon by-cards" type="button" aria-label="Jobs" aria-pressed="${state.view === 'shelf'}">${CARDS}</button>` : ''}
        ${playing ? `<button class="by-icon by-pins" type="button" aria-label="Pins" aria-pressed="${state.view === 'pins'}">${PIN}</button>` : ''}
        <button class="by-icon by-speak" type="button" aria-label="Read aloud">${SPEAKER}</button>
      </header>
      <div class="by-body">
        ${body(state)}
      </div>
      <p class="by-line" aria-live="polite">${esc(state.line || LINES.gate)}</p>
      ${state.view === 'gate' ? `<p class="by-credit">${VOICE_CREDIT}</p>` : ''}
    </section>
  `;
}
