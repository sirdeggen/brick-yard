// The cube sheet (docs 3.10): isometric cubes on a platform, three drawings pinned beside it, THAT'S IT when they match.
import { PuzzleScreen } from './puzzle.js';
import { screenLayout } from '../layout.js';
import { frontOf, sideOf, topOf, countOf, matches } from '../engine/cubes.js';
import { closestHeights, nextCube } from '../engine/hints.js';
import { isoBox, proj, slab, outline, C, S as S30 } from './iso.js';
import { plate } from './backdrops.js';
import { figureLayers, rivetSvg } from './figures.js';
import { button, noteCard, frameSvg, titleBlock, ICONS } from './ui.js';
import { CHALK, PALETTE, INK, f1, esc, bloomMasks, setBloom } from './paper.js';
import { tween, ease, wait, reduced, dur } from '../motion/tween.js';
import { byId } from '../data/puzzles.js';
import { SHEET_NAMES, suggestions } from '../state/session.js';

const SUN = '#FFC20E';
const empty = (n) => Array.from({ length: n }, () => new Array(n).fill(0));
const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };

export class CubeScreen extends PuzzleScreen {
  static bench() { return { id: 'bench:cubes', title: 'The cube bench', chapter: 4, family: 'cubes', size: 4, maxH: 4, stock: 99, bench: 'cubes', views: { front: [0, 0, 0, 0], side: [0, 0, 0, 0] }, solutions: [], goals: [], rack: [], use: 'none', at: null }; }
  constructor(app, def) {
    super(app, def); this.n = def.size || 4; this.h = empty(this.n); this.take = false; this.sheetNo = 4; this.free = !!def.bench; this.pieces = []; this.flash = null;
  }
  get kinds() { return ['cube']; }
  drawerList() { return ['cube/white']; }
  get puzzle() { return this.p; }
  countLeft() { return Math.max(0, (this.p.stock ?? 99) - countOf(this.h)); }

  mount() {
    const s = this.app.session; const d = s.draft[this.key];
    if (d && d.h) { this.h = d.h.map((r) => r.slice()); this.rung = d.rung || 0; }
    else if (this.free && false) this.h = empty(this.n);
    this.served = !this.free && !!s.built[this.p.id] && !d;
    if (this.served && !d) { const b = s.built[this.p.id]; if (b?.layout?.h) this.h = b.layout.h.map((r) => r.slice()); }
    this.build(); this.enter();
  }
  layout() { const { W, H, ins } = this.app; return screenLayout(W, H, ins, { mode: this.free ? 'benchCubes' : 'cubes', kinds: 1, grid: null }); }

  build() {
    const app = this.app; const { W, H } = app; const lay = this.lay = this.layout(); const n = this.n; const maxH = this.p.maxH || 3; const area = lay.sheet;
    // fit the platform: width 2n*C*u, height n*u + maxH*u (plus the slab)
    const u = Math.max(40, Math.min(100, (area.w - 24) / (2 * n * C), (area.h - 60) / (n + maxH + 0.4)));
    this.u = u; this.maxH = maxH; const cx = area.x + area.w / 2;
    const contentH = (n * S30 * 2 + maxH) * u; this.o = { x: cx - n * C * u, y: area.y + Math.max(20, (area.h - contentH - 30) / 2) + maxH * u + n * S30 * u };
    const o = this.o; this.G = { x0: lay.x0 || area.x, groundY: o.y - n * S30 * u * 0.6, cell: u * 0.95 };
    this.cols = this.columnList();
    const pal = PALETTE[4]; const pl = plate(4, area, this.G);
    const sl = slab(o, u, n, n);
    const ui = this.uiHtml(lay);
    const sceneSvg = `<svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" data-sheet="4"><defs>${bloomMasks(W, H, o.x + n * C * u, o.y, this.served ? Math.hypot(W, H) : 0)}<clipPath id="sclip"><rect x="${f1(area.x)}" y="${f1(area.y)}" width="${f1(area.w)}" height="${f1(area.h)}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="url(#paper4)"/><rect width="${W}" height="${H}" fill="url(#glow4)"/>
<g clip-path="url(#sclip)"><g class="plate">${pl.chalk}<g mask="url(#bm)">${pl.colour}</g></g><g class="anim">${pl.anim}</g></g>
${app.lite ? '' : `<rect width="${W}" height="${H}" fill="url(#grain)" style="mix-blend-mode:screen" opacity=".5"/>`}
<path d="M${W / 2} 0V${H}M0 ${H / 2}H${W}" stroke="#04184A" stroke-opacity=".26" stroke-width="2"/>
<g class="slab"><g>${sl.fill}</g><g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linejoin="round">${sl.line}<path d="${sl.grid}" stroke-width="1.4" stroke-opacity=".45"/></g></g>
<g class="figs">${this.figs()}</g>
<rect width="${W}" height="${H}" fill="url(#vig)"/>${lay.title ? titleBlock(lay.title, `${SHEET_NAMES[4]} . SHEET 4/5`, this.p.title || '', '1:20') : ''}</svg>`;
    app.root.innerHTML = `<div class="screen puzzle cubesheet sheet sheet4${app.reduced ? ' reduced' : ''}${this.builtOnce ? ' noroll' : ''}" data-screen="puzzle">${sceneSvg}
<svg class="L rk" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${this.rackSvg(lay)}</svg>
<svg class="L pcs" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="scf"></g><g id="brk"></g><g id="sel"></g></svg>
<svg class="L drw" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="drawings"></g></svg>
<svg class="L ovl" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="needG"></g><g id="dynG"></g><g id="actG"></g><g id="fxG"></g></svg>
<svg class="L rv" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="rvG"></g><g id="rvw"></g></svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, app.ins)}</svg>
<div class="L ui">${ui}</div><div class="L modal" id="modal" hidden></div></div>`;
    this.el = app.root.firstElementChild; this.q = (s) => this.el.querySelector(s); this.builtOnce = true;
    this.renderPieces(); this.renderRivet(); this.refreshButtons(); this.bindEvents();
    for (const k of ['sound', 'home', 'note']) void k;
    this.bindDrawings();
  }
  figs() {
    const lay = this.lay; const p = this.p; if (!p.at?.who) return '';
    const h = lay.land ? 190 : 134; const x = lay.sheet.x + lay.sheet.w - 56; const y = this.o.y + this.n * S30 * this.u + 40;
    const L = figureLayers(p.at.who, x, Math.min(y, lay.sheet.y + lay.sheet.h - 6), h, { pose: this.served ? 'glad' : 'idle' });
    const a = figureLayers('audrey', lay.sheet.x + 50, Math.min(y, lay.sheet.y + lay.sheet.h - 6), lay.land ? 150 : 112, { pose: this.served ? 'glad' : 'think' });
    const dim = (X) => (this.served ? '' : `<g opacity=".78">${X.colour}</g>`);
    return `${dim(L)}<g mask="url(#bm)">${L.colour}</g>${L.chalkInv}${L.lines}<g class="bob">${dim(a)}<g mask="url(#bm)">${a.colour}</g>${a.chalkInv}${a.lines}</g>`;
  }
  uiHtml(lay) {
    const c = lay.ctl; const parts = [];
    parts.push(button({ name: 'home', label: 'HOME', icon: 'home', rect: c.home }), button({ name: 'street', label: 'STREET', icon: 'street', rect: c.street, aria: 'Back to the street, your cubes are kept' }), noteCard(this.noteText || '', lay.note));
    parts.push(button({ name: 'sound', label: this.soundLabel(), icon: this.soundIcon(), rect: c.sound, aria: 'Sound and voice' }), button({ name: 'undo', label: 'UNDO', icon: 'undo', rect: c.undo }), button({ name: 'clear', label: 'CLEAR', icon: 'trash', rect: c.clear }));
    if (c.hint) parts.push(button({ name: 'hint', label: 'HINT', icon: 'hint', rect: c.hint }));
    if (this.free) { parts.push(button({ name: 'save', label: 'SAVE', icon: 'save', rect: c.save }), button({ name: 'plans', label: 'PLANS', icon: 'plans', rect: c.plans })); }
    const dr = lay.drawers[0];
    parts.push(`<button class="drawer" type="button" data-pt="rack:cube/white" data-drawer="cube/white" data-i="0" aria-label="cube" style="left:${f1(dr.x)}px;top:${f1(dr.y)}px;width:${f1(dr.w)}px;height:${f1(dr.h)}px"><svg class="dpic" viewBox="0 0 ${dr.w} ${dr.h - 24}" width="${dr.w}" height="${dr.h - 24}" aria-hidden="true">${this.drawerCubes(dr)}</svg><span class="dn">cube</span><b class="cnt">${this.free ? '' : this.countLeft()}</b></button>`);
    parts.push(button({ name: 'take', label: 'TAKE', icon: 'eraser', rect: lay.take, pressed: this.take, cls: this.take ? 'on' : '' }));
    parts.push(button({ name: 'finish', label: "THAT'S IT", icon: null, rect: lay.lever, primary: true, cls: 'finishbtn', aria: "That's it: the drawings match" }));
    return parts.join('');
  }
  drawerCubes(dr) { const o = { x: dr.w / 2, y: (dr.h - 24) * 0.7 }; const u = 24; const bx = [isoBox(o, u, -0.5, -0.5, 0, 1, 1, 1, 'white'), isoBox(o, u, -0.5, -0.5, 1, 1, 1, 1, 'white')]; return `${bx.map((b) => b.fill).join('')}<g fill="none" stroke="${CHALK}" stroke-width="2" stroke-linejoin="round">${bx.map((b) => b.line).join('')}</g>`; }
  refreshButtons() {
    const f = this.q('[data-pt="finish"]'); const ok = this.allMatch(); if (f) { f.hidden = !ok || this.phase !== 'build'; f.classList.toggle('pulse', ok); }
    const d = this.q('.drawer'); if (d) { d.classList.toggle('empty', this.countLeft() <= 0); d.classList.toggle('armed', this.armed === 'cube/white'); d.setAttribute('aria-pressed', this.armed === 'cube/white'); const c = d.querySelector('.cnt'); if (c) c.textContent = this.free ? '' : this.countLeft(); }
    const t = this.q('[data-pt="take"]'); if (t) { t.classList.toggle('on', this.take); t.setAttribute('aria-pressed', this.take); }
    this.q('[data-pt="undo"]')?.classList.toggle('dim', !this.history.length);
  }
  columnList() { const out = []; for (let z = 0; z < this.n; z++) for (let x = 0; x < this.n; x++) out.push({ x, z, key: x - z }); return out.sort((a, b) => a.key - b.key || a.z - b.z); }

  /* ---------- drawing the cubes and the three drawings ---------- */
  renderPieces() {
    const o = this.o, u = this.u; let parts = [];
    for (const c of this.cols) { const hh = this.h[c.z][c.x]; for (let y = 0; y < hh; y++) parts.push(isoBox(o, u, c.x, c.z, y, 1, 1, 1, 'white', { left: '#E4DDC8', right: '#AEBBD3', top: '#FFFFFF' })); }
    const fx = this.flash; let rings = '';
    if (fx) for (const c of fx) { const hh = this.h[c.z][c.x]; const t = proj(o, u, c.x + 0.5, c.z + 0.5, hh); rings += `<ellipse class="pulse-ring" cx="${f1(t.x)}" cy="${f1(t.y)}" rx="${f1(u * 0.8)}" ry="${f1(u * 0.5)}" fill="none" stroke="#FFC20E" stroke-width="3.4" stroke-dasharray="7 6"/>`; }
    let bloom = '';
    if (this.served && parts.length) {
      // the finished cubes bloom: the left faces sunflower, the right faces orange, and a small house sits on the tallest column
      const cp = []; for (const c of this.cols) { const hh = this.h[c.z][c.x]; for (let y = 0; y < hh; y++) cp.push(isoBox(o, u, c.x, c.z, y, 1, 1, 1, 'white', { left: '#FFC20E', right: '#E8590A', top: '#FFE88F' })); }
      let best = null; for (const c of this.cols) { const hh = this.h[c.z][c.x]; if (hh > 0 && (!best || hh > best.hh || (hh === best.hh && c.x - c.z > best.c.x - best.c.z))) best = { c, hh }; }
      if (best) { const { c, hh } = best; cp.push(isoBox(o, u, c.x + 0.16, c.z + 0.16, hh, 0.68, 0.68, 0.46, 'white', { left: '#FFFFFF', right: '#E4DDC8', top: '#FFFFFF' }), isoBox(o, u, c.x + 0.16, c.z + 0.16, hh + 0.2, 0.2, 0.05, 0.26, 'white', { left: '#FF6A13', right: '#C94A00', top: '#FF8A3D' }), isoBox(o, u, c.x - 0.04, c.z - 0.04, hh + 0.46, 1.08, 1.08, 0.12, 'white', { left: '#FF6A13', right: '#C94A00', top: '#FFB27A' })); }
      bloom = `<g mask="url(#bm)"><g>${cp.map((p) => p.fill).join('')}</g>${outline(cp)}</g>`;
    }
    this.q('#brk').innerHTML = `<g>${parts.map((p) => p.fill).join('')}</g>${outline(parts)}${bloom}${rings}`;
    this.q('#scf').innerHTML = ''; this.q('#sel').innerHTML = '';
    this.renderDrawings(); this.refreshButtons();
  }
  renderOverlay() {}
  drawing(rect, kind, label) {
    const p = this.p; const n = this.n; const h = this.h; const maxH = p.maxH || 3;
    const live = this.free || !p.views[kind];
    const cur = kind === 'front' ? frontOf(h) : kind === 'side' ? sideOf(h) : topOf(h);
    const want = live ? null : p.views[kind];
    const pad = 14; const hd = 30; const w = rect.w, hgt = rect.h;
    let svg = `<g transform="translate(${f1(rect.x)} ${f1(rect.y)})"><rect width="${f1(w)}" height="${f1(hgt)}" fill="#072B6E" fill-opacity=".9"/><g filter="url(#chalk5)" fill="none" stroke="${CHALK}" stroke-width="2.4"><rect x="2" y="2" width="${f1(w - 4)}" height="${f1(hgt - 4)}"/></g>`;
    let ok = false;
    if (kind === 'top') {
      const s = Math.min((w - 2 * pad) / n, (hgt - hd - pad - 22) / n); const x0 = (w - s * n) / 2, y0 = hd + 8;
      ok = want ? want.every((row, z) => row.every((v, x) => v === cur[z][x])) : false;
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
        const yy = y0 + (n - 1 - z) * s; const xx = x0 + x * s; const t = want ? want[z][x] : 0; const c = cur[z][x];
        if (t || live) { svg += `<rect x="${f1(xx + 2)}" y="${f1(yy + 2)}" width="${f1(s - 4)}" height="${f1(s - 4)}" fill="${c ? (want && t ? SUN : '#F4F9FF') : 'none'}" fill-opacity="${want && t ? 0.95 : 0.3}" stroke="${CHALK}" stroke-width="2" ${live ? '' : 'stroke-dasharray="5 5"'}/>`; }
        else if (c) svg += `<rect x="${f1(xx + 2)}" y="${f1(yy + 2)}" width="${f1(s - 4)}" height="${f1(s - 4)}" fill="#F4F9FF" fill-opacity=".25" stroke="${CHALK}" stroke-width="2"/>`;
      }
    } else {
      const arr = want || cur; const s = Math.min((w - 2 * pad) / n, (hgt - hd - pad - 26) / maxH); const x0 = (w - s * n) / 2, base = hgt - pad - 24;
      ok = want ? want.every((v, i) => v === cur[i]) : false;
      for (let i = 0; i < n; i++) {
        const t = arr[i], c = cur[i]; const match = want ? t === c : true;
        for (let k = 0; k < Math.max(t, c); k++) {
          const yy = base - (k + 1) * s; const isT = k < t; const isC = k < c;
          svg += `<rect x="${f1(x0 + i * s + 2)}" y="${f1(yy + 2)}" width="${f1(s - 4)}" height="${f1(s - 4)}" fill="${isC ? (want && match ? SUN : '#F4F9FF') : 'none'}" fill-opacity="${isC ? (want && match ? 0.95 : 0.28) : 0}" stroke="${CHALK}" stroke-width="2" ${want && !isC ? 'stroke-dasharray="5 5"' : ''}${want && isT && !isC ? ' stroke-opacity=".7"' : ''}/>`;
        }
        svg += `<text x="${f1(x0 + i * s + s / 2)}" y="${f1(base + 20)}" font-size="19" fill="${CHALK}" text-anchor="middle" fill-opacity=".85">${t === undefined ? '' : (want ? t : c)}</text>`;
      }
    }
    const tag = live ? `${label} . yours` : label;
    svg += `<text x="12" y="25" font-size="21" fill="${CHALK}" style="font-family:'Barlow Condensed';font-weight:700;letter-spacing:.12em">${esc(tag.toUpperCase())}</text>`;
    if (ok) svg += `<path d="M${f1(w - 40)} 20l8 9l16 -18" fill="none" stroke="#FFC20E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (this.flashDraw === kind) svg += `<rect x="2" y="2" width="${f1(w - 4)}" height="${f1(hgt - 4)}" fill="none" stroke="#FFC20E" stroke-width="4" stroke-dasharray="9 7" class="pulse-ring"/>`;
    return svg + '</g>';
  }
  renderDrawings() {
    const lay = this.lay; const ds = lay.drawings; const names = ['front', 'side', 'top'];
    this.q('#drawings').innerHTML = names.map((k, i) => this.drawing(ds[i], k, k === 'front' ? 'Front' : k === 'side' ? 'Side' : 'Top')).join('');
  }
  bindDrawings() {
    const el = this.el; const lay = this.lay; const names = ['front', 'side', 'top'];
    const fl = document.createElement('div'); fl.className = 'L'; fl.style.cssText = 'inset:0;pointer-events:none'; fl.innerHTML = lay.drawings.map((r, i) => `<button class="dhit" type="button" data-pt="drawing:${names[i]}" aria-label="${names[i]} drawing: show what does not match" style="left:${f1(r.x)}px;top:${f1(r.y)}px;width:${f1(r.w)}px;height:${f1(r.h)}px"></button>`).join('');
    el.querySelector('.ui').appendChild(fl); fl.style.pointerEvents = 'none';
    fl.querySelectorAll('.dhit').forEach((b, i) => b.addEventListener('click', () => this.showMismatch(names[i])));
  }
  mismatches(kind) {
    const p = this.p; const h = this.h; const n = this.n; const out = []; const want = p.views[kind]; if (!want) return out;
    if (kind === 'front') { const cur = frontOf(h); for (let x = 0; x < n; x++) if (cur[x] !== want[x]) for (let z = 0; z < n; z++) out.push({ x, z }); }
    if (kind === 'side') { const cur = sideOf(h); for (let z = 0; z < n; z++) if (cur[z] !== want[z]) for (let x = 0; x < n; x++) out.push({ x, z }); }
    if (kind === 'top') for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if ((h[z][x] > 0 ? 1 : 0) !== want[z][x]) out.push({ x, z });
    return out;
  }
  firstMismatch() { for (const k of ['front', 'side', 'top']) if (this.p.views[k] && this.mismatches(k).length) return k; return null; }
  showMismatch(kind) {
    if (!this.p.views[kind]) return; this.flash = this.mismatches(kind); this.flashDraw = kind; this.renderPieces(); this.app.fx.tick();
    this.later(() => { this.flash = null; this.flashDraw = null; this.renderPieces(); }, 2000);
  }
  allMatch() { if (this.free) return false; return matches(this.p, this.h); }
  totalOk() { return countOf(this.h) <= (this.p.stock ?? 99); }

  /* ---------- columns by pointer ---------- */
  colPoly(x, z, hh) {
    const o = this.o, u = this.u; const P = (a, b, c) => proj(o, u, a, b, c);
    return [P(x, z, hh), P(x, z + 1, hh), P(x + 1, z + 1, hh), P(x + 1, z + 1, 0), P(x + 1, z, 0), P(x, z, 0)];
  }
  columnAt(pt) {
    for (const c of [...this.cols].reverse()) { const hh = this.h[c.z][c.x]; if (inPoly(pt, this.colPoly(c.x, c.z, hh))) return c; }
    return null;
  }
  topPoint(x, z) { const o = this.o, u = this.u; const hh = this.h[z][x]; return proj(o, u, x + 0.5, z + 0.5, hh); }
  visiblePoint(x, z) {
    const hh = this.h[z][x]; const tries = [[0.5, 0.5], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7], [0.7, 0.3]];
    for (const [a, b] of tries) { const pt = proj(this.o, this.u, x + a, z + b, hh); const c = this.columnAt(pt); if (c && c.x === x && c.z === z) return pt; }
    return this.topPoint(x, z);
  }
  addCube(c) {
    if (this.h[c.z][c.x] >= (this.p.maxH || 4) || this.countLeft() <= 0) { this.app.fx.bwup(); return false; }
    this.snapshot(); this.h[c.z][c.x] += 1; this.app.fx.cube(this.h[c.z][c.x]); this.commit(); return true;
  }
  takeCube(c) { if (this.h[c.z][c.x] <= 0) return false; this.snapshot(); this.h[c.z][c.x] -= 1; this.app.fx.pick(); this.commit(); return true; }
  snapshot() { this.history.push(JSON.stringify(this.h)); if (this.history.length > 40) this.history.shift(); }
  undo() { if (!this.history.length || this.phase !== 'build') return; this.h = JSON.parse(this.history.pop()); this.app.fx.tick(); this.commit(); }
  commit() { this.rung = 0; this.renderPieces(); this.saveDraft(); this.touched(); }
  saveDraft() { const s = this.app.session; s.draft[this.key] = { h: this.h.map((r) => r.slice()), plumb: false, rung: this.rung }; s.scene = { screen: this.free ? 'bench' : 'puzzle', sheet: 4, puzzle: this.free ? null : this.p.id, bench: this.free ? 'cubes' : null }; this.app.save(); }

  onDown(e) {
    if (this.phase !== 'build' || e.button > 0) return; const p = { x: e.clientX, y: e.clientY }; this.touched();
    const dr = e.target.closest?.('[data-drawer]');
    if (dr) { if (this.countLeft() <= 0) { this.app.fx.bwup(); this.say('TIP_EMPTY'); return; } this.drag = { src: 'rack', start: p, moved: false, id: e.pointerId }; return; }
    if (e.target.closest?.('button')) return;
    const c = this.columnAt(p); if (!c) return;
    const hh = this.h[c.z][c.x];
    this.drag = { src: 'col', c, start: p, moved: false, id: e.pointerId, lp: setTimeout(() => { if (this.drag && !this.drag.moved && hh > 0) { this.drag.long = true; this.takeCube(c); } }, 450) };
  }
  onMove(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; const p = { x: e.clientX, y: e.clientY };
    if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 6) return; if (d.long) return;
    if (!d.moved) { d.moved = true; clearTimeout(d.lp); if (d.src === 'col') { if (this.h[d.c.z][d.c.x] <= 0) { this.drag = null; return; } this.snapshot(); this.h[d.c.z][d.c.x] -= 1; this.renderPieces(); this.app.fx.pick(); } }
    d.px = p.x; d.py = p.y;
    this.q('#dynG').innerHTML = this.heldSvg(p);
  }
  heldSvg(p) { const u = this.u; const o = { x: p.x, y: p.y + u * 0.2 }; const b = isoBox({ x: p.x - 0, y: p.y }, u, -0.5, -0.5, 0, 1, 1, 1, 'white'); const col = this.columnAt(p); const ring = col ? (() => { const t = this.topPoint(col.x, col.z); return `<ellipse cx="${f1(t.x)}" cy="${f1(t.y)}" rx="${f1(u * 0.7)}" ry="${f1(u * 0.42)}" fill="none" stroke="#FFC20E" stroke-width="3" stroke-dasharray="6 6"/>`; })() : ''; return `${ring}<g style="filter:drop-shadow(0 6px 0 rgba(2,26,82,.35))">${b.fill}<g fill="none" stroke="${CHALK}" stroke-width="2.4" stroke-linejoin="round">${b.line}</g></g>`; }
  onUp(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; clearTimeout(d.lp); const p = { x: e.clientX, y: e.clientY }; this.q('#dynG').innerHTML = '';
    if (d.long) return;
    if (!d.moved) {
      if (d.src === 'rack') { this.armed = this.armed ? null : 'cube/white'; this.refreshButtons(); this.app.fx.tick(); return; }
      const c = d.c; if (this.take || this.armed === 'cube/take') { this.takeCube(c); } else this.addCube(c); return;
    }
    const c = this.columnAt(p);
    if (c) { const back = d.src === 'col'; if (!this.addCube(c) && back) { this.h[d.c.z][d.c.x] += 1; this.history.pop(); this.renderPieces(); } }
    else if (d.src === 'col') { this.commit(); }
    this.refreshButtons();
  }
  bindEvents() {
    super.bindEvents();
    const app = this.app; const press = (name, fn) => this.q(`[data-pt="${name}"]`)?.addEventListener('click', () => { app.fx.tick(); fn(); });
    press('take', () => { this.take = !this.take; this.refreshButtons(); });
    press('finish', () => this.release());
    this.q('[data-pt="finish"]').hidden = true;
  }
  togglePlumb() {}

  /* ---------- hints ---------- */
  hint() {
    if (this.phase !== 'build') return; const app = this.app; this.rung = Math.min(3, this.rung + 1); app.fx.yip(); this.setRivet(this.rung === 1 ? 'point' : 'think'); this.later(() => this.setRivet('sit'), 2600);
    if (this.free) { this.say('FREE_INTRO'); return; }
    this.saveDraft();
    if (this.rung === 1) { this.say(this.hintKey(1)); const k = this.firstMismatch(); if (k) { this.flashDraw = k; this.renderPieces(); this.later(() => { this.flashDraw = null; this.renderPieces(); }, 2600); } }
    else if (this.rung === 2) { this.say(this.hintKey(2)); const k = this.firstMismatch(); if (k) this.showMismatch(k); }
    else { this.helped = true; this.say('HINT3'); const st = nextCube(this.p, this.h); if (!st) return; this.phase = 'hint3'; this.later(() => { if (st.type === 'add') { const c = { x: st.x, z: st.z }; if (this.h[c.z][c.x] < st.to) { this.snapshot(); this.h[c.z][c.x] += 1; this.app.fx.cube(this.h[c.z][c.x]); } } else { this.snapshot(); this.h[st.z][st.x] -= 1; this.app.fx.pick(); } this.phase = 'build'; this.commit(); this.app.fx.yip(true); this.rung = 2; }, 700); }
  }
  tip() {}
  preparedLines() { return super.preparedLines(); }

  /* ---------- finishing ---------- */
  async release() {
    if (this.phase !== 'build' || !this.allMatch()) { if (this.phase === 'build') { this.app.fx.needs(); this.say('NEEDS_CUBES'); const k = this.firstMismatch(); if (k) this.showMismatch(k); } return; }
    this.phase = 'release'; this.attempt += 1; this.outcome = 'stands'; this.say('LETGO'); this.q('[data-pt="finish"]').hidden = true;
    await wait(dur(400)); if (this.dead) return; await this.stands();
  }
  async stands() {
    const app = this.app; const p = this.p; app.fx.stands(); this.say(['HOLDS_A', 'HOLDS_B', 'HOLDS_C'][(this.attempt - 1) % 3]); this.setRivet('glad'); app.fx.yip(true); this.served = true; this.renderPieces();
    this.q('.figs').innerHTML = this.figs();
    await new Promise((resolve) => this.anims.push(tween(1100, (t) => { setBloom(this.el, Math.hypot(app.W, app.H) * 0.9 * t); }, { ease: ease.outCubic, onDone: resolve })));
    if (this.dead) return;
    // a lantern lights in the treehouse, a little climber goes up
    const top = this.topPoint(this.n - 1, 0); const hh = Math.max(...this.h.flat());
    this.q('#actG').innerHTML = `<circle id="glow" cx="${f1(top.x)}" cy="${f1(top.y - this.u)}" r="${f1(this.u * 0.9)}" fill="#FFE88F" opacity="0"/>`;
    await new Promise((resolve) => this.anims.push(tween(900, (t) => { this.q('#glow')?.setAttribute('opacity', f1(Math.sin(t * Math.PI) * 0.4)); }, { ease: ease.linear, onDone: resolve })));
    this.say(p.id + '.DONE'); app.markBuilt(p, this.h, this.helped); delete app.session.draft[this.key]; app.save();
    await wait(900); if (this.dead) return; app.fx.thanks(); this.say(`${p.id}.THANKS`); await wait(1200); if (this.dead) return;
    this.phase = 'result'; this.showResult();
  }

  savePlan() { const r = this.app.savePlan({ kind: 'cubes', h: this.h.map((x) => x.slice()) }); this.say('SAVED'); return r; }
  askClear() { if (!countOf(this.h)) return; this.app.ask({ line: this.app.lines.CLEAR, yes: 'CLEAR', no: 'KEEP', yesIcon: 'trash', noIcon: 'keep', pic: 'rack' }, (ok) => { if (ok) { this.snapshot(); this.h = empty(this.n); this.commit(); } }); }

  /* ---------- hook ---------- */
  hook() { return { screen: this.phase === 'result' ? 'result' : this.free ? 'bench' : 'cubes', family: 'cubes', puzzleId: this.free ? null : this.p.id, phase: this.phase === 'hint3' ? 'build' : this.phase, outcome: this.outcome, placed: [], h: this.h.map((r) => r.slice()), rack: { cube: this.countLeft() }, hint: { rung: this.rung }, plumb: false, ready: this.phase === 'build' || this.phase === 'result' }; }
  solution() { const s = closestHeights(this.p, this.h); return s ? s.map((r) => r.slice()) : null; }
  stepScreen() {
    const st = nextCube(this.p, this.h); if (!st) return null; const dr = this.lay.drawers[0]; const drc = { x: dr.x + dr.w / 2, y: dr.y + dr.h / 2 };
    if (st.type === 'add') return { type: 'place', kind: 'cube', mat: 'white', x: st.x, y: st.z, from: drc, to: this.visiblePoint(st.x, st.z) };
    const top = this.h[st.z][st.x]; const pt = proj(this.o, this.u, st.x + 0.5, st.z + 0.5, top - 0.5); return { type: 'lift', kind: 'cube', mat: 'white', x: st.x, y: st.z, from: pt, to: drc };
  }
  pointOf(name) { if (name.startsWith('col:')) { const [x, z] = name.slice(4).split(',').map(Number); const p = this.visiblePoint(x, z); return { x: p.x, y: p.y, w: this.u, h: this.u }; } return null; }
  cellPoint(x, z) { return this.topPoint(x, z); }
  sheetMap() { return { o: this.o, u: this.u, n: this.n }; }
}
