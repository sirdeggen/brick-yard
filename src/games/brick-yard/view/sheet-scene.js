// The elevation sheet's drawing (docs 6.3): paper, light, grid, grain, folds, vignette, the backdrop plate, ground, solids,
// water, need drawings, figures, frame, title block. Built as markup strings so it can be redrawn on every resize.
import { CHALK, CHALK_DIM, INK, PALETTE, f1, esc, bloomMasks, rng } from './paper.js';
import { plate, focalOf } from './backdrops.js';
import { figureLayers, rivetSvg } from './figures.js';
import { frameSvg, titleBlock } from './ui.js';
import { gx, gy, dimSvg, dimV } from './bricks.js';
import { SHEET_NAMES } from '../state/session.js';
import { CAST } from '../../../cast.js';

const DASH = `stroke="${CHALK}" stroke-width="2.4" stroke-dasharray="7 9" stroke-linecap="round" fill="none"`;

/** The need drawn as dotted chalk (what the neighbour asks for). Returns markup; also used to pulse on hint 1. */
export function needSvg(p, G) {
  let s = ''; const c = G.cell; const SB = G.sheet;
  // Goal words sit on a small dark plate beside the goal marker, never on the sun, the title block or a neighbour (docs 6.8).
  const n = Math.min(5, Math.max(1, p.chapter || 1)); const foc = SB ? focalOf(n, SB, G) : null;
  const nh = G.land ? 212 : 168; const avoid = [];
  if (SB) avoid.push({ x: SB.x + SB.w - 316, y: SB.y, w: 316, h: 76 });
  for (const f of [p.at, p.also]) if (f?.who && SB) { const fx = gx(G, Math.min(p.grid.w - 0.5, f.x ?? p.grid.w - 0.8)); avoid.push({ x: fx - 44, y: G.groundY - nh * 0.95, w: 88, h: nh * 0.95 }); }
  if (SB) avoid.push({ x: SB.x, y: G.groundY - 190, w: 100, h: 190 });
  const hitRect = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const hitCircle = (r, f) => { const nx = Math.max(r.x, Math.min(f.x, r.x + r.w)), ny = Math.max(r.y, Math.min(f.y, r.y + r.h)); return Math.hypot(nx - f.x, ny - f.y) < f.r; };
  const lab = (t, box, order = ['above', 'right', 'left', 'below']) => {
    const w = Math.round(t.length * 10.4 + 26), h = 34; const lo = SB ? SB.x + 10 : 0, hi = SB ? SB.x + SB.w - 10 : 1e5; let best = null;
    for (const where of order) {
      let x; let y;
      if (where === 'above') { x = box.x + box.w / 2 - w / 2; y = box.y - 14 - h; }
      else if (where === 'below') { x = box.x + box.w / 2 - w / 2; y = box.y + box.h + 14; }
      else if (where === 'right') { x = box.x + box.w + 14; y = box.y + box.h / 2 - h / 2; }
      else { x = box.x - 14 - w; y = box.y + box.h / 2 - h / 2; }
      x = Math.max(lo, Math.min(hi - w, x)); if (SB) y = Math.max(SB.y + 8, Math.min(SB.y + SB.h - h - 8, y));
      const r = { x, y, w, h }; if (hitRect(r, box)) continue;
      const bad = (foc && hitCircle(r, foc) ? 2 : 0) + avoid.filter((q) => hitRect(r, q)).length;
      if (!best || bad < best.bad) best = { r, bad, where }; if (!bad) break;
    }
    if (!best) { const r = { x: lo, y: box.y - 14 - h, w, h }; best = { r, where: 'above' }; }
    const r = best.r; const cx = r.x + r.w / 2;
    const stem = best.where === 'above' ? `<path d="M${f1(Math.max(r.x + 8, Math.min(r.x + r.w - 8, box.x + box.w / 2)))} ${f1(r.y + r.h)}V${f1(box.y - 2)}" stroke="${CHALK}" stroke-width="2" fill="none" stroke-linecap="round"/>` : '';
    return `<g class="goal-lab">${stem}<rect x="${f1(r.x)}" y="${f1(r.y)}" width="${r.w}" height="${r.h}" rx="5" fill="#06265E" fill-opacity=".94" stroke="${CHALK}" stroke-width="1.8"/><text x="${f1(cx)}" y="${f1(r.y + 24)}" font-size="21" fill="${CHALK}" text-anchor="middle">${esc(t)}</text></g>`;
  };
  for (const g of p.goals) {
    if (g.type === 'reach') {
      const x = gx(G, g.x[0]), y = gy(G, g.y + 1), w = (g.x[1] - g.x[0]) * c;
      s += `<rect x="${f1(x + 3)}" y="${f1(y + 3)}" width="${f1(w - 6)}" height="${f1(c - 6)}" rx="8" ${DASH}/>` + lab(p.friend === 'hugh' ? 'eyes up here' : 'bluebird sits here', { x: x + 3, y: y + 3, w: w - 6, h: c - 6 }, ['right', 'left', 'above']);
      s += dimV(G, g.x[1] + 0.3, 0, g.y, `${g.y}`);
    } else if (g.type === 'room') {
      const x = gx(G, g.x[0]), y = gy(G, g.y[1]), w = (g.x[1] - g.x[0]) * c, h = (g.y[1] - g.y[0]) * c;
      s += `<rect x="${f1(x + 2)}" y="${f1(y + 2)}" width="${f1(w - 4)}" height="${f1(h - 4)}" rx="8" ${DASH}/>` + lab(p.id === 'rivet' ? 'room for Rivet' : 'room for the hedgehog', { x: x + 2, y: y + 2, w: w - 4, h: h - 4 }, ['above', 'right', 'left']);
    } else if (g.type === 'roof') {
      const y = gy(G, g.minY); s += `<path d="M${f1(gx(G, g.x[0]))} ${f1(y)}H${f1(gx(G, g.x[1]))}" ${DASH}/>` + lab('roof covers everyone', { x: gx(G, g.x[0]), y: y - 2, w: gx(G, g.x[1]) - gx(G, g.x[0]), h: 4 }, ['above']);
    } else if (g.type === 'place') {
      const k = p.id === 'crane' ? { w: 1, h: 1 } : { w: 1, h: 1 }; const x = gx(G, g.x[0]), y = gy(G, g.minY + k.h);
      s += `<rect x="${f1(x + 3)}" y="${f1(y + 3)}" width="${f1((g.x[1] - g.x[0]) * c - 6)}" height="${f1(c * k.h - 6)}" rx="8" ${DASH}/>` + lab(g.kind === 'bucket' ? 'the bucket hangs here' : 'sign goes here', { x: x + 3, y: y + 3, w: (g.x[1] - g.x[0]) * c - 6, h: c * k.h - 6 }, ['above', 'right', 'left']);
    } else if (g.type === 'walk') {
      const fy = gy(G, g.from[1]) - 6, ty = gy(G, g.to[1]) - 6; const x0 = gx(G, g.from[0]), x1 = gx(G, g.to[0]);
      s += `<path d="M${f1(x0)} ${f1(fy - 14)}Q${f1((x0 + x1) / 2)} ${f1(Math.min(fy, ty) - 48)} ${f1(x1)} ${f1(ty - 14)}" ${DASH}/><path d="M${f1(x1)} ${f1(ty - 14)}v${f1(-34)}l22 8l-22 8" stroke="${CHALK}" stroke-width="2.4" fill="none"/>`;
      const kp = (p.keepout || []).find((k) => k.y < 0 || p.id === 'ramp'); if (kp) s += dimSvg(G, kp.x, kp.x + kp.w, gy(G, 0) - c * 0.04 - 4, `gap ${kp.w}`, { above: true });
    } else if (g.type === 'overhang') {
      const x = gx(G, g.x); const left = g.x > p.grid.w * 0.6; s += `<path d="M${f1(x)} ${f1(gy(G, 0))}V${f1(gy(G, 5.2))}" ${DASH}/><path d="M${f1(x)} ${f1(gy(G, 5.2))}l${left ? -24 : 24} 8l${left ? 24 : -24} 8" stroke="${CHALK}" stroke-width="2.4" fill="none"/>` + lab('lantern hangs here', { x: x - 2, y: gy(G, 5.2), w: 4, h: 18 }, left ? ['left', 'above'] : ['right', 'above']);
    } else if (g.type === 'use') {
      s += `<path d="M${f1(gx(G, 1))} ${f1(gy(G, 2))}H${f1(gx(G, 7))}" ${DASH}/>` + lab('level', { x: gx(G, 1), y: gy(G, 2) - 2, w: gx(G, 7) - gx(G, 1), h: 4 }, ['above']);
    }
  }
  for (const k of p.keepout || []) if (k.y >= 0) s += `<rect x="${f1(gx(G, k.x))}" y="${f1(gy(G, k.y + k.h))}" width="${f1(k.w * c)}" height="${f1(k.h * c)}" ${DASH} stroke-opacity=".6"/>`;
  return `<g class="need">${s}</g>`;
}

function groundSvg(p, G, S, served = false) {
  const c = G.cell; let s = ''; const g0 = gy(G, 0); const y1 = gy(G, p.grid.y0);
  const left = gx(G, 0), right = gx(G, p.grid.w);
  // water in keepout with y below the ground line: a depth gradient, a lit surface, ripples, weed, a fish and reeds on the banks
  let water = ''; let reeds = ''; const rnd = rng(p.chapter * 31 + p.n);
  for (const k of p.keepout || []) if (k.y < 0) {
    const wy = gy(G, Math.min(0, k.y + k.h)), wh = Math.abs(Math.min(0, k.y + k.h) - k.y) * c; const wx = gx(G, k.x), ww = k.w * c;
    water += `<rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(ww)}" height="${f1(wh)}" fill="url(#${served ? 'waterOn' : 'waterG'})"/>`;
    let surf = `M${f1(wx)} ${f1(wy)}`; for (let x = 0; x < ww; x += 30) surf += `q15 ${x % 60 ? 5 : -5} 30 0`;
    water += `<path d="${surf}" fill="none" stroke="${CHALK}" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>`;
    for (let i = 0; i < Math.floor(wh / 22); i++) { const y = wy + 16 + i * 22; water += `<path class="wv" d="M${f1(wx + 10 + (i % 2) * 20)} ${f1(y)}q12 -7 24 0t24 0t24 0t24 0t24 0" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`; }
    for (let i = 0; i < 4; i++) { const x = wx + ww * (0.15 + i * 0.23) + rnd() * 18; const y1 = wy + wh; water += `<path d="M${f1(x)} ${f1(y1)}q-8 ${f1(-wh * 0.16)} 0 ${f1(-wh * 0.3)}t0 ${f1(-wh * 0.28)}" fill="none" stroke="${CHALK}" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round"/>`; }
    const fx = wx + ww * 0.55, fyy = wy + wh * 0.55; water += `<g fill="none" stroke="${CHALK}" stroke-opacity=".7" stroke-width="2.2" stroke-linejoin="round"><path d="M${f1(fx)} ${f1(fyy)}q14 -12 30 0q-16 12 -30 0zM${f1(fx + 30)} ${f1(fyy)}l10 -8v16z"/><circle cx="${f1(fx + 8)}" cy="${f1(fyy - 1)}" r="1.6"/></g>`;
    for (const [bx, dir] of [[wx, -1], [wx + ww, 1]]) for (let i = 0; i < 5; i++) { const x = bx + dir * (c * 0.22 + i * 11 + rnd() * 5), h = c * (0.5 + rnd() * 0.45); reeds += `<path d="M${f1(x)} ${f1(g0)}q${f1(dir * 4)} ${f1(-h * 0.5)} ${f1(dir * (2 + i))} ${f1(-h)}" stroke-width="2.4"/>${i % 2 ? `<path d="M${f1(x + dir * (2 + i))} ${f1(g0 - h)}v-14" stroke-width="6" stroke-opacity=".9"/>` : ''}`; }
  }
  // solids
  let sol = '';
  for (const q of p.solids) {
    if (q.w === 0) { sol += `<path d="M${f1(gx(G, q.x))} ${f1(gy(G, q.y + q.h))}l-14 24h28z" fill="#0A3C8C" stroke="${CHALK}" stroke-width="2.4"/>`; continue; }
    const x = gx(G, q.x), y = gy(G, q.y + q.h), w = q.w * c, h = q.h * c;
    sol += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#0A3C8C" fill-opacity=".62"/>`;
    let hatch = ''; for (let t = -h; t < w; t += 17) hatch += `M${f1(x + Math.max(0, t))} ${f1(y + Math.max(0, -t))}L${f1(x + Math.min(w, t + h))} ${f1(y + Math.min(h, w - t))}`;
    sol += `<path d="${hatch}" stroke="${CHALK}" stroke-opacity=".28" stroke-width="1.4" fill="none"/>`;
    s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"/>`;
    if (h > c * 1.2) for (let i = 0; i < Math.floor(w / c * 2); i++) { const px = x + 14 + rnd() * (w - 28), py = y + c * 0.5 + rnd() * (h - c * 0.8), rr = 4 + rnd() * 7; sol += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(rr * 1.3)}" ry="${f1(rr)}" fill="none" stroke="${CHALK}" stroke-opacity=".4" stroke-width="1.8"/>`; }
  }
  // the ground line itself over flat solids (top edges)
  let tops = ''; for (const q of p.solids) if (q.w > 0) tops += `M${f1(gx(G, q.x))} ${f1(gy(G, q.y + q.h))}h${f1(q.w * c)}`;
  // ruler along y = ground, one tick per snap, a number per cell
  let ruler = ''; let nums = ''; const snap = p.snap || 1; const sy = Math.max(g0, gy(G, p.grid.y0)) + 0; const ry = p.grid.y0 >= -1 ? g0 + c * 0.5 : g0 - c * 0.0;
  const rulerY = p.grid.y0 >= -1 ? g0 + c * 0.32 : null;
  if (rulerY != null) {
    for (let x = 0; x <= p.grid.w + 1e-6; x += snap) { const major = Math.abs(x - Math.round(x)) < 1e-6; ruler += `M${f1(gx(G, x))} ${f1(rulerY)}v${major ? 12 : 6}`; if (major) nums += `<text x="${f1(gx(G, x))}" y="${f1(rulerY + 34)}" font-size="20" fill="${CHALK}" fill-opacity=".8" text-anchor="middle">${x}</text>`; }
    ruler += `M${f1(left)} ${f1(rulerY)}H${f1(right)}`;
  }
  return `${water}${sol}<g fill="none" stroke="${CHALK}" stroke-linecap="round" filter="url(#chalk2)">${reeds}</g><g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-linecap="round"><path d="${tops || `M${f1(left)} ${f1(g0)}h${f1(right - left)}`}" stroke-width="2.8"/><path d="${s ? '' : ''}${ruler}" stroke-width="1.6" stroke-opacity=".7"/><g stroke-width="2" stroke-opacity=".85">${s}</g></g>${nums}`;
}

/**
 * @param env { W, H, lay, puzzle, sheetNo, served, bloom (0..1), lite, audrey: pose, nbr: pose, name, place }
 * Returns { svg, center: {x,y} } where the figs group can be re-rendered with `figures(env)`.
 */
export function figures(env) {
  const { lay, puzzle: p, served } = env; const G = { x0: lay.x0, groundY: lay.groundY, cell: lay.cell, sheet: lay.sheet, land: lay.land };
  const nh = lay.land ? 212 : 168; const ah = lay.land ? 176 : 138; let s = '';
  const g0 = lay.groundY; const add = (id, x, h, pose, opts = {}) => { const L = figureLayers(id, x, g0, h, { pose, ...opts }); s += `<g data-fig="${id}">${served ? '' : `<g opacity=".78">${L.colour}</g>`}<g mask="url(#bm)">${L.colour}</g>${L.chalkInv}${L.lines}</g>`; };
  const at = p.at ? gx(G, Math.min(p.grid.w - 0.5, p.at.x)) : gx(G, p.grid.w - 0.8);
  const poseN = env.nbrPose || (served ? 'glad' : (env.wait === 'rain' ? 'rain' : env.wait === 'night' ? 'night' : 'idle'));
  if (p.at?.who && p.at.who !== 'audrey' && p.use !== 'rock') add(p.at.who, at, nh * (CAST[p.at.who]?.grownUp ? 1.08 : 1), poseN);
  if (p.also) add(p.also.who, gx(G, p.also.x), nh, served ? 'glad' : 'idle');
  const rightSide = p.at && p.at.x < 1.8;
  s += `<g class="bob">`; { const L = figureLayers('audrey', rightSide ? lay.sheet.x + lay.sheet.w - 50 : lay.land ? lay.sheet.x + 56 : lay.sheet.x + 44, g0, ah, { pose: served ? 'glad' : env.audrey || 'work' }); s += `${served ? '' : `<g opacity=".78">${L.colour}</g>`}<g mask="url(#bm)">${L.colour}</g>${L.chalkInv}${L.lines}`; } s += `</g>`;
  return s;
}

export function sheetScene(env) {
  const { W, H, lay, puzzle: p, sheetNo } = env; const n = sheetNo; const pal = PALETTE[n]; const S = lay.sheet;
  const G = { x0: lay.x0, groundY: lay.groundY, cell: lay.cell, sheet: lay.sheet, land: lay.land };
  const pl = plate(n, S, G);
  const grid = `<pattern id="gridm" width="${f1(G.cell / 4)}" height="${f1(G.cell / 4)}" patternUnits="userSpaceOnUse" x="${f1(G.x0)}" y="${f1(G.groundY)}"><path d="M${f1(G.cell / 4)} 0H0V${f1(G.cell / 4)}" fill="none" stroke="#BFE3FF" stroke-opacity=".07" stroke-width="1"/></pattern><pattern id="gridM" width="${f1(G.cell)}" height="${f1(G.cell)}" patternUnits="userSpaceOnUse" x="${f1(G.x0)}" y="${f1(G.groundY)}"><path d="M${f1(G.cell)} 0H0V${f1(G.cell)}" fill="none" stroke="#CDEBFF" stroke-opacity=".20" stroke-width="1.2"/></pattern>`;
  const bc = env.bloomCenter || { x: S.x + S.w / 2, y: G.groundY - G.cell * 2 };
  const R = Math.hypot(W, H) * 0.9 * (env.bloom ?? 0);
  const mask = bloomMasks(W, H, bc.x, bc.y, R);
  const sheetClip = `<clipPath id="sclip"><rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(S.h)}"/></clipPath>`;
  const place = (SHEET_NAMES[n] || '');
  const benchT = p.bench ? (p.bench === 'rivet' ? ["RIVET'S LOT", "Rivet's house"] : ['THE FREE BENCH', 'Build anything']) : null;
  const tb = !lay.title ? '' : benchT ? titleBlock(lay.title, benchT[0], benchT[1], lay.title.w < 260 ? '' : '1:20') : titleBlock(lay.title, lay.title.w < 260 ? `SHEET ${n}/5` : `${place} . SHEET ${n}/5`, p.title || '', lay.title.w < 260 ? '' : '1:20');
  const rain = n === 2 ? '' : '';
  const svg = `<svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" data-sheet="${n}"><defs>${grid}${mask}${sheetClip}</defs>
<rect width="${W}" height="${H}" fill="url(#paper${n})"/><rect width="${W}" height="${H}" fill="url(#glow${n})"/>
<g clip-path="url(#sclip)"><rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(S.h)}" fill="url(#gridm)"/><rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(S.h)}" fill="url(#gridM)"/>
<g class="plate">${pl.chalk}<g mask="url(#bm)">${pl.colour}</g></g><g class="anim">${pl.anim}</g>
<rect id="warm" x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(S.h)}" fill="${pal.glow[0]}" opacity="${f1((env.bloom ?? 0) * 0.07 * 100) / 100}"/></g>
${env.lite ? '' : `<rect width="${W}" height="${H}" fill="url(#grain)" style="mix-blend-mode:screen" opacity=".5"/>`}
<path d="M${W / 2} 0V${H}M0 ${H / 2}H${W}" stroke="#04184A" stroke-opacity=".26" stroke-width="2"/><path d="M${W / 2 + 2} 0V${H}M0 ${H / 2 + 2}H${W}" stroke="#9FD6FF" stroke-opacity=".11" stroke-width="1.5"/>
${groundSvg(p, G, S, env.served)}
<g class="figs">${figures(env)}</g>${p.gust > 0 ? windsock(lay, p.gust) : ''}
<rect width="${W}" height="${H}" fill="url(#vig)"/>${tb}</svg>`;
  return { svg, G };
}

/** A windsock and chalk wind streaks: the wind you cannot see, made visible (more cloth stands out when the gust is bigger). */
function windsock(lay, gust) {
  const S = lay.sheet; const x = S.x + S.w - Math.max(200, lay.cell * 2.3), y = S.y + 132; const k = Math.min(1, 0.55 + gust * 1.4); const len = lay.cell * 0.9;
  const seg = (i) => { const a = (i / 4) * len * k; const w = 24 - i * 4.4; return `M${f1(x + 10 + a)} ${f1(y - w / 2 + i * 1.2)}L${f1(x + 10 + a + len * k / 4)} ${f1(y - (w - 4.4) / 2 + (i + 1) * 1.2)}v${f1(w - 4.4)}L${f1(x + 10 + a)} ${f1(y + w / 2 + i * 1.2)}z`; };
  let sock = ''; const cols = ['#FF6A13', '#FFFFFF', '#FF6A13', '#FFFFFF']; for (let i = 0; i < 4; i++) sock += `<path d="${seg(i)}" fill="${cols[i]}" fill-opacity=".92" stroke="${CHALK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  let streaks = ''; for (let i = 0; i < 3; i++) streaks += `<path d="M${f1(S.x + 120 + i * 70)} ${f1(S.y + 40 + i * 30)}q${f1(60)} ${f1(-12)} ${f1(120)} 0q${f1(30)} ${f1(6)} ${f1(50)} ${f1(-4)}" />`;
  return `<g class="windsock"><path d="M${f1(x)} ${f1(y + 58)}V${f1(y - 12)}" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"/><circle cx="${f1(x)}" cy="${f1(y - 14)}" r="4" fill="${CHALK}"/><g class="sock" style="transform-origin:${f1(x + 10)}px ${f1(y)}px">${sock}</g><g class="gustlines" fill="none" stroke="${CHALK}" stroke-opacity=".3" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="50 80">${streaks}</g></g>`;
}
