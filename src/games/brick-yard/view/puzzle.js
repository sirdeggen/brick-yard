// The elevation bench: sheets 1, 2, 3 and 5, the free bench and Rivet's house (docs section 3).
import { KINDS, explain } from '../engine/statics.js';
import { check, bodiesFor, resolveDrop, canLift, rackLeft, livePlumb, groupPlumb, keyOf, MAX_PIECES, above } from '../engine/drop.js';
import { nextStep as hintStep, closestSolution } from '../engine/hints.js';
import { collapse } from '../engine/collapse.js';
import { screenLayout } from '../layout.js';
import { sheetScene, needSvg, figures } from './sheet-scene.js';
import { bricksSvg, scaffoldSvg, plumbSvg, dimV, gx, gy, nameOf, drawerPicture, brickParts } from './bricks.js';
import { button, noteCard, stamp, frameSvg, soundLook } from './ui.js';
import { rivetSvg } from './figures.js';
import { actorFor } from './actors.js';
import { CHALK, INK, f1, esc, setBloom } from './paper.js';
import { tween, ease, wait, reduced, dur } from '../motion/tween.js';
import { byId } from '../data/puzzles.js';
import { suggestions, isBuilt } from '../state/session.js';
import { CAST } from '../../../cast.js';

const NEEDS = { reach: 'NEEDS_REACH', room: 'NEEDS_ROOM', roof: 'NEEDS_ROOF', place: 'NEEDS_PLACE', walk: 'NEEDS_WALK', overhang: 'NEEDS_OVERHANG', use: 'NEEDS_PLACE' };
const BENCH_KINDS = ['block', 'beam', 'long', 'plank', 'board', 'post', 'wedge', 'wedgeL', 'sign', 'bucket', 'lamp'];
const MATS = ['white', 'gold', 'orange'];
const SNAPS = [1, 0.5, 0.25];
const WINDS = [0, 0.15, 0.3];

export function benchPuzzle(kind, state = {}) {
  const rivet = kind === 'rivet';
  return {
    id: kind === 'rivet' ? 'rivet' : 'bench:elev', title: rivet ? "Rivet's house" : 'The free bench', chapter: rivet ? 5 : 1, family: 'build', friend: null, idea: '', use: 'none',
    grid: { w: 10, h: rivet ? 6 : 7, y0: -1 }, snap: state.snap || 1, gust: state.gust || 0, plumb: 'tap', solids: [{ x: 0, y: -1, w: 10, h: 1 }], given: [], keepout: [], at: rivet ? { who: 'audrey', x: 8.6 } : null,
    rack: rivet ? [{ kind: 'block', n: 12 }, { kind: 'beam', n: 6 }, { kind: 'long', n: 3 }, { kind: 'plank', n: 3 }, { kind: 'post', n: 4 }, { kind: 'wedge', n: 2 }, { kind: 'wedgeL', n: 2 }] : BENCH_KINDS.map((k) => ({ kind: k, n: 99 })),
    goals: rivet ? [{ type: 'room', x: [3, 5], y: [0, 1] }] : [], solutions: rivet ? [[{ kind: 'block', mat: 'white', x: 2, y: 0 }, { kind: 'block', mat: 'white', x: 5, y: 0 }, { kind: 'plank', mat: 'white', x: 2, y: 1 }]] : [[]], traps: [], bench: kind,
  };
}

export class PuzzleScreen {
  constructor(app, def, opts = {}) {
    this.app = app; this.p = def; this.bench = def.bench || null; this.key = def.id; this.opts = opts;
    this.pieces = []; this.history = []; this.sel = null; this.armed = null; this.plumb = false; this.rung = 0; this.phase = 'build'; this.outcome = null; this.served = false;
    this.nextId = 1; this.attempt = 0; this.helped = false; this.idleTimer = 0; this.wiggles = 0; this.timers = []; this.ready = false; this.drag = null; this.mat = 'white'; this.snapSet = def.snap; this.gustSet = def.gust;
    this.sheetNo = def.chapter || 1; this.anims = []; this.dead = false; this.rivetState = 'sit'; this.hintPlaced = 0;
  }

  get phase() { return this._ph; }
  set phase(v) { this._ph = v; if ((v === 'build' || v === 'result') && this.stale && !this.dead) setTimeout(() => { if (this.dead || !this.stale || this._ph !== v) return; if (v === 'build') this.settle(); else this.relayout(); }, 0); }
  get kinds() { return this.bench ? (this.bench === 'rivet' ? this.p.rack.map((r) => r.kind) : BENCH_KINDS) : this.p.rack.map((r) => `${r.kind}/${r.mat || 'white'}`); }
  drawerList() { return this.bench ? this.kinds.map((k) => `${k}/${['sign', 'bucket', 'lamp'].includes(k) ? 'white' : this.mat}`) : this.kinds; }
  get puzzle() { return { ...this.p, snap: this.snapSet, gust: this.gustSet }; }

  /* ---------- lifecycle ---------- */
  mount() {
    const s = this.app.session; const d = s.draft[this.key];
    if (d && d.pieces) { this.pieces = d.pieces.map((q) => ({ ...q })); this.plumb = !!d.plumb; this.rung = d.rung || 0; if (this.bench) { this.snapSet = d.snap || 1; this.gustSet = d.gust || 0; } }
    else if (this.p.start) this.pieces = this.p.start.map((q) => ({ ...q }));
    if (this.p.plumb === 'auto') this.plumb = true;
    this.pieces.forEach((q, i) => { q.id = q.id || `b${i}`; const n = +String(q.id).replace(/\D/g, '') || 0; this.nextId = Math.max(this.nextId, n + 1); });
    this.served = !this.bench && isBuilt(s, this.p.id) && !d;
    if (this.served && !d) { const b = s.built[this.p.id]; if (b && Array.isArray(b.layout)) this.pieces = b.layout.map((q, i) => ({ ...q, id: `b${i}` })); this.nextId = this.pieces.length + 1; }
    this.build();
    this.enter();
  }
  destroy() { this.dead = true; this.timers.forEach(clearTimeout); this.anims.forEach((a) => a.cancel?.()); this.app.fx.stopAmbience(); this.off?.(); }
  later(fn, ms) { const t = setTimeout(() => { if (!this.dead) fn(); }, ms); this.timers.push(t); return t; }

  layout() {
    const { W, H, ins } = this.app;
    return screenLayout(W, H, ins, { mode: this.bench ? 'bench' : 'puzzle', kinds: this.drawerList().length, grid: this.p.grid, auto: this.p.plumb === 'auto', hint: this.bench === 'rivet' });
  }

  /* ---------- drawing ---------- */
  build() {
    const app = this.app; const { W, H } = app; const lay = this.lay = this.layout(); const p = this.puzzle;
    this.G = { x0: lay.x0, groundY: lay.groundY, cell: lay.cell, sheet: lay.sheet, land: lay.land };
    const env = { W, H, lay, puzzle: this.p, sheetNo: this.sheetNo, served: this.served, bloom: this.served ? 1 : 0, lite: app.lite, audrey: 'work', wait: this.waitKind(), bloomCenter: this.buildCenter() };
    const sc = sheetScene(env); this.env = env;
    const ui = this.uiHtml(lay);
    app.root.innerHTML = `<div class="screen puzzle sheet sheet${this.sheetNo}${app.reduced ? ' reduced' : ''}${this.builtOnce ? ' noroll' : ''}" data-screen="puzzle">${sc.svg}
<svg class="L rk" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${this.rackSvg(lay)}</svg>
<svg class="L pcs" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="scf"></g><g id="brk"></g><g id="sel"></g></svg>
<svg class="L ovl" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="needG"${this.served ? ' class="solved"' : ''}>${this.p.goals.length ? needSvg(this.p, this.G) : ''}</g><g id="dynG"></g><g id="actG"></g><g id="fxG"></g></svg>
<svg class="L rv" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g id="rvG"></g><g id="rvw"></g></svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, app.ins)}</svg>
<div class="L ui">${ui}</div><div class="L modal" id="modal" hidden></div></div>`;
    this.el = app.root.firstElementChild; this.q = (s) => this.el.querySelector(s); this.builtOnce = true;
    this.renderPieces(); this.renderRivet(); this.renderOverlay(); this.refreshButtons();
    this.bindEvents();
    if (this.served) this.finalActor();
  }
  hideNeighbour() { if (this.p.use === 'view' && this.p.at?.who) { const g = this.el.querySelector(`.figs [data-fig="${this.p.at.who}"]`); if (g) g.style.display = 'none'; } }
  /** a served sheet keeps what the neighbour did: the bird stays on its perch, the bus at the stop */
  finalActor() {
    try { const act = actorFor(this.puzzle, this.pieces, this.G, { right: this.lay.sheet.x + this.lay.sheet.w, moveFigs: (t) => this.moveFigs(t), rock: () => {} }); if (!act.svg || act.svg === '<g class="actor"></g>') { act.set(1); return; } this.q('#actG').innerHTML = act.svg; act.set(1, this.q('#actG .actor')); this.hideNeighbour(); } catch { /* decoration only */ }
  }

  waitKind() { return this.sheetNo === 2 && this.p.id !== 'shelter' ? 'rain' : this.sheetNo === 5 ? 'night' : null; }
  buildCenter() { const b = this.lay; if (!this.pieces.length) return { x: b.sheet.x + b.sheet.w / 2, y: b.groundY - b.cell * 2 }; const xs = this.pieces.map((q) => q.x + KINDS[q.kind].w / 2), ys = this.pieces.map((q) => q.y + 0.5); return { x: b.x0 + (xs.reduce((a, c) => a + c, 0) / xs.length) * b.cell, y: b.groundY - (Math.max(...ys)) * b.cell }; }

  rackSvg(lay) {
    const r = lay.rack; let bolts = ''; for (const [bx, by] of [[r.x + 10, r.y + 10], [r.x + r.w - 10, r.y + 10], [r.x + 10, r.y + r.h - 10], [r.x + r.w - 10, r.y + r.h - 10]]) bolts += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="4.5"/>`;
    return `<rect x="${f1(r.x)}" y="${f1(r.y)}" width="${f1(r.w)}" height="${f1(r.h)}" rx="2" fill="#072B6E" fill-opacity=".92"/><g filter="url(#chalk5)" fill="none" stroke="${CHALK}" stroke-width="2.4"><rect x="${f1(r.x + 3)}" y="${f1(r.y + 3)}" width="${f1(r.w - 6)}" height="${f1(r.h - 6)}"/></g><g fill="none" stroke="${CHALK}" stroke-width="1.6" stroke-opacity=".6">${bolts}</g>`;
  }

  uiHtml(lay) {
    const c = lay.ctl; const a = this.app; const parts = [];
    parts.push(button({ name: 'home', label: 'HOME', icon: 'home', rect: c.home }), button({ name: 'street', label: 'STREET', icon: 'street', rect: c.street, aria: 'Back to the street, your bricks are kept' }));
    parts.push(noteCard(this.noteText || '', lay.note));
    parts.push(button({ name: 'sound', label: this.soundLabel(), icon: this.soundIcon(), rect: c.sound, aria: 'Sound and voice' }));
    parts.push(button({ name: 'undo', label: 'UNDO', icon: 'undo', rect: c.undo }));
    parts.push(button({ name: 'clear', label: 'CLEAR', icon: 'trash', rect: c.clear, aria: 'Clear every brick, hold' }));
    if (c.plumb) parts.push(button({ name: 'plumb', label: 'PLUMB', icon: 'plumb', rect: c.plumb, pressed: this.plumb, cls: this.plumb ? 'on' : '' }));
    if (c.hint) parts.push(button({ name: 'hint', label: 'HINT', icon: 'hint', rect: c.hint }));
    if (this.bench) {
      parts.push(button({ name: 'mat', label: this.mat.toUpperCase(), icon: `mat${this.mat}`, rect: c.mat, aria: `Material ${this.mat}` }));
      parts.push(button({ name: 'snap', label: this.snapSet === 1 ? 'WHOLE' : this.snapSet === 0.5 ? 'HALF' : 'QUARTER', icon: this.snapSet === 1 ? 'snapwhole' : this.snapSet === 0.5 ? 'snaphalf' : 'snapquarter', rect: c.snap }));
      parts.push(button({ name: 'wind', label: this.gustSet === 0 ? 'CALM' : this.gustSet < 0.2 ? 'BREEZE' : 'GALE', icon: this.gustSet === 0 ? 'windcalm' : this.gustSet < 0.2 ? 'windbreeze' : 'windgale', rect: c.wind }));
      if (this.bench === 'elev') { parts.push(button({ name: 'save', label: 'SAVE', icon: 'save', rect: c.save })); parts.push(button({ name: 'plans', label: 'PLANS', icon: 'plans', rect: c.plans })); }
    }
    this.drawerList().forEach((k, i) => { parts.push(this.drawerHtml(k, lay.drawers[i], i)); });
    const pb = lay.piece;
    parts.push(button({ name: 'nudge-left', label: 'LEFT', icon: 'left', rect: pb.left, cls: 'rep' }), button({ name: 'nudge-right', label: 'RIGHT', icon: 'right', rect: pb.right, cls: 'rep' }), button({ name: 'flip', label: 'FLIP', icon: 'flip', rect: pb.flip }), button({ name: 'putback', label: 'RACK', icon: 'rack', rect: pb.rack }));
    parts.push(this.leverHtml(lay.lever));
    parts.push(`<div class="stampwrap" id="sw"></div>`);
    return parts.join('');
  }
  soundLabel() { return soundLook(this.app.session.settings).label; }
  soundIcon() { return soundLook(this.app.session.settings).icon; }

  drawerHtml(k, r, i) {
    const [kind, mat] = k.split('/'); const left = this.countLeft(k);
    return `<button class="drawer" type="button" data-pt="rack:${esc(k)}" data-drawer="${esc(k)}" data-i="${i}" aria-label="${esc(nameOf(kind, mat))}${left < 90 ? `, ${left} left` : ''}" style="left:${f1(r.x)}px;top:${f1(r.y)}px;width:${f1(r.w)}px;height:${f1(r.h)}px">${drawerPicture(kind, mat, r.w, r.h - 24, this.sheetNo >= 2 || this.bench)}<span class="dn"${this.bench ? ' style="font-size:16px;line-height:.95"' : nameOf(kind, mat).length > 11 ? ' style="font-size:16px"' : ''}>${esc(nameOf(kind, mat))}</span>${left < 90 ? `<b class="cnt">${left}</b>` : ''}</button>`;
  }
  countLeft(k) { if (this.bench && this.bench === 'elev') return 99; const left = rackLeft(this.puzzle, this.pieces); return left[k] ?? 0; }
  leverHtml(r) {
    const w = r.w, h = r.h; const slim = w < 130; const c = 12;
    const plate = `M${c} 0H${f1(w)}V${f1(h - c)}L${f1(w - c)} ${f1(h)}H0V${c}z`;
    const rr = slim ? 20 : 22; const cx = slim ? w / 2 : w - 50, cy = slim ? 26 : 8 + rr + 4; const tr = Math.max(6, Math.floor(h - 8 - (cy + rr)));
    const track = slim ? `<rect x="${f1(cx - rr - 6)}" y="4" width="${f1(2 * rr + 12)}" height="${f1(h - 8)}" rx="${rr + 6}"/>` : `<rect x="${f1(cx - rr - 8)}" y="6" width="${f1(2 * rr + 16)}" height="${f1(h - 12)}" rx="${rr + 8}"/>`;
    const chev = slim ? '' : `<path d="M${f1(cx - 8)} ${f1(h - 24)}l8 8l8 -8" stroke="${CHALK}" stroke-opacity=".7" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<button class="lever${slim ? ' slim' : ''}" type="button" data-pt="lever" aria-label="Let go: take the scaffold away" style="--tr:${tr}px;left:${f1(r.x)}px;top:${f1(r.y)}px;width:${f1(w)}px;height:${f1(h)}px"><svg viewBox="0 0 ${f1(w)} ${f1(h)}" width="${f1(w)}" height="${f1(h)}" aria-hidden="true"><path d="${plate}" transform="translate(4 5)" fill="#021A52" fill-opacity=".55"/><path d="${plate}" fill="#0A3C8C" fill-opacity=".95"/><path d="${plate}" fill="none" stroke="${CHALK}" stroke-width="3" filter="url(#chalk-fine)"/><g filter="url(#chalk-fine)" fill="#04204F" fill-opacity=".7" stroke="${CHALK}" stroke-width="2.4" stroke-linecap="round">${track}</g>${chev}<g class="handle"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${rr}" fill="#FF6A13" stroke="${CHALK}" stroke-width="3"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rr * 0.42)}" fill="none" stroke="#06265E" stroke-width="3"/></g></svg><span class="ll">LET GO</span></button>`;
  }
  refreshButtons() {
    const q = (n) => this.q(`[data-pt="${n}"]`);
    q('plumb')?.classList.toggle('on', this.plumb); q('plumb')?.setAttribute('aria-pressed', this.plumb);
    for (const d of this.el.querySelectorAll('.drawer')) { const k = d.dataset.drawer; const left = this.countLeft(k); d.classList.toggle('empty', left <= 0); d.classList.toggle('armed', this.armed === k); d.setAttribute('aria-pressed', this.armed === k); const cnt = d.querySelector('.cnt'); if (cnt) cnt.textContent = left; }
    const selOk = this.sel && this.pieces.find((q) => q.id === this.sel);
    for (const n of ['nudge-left', 'nudge-right', 'putback']) q(n)?.classList.toggle('dim', !selOk);
    const sp = selOk && (selOk.kind === 'wedge' || selOk.kind === 'wedgeL'); q('flip')?.classList.toggle('dim', !sp);
    q('undo')?.classList.toggle('dim', !this.history.length);
    const hint = q('hint'); if (hint) hint.dataset.rung = this.rung;
  }

  renderPieces({ split = false } = {}) {
    const items = [...(this.p.given || []).map((g, i) => ({ ...g, id: g.id || `g${i}` })), ...this.pieces];
    const tags = this.sheetNo >= 2 || !!this.bench;
    // once the neighbour is served the bricks themselves bloom: a coloured copy shows through the growing circle
    const colour = this.served && !split && items.length ? `<g mask="url(#bm)">${bricksSvg(items, this.G, { bloom: true, noId: true })}</g>` : '';
    this.q('#brk').innerHTML = bricksSvg(items, this.G, { tag: tags, split }) + colour;
    this.q('#scf').innerHTML = (this.phase === 'build' || this.phase === 'rewind') && !this.served ? scaffoldSvg(items, this.G, this.p) : '';
    const sel = this.pieces.find((q) => q.id === this.sel);
    if (sel && this.phase === 'build') { const k = KINDS[sel.kind]; const x = gx(this.G, sel.x) - 5, y = gy(this.G, sel.y + k.h) - 5; this.q('#sel').innerHTML = `<g filter="url(#chalk2)" fill="none" stroke="#FFC20E" stroke-width="3" stroke-dasharray="9 6"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(k.w * this.G.cell + 10)}" height="${f1(k.h * this.G.cell + 10)}" rx="4"/></g>`; } else this.q('#sel').innerHTML = '';
  }

  renderOverlay(ghost = null) {
    const G = this.G; let s = '';
    const pieces = ghost?.res ? [...this.pieces, { id: 'ghost', kind: ghost.kind, mat: ghost.mat, x: ghost.res.x, y: ghost.res.y }] : this.pieces;
    const p = this.puzzle; const auto = this.p.plumb === 'auto';
    if (this.phase === 'build' || this.phase === 'rewind') {
      if (auto) {
        const { all } = bodiesFor(p, pieces); const roots = all.filter((b) => !b.given && p.solids.some((q) => Math.abs(q.y + q.h - b.y) < 1e-9 && b.x < q.x + q.w && b.x + b.w > q.x)); const done = new Set();
        for (const r of roots) { const pl = groupPlumb(p, pieces, r.id); if (pl && !done.has(pl.group)) { done.add(pl.group); s += plumbSvg(pl, pl.base, G, { chalk: true }); } }
      } else if (this.plumb) {
        const id = ghost?.res ? 'ghost' : this.sel; if (id) { const pl = groupPlumb(p, pieces, id); if (pl) s += plumbSvg(pl, pl.base, G); }
      }
    }
    if (ghost?.res) {
      const k = KINDS[ghost.kind]; const x = gx(G, ghost.res.x), y = gy(G, ghost.res.y + k.h);
      s += `<g filter="url(#chalk2)" fill="none" stroke="${CHALK}" stroke-width="2.4" stroke-dasharray="6 7" stroke-linecap="round"><path d="${k.tri ? (k.tri === 'R' ? `M${f1(x)} ${f1(y + k.h * G.cell)}H${f1(x + k.w * G.cell)}V${f1(y)}z` : `M${f1(x)} ${f1(y + k.h * G.cell)}H${f1(x + k.w * G.cell)}L${f1(x)} ${f1(y)}z`) : `M${f1(x)} ${f1(y)}h${f1(k.w * G.cell)}v${f1(k.h * G.cell)}h${f1(-k.w * G.cell)}z`}"/></g>` + dimV(G, ghost.res.x + k.w + 0.3, 0, ghost.res.y + (this.sheetNo >= 1 ? 0 : 0), `${Math.round(ghost.res.y * 4) / 4}`);
      s += `<g style="filter:drop-shadow(0 6px 0 rgba(2,26,82,.35));transform-origin:${f1(ghost.px)}px ${f1(ghost.py)}px;transform:rotate(${f1(ghost.swing || 0)}deg)">${bricksSvg([{ ...ghost, x: ghost.fx, y: ghost.fy, id: 'held' }], G, { tag: this.sheetNo >= 2 || !!this.bench })}</g>`;
    } else if (ghost?.floating) {
      s += `<g style="filter:drop-shadow(0 6px 0 rgba(2,26,82,.35));transform-origin:${f1(ghost.px)}px ${f1(ghost.py)}px;transform:rotate(${f1(ghost.swing || 0)}deg);opacity:.8">${bricksSvg([{ ...ghost, x: ghost.fx, y: ghost.fy, id: 'held' }], G, { tag: this.sheetNo >= 2 || !!this.bench })}</g>`;
    }
    this.q('#dynG').innerHTML = s;
  }
  rootOf(pieces, id) {
    const p = this.puzzle; const { all } = bodiesFor(p, pieces); let cur = all.find((b) => b.id === id); let guard = 0;
    while (cur && guard++ < 50) { const low = all.find((b) => !b.noTop && !b.tri && b.id !== cur.id && Math.abs(b.y + b.h - cur.y) < 1e-9 && b.x < cur.x + cur.w - 1e-9 && b.x + b.w > cur.x + 1e-9); if (!low || low.given) break; cur = low; }
    return cur?.id || id;
  }

  renderRivet() {
    const r = this.lay.rivet; if (!r.ok) { this.q('#rvG').innerHTML = ''; return; }
    this.q('#rvG').innerHTML = rivetSvg(r.x, r.y, r.size || 92, { state: this.rivetState, cls: 'sitter' });
  }
  setRivet(st) { this.rivetState = st; this.renderRivet(); }

  /* ---------- the note ---------- */
  setNote(text) { this.noteText = text; const t = this.q('.note .txt'); if (t) t.textContent = text; }
  say(key, { speak = true, note = true } = {}) {
    const l = typeof key === 'string' ? this.app.line(key, this.p.id) : key; if (!l) return; if (note) this.setNote(l.text); this.curLine = l;
    if (speak) this.app.speak(l);
  }

  enter() {
    const app = this.app; const p = this.p; const first = !this.bench && !app.session.draft[this.key];
    this.app.fx.ambience(this.sheetNo);
    app.voicePrepare(this.preparedLines());
    if (this.bench) { this.say(this.bench === 'rivet' ? 'HOUSE_FREE' : 'FREE_INTRO'); if (this.bench === 'rivet') this.showRivetStamp(); }
    else if (this.served) this.say(p.id + '.THANKS', { speak: false });
    else {
      const arrivedSecond = this.sheetNo === 2 && ((p.id === 'sign' && app.session.choices.ch2 === 'luke') || (p.id === 'seesaw' && app.session.choices.ch2 === 'mommy'));
      const mend = this.sheetNo === 5 && MEND.has(p.id);
      const note = app.line(p.id + '.NOTE', p.id); this.setNote(note.text);
      const pre = arrivedSecond ? app.line(p.id === 'sign' ? 'WAITED_MOMMY' : 'WAITED_LUKE') : mend && app.wasWaiting(p.id) ? app.line('WAITED_MEND') : null;
      if (pre) { this.say(pre, { note: false }); this.later(() => this.say(p.id + '.NOTE'), 3600); } else this.say(p.id + '.NOTE');
      let at = pre ? 8200 : 4600;
      const n2 = app.lines[p.id + '.NOTE2']; if (n2) { this.later(() => this.say(p.id + '.NOTE2'), at); at += 3600; }
      const tip = app.lines[p.id + '.TIP'] || app.lines[p.id + '.TIP1']; if (tip && first) { this.later(() => { if (!this.pieces.length) this.say(app.lines[p.id + '.TIP'] ? p.id + '.TIP' : p.id + '.TIP1'); }, at); at += 4000; }
      const tip2 = app.lines[p.id + '.TIP2']; if (tip2 && first) this.later(() => { if (!this.pieces.length) this.say(p.id + '.TIP2'); }, at);
      if (!app.session.seen.tips.includes('drag')) { this.later(() => { if (!this.pieces.length && this.phase === 'build') { this.tip('drag', 'TIP_DRAG'); this.later(() => { if (!this.pieces.length) this.tip('tap', 'TIP_TAP'); }, 6500); } }, 9000); }
    }
    if (!this.bench && !this.served && this.p.family !== 'cubes' && !app.session.seen.tips.includes('drag')) this.later(() => this.demoDrag(), 2500);
    this.scheduleIdle();
    this.app.ready(this, 800);
  }
  /** the very first run: a chalk brick slides from the drawer to the dotted box on a finger until a first brick lands */
  demoDrag() {
    const first = this.lay.drawers[0]; const dr = this.q('.drawer'); dr?.classList.add('glow');
    const go = () => {
      if (this.dead || this.phase !== 'build' || this.pieces.length || this.app.session.seen.tips.includes('drag')) { dr?.classList.remove('glow'); this.q('#actG')?.replaceChildren(); return; }
      const st = !this.drag && this.stepScreen(); const g = this.q('#actG');
      if (st && st.type === 'place' && g && !this.app.reduced) {
        const c = this.G.cell; const k = KINDS[st.kind];
        g.innerHTML = `<g class="demo" style="pointer-events:none"><rect x="${f1(-k.w * c / 2)}" y="${f1(-0.9 * c - k.h * c / 2)}" width="${f1(k.w * c)}" height="${f1(k.h * c)}" rx="6" fill="#fff" fill-opacity=".35" stroke="${CHALK}" stroke-width="3" stroke-dasharray="7 6"/><circle r="17" cy="4" fill="#FFC20E" fill-opacity=".9" stroke="${CHALK}" stroke-width="3"/><circle r="6" cy="4" fill="#06265E" fill-opacity=".5"/></g>`;
        const el = g.firstChild; const a = st.from, b = st.to; const T = (q) => `translate(${f1(q.x)}px, ${f1(q.y)}px)`;
        el.animate([{ transform: T(a), opacity: 0 }, { transform: T(a), opacity: 1, offset: 0.12 }, { transform: T(b), opacity: 1, offset: 0.72 }, { transform: T(b), opacity: 1, offset: 0.88 }, { transform: T(b), opacity: 0 }], { duration: 2400, easing: 'ease-in-out', fill: 'forwards' });
      }
      this.later(go, 3800);
    };
    void first; go();
  }
  tip(id, key) { const t = this.app.session.seen.tips; if (t.includes(id) || this.needsShown) return; t.push(id); this.app.save(); this.say(key); }
  preparedLines() { const p = this.p.id; return Object.keys(this.app.lines).filter((k) => k.startsWith(`${p}.`) || ['LETGO', 'HOLDS_A', 'HOLDS_B', 'HOLDS_C', 'FALL_A', 'FALL_B', 'FALL_C', 'REWIND', 'REWOUND', 'HINT3'].includes(k) || k.startsWith('NEEDS_')).map((k) => this.app.lines[k]); }

  scheduleIdle() {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (this.dead || this.phase !== 'build' || this.wiggles >= 2) return;
      this.wiggles += 1; this.q('.sitter')?.classList.add('wiggle'); this.q('[data-pt="hint"]')?.classList.add('shimmer');
      this.later(() => { this.q('.sitter')?.classList.remove('wiggle'); this.q('[data-pt="hint"]')?.classList.remove('shimmer'); }, 2400);
    }, 25000);
  }
  touched() { this.scheduleIdle(); }

  /* ---------- state changes ---------- */
  snapshot() { this.history.push(JSON.stringify(this.pieces)); if (this.history.length > 40) this.history.shift(); }
  commit(opts = {}) {
    this.rung = 0; this.needsShown = false; this.renderPieces(); this.renderOverlay(); this.refreshButtons(); this.saveDraft();
    this.touched();
    const n = this.pieces.length; const t = this.app.session.seen.tips;
    if (!this.bench && n >= (this.p.minPieces || 1) && !t.includes('scaffold') && this.phase === 'build') { this.later(() => { if (this.phase === 'build') { this.tip('scaffold', 'TIP_SCAFFOLD'); this.later(() => this.tip('lever', 'TIP_LEVER'), 4200); } }, 1500); }
  }
  saveDraft() {
    const s = this.app.session; const d = { pieces: this.pieces.map((q) => ({ ...q })), plumb: this.plumb, rung: this.rung };
    if (this.bench) { d.snap = this.snapSet; d.gust = this.gustSet; }
    s.draft[this.key] = d; s.scene = { screen: this.bench ? 'bench' : 'puzzle', sheet: this.sheetNo, puzzle: this.bench ? null : this.p.id, bench: this.bench || null };
    this.app.save();
  }
  newId() { return `b${this.nextId++}`; }

  place(kind, mat, res, { silent = false } = {}) {
    if (this.pieces.length >= MAX_PIECES) return null;
    this.snapshot(); const q = { id: this.newId(), kind, x: res.x, y: res.y }; if (mat && mat !== 'white') q.mat = mat; this.pieces.push(q); this.sel = q.id;
    if (!silent) { this.app.fx.tak(res.y + KINDS[kind].h); const tp = this.app.session.seen.tips; if (!tp.includes('drag')) { tp.push('drag'); this.app.save(); } }
    this.commit(); if (!silent) this.settleFx(q); return q;
  }
  /** a brick set down squashes a touch and puffs chalk dust at both feet */
  settleFx(q) {
    if (this.app.reduced || this.dead) return; const k = KINDS[q.kind]; const G = this.G;
    const el = this.q(`#brk [data-id="${q.id}"]`); if (el?.animate) { el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 100%'; el.animate([{ transform: 'scale(1.05, .86)' }, { transform: 'scale(.99, 1.03)', offset: 0.55 }, { transform: 'scale(1, 1)' }], { duration: 240, easing: 'ease-out' }); }
    const fx = this.q('#fxG'); if (!fx || this.phase !== 'build') return; let d = '';
    for (const [fx0, dir] of [[q.x, -1], [q.x + k.w, 1]]) for (let i = 0; i < 3; i++) d += `<circle class="spk" cx="${f1(gx(G, fx0) + dir * (4 + i * 7))}" cy="${f1(gy(G, q.y) - 3 - i * 2)}" r="${3.4 - i * 0.7}" fill="${CHALK}" fill-opacity=".8" style="animation-delay:${i * 50}ms"/>`;
    fx.innerHTML = `<g class="dustp">${d}</g>`; this.later(() => { if (this.phase === 'build') this.q('#fxG')?.replaceChildren(); }, 800);
  }
  liftPiece(id, { toRack = true } = {}) { const i = this.pieces.findIndex((q) => q.id === id); if (i < 0) return; this.snapshot(); this.pieces.splice(i, 1); if (this.sel === id) this.sel = null; this.app.fx.pick(); this.commit(); }
  undo() { if (!this.history.length || this.phase !== 'build') return; this.pieces = JSON.parse(this.history.pop()); if (!this.pieces.find((q) => q.id === this.sel)) this.sel = null; this.app.fx.tick(); this.commit(); }

  dropFromPointer(kind, p, { tap = false } = {}) {
    const G = this.G; const k = KINDS[kind]; const cx = (p.x - G.x0) / G.cell;
    const cyc = tap ? p.y : p.y - 0.9 * G.cell; const yb = (G.groundY - (cyc + (k.h * G.cell) / 2)) / G.cell;
    return resolveDrop(this.puzzle, this.pieces, kind, cx, yb);
  }
  pieceAt(p) {
    const G = this.G; const order = [...this.pieces].sort((a, b) => b.y - a.y || b.x - a.x);
    for (const q of order) { const k = KINDS[q.kind]; const x = gx(G, q.x), y = gy(G, q.y + k.h); if (p.x >= x - 6 && p.x <= x + k.w * G.cell + 10 && p.y >= y - 10 && p.y <= y + k.h * G.cell + 6) return q; }
    return null;
  }
  inSheet(p) { const s = this.lay.sheet; return p.x >= s.x - 4 && p.x <= s.x + s.w + 4 && p.y >= s.y - 4 && p.y <= s.y + s.h + 4; }

  nudge(dir) {
    const q = this.pieces.find((z) => z.id === this.sel); if (!q || this.phase !== 'build') return;
    if (!canLift(this.puzzle, this.pieces, q.id)) { this.wiggleAbove(q.id); return; }
    const k = KINDS[q.kind]; const snap = this.snapSet || 1; const nx = q.x + dir * snap;
    const res = resolveDrop(this.puzzle, this.pieces, q.kind, nx + k.w / 2, q.y + 0.2, { exclude: q.id });
    if (!res || Math.abs(res.x - nx) > 1e-6) { this.app.fx.bwup(); return; }
    this.snapshot(); q.x = res.x; q.y = res.y; this.app.fx.tick(); this.commit();
    const t = this.app.session.seen.tips; if (!t.includes('nudge')) { t.push('nudge'); }
  }
  flip() { const q = this.pieces.find((z) => z.id === this.sel); if (!q || !(q.kind === 'wedge' || q.kind === 'wedgeL') || !canLift(this.puzzle, this.pieces, q.id)) return; this.snapshot(); q.kind = q.kind === 'wedge' ? 'wedgeL' : 'wedge'; this.app.fx.tick(); this.commit(); }
  wiggleAbove(id) { const { all } = bodiesFor(this.puzzle, this.pieces); const ab = above(this.puzzle, this.pieces, id).all; for (const g of this.el.querySelectorAll('#brk [data-id]')) { if (ab.includes(g.dataset.id)) { g.classList.remove('wig'); void g.getBBox; g.classList.add('wig'); } } this.app.fx.bwup(); }

  /* ---------- events ---------- */
  bindEvents() {
    this.off?.();
    const el = this.el; const app = this.app;
    const press = (name, fn) => { const b = this.q(`[data-pt="${name}"]`); if (b) b.addEventListener('click', (e) => { if (this.phase === 'result' && !['home', 'sound', 'street'].includes(name)) return; app.fx.tick(); fn(e); }); };
    press('street', () => { if (this.phase !== 'result' && !(this.served && !this.history.length)) this.saveDraft(); app.toStreet(this.sheetNo); });
    press('home', () => app.home()); press('note', () => this.curLine && app.speak(this.curLine, true));
    press('sound', () => app.cycleSound(this));
    press('undo', () => this.undo()); press('plumb', () => this.togglePlumb());
    press('hint', () => this.hint());
    press('nudge-left', () => this.nudge(-1)); press('nudge-right', () => this.nudge(1)); press('flip', () => this.flip());
    press('putback', () => { const q = this.pieces.find((z) => z.id === this.sel); if (!q) return; if (!canLift(this.puzzle, this.pieces, q.id)) return this.wiggleAbove(q.id); this.liftPiece(q.id); });
    press('mat', () => { this.mat = MATS[(MATS.indexOf(this.mat) + 1) % 3]; this.rebuildKeep(); });
    press('snap', () => { this.snapSet = SNAPS[(SNAPS.indexOf(this.snapSet) + 1) % 3]; this.saveDraft(); this.rebuildKeep(); });
    press('wind', () => { this.gustSet = WINDS[(WINDS.indexOf(this.gustSet) + 1) % 3]; this.saveDraft(); this.rebuildKeep(); });
    press('save', () => this.savePlan()); press('plans', () => app.openPlans());
    // clear: long press with a ring
    const cl = this.q('[data-pt="clear"]'); if (cl) { let t = 0; const stop = () => { clearTimeout(t); cl.classList.remove('ring'); }; cl.addEventListener('pointerdown', () => { cl.classList.add('ring'); t = setTimeout(() => { cl.classList.remove('ring'); this.askClear(); }, 600); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) cl.addEventListener(e, stop); cl.addEventListener('click', (e) => { if (e.detail === 0) this.askClear(); }); }
    // lever
    const lv = this.q('[data-pt="lever"]'); let ly = null;
    if (lv) {
    lv.addEventListener('pointerdown', (e) => { ly = e.clientY; lv.setPointerCapture?.(e.pointerId); });
    lv.addEventListener('pointermove', (e) => { if (ly == null) return; const d = Math.max(0, Math.min(56, e.clientY - ly)); lv.style.setProperty('--pull', `${d}px`); if (d >= 56) { ly = null; this.release(); } });
    const up = () => { if (ly != null) { const moved = lv.style.getPropertyValue('--pull'); ly = null; lv.style.setProperty('--pull', '0px'); if (!moved || parseFloat(moved) < 8) this.release(); } };
    lv.addEventListener('pointerup', up); lv.addEventListener('pointercancel', () => { ly = null; lv.style.setProperty('--pull', '0px'); });
    lv.addEventListener('click', (e) => { if (e.detail === 0) this.release(); });
    }
    // drag and tap on drawers and the sheet
    el.addEventListener('pointerdown', (e) => this.onDown(e));
    this.mv = (e) => this.onMove(e); this.upf = (e) => this.onUp(e); this.cnf = (e) => this.onCancel(e);
    window.addEventListener('pointermove', this.mv); window.addEventListener('pointerup', this.upf); window.addEventListener('pointercancel', this.cnf);
    this.off = () => { window.removeEventListener('pointermove', this.mv); window.removeEventListener('pointerup', this.upf); window.removeEventListener('pointercancel', this.cnf); };
  }
  rebuildKeep() { const save = this.pieces; this.build(); this.pieces = save; this.renderPieces(); }
  togglePlumb() { this.plumb = !this.plumb; this.app.fx.plumb(); this.refreshButtons(); this.renderOverlay(); this.saveDraft(); if (this.plumb && !this.app.session.seen.tips.includes('plumb')) { this.app.session.seen.tips.push('plumb'); this.say('PLUMB_ON'); this.later(() => this.say('PLUMB_RULE'), 3800); } }

  onDown(e) {
    if (this.phase !== 'build' || e.button > 0) return; const p = { x: e.clientX, y: e.clientY }; this.touched();
    const dr = e.target.closest?.('[data-drawer]');
    if (dr) { const k = dr.dataset.drawer; if (this.countLeft(k) <= 0) { this.app.fx.bwup(); return; } this.drag = { src: 'rack', key: k, start: p, moved: false, id: e.pointerId, drawer: dr }; return; }
    if (e.target.closest?.('button')) return;
    if (!this.inSheet(p)) return;
    const q = this.pieceAt(p);
    if (q) { if (this.armed) { this.drag = { src: 'tapplace', start: p, moved: false, id: e.pointerId }; return; } this.drag = { src: 'sheet', q, start: p, moved: false, id: e.pointerId }; return; }
    this.drag = { src: 'tapplace', start: p, moved: false, id: e.pointerId };
  }
  onMove(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; const p = { x: e.clientX, y: e.clientY };
    if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 6) return;
    if (d.src === 'tapplace') { d.moved = true; return; }
    if (!d.moved) {
      d.moved = true;
      if (d.src === 'sheet') { if (!canLift(this.puzzle, this.pieces, d.q.id)) { this.wiggleAbove(d.q.id); this.drag = null; return; } d.kind = d.q.kind; d.mat = d.q.mat || 'white'; this.snapshot(); d.orig = { x: d.q.x, y: d.q.y }; this.pieces = this.pieces.filter((z) => z.id !== d.q.id); this.sel = null; this.renderPieces(); }
      else { const [kind, mat] = d.key.split('/'); d.kind = kind; d.mat = mat; }
      this.app.fx.pick(); this.setArmed(null);
    }
    d.px = p.x; d.py = p.y; d.vx = (d.vx || 0) * 0.7 + (p.x - (d.lx ?? p.x)) * 0.3; d.lx = p.x;
    if (!d.raf) d.raf = requestAnimationFrame(() => { d.raf = 0; this.drawGhost(); });
  }
  drawGhost() {
    const d = this.drag; if (!d || !d.moved || d.px == null) return; const G = this.G; const k = KINDS[d.kind];
    const over = this.inSheet({ x: d.px, y: d.py }); const res = over ? this.dropFromPointer(d.kind, { x: d.px, y: d.py }) : null;
    const fx = (d.px - G.x0) / G.cell - k.w / 2, fy = (G.groundY - (d.py - 0.9 * G.cell)) / G.cell - k.h / 2;
    const g = { kind: d.kind, mat: d.mat, res, fx, fy, px: d.px, py: d.py - 0.9 * G.cell, swing: Math.max(-3, Math.min(3, (d.vx || 0) * 0.5)), floating: !res };
    this.renderOverlay(g);
  }
  onUp(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; const p = { x: e.clientX, y: e.clientY };
    if (d.raf) cancelAnimationFrame(d.raf);
    if (!d.moved) {
      if (d.src === 'rack') { this.setArmed(this.armed === d.key ? null : d.key); this.app.fx.tick(); return; }
      if (d.src === 'sheet') { this.sel = this.sel === d.q.id ? null : d.q.id; this.app.fx.tick(); this.renderPieces(); this.renderOverlay(); this.refreshButtons(); const t = this.app.session.seen.tips; if (this.sel && !t.includes('nudge')) this.tip('nudge', 'TIP_NUDGE'); return; }
      if (d.src === 'tapplace') {
        if (this.armed && this.inSheet(p)) { const [kind, mat] = this.armed.split('/'); const res = this.dropFromPointer(kind, p, { tap: true }); if (res && this.countLeft(this.armed) > 0) { this.place(kind, mat, res); if (this.countLeft(this.armed) <= 0) this.setArmed(null); } else this.app.fx.bwup(); this.refreshButtons(); }
        else { this.sel = null; this.renderPieces(); this.renderOverlay(); this.refreshButtons(); }
      }
      return;
    }
    // finished a drag
    if (d.src === 'tapplace') { this.renderOverlay(); this.refreshButtons(); return; }
    const over = this.inSheet(p); const res = over ? this.dropFromPointer(d.kind, p) : null;
    if (d.src === 'sheet') {
      if (res) { const q = { ...d.q, x: res.x, y: res.y }; this.pieces.push(q); this.sel = q.id; this.app.fx.tak(res.y + KINDS[d.kind].h); this.commit(); }
      else if (!over || p.x > this.lay.sheet.x + this.lay.sheet.w) { this.sel = null; this.commit(); }
      else { this.pieces.push(d.q); this.history.pop(); this.app.fx.bwup(); this.commit(); }
    } else if (res && this.countLeft(d.key) > 0) { this.place(d.kind, d.mat, res); } else { if (over) this.app.fx.bwup(); }
    this.renderOverlay(); this.refreshButtons();
  }
  /** a system gesture took the finger: put a lifted brick back and place nothing */
  onCancel(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; if (d.raf) cancelAnimationFrame(d.raf);
    if (d.moved && d.src === 'sheet' && d.q) { this.pieces.push(d.orig ? { ...d.q, x: d.orig.x, y: d.orig.y } : d.q); this.history.pop(); this.renderPieces(); }
    this.renderOverlay(); this.refreshButtons();
  }
  /** a resize or rotate that came while the screen was busy: rebuild once she is back at the build */
  settle() { if (this.stale && this.phase === 'build') { this.stale = false; this.drag = null; this.rebuildKeep(); } }
  /** the device turned while she looked at the result card: lay everything out again and put the card back */
  relayout() { this.drag = null; this.stale = false; this.rebuildKeep(); if (this.phase === 'result') this.showResult(); }
  setArmed(k) { this.armed = k; this.refreshButtons(); }

  /* ---------- hints ---------- */
  hint() {
    if (this.phase !== 'build') return; const p = this.puzzle; const app = this.app; this.rung = Math.min(3, this.rung + 1); app.fx.yip(); this.setRivet(this.rung === 1 ? 'point' : 'think'); this.later(() => this.setRivet('sit'), 2600);
    if (this.bench && this.bench !== 'rivet') { this.say('FREE_INTRO'); return; }
    const r = this.rung; this.saveDraft();
    if (r === 1) { this.say(this.hintKey(1)); this.pulseNeed(); }
    else if (r === 2) {
      const st = hintStep(p, this.pieces); const G = this.G;
      // the line follows what is really wrong: a brick in the way, a tower away from the goal, or the plain next brick
      const reach = p.goals.find((g) => g.type === 'reach');
      const off = reach && this.pieces.length && !this.pieces.some((q) => q.x < reach.x[1] && q.x + KINDS[q.kind].w > reach.x[0]);
      this.say(st?.type === 'lift' ? 'HINT_LIFT' : off ? 'HINT_MOVE' : this.hintKey(2));
      const ring = (x, y, w, h) => { this.q('#fxG').innerHTML = `<g filter="url(#chalk2)" fill="#FFC20E" fill-opacity=".14" stroke="${CHALK}" stroke-width="2.4" stroke-dasharray="6 7"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="6"/></g>`; this.later(() => { this.q('#fxG').innerHTML = ''; }, 5200); };
      if (st && st.type === 'place') { const k = `${st.kind}/${st.mat}`; const d = this.q(`[data-drawer="${k}"]`); d?.classList.add('glow'); this.later(() => d?.classList.remove('glow'), 5000); const kk = KINDS[st.kind];
        ring(gx(G, Math.max(0, st.x - 1)), gy(G, st.y + kk.h), Math.min(p.grid.w - Math.max(0, st.x - 1), kk.w + 2) * G.cell, kk.h * G.cell); }
      else if (st && st.type === 'lift') { const kk = KINDS[st.kind]; ring(gx(G, st.x) - 4, gy(G, st.y + kk.h) - 4, kk.w * G.cell + 8, kk.h * G.cell + 8); }
    } else { this.helped = true; this.say('HINT3'); this.showMe(); }
  }
  hintKey(n) { const id = this.p.id; const mend = this.sheetNo === 5 && id === 'mend-perch' && !isBuilt(this.app.session, 'perch'); return mend && n === 1 ? `${id}.HINT1_NEW` : `${id}.HINT${n}`; }
  pulseNeed() { const g = this.q('#needG'); g.classList.remove('pulse'); void g.getBoundingClientRect(); g.classList.add('pulse'); this.later(() => g.classList.remove('pulse'), 2600); }
  async showMe() {
    const st = hintStep(this.puzzle, this.pieces); this.phase = 'hint3'; const G = this.G;
    if (!st) { this.phase = 'build'; this.q('[data-pt="lever"]')?.classList.add('nudge'); this.later(() => this.q('[data-pt="lever"]')?.classList.remove('nudge'), 2400); return; }
    const k = KINDS[st.kind]; const tx = gx(G, st.x + k.w / 2); const startX = this.lay.rivet.x; const y0 = G.groundY;
    const walkTo = (x0, x1) => new Promise((res) => { this.anims.push(tween(Math.abs(x1 - x0) * 3 + 300, (t) => { this.q('#rvw').innerHTML = rivetSvg(x0 + (x1 - x0) * t, y0 + 4, 70, { state: 'walk' }); }, { ease: ease.inOutCubic, onDone: res })); });
    this.q('#rvG').innerHTML = ''; await walkTo(startX, tx); if (this.dead) return;
    if (st.type === 'lift') { this.liftPiece(st.id); } else { const res = resolveDrop(this.puzzle, this.pieces, st.kind, st.x + k.w / 2, st.y + 0.2); if (res) this.place(st.kind, st.mat, res); }
    this.app.fx.yip(true); await wait(380); await walkTo(tx, startX); this.q('#rvw').innerHTML = ''; this.renderRivet(); this.rung = 2; this.phase = 'build'; this.saveDraft();
    if (!hintStep(this.puzzle, this.pieces)) { this.q('[data-pt="lever"]')?.classList.add('nudge'); this.later(() => this.q('[data-pt="lever"]')?.classList.remove('nudge'), 2400); }
  }

  /* ---------- the verdict ---------- */
  async release() {
    if (this.phase !== 'build' || !this.pieces.length && !this.p.start && !(this.p.given || []).length) { if (this.phase === 'build' && !this.pieces.length) { this.say('TIP_DRAG'); this.setRivet('think'); const dr = this.q('.drawer'); dr?.classList.add('glow'); this.later(() => { dr?.classList.remove('glow'); this.setRivet('sit'); }, 2200); } return; }
    this.phase = 'release'; this.outcome = null; const app = this.app; app.fx.lever(); this.attempt += 1;
    const p = this.puzzle; const res = check(p, this.pieces);
    this.say('LETGO'); this.setRivet('think');
    const lever = this.q('[data-pt="lever"]'); lever.classList.add('pulled'); this.el.classList.add('pulling');
    this.q('#scf').classList.add('out'); this.renderOverlay(); this.q('#sel').innerHTML = '';
    await wait(dur(600)); if (this.dead) return;
    this.el.classList.add('breath'); await wait(dur(500)); this.el.classList.remove('breath'); if (this.dead) return;
    lever.classList.remove('pulled'); this.el.classList.remove('pulling');
    if (res.ok) return this.stands();
    if (res.why === 'falls') return this.falls(res);
    return this.needsNot(res);
  }

  async stands() {
    const app = this.app; const p = this.p; this.outcome = 'stands'; this.q('#scf').innerHTML = ''; this.q('#scf').classList.remove('out');
    this.q('#brk').classList.add('settle'); await wait(200); this.q('#brk').classList.remove('settle');
    const hold = ['HOLDS_A', 'HOLDS_B', 'HOLDS_C'][(this.attempt - 1) % 3];
    if (this.bench) {
      app.fx.stands(); this.say(hold); this.setRivet('glad'); app.fx.yip(true);
      if (this.bench === 'rivet') { this.outcome = 'stands'; this.showRivetStamp(true); }
      await wait(1800); this.setRivet('sit'); this.phase = 'build'; this.outcome = null; this.renderPieces(); this.renderOverlay(); return;
    }
    app.fx.stands(); this.say(hold); this.setRivet('glad'); app.fx.yip(true);
    this.served = true; this.env.served = true; this.q('#needG')?.classList.add('solved'); this.renderPieces();
    const center = this.buildCenter(); setBloom(this.el, 0, center.x, center.y);
    this.q('.figs').innerHTML = figures({ ...this.env, served: true }); this.env.served = true;
    await new Promise((resolve) => this.anims.push(tween(1100, (t) => { setBloom(this.el, Math.hypot(app.W, app.H) * 0.9 * t); this.q('#warm')?.setAttribute('opacity', f1(t * 7) / 100); }, { ease: ease.outCubic, onDone: resolve })));
    if (this.dead) return;
    // the neighbour uses it
    const items = [...(p.given || []), ...this.pieces]; const act = actorFor(this.puzzle, this.pieces, this.G, { right: this.lay.sheet.x + this.lay.sheet.w, moveFigs: (t) => this.moveFigs(t), rock: (deg) => { this.q('#brk').style.transformOrigin = `${gx(this.G, 4)}px ${gy(this.G, 0.5)}px`; this.q('#brk').style.transform = `rotate(${deg}deg)`; } });
    this.q('#actG').innerHTML = act.svg; const ag = this.q('#actG .actor'); this.hideNeighbour();
    await new Promise((resolve) => this.anims.push(tween(act.ms, (t) => act.set(t, ag), { ease: ease.linear, onDone: resolve })));
    this.q('#brk').style.transform = ''; if (this.dead) return;
    this.say(p.id + '.DONE');
    app.markBuilt(p, this.pieces, this.helped); delete app.session.draft[this.key]; app.save();
    await wait(900); if (this.dead) return; app.fx.thanks(); this.say(this.thanksKey());
    await wait(1200); if (this.dead) return;
    this.phase = 'result'; this.showResult();
  }
  thanksKey() { const p = this.p; const a = this.app; if (p.id === 'sign' && a.session.choices.ch2 === 'luke') return 'CAME_MOMMY'; if (p.id === 'seesaw' && a.session.choices.ch2 === 'mommy') return 'CAME_LUKE'; if (this.sheetNo === 5 && MEND.has(p.id)) { if (p.id === 'mend-perch' && !a.session.built.perch) return 'mend-perch.THANKS_NEW'; } return `${p.id}.THANKS`; }
  moveFigs(t) { const G = this.G; const roof = this.p.goals.find((g) => g.type === 'roof'); if (!roof) return; const cx = (roof.x[0] + roof.x[1]) / 2; const els = this.el.querySelectorAll('.figs g[data-fig]'); const targets = { mia: cx - 0.8, luke: cx + 0.8 }; els.forEach((g) => { const w = g.dataset.fig; if (targets[w] == null) return; const from = w === 'mia' ? this.p.at.x : this.p.also.x; g.setAttribute('transform', `translate(${f1((targets[w] - from) * G.cell * t)} 0)`); }); }

  needsNot(res) {
    const app = this.app; this.outcome = 'needs'; this.q('#scf').classList.remove('out');
    const g = this.p.goals.find((q) => res.why === `goal:${q.type}`) || this.p.goals[0]; const key = res.why === 'carry' ? 'NEEDS_WALK' : NEEDS[g?.type] || 'NEEDS_PLACE';
    app.fx.needs(); this.needsShown = true; this.say(key); this.setRivet('think'); this.pulseNeed();
    this.later(() => { this.phase = 'build'; this.outcome = null; this.setRivet('sit'); this.renderPieces(); this.renderOverlay(); this.refreshButtons(); }, 1200);
  }

  async falls(res) {
    const app = this.app; const p = this.puzzle; this.outcome = 'falls'; const G = this.G; this.setRivet('droop'); app.fx.falls();
    const { all, mine } = bodiesFor(p, this.pieces); const ex = explain(all, p.solids, { gust: p.gust || 0 }) || { first: res.first, moving: res.moving || [] };
    const first = all.find((b) => b.id === ex.first);
    const gust = p.gust > 0; const plumbOutside = first && !!(() => { const pl = livePlumb(p, this.pieces, first.id); return pl && !pl.inside; })();
    const key = gust && app.lines[`${p.id}.FALL`] ? `${p.id}.FALL` : plumbOutside && first && !first.given ? 'FALL_B' : ['FALL_A', 'FALL_B', 'FALL_C'][(this.attempt - 1) % 3];
    this.say(key);
    // split the bricks so each can move, then tremble and collapse
    const items = [...(p.given || []).map((g, i) => ({ ...g, id: g.id || `g${i}` })), ...this.pieces];
    this.q('#brk').innerHTML = bricksSvg(items, G, { tag: this.sheetNo >= 2 || !!this.bench, split: true }); this.q('#scf').innerHTML = '';
    const groups = new Map([...this.el.querySelectorAll('#brk [data-id]')].map((g) => [g.dataset.id, g]));
    const ring = first ? this.ringSvg(first, G) : ''; const moving = ex.moving.filter((id) => groups.has(id));
    for (const id of moving) groups.get(id).classList.add('tremble');
    await wait(dur(400)); if (this.dead) return;
    const geo = items.map((q) => ({ id: q.id, kind: q.kind, mat: q.mat, x: q.x, y: q.y }));
    const centres = new Map(items.map((q) => { const k = KINDS[q.kind]; return [q.id, { x: gx(G, q.x + k.w / 2), y: gy(G, q.y + k.h / 2) }]; }));
    let last = {};
    if (reduced()) { for (const id of moving) groups.get(id).style.transition = 'opacity .4s'; for (const id of moving) groups.get(id).style.opacity = 0; await wait(500); }
    else {
      for (const id of moving) groups.get(id).classList.remove('tremble');
      last = await collapse({ pieces: geo, moving, solids: p.solids, px: G, gust: p.gust || 0, onFrame: (poses) => { for (const id of moving) { const o = poses[id]; if (!o) continue; const c = centres.get(id); groups.get(id).setAttribute('transform', `translate(${f1(o.dx)} ${f1(o.dy)}) rotate(${f1(o.a * 57.3)} ${f1(c.x)} ${f1(c.y)})`); } } });
    }
    if (this.dead) return;
    this.q('#fxG').innerHTML = `<g class="dust">${ring}</g>`; this.dust(centres.get(ex.first) || { x: this.lay.sheet.x + 100, y: G.groundY });
    await wait(1400); if (this.dead) return;
    this.say('REWIND'); app.fx.rewind();
    await new Promise((resolve) => {
      let trail = ''; for (const id of moving) { const o = last[id]; const c = centres.get(id); if (o) trail += `<path d="M${f1(c.x + o.dx)} ${f1(c.y + o.dy)}L${f1(c.x)} ${f1(c.y)}" />`; }
      this.q('#fxG').innerHTML = `<g class="trail" fill="none" stroke="${CHALK}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="3 8">${trail}</g>`;
      this.anims.push(tween(700, (t) => { for (const id of moving) { const o = last[id]; const c = centres.get(id); if (!o) { groups.get(id).style.opacity = f1(t); continue; } const u = 1 - t; groups.get(id).setAttribute('transform', `translate(${f1(o.dx * u)} ${f1(o.dy * u)}) rotate(${f1(o.a * 57.3 * u)} ${f1(c.x)} ${f1(c.y)})`); groups.get(id).style.opacity = 1; } }, { ease: ease.inOutCubic, onDone: resolve }));
    });
    if (this.dead) return;
    this.q('#fxG').innerHTML = ''; this.say('REWOUND'); this.setRivet('sit'); this.phase = 'build'; this.outcome = null; this.renderPieces(); this.renderOverlay(); this.refreshButtons();
  }
  ringSvg(b, G) { const pl = livePlumb(this.puzzle, this.pieces, b.id); let cx = gx(G, b.x + b.w / 2), cy = gy(G, b.y); if (pl && pl.left != null) { if (pl.hit < pl.left) cx = gx(G, pl.left); else if (pl.hit > pl.right) cx = gx(G, pl.right); } return `<g filter="url(#chalk2)" fill="none" stroke="${CHALK}" stroke-width="3.4" stroke-linecap="round"><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(G.cell * 0.5)}" ry="${f1(G.cell * 0.36)}" transform="rotate(-8 ${f1(cx)} ${f1(cy)})"/></g>`; }
  dust(c) { let s = ''; for (let i = 0; i < 9; i++) s += `<circle class="spk" cx="${f1(c.x + (i - 4) * 12)}" cy="${f1(c.y + 10)}" r="${2 + (i % 3)}" fill="${CHALK}" style="animation-delay:${i * 40}ms"/>`; this.q('#fxG').insertAdjacentHTML('beforeend', `<g>${s}</g>`); }

  /* ---------- result, bench saving, small modals ---------- */
  showResult() {
    const app = this.app; const m = this.q('#modal'); const lay = this.lay; const W = app.W, H = app.H; const land = lay.land;
    // the card docks where the rack is, so the finished build, the neighbour and the bloom stay in plain sight
    const rk = lay.rack; const B = H - app.ins.bottom - 16;
    const w = land ? rk.w : rk.w, h = land ? rk.h : Math.min(Math.max(rk.h, 250), H * 0.4); const x = rk.x, y = land ? rk.y : B - h;
    const sg = suggestions(app.session).filter((id) => id !== this.p.id); const next = sg.length ? byId(sg[0]) : null;
    const who = CAST[this.p.friend]?.name || 'a neighbour';
    const nb = []; const names = [['street', 'STREET', 'street', true]]; if (next) names.push(['next-job', `${CAST[next.friend]?.name || 'NEXT'}`.toUpperCase(), 'next', false]); names.push(['stay', 'STAY', 'stay', false]);
    const pad = land ? 14 : 18; const bw = land ? w - 2 * pad : Math.floor((w - 2 * pad - (names.length - 1) * 8) / names.length); const bh = land ? 72 : 76;
    names.forEach(([n, lab, ic, pr], i) => { const r = land ? { x: pad, y: h - pad - (names.length - i) * (bh + 8) + 8, w: bw, h: bh } : { x: pad + i * (bw + 8), y: h - pad - bh, w: bw, h: bh }; nb.push(button({ name: n, label: lab, icon: ic, rect: r, primary: pr, aria: n === 'next-job' ? `Next: ${next.title}` : undefined })); });
    const label = `BUILT FOR ${who.toUpperCase()}`; const sw = land ? w - 2 * pad : 200; const sh = land ? Math.round(sw * 0.36) : 72; const fs = Math.max(15, Math.min(24, Math.floor((sw - 40) / (label.length * 0.5))));
    const st = stamp(label, 'dock').replace('<div class="stamp dock">', `<div class="stamp dock" style="left:${pad}px;top:${pad - 2}px;right:auto;width:${sw}px;height:${sh}px;font-size:${fs}px">`);
    m.innerHTML = `<div class="card result dock" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(h)}px">${st}<p class="thx" style="margin-top:${sh + pad + 6}px;max-width:100%;padding:0 ${pad}px;box-sizing:border-box;font-size:${land ? 22 : 24}px;min-width:0">${esc(this.curLine?.text || '')}</p>${nb.join('')}</div>`;
    m.hidden = false; m.classList.add('in'); this.phase = 'result'; app.fx.arrive();
    const go = (n, fn) => m.querySelector(`[data-pt="${n}"]`)?.addEventListener('click', fn);
    go('street', () => app.toStreet()); go('next-job', () => app.openJob(next.id)); go('stay', () => { m.hidden = true; m.classList.remove('in'); this.phase = 'build'; this.outcome = null; this.rung = 0; this.renderPieces(); this.renderOverlay(); this.setRivet('sit'); app.stayedOn(this); });
    app.onResult(this);
  }
  showRivetStamp(ready = false) { const w = this.q('#sw'); if (!w) return; if (!ready) { w.innerHTML = ''; return; } w.innerHTML = button({ name: 'rivet-lot', label: "PUT IT ON RIVET'S LOT", icon: 'street', rect: { x: this.lay.sheet.x + 16, y: this.lay.sheet.y + 14, w: 320, h: 84 }, primary: true }); w.querySelector('button').addEventListener('click', () => this.app.finishRivet(this.pieces.map((q) => ({ ...q })))); }
  savePlan() { const app = this.app; const r = app.savePlan({ kind: 'elev', pieces: this.pieces.map((q) => ({ ...q })), snap: this.snapSet, gust: this.gustSet }); this.say(r ? 'SAVED' : 'SAVED'); }
  askClear() { if (!this.pieces.length) return; this.app.ask({ line: this.app.lines.CLEAR, yes: 'CLEAR', no: 'KEEP', yesIcon: 'trash', noIcon: 'keep', pic: 'rack' }, (ok) => { if (ok) { this.snapshot(); this.pieces = []; this.sel = null; this.commit(); } }); }

  /* ---------- test hook ---------- */
  hook() {
    const left = rackLeft(this.puzzle, this.pieces);
    return { screen: this.phase === 'result' ? 'result' : this.bench ? 'bench' : 'puzzle', family: 'build', puzzleId: this.bench ? null : this.p.id, phase: this.phase === 'hint3' ? 'build' : this.phase, outcome: this.outcome, placed: this.pieces.map((q) => ({ id: q.id, kind: q.kind, mat: q.mat || 'white', x: q.x, y: q.y })), h: null, rack: left, hint: { rung: this.rung }, plumb: this.plumb, ready: this.phase === 'build' || this.phase === 'result' };
  }
  solution() { return closestSolution(this.puzzle, this.pieces); }
  stepScreen() {
    const st = hintStep(this.puzzle, this.pieces); if (!st) return null; const G = this.G; const k = KINDS[st.kind];
    if (st.type === 'lift') { const cx = gx(G, st.x + k.w / 2), cy = gy(G, st.y + k.h / 2); const dr = this.lay.drawers[this.drawerList().indexOf(`${st.kind}/${st.mat}`)] || this.lay.rack; return { ...st, from: { x: cx, y: cy }, to: { x: dr.x + dr.w / 2, y: dr.y + dr.h / 2 } }; }
    const idx = this.drawerList().indexOf(`${st.kind}/${st.mat}`); const dr = this.lay.drawers[idx]; if (!dr) return null;
    return { ...st, from: { x: dr.x + dr.w / 2, y: dr.y + dr.h / 2 }, to: { x: gx(G, st.x + k.w / 2), y: gy(G, st.y + 0.2 + k.h / 2) + 0.9 * G.cell } };
  }
  cellPoint(x, y) { return { x: gx(this.G, x), y: gy(this.G, y) }; }
  sheetMap() { return { x0: this.G.x0, y0: this.G.groundY, cell: this.G.cell, grid: this.p.grid }; }
}
const MEND = new Set(['mend-perch', 'mend-shelter', 'mend-bridge']);
