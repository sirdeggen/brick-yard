// Geometry of every puzzle screen as one pure function, so a test can check sizes without a DOM (docs 3.1, 3.2, 6.8).
export const M = 16;
export const BTN = 72;
export const GAP = 10;

const rect = (x, y, w, h) => ({ x, y, w, h });

/** Lay buttons out in rows, right to left from `right`. The first row stops at `left`, later rows run on to `wide`. */
function flowRight(names, right, left, y, sizes = {}, wide = left) {
  const out = {}; let x = right; let row = 0;
  for (const n of names) {
    const w = sizes[n] || BTN;
    if (x - w < (row ? wide : left)) { row += 1; x = right; }
    x -= w; out[n] = rect(x, y + row * (BTN + 8), w, BTN); x -= GAP;
  }
  return { out, rows: row + 1 };
}

/** Left to right (a phone): the first row starts at `first`, later rows at `left`. */
function flowLeft(names, left, right, first, y, sizes = {}) {
  const out = {}; let x = first; let row = 0;
  for (const n of names) {
    const w = sizes[n] || BTN;
    if (x + w > right) { row += 1; x = left; }
    out[n] = rect(x, y + row * (BTN + 8), w, BTN); x += w + GAP;
  }
  return { out, rows: row + 1 };
}

/**
 * @param o { mode: 'puzzle'|'cubes'|'bench'|'benchCubes', kinds: number, grid: {w,h,y0} }
 */
export function screenLayout(W, H, ins = {}, o = {}) {
  const i = { top: 0, right: 0, bottom: 0, left: 0, ...ins };
  const L = i.left + M, R = W - i.right - M, T = i.top + M, B = H - i.bottom - M;
  const land = W > H; const mode = o.mode || 'puzzle'; const bench = mode === 'bench' || mode === 'benchCubes';
  const kinds = Math.max(1, o.kinds || 4);
  const names0 = bench ? ['sound', 'undo', 'clear', 'plumb', 'mat', 'snap', 'wind', 'save', 'plans'].filter((n) => !(mode === 'benchCubes' && ['plumb', 'mat', 'snap', 'wind'].includes(n))) : mode === 'cubes' ? ['sound', 'undo', 'clear', 'hint'] : ['sound', 'undo', 'clear', 'plumb', 'hint'];
  const names1 = o.auto ? names0.filter((n) => n !== 'plumb') : names0; const names = bench && o.hint ? ['hint', ...names1] : names1;
  const sizes = { hint: 84 };
  const lay = { W, H, land, mode, L, R, T, B, ctl: {} };
  lay.ctl.home = rect(L, T, BTN, BTN);
  // HOME is always at the top left corner. STREET sits beside it; the rest of the controls flow around them.
  const topLeft = L + 2 * (BTN + 12);
  lay.ctl.street = rect(L + BTN + 12, T, BTN, BTN);
  const narrow = R - L < 480;
  let bar;
  if (land) bar = flowRight(names, R, topLeft + 220, T, sizes);
  else if (!narrow) bar = flowRight(names, R, topLeft, T, sizes, L);
  else bar = flowLeft([...names.filter((n) => n === 'hint' || n === 'sound'), ...names.filter((n) => n !== 'hint' && n !== 'sound')], L, R, topLeft, T, sizes);
  Object.assign(lay.ctl, bar.out);
  const barH = bar.rows * (BTN + 8) - 8;
  const top = T + barH + 8;
  const rackW = 236;
  if (land) {
    const leftOfBar = Math.min(...Object.values(bar.out).map((r) => r.x));
    lay.note = rect(topLeft, T, Math.max(160, leftOfBar - 12 - topLeft), BTN);
    if (bench && bar.rows > 1) { const row2 = Object.values(bar.out).filter((r) => r.y > T + 1); const x2 = Math.min(...row2.map((r) => r.x)); lay.note = rect(topLeft, T + BTN + 8, Math.max(200, x2 - 12 - topLeft), BTN); }
    lay.rack = rect(R - rackW, top, rackW, B - top);
    const sx = L + (mode === 'cubes' || mode === 'benchCubes' ? 236 + 12 : 0);
    lay.sheet = rect(sx, top, R - rackW - 12 - sx, B - top);
    if (lay.sheet.x > L) { const dh = Math.floor(Math.min(190, (B - top - 16) / 3)); lay.drawings = [0, 1, 2].map((k) => rect(L, top + k * (dh + 8), 220, dh)); }
    // drawers: two columns of 104 x 88, three columns on a bench
    const cols = bench ? 3 : 2; const dw = bench ? 72 : 104; const dh = bench ? 70 : 88;
    lay.drawers = Array.from({ length: kinds }, (_, k) => rect(lay.rack.x + 8 + (k % cols) * (dw + 8), lay.rack.y + 8 + Math.floor(k / cols) * (dh + 6), dw, dh));
    const rows = Math.ceil(kinds / cols);
    const py = lay.rack.y + 8 + rows * (dh + 6) + 6;
    lay.piece = { left: rect(lay.rack.x + 8, py, BTN, BTN), right: rect(lay.rack.x + 8 + BTN + 8, py, BTN, BTN), flip: rect(lay.rack.x + 8, py + BTN + 8, BTN, BTN), rack: rect(lay.rack.x + 8 + BTN + 8, py + BTN + 8, BTN, BTN) };
    lay.take = lay.piece.rack;
    lay.lever = rect(lay.rack.x + 8, B - 84, rackW - 16, 84);
    const free = lay.lever.y - (py + 2 * BTN + 8) - 8; lay.rivet = { x: lay.rack.x + rackW - 60, y: B - 100, size: Math.max(0, Math.min(96, free)) };
    lay.rivet = { x: lay.rack.x + rackW / 2, y: lay.lever.y - 12, size: Math.max(64, Math.min(120, free - 26)), ok: free >= 90 };
  } else {
    lay.note = rect(L, top, R - L, BTN);
    const cube = mode === 'cubes' || mode === 'benchCubes';
    const narrow = R - L < 560; const dg = narrow ? 4 : 8;
    const dw0 = bench ? 72 : narrow ? 84 : 104; const dh0 = bench ? 84 : 88; const per0 = Math.max(1, Math.floor((R - L + dg) / (dw0 + dg))); const rows0 = Math.ceil(kinds / per0);
    const strip = cube ? 100 : narrow ? BTN + 8 + rows0 * (dh0 + 6) + 6 : 84 + 8 + rows0 * (dh0 + 6) + 6; const sTop = B - strip;
    lay.rack = rect(L, sTop, R - L, strip);
    lay.sheet = rect(L, top + BTN + 8 + (cube ? 176 : 0), R - L, sTop - 8 - (top + BTN + 8) - (cube ? 176 : 0));
    if (cube) { const dw = (R - L - 16) / 3; lay.drawings = [0, 1, 2].map((k) => rect(L + k * (dw + 8), top + BTN + 8, dw, 168)); }
    if (cube) {
      const lw = Math.max(150, Math.min(230, R - L - 124 - BTN - 20));
      lay.drawers = [rect(L + 6, sTop + 6, 104, 88)];
      lay.piece = { rack: rect(L + 124, sTop + 14, BTN, BTN) }; lay.take = lay.piece.rack;
      lay.lever = rect(R - lw - 6, sTop + 8, lw, 84); lay.rivet = { x: L + 124 + BTN + 70, y: sTop + 96, size: 88, ok: R - L >= 620 };
    } else {
      const dw = dw0, dh = dh0; const per = per0;
      if (narrow) {
        // a phone: the four piece buttons and a slim lever share one row, the drawers sit under them
        const pw = 64; const rowY = sTop + BTN + 8;
        lay.drawers = Array.from({ length: kinds }, (_, k) => rect(L + (k % per) * (dw + dg), rowY + Math.floor(k / per) * (dh + 6), dw, dh));
        lay.piece = { left: rect(L, sTop, pw, BTN), right: rect(L + pw + 8, sTop, pw, BTN), flip: rect(L + 2 * (pw + 8), sTop, pw, BTN), rack: rect(L + 3 * (pw + 8), sTop, pw, BTN) };
        lay.take = lay.piece.rack; lay.lever = rect(L + 4 * (pw + 8), sTop, R - L - 4 * (pw + 8), BTN);
        lay.rivet = { x: 0, y: 0, size: 0, ok: false };
      } else {
        const leverY = sTop; const rowY = sTop + 84 + 8;
        lay.drawers = Array.from({ length: kinds }, (_, k) => rect(L + (k % per) * (dw + 8), rowY + Math.floor(k / per) * (dh + 6), dw, dh));
        lay.piece = { left: rect(L, sTop, BTN, BTN), right: rect(L + BTN + 8, sTop, BTN, BTN), flip: rect(L + 2 * (BTN + 8), sTop, BTN, BTN), rack: rect(L + 3 * (BTN + 8), sTop, BTN, BTN) };
        lay.take = lay.piece.rack;
        lay.lever = rect(R - 190, leverY, 190, 84);
        lay.rivet = { x: (L + 4 * (BTN + 8) + R - 190) / 2, y: sTop + 84, size: 92, ok: R - L >= 620 };
      }
    }
  }
  // the sheet grid
  if (o.grid) {
    const g = o.grid; const s = lay.sheet; const pad = 12;
    lay.cell = Math.max(24, Math.min((s.w - 2 * pad) / g.w, (s.h - 2 * pad) / g.h));
    lay.x0 = s.x + (s.w - g.w * lay.cell) / 2;
    const topPad = (s.h - g.h * lay.cell) / 2;
    lay.groundY = s.y + topPad + (g.h + g.y0) * lay.cell;
  }
  const tw = Math.min(300, lay.sheet.w * 0.42); lay.title = !land && W < 480 ? null : rect(lay.sheet.x + lay.sheet.w - tw - 10, lay.sheet.y + 10, tw, 58);
  return lay;
}

export const rects = (lay) => {
  const all = { ...lay.ctl, lever: lay.lever };
  lay.drawers.forEach((d, k) => { all[`drawer${k}`] = d; });
  for (const [k, v] of Object.entries(lay.piece)) all[`piece-${k}`] = v;
  return all;
};
