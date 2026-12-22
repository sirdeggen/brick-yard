// The street (docs 5.2): an isometric diorama of Orchard Row on blueprint paper. Built lots are colour models of what she
// built, unbuilt lots are chalk. One block per sheet; the camera slides between them. Also the plans chest and the ending.
import { PUZZLES, byId, bySheet } from '../data/puzzles.js';
import { isBuilt, suggestions, sheetDone, SHEET_NAMES, allBuilt, MENDS } from '../state/session.js';
import { button, noteCard, frameSvg, stamp, ICONS, faceSvg } from './ui.js';
import { isoBox, proj, slab, outline, C, S as S30, modelSvg, diamond } from './iso.js';
import { figureLayers, rivetSvg } from './figures.js';
import { CHALK, CHALK_DIM, PALETTE, INK, f1, esc, rng } from './paper.js';
import { sunSymbol } from './scenes.js';
import { tween, ease, wait, reduced, dur } from '../motion/tween.js';
import { CAST } from '../../../cast.js';
import { benchPuzzle } from './puzzle.js';

let U = 64;
const LOTS_L = { 3: [[1.9, 1.5], [4.5, 2.7], [7.1, 1.5]], 7: [[1.2, 3.7], [3.4, 3.7], [5.6, 3.7], [2.3, 1.3], [4.5, 1.3], [6.7, 1.3], [7.8, 3.7]] };
const LOTS_P = { 3: [[1.5, 1.5], [3.0, 3.0], [4.5, 1.5]], 7: [[1.0, 5.0], [3.0, 5.0], [5.0, 5.0], [1.0, 2.7], [3.0, 2.7], [5.0, 2.7], [3.0, 0.9]] };
const R = (x, y, w, h) => ({ x, y, w, h });
const KIND_W = { block: 1, beam: 2, long: 3, plank: 4, board: 6, post: 1, wedge: 2, wedgeL: 2, sign: 1, bucket: 1, lamp: 1 };
const sheetJobs = (n) => (n === 5 ? [...bySheet(5), { id: 'rivet', friend: 'audrey', chapter: 5, rivet: true }] : bySheet(n));

export class StreetScene {
  constructor(app, o = {}) { this.app = app; this.o = o; this.sheet = app.session.scene.sheet || 1; this.anims = []; this.timers = []; this.bubble = null; this.phase = 'street'; this.mode = o.mode || 'street'; }
  get dims() { const { W, H } = this.app; const land = W > H; return { W, H, land, w: land ? 9 : 6, d: land ? 5 : 6, cx: W / 2, cy: H * (land ? 0.56 : 0.52) }; }
  lotsFor(n) { const { land, w, d } = this.dims; const jobs = sheetJobs(n); return jobs.length === 7 ? (land ? LOTS_L[7] : LOTS_P[7]) : (land ? LOTS_L[3] : LOTS_P[3]); }
  blockConfig(n, cur) {
    const { W, H, land } = this.dims; const d = n - cur; const cx = W / 2, cy = this.dims.cy;
    if (d === 0) return { x: cx, y: cy, s: 1, o: 1 };
    const sgn = Math.sign(d); const a = Math.abs(d); const s = a === 1 ? 0.5 : 0.3;
    if (land) return { x: cx + sgn * (a === 1 ? W * 0.3 : W * 0.43), y: H * (a === 1 ? 0.2 : 0.13), s, o: 0.95 };
    return { x: cx + sgn * (a === 1 ? W * 0.3 : W * 0.4), y: H * (a === 1 ? 0.16 : 0.1), s: s * 0.8, o: 0.95 };
  }
  uFor(n) { const { W, H, land } = this.dims; const u = land ? Math.min((W - 140) / 12.1, (H * 0.72) / 7) : Math.min((W - 40) / 10.4, (H * 0.55) / 6); return Math.floor(Math.max(56, Math.min(110, n === 5 && land ? u * 0.92 : u))); }
  slabOrigin() { const { w, d } = this.dims; return { x: -((w + d) * C * U) / 2, y: -((w - d) / 2) * S30 * U }; }
  tile(x, z, y = 0) { return proj(this.slabOrigin(), U, x, z, y); }

  /* ---- one block in local coordinates ---- */
  block(n, full) {
    const s = this.app.session; const o = this.slabOrigin(); const { w, d } = this.dims; const sl = slab(o, U, w, d, { thick: 16 });
    const lots = this.lotsFor(n); const jobs = sheetJobs(n); let items = [];
    jobs.forEach((j, i) => { const [lx, lz] = lots[i] || lots[0]; items.push({ j, lx, lz }); });
    items.sort((a, b) => (a.lx - a.lz) - (b.lx - b.lz) || a.lx - b.lx);
    let out = `<g><g>${sl.fill}</g><g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linejoin="round">${sl.line}<path d="${sl.grid}" stroke-width="1.3" stroke-opacity=".4"/></g></g>`;
    // street markings: a dashed centre line along the lots
    out += `<path d="M${this.tile(0.2, d / 2).x} ${this.tile(0.2, d / 2).y}L${this.tile(w - 0.2, d / 2).x} ${this.tile(w - 0.2, d / 2).y}" stroke="${CHALK}" stroke-opacity=".28" stroke-width="2" stroke-dasharray="12 12" fill="none" transform="translate(0 0)"/>`;
    this.lotPos = this.lotPos || {}; this.lotIndex = 0;
    out += this.scenery(n, lots, full);
    for (const { j, lx, lz } of items) out += this.lot(n, j, lx, lz, full);
    return out;
  }
  /** trees and lamp posts along the back edge and the road: leaf green once something on the block is built */
  scenery(n, lots, full) {
    const o = this.slabOrigin(); const { w, d } = this.dims; const s = this.app.session; const alive = sheetJobs(n).some((j) => (j.rivet ? !!s.rivet : isBuilt(s, j.id)));
    const r = rng(n * 7 + 3); let out = ''; const trees = [];
    const spots = this.dims.land ? [[0.5, 4.5], [3.0, 4.7], [5.6, 4.6], [8.4, 4.4], [0.5, 0.4], [8.4, 0.5], [4.4, 0.3]] : [[0.5, 5.4], [3, 5.6], [5.5, 5.4], [0.5, 0.5], [5.5, 0.5]];
    for (const [x, z] of spots) {
      if (lots.some(([lx, lz]) => Math.abs(lx - x) < 1.5 && Math.abs(lz - z) < 1.2)) continue;
      const base = this.tile(x, z); const tr = 20 + r() * 8; const col = alive ? '#2FB36E' : '#EAF4FF';
      trees.push(`<g><path d="M${f1(base.x - 4)} ${f1(base.y)}h8l-1 -30h-6z" fill="${alive ? '#C94A00' : '#EAF4FF'}" fill-opacity="${alive ? 1 : 0.1}"/><circle cx="${f1(base.x)}" cy="${f1(base.y - 44)}" r="${f1(tr)}" fill="${col}" fill-opacity="${alive ? 1 : 0.1}"/><circle cx="${f1(base.x + 9)}" cy="${f1(base.y - 36)}" r="${f1(tr * 0.7)}" fill="#021A52" fill-opacity="${alive ? 0.12 : 0}"/><g fill="none" stroke="${CHALK}" stroke-width="2"><circle cx="${f1(base.x)}" cy="${f1(base.y - 44)}" r="${f1(tr)}"/><path d="M${f1(base.x - 4)} ${f1(base.y)}h8l-1 -30h-6z"/></g></g>`);
    }
    return `<g class="scen">${trees.join('')}</g>`;
  }
  lot(n, j, lx, lz, full) {
    const sess = this.app.session; const o = this.slabOrigin(); const built = j.rivet ? !!sess.rivet : isBuilt(sess, j.id); const p = j.rivet ? null : byId(j.id);
    const waiting = full && !built && this.isWaiting(j.id, n);
    let layoutItems = null; let cube = null;
    if (j.rivet) layoutItems = sess.rivet; else if (built) { const b = sess.built[j.id]; if (b.layout.h) cube = b.layout.h; else layoutItems = b.layout; } else if (p) { if (p.family === 'cubes') cube = p.solutions[0]; else layoutItems = p.solutions[0]; }
    const cap = n === 5 ? 1.4 : 2.4; const gridW = p?.grid?.w || 8; const s = p ? Math.min(0.4, cap / Math.max(3, p.family === 'cubes' ? 4 : this.extent(layoutItems, gridW))) : 0.36; const depth = 1.6;
    const ext = layoutItems && layoutItems.length ? this.bounds(layoutItems) : { min: 0, max: gridW };
    const pw = p ? (p.family === 'cubes' ? 1.6 : (ext.max - ext.min) * s) + 0.6 : 2.0; const pd = (p && p.family === 'cubes' ? 1.6 : depth * s) + 0.7;
    const X0 = lx - pw / 2, Z0 = lz - pd / 2;
    const tone = built ? (this.lotIndex++ % 2 ? { left: '#E8A400', right: '#C98F00', top: '#FFD94D' } : { left: '#E8590A', right: '#C94A00', top: '#FF8A3D' }) : { left: '#AEBBD3', right: '#8FA2C4', top: '#E8F3FF' };
    const plinth = isoBox(o, U, X0, Z0, 0, pw, pd, 0.14, 'white', tone);
    let model = [];
    if (cube) { const cs = n === 5 ? 0.3 : 0.42; const nn = cube.length; for (let z = 0; z < nn; z++) for (let x = 0; x < nn; x++) for (let y = 0; y < cube[z][x]; y++) model.push(isoBox(o, U, X0 + 0.45 + x * cs, Z0 + 0.4 + z * cs, 0.12 + y * cs, cs, cs, cs, 'white', { left: '#E4DDC8', right: '#AEBBD3' })); model.sort((a, b) => a.depth - b.depth); }
    else if (layoutItems && p) {
      // terrain: banks and the creek for bridge sheets
      const terrain = []; for (const sd of p.solids) { if (sd.w === 0) continue; if (p.grid.y0 >= -1) continue; terrain.push(isoBox(o, U, X0 + 0.3 - ext.min * s + sd.x * s, Z0 + 0.35, 0.12 + (sd.y + 4) * s * 0 - 0, sd.w * s, depth * s, Math.max(0.05, sd.h * s), 'white', { left: '#0A3C8C', right: '#072B6E', top: '#1B6FCB' })); }
      const base = p.grid.y0 < -1 ? -p.grid.y0 * s : 0;
      model = modelSvg(o, U, layoutItems.map((q) => ({ ...q, y: q.y })), { tx: X0 + 0.3 - ext.min * s, tz: Z0 + 0.35, s, depth });
      // lift models by the terrain height when there is a gap
      model = layoutItems.length ? model : [];
      if (terrain.length) model = [...terrain, ...model];
    }
    const parts = [plinth, ...model];
    const brace = built && (p?.id || '').startsWith('mend') ? (() => { const bx = X0 + 0.3, bz = Z0 + pd - 0.25; return isoBox(o, U, bx, bz - 0.12, 0.12, 0.34, 0.12, 0.5, 'gold'); })() : null; if (brace) parts.push(brace);
    const ghost = !built;
    const body = ghost
      ? `<g opacity=".95"><g>${plinth.fill.replace(/fill="[^"]+"/g, 'fill="#EAF4FF" fill-opacity=".06"')}</g><g filter="url(#chalk2)" fill="none" stroke="${CHALK}" stroke-width="2" stroke-dasharray="6 8" stroke-opacity=".9">${plinth.line}</g><g filter="url(#chalk3)" fill="none" stroke="${CHALK}" stroke-width="1.6" stroke-opacity=".55">${model.map((m) => m.line).join('')}</g></g>`
      : `<g>${parts.map((m) => m.fill).join('')}</g>${outline(parts)}`;
    // the neighbour
    const nx = X0 - 0.15, nz = Z0 + pd * 0.6; const np = this.tile(nx, nz); const who = j.rivet ? null : p?.friend || j.friend;
    let fig = '';
    if (full && who && who !== 'audrey') {
      const L = figureLayers(who, np.x, np.y + 6, CAST[who]?.grownUp ? 100 : 90, { pose: built ? (this.o.arrive === j.id ? 'wave' : 'idle') : waiting ? (n === 2 ? 'rain' : 'night') : 'idle' });
      fig = built ? `${L.colour}${L.chalkFills}${L.lines}` : `${L.chalkFills}${L.lines}${L.faceChalk}`;
      fig = `<g class="fig" data-who="${who}" style="animation-delay:${(who.length * 0.37).toFixed(2)}s">${fig}</g>`;
    }
    const label = full && who ? `<text x="${f1(this.tile(lx, lz + pd / 2 + 0.2).x - 10)}" y="${f1(this.tile(lx, lz - pd / 2 - 0.1).y + 54)}" font-size="20" fill="${CHALK}" fill-opacity=".85" text-anchor="middle" style="font-family:'Barlow Condensed';font-weight:600;letter-spacing:.1em">${j.rivet ? "RIVET'S" : esc((CAST[who]?.name || '').toUpperCase())}</text>` : '';
    const bowl = j.rivet && !built ? `<ellipse cx="${f1(this.tile(lx, lz, 0.12).x)}" cy="${f1(this.tile(lx, lz, 0.12).y)}" rx="22" ry="10" fill="#FF6A13" stroke="${CHALK}" stroke-width="2"/>` : '';
    const key = j.rivet ? 'rivet' : j.id; const c = this.tile(lx, lz, 0.9);
    this.lotPos[key] = { local: { x: c.x, y: c.y }, nb: np };
    return `<g class="lot" data-lot="${key}">${body}${bowl}${label}${fig}</g>`;
  }
  bounds(items) { const wOf = (k) => KIND_W[k] || 1; return { min: Math.min(...items.map((q) => q.x)), max: Math.max(...items.map((q) => q.x + wOf(q.kind))) }; }
  extent(items, gridW) { if (!items || !items.length) return gridW; const b = this.bounds(items); return Math.max(3, b.max - b.min); }
  isWaiting(id, n) { const s = this.app.session; if (n === 2) { if (!isBuilt(s, 'shelter')) return false; if (id === 'sign') return s.choices.ch2 === 'luke' || false; if (id === 'seesaw') return s.choices.ch2 === 'mommy'; return false; } if (n === 5) return MENDS.includes(id) && !isBuilt(s, id) && s.choices.ch5.length > 0; return false; }

  /* ---- the whole scene ---- */
  mount() {
    const app = this.app; const s = app.session; const { W, H, land } = this.dims; const n = this.sheet; U = this.uFor(n); const pal = this.mode === 'ending' ? 1 : n; const ins = app.ins;
    this.lotPos = {}; const L = ins.left + 16, Rr = W - ins.right - 16, T = ins.top + 16, B = H - ins.bottom - 16;
    const blocks = [1, 2, 3, 4, 5].map((k) => { U = this.uFor(k); const cfg = this.blockConfig(k, n); const full = k === n; const g = `<g id="blk${k}" class="blk${full ? ' cur' : ''}" transform="translate(${f1(cfg.x)} ${f1(cfg.y)}) scale(${cfg.s})" opacity="${cfg.o}">${this.block(k, full)}</g>`; return { k, g, cfg }; });
    const order = blocks.sort((a, b) => (a.k === n ? 1 : 0) - (b.k === n ? 1 : 0) || Math.abs(b.k - n) - Math.abs(a.k - n));
    const sun = this.skyMarks(n, W, H, land);
    const roll = []; const rw = 84; const gap = 10; const total = 5 * rw + 4 * gap; const startX = (W - total) / 2; const ry = B - 84;
    for (let k = 1; k <= 5; k++) {
      const done = bySheet(k).filter((p) => isBuilt(s, p.id)).length; const all = bySheet(k).length;
      roll.push(button({ name: `roll:${k}`, label: String(k), rect: R(startX + (k - 1) * (rw + gap), ry, rw, 84), cls: k === n ? 'on' : '', aria: `Sheet ${k}, ${SHEET_NAMES[k]}, ${done} of ${all} built`, extra: `<span class="pips">${Array.from({ length: all }, (_, i) => `<i class="${i < done ? 'f' : ''}"></i>`).join('')}</span>` }));
    }
    const free = button({ name: 'free', label: 'FREE PLAY', icon: 'free', rect: R(Math.max(L, startX - 118 - 14), ry, 118, 84) });
    const plans = button({ name: 'plans', label: 'PLANS', icon: 'plans', rect: R(Math.min(Rr - 118, startX + total + 14), ry, 118, 84) });
    const lastBtn = isBuilt(s, 'lantern') ? button({ name: 'last', label: 'THE LAST SHEET', icon: 'next', rect: R(Rr - 72 - 12 - 190, T, 190, 72), cls: 'small' }) : '';
    const noteRect = land ? R(L + 84, T, Rr - L - 84 - 84 - (lastBtn ? 204 : 0), 72) : R(L, T + 82, Rr - L, 72);
    this.noteText = this.o.rest ? '' : this.cardLine(n);
    app.root.innerHTML = `<div class="screen street sheet sheet${pal}${app.reduced ? ' reduced' : ''}" data-screen="street" data-sheet="${n}">
<svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="url(#paper${pal})"/><rect width="${W}" height="${H}" fill="url(#glow${pal})"/>${sun}${app.lite ? '' : `<rect width="${W}" height="${H}" fill="url(#grain)" style="mix-blend-mode:screen" opacity=".5"/>`}<path d="M${W / 2} 0V${H}M0 ${H / 2}H${W}" stroke="#04184A" stroke-opacity=".26" stroke-width="2"/></svg>
<svg class="L world" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${order.map((b) => b.g).join('')}</svg>
<svg class="L rv" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="rvG"></g></svg>
<svg class="L vg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="url(#vig)"/></svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, ins)}</svg>
<div class="L ui" id="ui"><div id="hits"></div>${button({ name: 'home', label: 'HOME', icon: 'home', rect: R(L, T, 72, 72) })}${noteCard(this.noteText, noteRect)}${button({ name: 'sound', label: s.settings.sound ? 'SOUND' : 'MUTED', icon: s.settings.sound ? 'sound' : 'soundoff', rect: R(Rr - 72, T, 72, 72) })}${lastBtn}${free}${plans}${roll.join('')}<div id="over"></div></div><div class="L modal" id="modal" hidden></div></div>`;
    this.el = app.root.firstElementChild; this.q = (x) => this.el.querySelector(x);
    U = this.uFor(n); this.place(); this.bind(); this.afterMount();
    app.ready(this, 600);
  }
  cardLine(n) { const k = `CARD${n}`; return this.app.lines[k]?.text || ''; }
  skyMarks(n, W, H, land) {
    const pal = PALETTE[n]; let s = ''; const r = rng(n * 31);
    const celestial = (cx, cy, rr, col) => { const P = sunSymbol(cx, cy, rr); return `<g>${P.colour()}${P.chalk({ filter: 'chalk3', inv: false })}</g>`; };
    if (n === 1 || n === 3) s += celestial(W * (land ? 0.1 : 0.84), H * (land ? 0.33 : 0.36), W * 0.04);
    if (n === 4) s += celestial(W * 0.1, H * 0.34, W * 0.03);
    if (n === 4 || n === 5) for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H * 0.45; s += `<path d="M${f1(x - 5)} ${f1(y)}h10M${f1(x)} ${f1(y - 5)}v10" stroke="${CHALK}" stroke-width="1.6" stroke-opacity=".7"/>`; }
    if (n === 5) s += `<path d="M${W * 0.14} ${H * 0.13}a${W * 0.035} ${W * 0.035} 0 1 0 ${W * 0.02} ${W * 0.056}a${W * 0.027} ${W * 0.027} 0 1 1 ${-W * 0.02} ${-W * 0.056}z" fill="#fff" fill-opacity=".9" stroke="${CHALK}" stroke-width="2.4"/>`;
    if (n === 2) s += `<g class="rain">${Array.from({ length: 60 }, () => { const x = r() * W, y = r() * H; return `<path d="M${f1(x)} ${f1(y)}l-3 20"/>`; }).join('')}</g>`;
    return s;
  }
  place() { // hit areas follow the final block transform
    const cur = this.blockConfig(this.sheet, this.sheet); const hits = [];
    const jobs = sheetJobs(this.sheet);
    for (const j of jobs) { const key = j.rivet ? 'rivet' : j.id; const lp = this.lotPos[key]; if (!lp) continue; const x = cur.x + lp.local.x * cur.s, y = cur.y + lp.local.y * cur.s; hits.push(`<button class="lothit" type="button" data-pt="lot:${key}" data-lot="${key}" aria-label="${esc(key === 'rivet' ? "Rivet's lot" : byId(key)?.title || key)}" style="left:${f1(x - 62)}px;top:${f1(y - 54)}px;width:124px;height:108px"></button>`); }
    this.q('#hits').innerHTML = hits.join('');
    // Rivet sits by the suggested lot
    const sg = suggestions(this.app.session); const key = sg.find((id) => jobs.some((j) => j.id === id)); const lp = key && this.lotPos[key];
    let rv = '';
    if (lp && !this.o.rest) { const x = cur.x + lp.nb.x * cur.s + 78, y = cur.y + lp.nb.y * cur.s + 14; rv = rivetSvg(x, y, 78, { state: 'sit', cls: 'sitter' }) + `<g class="arrowbob" fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><path d="M${f1(cur.x + lp.local.x * cur.s)} ${f1(cur.y + lp.local.y * cur.s - 118)}v36m-12 -12l12 12l12 -12"/></g>`; }
    else if (this.o.rest || this.sleepRivet) { const x = cur.x + 40, y = cur.y + this.dims.d * 14; rv = rivetSvg(cur.x + (this.dims.land ? this.dims.w * 20 : 40), cur.y + this.dims.d * S30 * U * 0.5 + 30, 84, { state: 'sleep' }); }
    this.q('#rvG').innerHTML = rv;
  }
  isMended() { return false; }
  bind() {
    const app = this.app; const on = (n, fn) => this.q(`[data-pt="${n}"]`)?.addEventListener('click', (e) => { app.fx.tick(); fn(e); });
    on('home', () => app.home()); on('sound', () => app.cycleSound(this)); on('note', () => app.speak(app.lines[`CARD${this.sheet}`], true));
    on('free', () => this.freeChooser()); on('plans', () => app.openPlans()); on('last', () => app.showEnding());
    for (let k = 1; k <= 5; k++) on(`roll:${k}`, () => this.goSheet(k));
    this.el.querySelectorAll('.lothit').forEach((b) => b.addEventListener('click', () => this.tapLot(b.dataset.lot)));
  }
  afterMount() {
    const app = this.app; const n = this.sheet; app.fx.ambience(n);
    const rest = this.o.rest; const s = app.session;
    if (rest) return this.restScene(rest);
    const jobs = sheetJobs(n).filter((j) => !j.rivet); const sg = suggestions(s);
    const card = app.lines[`CARD${n}`]; const first = app.lastCard !== n; app.lastCard = n;
    const open = sg.filter((id) => jobs.some((j) => j.id === id));
    const choose = (n === 2 && open.length === 2) || (n === 5 && open.length >= 2 && open.every((id) => MENDS.includes(id)));
    const seq = [];
    if (card && !this.o.silent && (first || !choose)) seq.push('CARD' + n);
    if (first && n === 4) seq.push('PLANS1', 'PLANS2');
    if (first && n === 5) seq.push('WIND1', 'WIND2', 'WIND3');
    if (choose) seq.push(n === 2 ? 'CHOICE2' : 'CHOICE5');
    if (seq.length) { this.setNote(app.lines[seq[0]]); if (first || choose) app.speak(app.lines[seq[0]]); seq.slice(1).forEach((k, i) => this.later(() => this.setNote(app.lines[k], true), 3800 * (i + 1))); }
    if (choose) this.chooser(open);
    app.voicePrepare([card, app.lines.CHOICE2, app.lines.CHOICE5, app.lines.PLANS1, app.lines.WIND1].filter(Boolean));
  }
  setNote(line, speak = false) { this.noteText = line.text; const t = this.q('.note .txt'); if (t) t.textContent = line.text; if (speak) this.app.speak(line); }
  tapLot(key) {
    const app = this.app; const s = app.session;
    if (key === 'rivet') { if (s.rivet) { this.bubbleFor(key, { who: 'audrey', text: 'Rivet curls up inside.' }); return; } app.openBench('rivet'); return; }
    const p = byId(key); const built = isBuilt(s, key);
    if (!built) { if (this.sheet === 2 && (key === 'sign' || key === 'seesaw') && isBuilt(s, 'shelter')) { if (!s.choices.ch2) { s.choices.ch2 = key === 'sign' ? 'mommy' : 'luke'; app.save(); } } if (this.sheet === 5 && MENDS.includes(key)) this.pickMend(key); return app.openJob(key); }
    const line = app.streetLines[key]; this.bubbleFor(key, line ? { who: line.who, text: line.text } : null);
  }
  pickMend(key) { const s = this.app.session; if (!s.choices.ch5.length) { s.choices.ch5 = MENDS.filter((m) => !isBuilt(s, m) || m === key); } for (const m of MENDS) if (m !== key && !isBuilt(s, m)) this.app.waiting.add(m); }
  bubbleFor(key, line) {
    const app = this.app; const over = this.q('#over'); const cur = this.blockConfig(this.sheet, this.sheet); const lp = this.lotPos[key]; if (!lp) return;
    const x = cur.x + lp.nb.x * cur.s, y = cur.y + lp.nb.y * cur.s - 150; const w = 280, h = key === 'rivet' || !line ? 100 : 170;
    const bx = Math.max(16, Math.min(app.W - w - 16, x - w / 2)); const by = Math.max(100, y - h);
    over.innerHTML = `<div class="bubble" style="left:${f1(bx)}px;top:${f1(by)}px;width:${w}px"><p>${esc(line?.text || '')}</p>${key !== 'rivet' ? button({ name: 'again', label: 'BUILD AGAIN', icon: 'replay', rect: R(14, 82, w - 28, 72), cls: 'small' }) : ''}<i class="tail" style="left:${f1(Math.max(20, Math.min(w - 20, x - bx)))}px"></i></div>`;
    over.querySelector('[data-pt="again"]')?.addEventListener('click', () => { over.innerHTML = ''; app.openJob(key); });
    if (line) { this.setNote(line, true); }
    clearTimeout(this.bt); this.bt = setTimeout(() => { over.innerHTML = ''; }, 6000);
  }
  goSheet(k) {
    const app = this.app; if (k === this.sheet) { this.bubble = null; return; }
    app.fx.arrive(); app.session.scene.sheet = k; app.save(); this.slideTo(k);
  }
  slideTo(k) {
    const app = this.app; const from = this.sheet; this.sheet = k; this.o = { ...this.o, rest: null };
    // animate the block groups between their configurations, then rebuild the details for the new current block
    const groups = [1, 2, 3, 4, 5].map((i) => ({ i, g: this.q(`#blk${i}`), a: this.blockConfig(i, from), b: this.blockConfig(i, k) }));
    this.q('#hits').innerHTML = ''; this.q('#rvG').innerHTML = ''; this.q('#over').innerHTML = '';
    this.anims.push(tween(700, (t) => { for (const { g, a, b } of groups) { const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, sc = a.s + (b.s - a.s) * t; g.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(${f1(sc * 1000) / 1000})`); } }, { ease: ease.inOutCubic, onDone: () => { if (!this.dead) this.mount(); } }));
  }
  chooser(ids) {
    const app = this.app; const over = this.q('#over'); const { W, H, land } = this.dims; const B = H - app.ins.bottom - 16; const w = 220, h = 96; const gap = 16; const total = ids.length * w + (ids.length - 1) * gap; const x0 = (W - total) / 2; const y = B - 84 - 24 - h;
    over.insertAdjacentHTML('beforeend', ids.map((id, i) => { const p = byId(id); const who = p.friend; return button({ name: `choice:${id}`, label: (CAST[who]?.name || '').toUpperCase(), icon: null, rect: R(x0 + i * (w + gap), y, w, h), cls: 'choice', aria: `${CAST[who]?.name}: ${p.title}`, extra: `<em class="cap">${esc(p.title)}</em>` }).replace('<span class="in">', `<span class="in">${faceSvg(CAST[who])}`); }).join(''));
    for (const id of ids) over.querySelector(`[data-pt="choice:${id}"]`)?.addEventListener('click', () => { app.fx.tick(); this.tapLot(id); });
  }
  freeChooser() {
    const app = this.app; const m = this.q('#modal'); const { W, H, land } = this.dims; const w = Math.min(land ? 720 : 660, W - 48), h = 360; const x = (W - w) / 2, y = (H - h) / 2; const bw = (w - 72) / 2;
    m.innerHTML = `<div class="dim"></div><div class="card ask" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${h}px"><p class="q">${esc(app.lines.FREE_INTRO.text)}</p>${button({ name: 'bench-elev', label: 'ELEVATION BENCH', icon: 'free', rect: R(24, 90, bw, 180), primary: true, cls: 'tall' })}${button({ name: 'bench-cubes', label: 'CUBE BENCH', icon: 'cube', rect: R(48 + bw, 90, bw, 180), primary: true, cls: 'tall' })}${button({ name: 'close', label: 'CLOSE', icon: 'close', rect: R(w - 24 - 130, h - 80, 130, 66), cls: 'small' })}</div>`;
    m.hidden = false; m.classList.add('in'); const go = (n, fn) => m.querySelector(`[data-pt="${n}"]`).addEventListener('click', () => { app.fx.tick(); fn(); });
    go('bench-elev', () => app.openBench('elev')); go('bench-cubes', () => app.openBench('cubes')); go('close', () => { m.hidden = true; m.innerHTML = ''; m.classList.remove('in'); });
  }
  restScene(n) {
    const app = this.app; const over = this.q('#over'); const { W, H } = this.dims; const B = H - app.ins.bottom - 16; const w = 220, h = 96, gap = 14; const total = 3 * w + 2 * gap; const x0 = (W - total) / 2; const y = B - 84 - 20 - h;
    const restLine = app.lines[`REST${n}`]; if (restLine) this.setNote(restLine, true); app.fx.rest(); this.sleepRivet = true; this.place();
    const pause = app.sittingSheets >= 3 && !app.pauseShown; if (pause) { app.pauseShown = true; this.later(() => this.setNote(app.lines.PAUSE, true), 4200); }
    over.insertAdjacentHTML('beforeend', `<div class="trio">${[['stay', 'STAY AND LOOK', 'stay'], ['next-sheet', 'NEXT SHEET', 'next'], ['rest-free', 'FREE PLAY', 'free']].map(([nm, lb, ic], i) => button({ name: nm, label: lb, icon: ic, rect: R(x0 + i * (w + gap), y, w, h), cls: 'rest' })).join('')}</div>`);
    over.querySelector('[data-pt="stay"]').addEventListener('click', () => { app.fx.tick(); over.querySelector('.trio')?.remove(); });
    over.querySelector('[data-pt="next-sheet"]').addEventListener('click', () => { app.fx.tick(); over.querySelector('.trio')?.remove(); this.sleepRivet = false; this.goSheet(Math.min(5, n + 1)); if (n === 5) app.showEnding(); });
    over.querySelector('[data-pt="rest-free"]').addEventListener('click', () => { app.fx.tick(); this.freeChooser(); });
    if (n === 5 || allBuilt(app.session) && n === 5) { /* the last sheet leads to the ending from NEXT SHEET */ }
  }
  later(fn, ms) { this.timers.push(setTimeout(() => { if (!this.dead) fn(); }, ms)); }
  pointOf(name) {
    if (name.startsWith('lot:')) { const b = this.q(`[data-pt="${name}"]`); if (!b) return null; const r = b.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height * 0.55, w: r.width, h: r.height } : null; }
    return null;
  }
  destroy() { this.dead = true; this.anims.forEach((a) => a.cancel()); this.timers.forEach(clearTimeout); this.app.fx.stopAmbience(); }
  resize() { this.mount(); }
  hook() { return { screen: this.phase === 'ending' ? 'ending' : 'street', sheet: this.sheet, family: null, ready: !this.anims.length || true }; }
}

/* ============================== PLANS CHEST ============================== */
export class PlansScene {
  constructor(app, o = {}) { this.app = app; this.o = o; this.timers = []; }
  mount() {
    const app = this.app; const { W, H, ins } = app; const land = W > H; const s = app.session; const L = ins.left + 16, Rr = W - ins.right - 16, T = ins.top + 16, B = H - ins.bottom - 16;
    const cols = land ? 3 : 2, rows = land ? 2 : 3; const aw = Rr - L - 40, ah = B - T - 84 - 120; const fw = Math.min(280, (aw - (cols - 1) * 24) / cols), fh = Math.min(240, (ah - (rows - 1) * 24) / rows);
    const gx0 = (W - (cols * fw + (cols - 1) * 24)) / 2, gy0 = T + 130;
    let frames = ''; let hits = '';
    for (let i = 0; i < 6; i++) {
      const c = i % cols, r = Math.floor(i / cols); const x = gx0 + c * (fw + 24), y = gy0 + r * (fh + 24); const plan = s.plans[i];
      frames += `<g><rect x="${f1(x)}" y="${f1(y)}" width="${f1(fw)}" height="${f1(fh)}" fill="#072B6E" fill-opacity=".9"/><g filter="url(#chalk${(i % 5) + 1})" fill="none" stroke="${CHALK}" stroke-width="3"><rect x="${f1(x + 4)}" y="${f1(y + 4)}" width="${f1(fw - 8)}" height="${f1(fh - 8)}"/></g><path d="M${f1(x + 6)} ${f1(y + 6)}H${f1(x + fw - 6)}L${f1(x + fw - 30)} ${f1(y + 40)}H${f1(x + 6)}z" fill="#fff" fill-opacity=".05"/>${plan ? this.thumb(plan, x, y, fw, fh) : `<text x="${f1(x + fw / 2)}" y="${f1(y + fh / 2 + 7)}" font-size="22" fill="${CHALK}" fill-opacity=".55" text-anchor="middle">empty</text>`}</g>`;
      hits += `<button class="plan" type="button" data-pt="plan:${i}" aria-label="${plan ? `Saved plan ${i + 1}` : `Empty drawer ${i + 1}`}" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(fw)}px;height:${f1(fh)}px"></button>`;
    }
    const line = this.o.replace ? app.lines.SAVED : app.lines.FREE_INTRO;
    app.root.innerHTML = `<div class="screen plans sheet sheet1" data-screen="plans"><svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="url(#paper1)"/><rect width="${W}" height="${H}" fill="url(#glow1)"/>${app.lite ? '' : `<rect width="${W}" height="${H}" fill="url(#grain)" style="mix-blend-mode:screen" opacity=".5"/>`}
<g filter="url(#chalk2)" fill="#06265E" fill-opacity=".4" stroke="${CHALK}" stroke-width="3"><path d="M${f1(gx0 - 28)} ${f1(gy0 - 26)}H${f1(gx0 + cols * (fw + 24) + 4)}V${f1(gy0 + rows * (fh + 24) + 4)}H${f1(gx0 - 28)}z"/></g>${frames}<rect width="${W}" height="${H}" fill="url(#vig)"/></svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, ins)}</svg>
<div class="L ui">${button({ name: 'home', label: 'HOME', icon: 'home', rect: R(L, T, 72, 72) })}${noteCard(this.o.replace ? 'The chest is full. Tap a drawer to replace it.' : 'The plans chest. Tap a plan to open a copy.', R(L + 84, T, Rr - L - 84 - 84, 72))}${button({ name: 'sound', label: s.settings.sound ? 'SOUND' : 'MUTED', icon: 'sound', rect: R(Rr - 72, T, 72, 72) })}${hits}${button({ name: 'street', label: 'STREET', icon: 'street', rect: R(W / 2 - 110, B - 84, 220, 84), primary: true })}</div><div class="L modal" id="modal" hidden></div></div>`;
    this.el = app.root.firstElementChild; const q = (x) => this.el.querySelector(x); const on = (n, fn) => q(`[data-pt="${n}"]`)?.addEventListener('click', () => { app.fx.tick(); fn(); });
    on('home', () => app.home()); on('street', () => app.toStreet()); on('sound', () => app.cycleSound(this));
    this.el.querySelectorAll('.plan').forEach((b, i) => {
      let lp = 0, long = false; b.addEventListener('pointerdown', () => { long = false; lp = setTimeout(() => { long = true; if (s.plans[i]) this.askDelete(i); }, 600); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => clearTimeout(lp));
      b.addEventListener('click', (e) => { if (long) { long = false; return; } app.fx.tick(); this.openPlan(i); });
    });
    app.ready(this, 300);
  }
  thumb(plan, x, y, w, h) {
    let parts = []; const pad = 26;
    const fit = (xw, zd, yh) => { const u = Math.min((w - 2 * pad) / ((xw + zd) * C), (h - 2 * pad - 24) / ((xw + zd) * S + yh)); const sw = (xw + zd) * C * u, sh = (xw + zd) * S * u + yh * u; return { u, o: { x: x + (w - sw) / 2, y: y + 24 + (h - 24 - sh) / 2 + yh * u + zd * S * u } }; };
    if (plan.kind === 'cubes') { const n = plan.h.length; const top = Math.max(1, ...plan.h.flat()); const { u, o } = fit(n, n, top); for (let zz = 0; zz < n; zz++) for (let xx = 0; xx < n; xx++) for (let yy = 0; yy < plan.h[zz][xx]; yy++) parts.push(isoBox(o, u, xx, zz, yy, 1, 1, 1, 'white', { left: '#E4DDC8', right: '#AEBBD3' })); parts.sort((a, b) => a.depth - b.depth); }
    else { const xs = plan.pieces.map((q) => q.x), xe = plan.pieces.map((q) => q.x + (KIND_W[q.kind] || 1)); const minX = Math.min(...xs), maxX = Math.max(...xe); const top = Math.max(...plan.pieces.map((q) => q.y + (q.kind === 'post' ? 2 : 1))); const { u, o } = fit(maxX - minX, 1.4, top); parts = modelSvg(o, u, plan.pieces.map((q) => ({ ...q })), { tx: -minX, tz: 0, s: 1, depth: 1.4 }); }
    return `<g>${parts.map((p) => p.fill).join('')}</g>${outline(parts)}`;
  }
  openPlan(i) {
    const app = this.app; const s = app.session; if (this.o.replace) { const plan = this.o.replace; s.plans[i] = { id: s.plans[i]?.id || `q${Date.now().toString(36)}${i}`, ...plan }; app.save(); return app.toStreet(); }
    const plan = s.plans[i]; if (!plan) return; delete plan.__; if (plan.kind === 'cubes') { s.draft['bench:cubes'] = { h: plan.h.map((r) => r.slice()), plumb: false, rung: 0 }; app.openBench('cubes'); }
    else { s.draft['bench:elev'] = { pieces: plan.pieces.map((q) => ({ ...q })), plumb: false, rung: 0, snap: plan.snap || 1, gust: plan.gust || 0 }; app.openBench('elev'); }
  }
  askDelete(i) { this.app.ask({ line: { who: 'narrator', text: 'Throw this plan away?' }, yes: 'THROW AWAY', no: 'KEEP IT', yesIcon: 'trash', noIcon: 'keep', pic: 'plans' }, (ok) => { if (ok) { this.app.session.plans.splice(i, 1); this.app.save(); this.mount(); } }); }
  destroy() {}
  hook() { return { screen: 'plans', ready: true }; }
}

/* ============================== ENDING ============================== */
export class EndingScene extends StreetScene {
  constructor(app, o = {}) { super(app, { ...o, mode: 'ending' }); this.sheet = 5; this.phase = 'ending'; this.step = 0; }
  mount() {
    const app = this.app; const s = app.session; this.sheet = 5; super.mount();
    this.q('#over').innerHTML = ''; app.fx.stopAmbience();
    const house = !!this.o.house; const seq = house ? ['END4', 'END5', 'END6'] : [(Object.keys(s.built).length < 18 ? 'END1_B' : 'END1'), 'END2', 'END3'];
    if (this.o.house) this.sleepRivet = true;
    this.say(seq);
    app.session.scene = { screen: 'ending', sheet: 5, puzzle: null, bench: null }; app.save(); app.fx.ending();
    this.q('#rvG').innerHTML = ''; this.placeRivet(house);
  }
  placeRivet(house) {
    const cur = this.blockConfig(5, 5); const lp = this.lotPos.rivet; if (!lp) return; const x = cur.x + lp.nb.x * cur.s + 90, y = cur.y + lp.nb.y * cur.s + 20;
    this.q('#rvG').innerHTML = rivetSvg(x, y, 90, { state: house ? 'sleep' : 'think' });
  }
  say(seq) {
    const app = this.app; let i = 0; const over = this.q('#over');
    const next = () => { if (this.dead) return; const l = app.lines[seq[i]]; if (!l) return finish(); this.setNote(l, true); i += 1; if (i < seq.length) this.timer = setTimeout(next, 3800); else this.timer = setTimeout(finish, 3200); };
    const finish = () => {
      if (this.dead || this.finished) return; this.finished = true; const { W, H } = this.dims; const B = H - this.app.ins.bottom - 16; const w = 240, h = 96, gap = 16; const x0 = (W - (2 * w + gap)) / 2; const y = B - 84 - 24 - h;
      if (this.o.house) { over.innerHTML = button({ name: 'look', label: 'LOOK AROUND', icon: 'street', rect: R((W - w) / 2, y, w, h), primary: true }); }
      else { app.session.seen.ending = true; app.save(); over.innerHTML = `${button({ name: 'build-it', label: 'BUILD IT', icon: 'free', rect: R(x0, y, w, h), primary: true })}${button({ name: 'look', label: 'LOOK AROUND', icon: 'street', rect: R(x0 + w + gap, y, w, h), primary: true })}`; }
      over.querySelector('[data-pt="build-it"]')?.addEventListener('click', () => { app.fx.tick(); app.openBench('rivet'); });
      over.querySelector('[data-pt="look"]')?.addEventListener('click', () => { app.fx.tick(); app.toStreet(5); });
    };
    this.timer = setTimeout(next, 600); this.q('.note')?.addEventListener('click', () => { clearTimeout(this.timer); this.finished = false; i = Math.max(0, i - 1); next(); });
  }
  destroy() { clearTimeout(this.timer); super.destroy(); }
  afterMount() {}
  hook() { return { screen: 'ending', sheet: 5, ready: true }; }
}
