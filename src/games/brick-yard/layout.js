/** Tap sizes for an iPad, portrait and landscape, including the home-indicator inset. */

import { GRID_H, GRID_W } from './jobs.js';

export const MIN_TAP = 84;
export const BAR = 84;

export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
];

/**
 * The tray and Try it are the small controls. Each brick shows its picture and its name.
 * Landscape stands the tray beside the table (two columns, or three for free build), so the
 * table keeps the iPad's height; portrait puts it under the table, with the actions in a row
 * below the bricks. The yard keeps a cell big enough that a brick is a comfortable tap.
 */
export const BRICK_W = 96;
export const BRICK_H = 100;
const TRAY_PAD = 12;

export function controlBox(width, height, insets = {}, kinds = 4) {
  const landscape = width > height;
  const padX = 28;
  const padY = 20;
  const gap = 10;
  const line = 40;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - padX;
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - padY - BAR - line;
  let yardW = innerW;
  let yardH = innerH;
  let rows;
  if (landscape) {
    const cols = kinds > 6 ? 3 : 2;
    rows = Math.ceil(kinds / cols);
    const trayW = cols * BRICK_W + (cols - 1) * 8 + TRAY_PAD * 2;
    yardW = innerW - trayW - gap;
  } else {
    const rowCap = Math.max(1, Math.floor((innerW - TRAY_PAD * 2 + 8) / (BRICK_W + 8)));
    rows = Math.max(1, Math.ceil(kinds / rowCap));
    const trayH = TRAY_PAD * 2 + rows * BRICK_H + (rows - 1) * 12 + 12 + MIN_TAP;
    yardH = innerH - trayH - gap;
  }
  const cell = Math.min(yardW / GRID_W, Math.max(0, yardH) / GRID_H);
  return { cell, tray: Math.min(BRICK_W, BRICK_H), try: MIN_TAP, bar: BAR, rows, landscape };
}

/** Job cards on the shelf. Ten cards: nine jobs and free build. */
export function cardBox(width, height, insets = {}, count = 10) {
  const padX = 28;
  const padY = 20;
  const gap = 10;
  const line = 40;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - padX;
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - padY - BAR - line;
  const cols = innerW >= innerH ? 5 : 3;
  const rows = Math.max(1, Math.ceil(count / cols));
  const cardW = (innerW - gap * (cols - 1)) / cols;
  const cardH = (innerH - gap * (rows - 1)) / rows;
  return { card: Math.min(cardW, cardH), cols, rows };
}
