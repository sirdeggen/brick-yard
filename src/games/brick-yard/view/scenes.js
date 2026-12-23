// Title, opening, grown-ups note and the questions asked in pictures (docs 5.1, 6.8). Full-bleed drawings with real buttons on top.
import { CHALK, CHALK_DIM, INK, PALETTE, Plate, f1, esc, rng, bloomMasks, setBloom } from './paper.js';
import { skyline, plate } from './backdrops.js';
import { figureLayers, rivetSvg } from './figures.js';
import { button, noteCard, stamp, frameSvg, ICONS } from './ui.js';
import { isoBox, outline } from './iso.js';
import { tween, ease, wait, reduced } from '../motion/tween.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { resumeLabel, SHEET_NAMES } from '../state/session.js';

const SUN = '#FFC20E';
const R = (x, y, w, h) => ({ x, y, w, h });
const back = (W, H, n = 1, lite = false) => `<rect width="${W}" height="${H}" fill="url(#paper${n})"/><rect width="${W}" height="${H}" fill="url(#glow${n})"/>${lite ? '' : `<rect width="${W}" height="${H}" fill="url(#grain)" style="mix-blend-mode:screen" opacity=".5"/>`}<path d="M${W / 2} 0V${H}M0 ${H / 2}H${W}" stroke="#04184A" stroke-opacity=".26" stroke-width="2"/><path d="M${W / 2 + 2} 0V${H}M0 ${H / 2 + 2}H${W}" stroke="#9FD6FF" stroke-opacity=".11" stroke-width="1.5"/>`;
const gridPat = (id, step, a = 0.14) => `<pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step} 0H0V${step}" fill="none" stroke="#CDEBFF" stroke-opacity="${a}" stroke-width="1.2"/></pattern>`;
/** Lines of a plate drawn on by their stroke offset (pathLength = 1). */
const drawIn = (svg) => svg.replace(/<path /g, '<path pathLength="1" ');

export function sunSymbol(cx, cy, r) {
  const P = new Plate(); P.circle(cx, cy, r, SUN, { w: 2.6 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r1 = r * 1.36, r2 = r * (i % 2 ? 1.7 : 2.1); P.add(`M${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1)}L${f1(cx + Math.cos(a) * r2)} ${f1(cy + Math.sin(a) * r2)}`, null, { w: 2.2 }); }
  return P;
}

/* ============================== TITLE ============================== */
export class TitleScene {
  constructor(app) { this.app = app; this.timers = []; this.anims = []; }
  mount() {
    const app = this.app; const { W, H, ins } = app; const land = W > H; const s = app.session; const has = app.hasProgress();
    const L = ins.left + 16, Rr = W - ins.right - 16, T = ins.top + 16, B = H - ins.bottom - 16;
    const gy = H * (land ? 0.8 : W < 480 ? 0.72 : 0.7); const f = land ? Math.max(1, Math.min(W / 1024, H / 768)) : Math.max(1, Math.min(W / 768, H / 1024)); const c = (land ? 96 : Math.min(88, W / 9)) * f;
    const sunR = (land ? 0.07 : 0.075) * W; const sx = W * (land ? 0.8 : 0.78), sy = H * (land ? 0.2 : 0.14);
    const sk = skyline(W, H, gy, c); const sun = sunSymbol(sx, sy, sunR);
    // title block: ruled rectangle that carries the lettering
    const tb = land ? R(W * 0.07, H * 0.2, W * 0.53, H * 0.27) : R(W * 0.07, H * 0.17, W * 0.86, H * (W < 480 ? 0.16 : 0.17));
    const tw = tb.w - 48;
    const titleText = (x, y, extra = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${fs}" textLength="${f1(tw)}" lengthAdjust="spacingAndGlyphs" style="font-family:'Barlow Condensed';font-weight:700" ${extra}>BRICK YARD</text>`;
    const ty = tb.y + tb.h * 0.66; const fs = Math.min((land ? 132 : 112) * f, (ty - tb.y - 40) / 0.72); const kw = tb.w - 56; const kfs = kw < 470 ? 16 : 19; const ktl = kw < 470 ? `textLength="${f1(kw)}" lengthAdjust="spacingAndGlyphs"` : '';
    const sub = `<text x="${f1(tb.x + 28)}" y="${f1(tb.y + tb.h - 18)}" font-size="${land ? 34 : 30}" fill="${CHALK}" class="sub">Audrey builds.</text>`;
    const cx0 = tb.x + tb.w - 70, cy0 = tb.y + tb.h - 34;
    const compass = `<g filter="url(#chalk4)" fill="none" stroke="${CHALK}" stroke-width="2.4" stroke-linecap="round"><circle cx="${f1(cx0)}" cy="${f1(cy0 - 18)}" r="6"/><path d="M${f1(cx0)} ${f1(cy0 - 12)}L${f1(cx0 - 22)} ${f1(cy0 + 20)}M${f1(cx0)} ${f1(cy0 - 12)}L${f1(cx0 + 22)} ${f1(cy0 + 20)}M${f1(cx0 - 12)} ${f1(cy0 + 4)}H${f1(cx0 + 12)}"/><path d="M${f1(cx0 - 60)} ${f1(cy0 + 22)}A60 60 0 0 1 ${f1(cx0 + 60)} ${f1(cy0 + 22)}" stroke-dasharray="3 7" stroke-opacity=".6"/></g>`;
    const dimY = tb.y - 22;
    const dims = `<g stroke="${CHALK}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-opacity=".9"><path d="M${f1(tb.x)} ${f1(dimY - 8)}v16M${f1(tb.x + tb.w)} ${f1(dimY - 8)}v16M${f1(tb.x)} ${f1(dimY)}H${f1(tb.x + tb.w)}M${f1(tb.x + 9)} ${f1(dimY - 5)}L${f1(tb.x)} ${f1(dimY)}l9 5M${f1(tb.x + tb.w - 9)} ${f1(dimY - 5)}L${f1(tb.x + tb.w)} ${f1(dimY)}l-9 5"/></g><text x="${f1(tb.x + tb.w / 2)}" y="${f1(dimY - 8)}" font-size="20" fill="${CHALK}" text-anchor="middle">apprentice's set . sheets 1 to 5</text>`;
    const plateBox = `<g filter="url(#chalk5)" fill="none" stroke="${CHALK}" stroke-width="3"><path d="M${f1(tb.x + 14)} ${f1(tb.y)}H${f1(tb.x + tb.w)}V${f1(tb.y + tb.h - 14)}L${f1(tb.x + tb.w - 14)} ${f1(tb.y + tb.h)}H${f1(tb.x)}V${f1(tb.y + 14)}z"/><path d="M${f1(tb.x + 14)} ${f1(tb.y + tb.h * 0.72)}H${f1(tb.x + tb.w - 14)}" stroke-width="1.8" stroke-opacity=".7"/></g><path d="M${f1(tb.x + 14)} ${f1(tb.y)}H${f1(tb.x + tb.w)}V${f1(tb.y + tb.h - 14)}L${f1(tb.x + tb.w - 14)} ${f1(tb.y + tb.h)}H${f1(tb.x)}V${f1(tb.y + 14)}z" fill="#06265E" fill-opacity=".38"/>`;
    // a stack of bricks in the foreground, with a plumb line
    const bo = { x: Rr - (land ? 120 : 90) * f, y: gy + 30 * f }; const bu = (land ? 56 : 50) * f;
    const stack = [isoBox(bo, bu, 0, 0, 0, 1.6, 0.9, 0.5, 'white'), isoBox(bo, bu, 0.1, 0, 0.5, 1.4, 0.9, 0.5, 'orange'), isoBox(bo, bu, 0.2, 0, 1.0, 1.2, 0.9, 0.5, 'gold')];
    const rngf = rng(5);
    const ground = `<g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-linecap="round"><path d="M${f1(L)} ${f1(gy)}H${f1(Rr)}" stroke-width="2.8"/><path d="${Array.from({ length: Math.floor((Rr - L) / 22) }, (_, i) => `M${f1(L + i * 22)} ${f1(gy + 3)}l-9 13`).join('')}" stroke-width="1.6" stroke-opacity=".5"/></g>`;
    // figures
    const aH = (land ? 300 : 300) * f; const aX = W * (land ? 0.72 : 0.3), rX = W * (land ? 0.6 : 0.66), rH = (land ? 150 : 170) * f;
    const A = figureLayers('audrey', aX, gy, aH, { pose: 'idle' });
    this.figX = { aX, aH, gy };
    const btnY = land ? Math.round(H * 0.7) : Math.round(H * 0.84); const bw = land ? 300 : (W - 2 * L - 12) ;
    const btns = []; const n = s.settings;
    if (has) {
      const pw = Math.min(460, W - 2 * L); const px = (W - pw) / 2;
      const cont = land ? R(L + 56, btnY, 300, 96) : R(px, B - 72 - 12 - 96, pw, 96);
      const ng = land ? R(cont.x + cont.w + 14, btnY + 6, 200, 84) : R(L + 108 + 10, B - 72, Rr - L - 118, 72);
      btns.push(button({ name: 'continue', label: 'CONTINUE', icon: null, rect: cont, primary: true, aria: `Continue, ${resumeLabel(s)}`, extra: `<em class="cap">${esc(resumeLabel(s))}</em>` }));
      btns.push(button({ name: 'new-game', label: 'NEW GAME', icon: 'replay', rect: ng }));
    } else btns.push(button({ name: 'begin', label: 'BEGIN', rect: land ? R(L + 56, btnY, 280, 96) : R((W - Math.min(300, W - 2 * L)) / 2, B - 72 - 12 - 96, Math.min(300, W - 2 * L), 96), primary: true, aria: 'Begin' }));
    btns.push(button({ name: 'home', label: 'HOME', icon: 'home', rect: R(L, T, 72, 72) }));
    btns.push(button({ name: 'sound', label: n.sound ? 'SOUND' : 'MUTED', icon: n.sound ? 'sound' : 'soundoff', rect: R(Rr - 72, T, 72, 72), aria: 'Sound effects' }));
    btns.push(button({ name: 'voice', label: n.voice ? 'VOICE' : 'SILENT', icon: n.voice ? 'speaker' : 'voiceoff', rect: R(Rr - 154, T, 72, 72), aria: 'Voice' }));
    btns.push(button({ name: 'grown', label: 'GROWN-UPS', icon: 'grown', rect: R(L, B - 72, 108, 72), aria: 'A note for grown-ups', cls: 'small' }));
    const cr = String(VOICE_CREDIT || ''); const crx = W / 2; const cry = land ? H - 22 - ins.bottom : B - 72 - 12 - 96 - 10; const crs = land ? 17 : 14;
    // on a narrow screen the credit breaks into two centred lines at the space nearest its middle
    let crl = [cr]; if (W < 560 && cr.length > 34) { let k = cr.lastIndexOf(' ', Math.floor(cr.length / 2) + 4); if (k < 0) k = cr.indexOf(' '); crl = [cr.slice(0, k), cr.slice(k + 1)]; }
    const credit = `<text x="${f1(crx)}" y="${f1(cry - (crl.length - 1) * (crs + 3))}" font-size="${crs}" fill="${CHALK_DIM}" text-anchor="middle" opacity=".85">${crl.map((t, i) => `<tspan x="${f1(crx)}" dy="${i ? crs + 3 : 0}">${esc(t)}</tspan>`).join('')}</text>`;
    app.root.innerHTML = `<div class="screen title${app.reduced ? ' reduced' : ''}" data-screen="title">
<svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${gridPat('tg', 64, 0.1)}${bloomMasks(W, H, W * 0.05, H * 0.7, reduced() ? W * 1.4 : 0)}</defs>
${back(W, H, 1, app.lite)}<rect width="${W}" height="${H}" fill="url(#tg)"/>
<g class="sun"><g mask="url(#bm)">${sun.colour()}</g>${sun.chalk({ filter: 'chalk3' })}</g>
<g class="skyline"><g mask="url(#bm)">${sk.colour}</g><g class="draw">${drawIn(sk.chalk)}</g></g>
<g class="mistg"><rect x="-60" y="${f1(gy - c * 1.5)}" width="${f1(W * 0.7)}" height="${f1(c * 0.16)}" rx="${f1(c * 0.08)}" fill="#fff" opacity=".07" class="m1"/></g>
${ground}
<g class="stack"><g>${stack.map((p) => p.fill).join('')}</g>${outline(stack)}</g>
<g class="tblock" id="tbl">${dims}${plateBox}
<g transform="translate(3 3)"><text x="${f1(tb.x + 24)}" y="${f1(ty)}" font-size="${fs}" textLength="${f1(tw)}" lengthAdjust="spacingAndGlyphs" fill="${SUN}" style="font-family:'Barlow Condensed';font-weight:700">BRICK YARD</text></g>
<g filter="url(#chalk2)"><text x="${f1(tb.x + 24)}" y="${f1(ty)}" font-size="${fs}" textLength="${f1(tw)}" lengthAdjust="spacingAndGlyphs" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linejoin="round" style="font-family:'Barlow Condensed';font-weight:700">BRICK YARD</text></g>
<text x="${f1(tb.x + 28)}" y="${f1(tb.y + 32)}" font-size="${kfs}" ${ktl} fill="${CHALK}" fill-opacity=".85" style="font-family:'Barlow Condensed';font-weight:600;letter-spacing:.14em">ORCHARD ROW . NEIGHBOURS WELCOME</text>${sub}${compass}</g>
<g class="actors"><g class="bob" id="titleAud"><g mask="url(#bm)">${A.colour}</g>${A.chalkInv}${A.lines}<g mask="url(#bmi)">${A.faceChalk}</g></g></g>
<g id="titleRivet" transform="translate(0 0)">${rivetSvg(rX, gy + 2, rH, { state: 'sit', cls: 'sitter' })}</g>
<rect width="${W}" height="${H}" fill="url(#vig)"/>${credit}</svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, ins)}</svg>
<div class="L ui">${btns.join('')}<div class="hit" id="tblhit" style="left:${f1(tb.x)}px;top:${f1(tb.y)}px;width:${f1(tb.w)}px;height:${f1(tb.h)}px"></div></div><div class="L modal" id="modal" hidden></div></div>`;
    this.el = app.root.firstElementChild; const q = (s2) => this.el.querySelector(s2);
    const on = (n2, fn) => q(`[data-pt="${n2}"]`)?.addEventListener('click', () => { app.fx.tick(); fn(); });
    on('begin', () => app.begin()); on('continue', () => app.continueGame()); on('new-game', () => app.askNewGame());
    on('home', () => app.home()); on('sound', () => { app.toggleSetting('sound'); this.mount(); }); on('voice', () => { app.toggleSetting('voice'); this.mount(); });
    on('grown', () => app.openGrown());
    let lp = 0; const hit = q('#tblhit'); hit.addEventListener('pointerdown', () => { lp = setTimeout(() => app.openGrown(), 600); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) hit.addEventListener(e, () => clearTimeout(lp));
    if (!reduced()) {
      this.anims.push(tween(2600, (t) => setBloom(this.el, W * 1.35 * t), { ease: ease.inOutCubic, scaled: false }));
      const dr = this.el.querySelectorAll('.draw path'); if (dr.length) { this.el.classList.add('drawing'); this.anims.push(tween(2400, (t) => { this.el.style.setProperty('--draw', f1(1 - t)); }, { ease: ease.outCubic, scaled: false, onDone: () => this.el.classList.remove('drawing') })); }
    } else this.el.classList.add('still');
    app.say({ who: 'narrator', text: '' }); app.voicePrepare([app.lines.TITLE]);
    app.ready(this, 300);
  }
  destroy() { this.anims.forEach((a) => a.cancel()); this.timers.forEach(clearTimeout); }
  hook() { return { screen: 'title', family: null, ready: true }; }
}

/* ============================== OPENING ============================== */
export class OpeningScene {
  constructor(app) { this.app = app; this.i = 0; this.anims = []; }
  mount() { this.draw(); this.app.ready(this, 400); }
  destroy() { this.anims.forEach((a) => a.cancel()); }
  draw() {
    const app = this.app; const { W, H, ins } = app; const land = W > H; const i = this.i; const L = ins.left + 16, Rr = W - ins.right - 16, T = ins.top + 16, B = H - ins.bottom - 16;
    const gy = H * (land ? 0.62 : 0.6); const c = land ? 130 : 112; let art = ''; const S = { x: 0, y: 0, w: W, h: H }; const G = { cell: c, groundY: gy, x0: 0 };
    const sk = skyline(W, H, gy, c);
    const ground = `<g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-linecap="round"><path d="M0 ${f1(gy)}H${W}" stroke-width="2.8"/><path d="${Array.from({ length: Math.floor(W / 24) }, (_, k) => `M${k * 24} ${f1(gy + 3)}l-9 13`).join('')}" stroke-width="1.6" stroke-opacity=".5"/></g>`;
    if (i === 0) {
      const sun = sunSymbol(W * (land ? 0.82 : 0.76), gy - c * 1.8, c * 0.5);
      let plots = ''; const n = 7; for (let k = 0; k < n; k++) { const x = W * 0.06 + k * ((W * 0.88) / n); const pw = (W * 0.88) / n - 14; const py = gy + 26 + (k % 2) * 4; plots += `<path d="M${f1(x)} ${f1(py)}h${f1(pw)}v${f1(c * 0.6)}h${f1(-pw)}z" fill="none" stroke="${CHALK}" stroke-width="2.4" stroke-dasharray="7 9"/><text x="${f1(x + pw / 2)}" y="${f1(py + c * 0.4)}" font-size="34" fill="${CHALK}" text-anchor="middle">${k + 1}</text>`; }
      art = `<g><g mask="url(#bm)">${sun.colour()}${sk.colour}</g>${sun.chalk({ filter: 'chalk3' })}${sk.chalk}</g>${ground}${plots}`;
    } else if (i === 1) {
      const aH = land ? 360 : 330; const aX = W * (land ? 0.42 : 0.32); const A = figureLayers('audrey', aX, gy, aH, { pose: 'listen' });
      const hatX = land ? aX + aH * 0.42 : W * 0.6, hatY = gy - 8; const rvX = Math.min(hatX + 70, W - 74);
      const hat = `<g transform="translate(${f1(hatX)} ${f1(hatY)})"><path d="M-30 0Q-28 -34 0 -35Q28 -34 30 0z" fill="#FF6A13"/><path d="M-36 0H36V7H-36z" fill="#C94A00"/><rect x="-4" y="-35" width="8" height="33" fill="#FFC20E"/><g filter="url(#chalk2)" fill="none" stroke="${CHALK}" stroke-width="2.8"><path d="M-30 0Q-28 -34 0 -35Q28 -34 30 0zM-36 0H36V7H-36z"/></g></g>`;
      art = `<g>${sk.chalk}${ground}</g><g><g class="bob">${A.colour}${A.lines}</g>${rivetSvg(rvX, gy + 2, land ? 190 : 170, { state: 'sit' })}${hat}</g>`;
    } else {
      // a plan sheet unrolls from the right with four taped needs; three neighbours talk, Audrey listens
      const px = W * (land ? 0.3 : 0.1), py = H * 0.08, pw = W - px - 24, ph = H * (land ? 0.66 : 0.5);
      const pic = [
        `<path d="M-26 8Q-22 -16 4 -16Q22 -16 24 -2L36 -8L28 4Q22 18 -6 18Q-22 18 -26 8z" fill="#4FC3E8"/><circle cx="6" cy="-6" r="2.4" fill="#06265E"/><path d="M24 -2L38 0L24 4z" fill="#FFC20E"/>`,
        `<path d="M-34 -2L0 -26L34 -2z" fill="#FF6A13"/><path d="M-26 -2V22M26 -2V22" stroke="#06265E" stroke-width="5"/>`,
        `<path d="M-34 20H34L34 -10z" fill="#FFC20E"/><circle cx="-14" cy="22" r="6" fill="#06265E"/><circle cx="12" cy="22" r="6" fill="#06265E"/>`,
        `<rect x="-6" y="-2" width="12" height="26" fill="#C94A00"/><circle cx="0" cy="-14" r="20" fill="#2FB36E"/><rect x="-12" y="-6" width="24" height="14" fill="#FFC20E"/>`,
      ];
      let notes = ''; const nt = [[0.06, 0.08, -3], [0.38, 0.05, 2], [0.1, 0.5, 1.5], [0.42, 0.48, -2]]; const nw = Math.min(pw * 0.3, 190), nhh = Math.min(ph * 0.4, 160);
      nt.forEach(([fx, fy, rot], k) => { const nx = px + pw * fx, ny = py + ph * fy; notes += `<g transform="translate(${f1(nx)} ${f1(ny)}) rotate(${rot})"><rect width="${f1(nw)}" height="${f1(nhh)}" fill="#FFF7D6" stroke="#C9B77A" stroke-width="2"/><rect x="${f1(nw / 2 - 28)}" y="-8" width="56" height="16" fill="#B4D8F0" fill-opacity=".8" transform="rotate(2)"/><g transform="translate(${f1(nw / 2)} ${f1(nhh * 0.55)}) scale(${f1(Math.min(nw, nhh) / 90)})" stroke="#06265E" stroke-width="2.4" stroke-linejoin="round">${pic[k]}</g></g>`; });
      const feet = land ? py + ph - 4 : H * 0.8; const aH2 = land ? 340 : Math.min(300, H * 0.34); const nH = aH2 * 0.62;
      const people = [['audrey', land ? W * 0.14 : W * (W < 480 ? 0.17 : 0.2), aH2, 'listen'], ['olivia', land ? px + pw * 0.3 : W * 0.5, nH, 'wave'], ['hugh', land ? px + pw * 0.55 : W * 0.7, nH, 'idle'], ['mia', land ? px + pw * 0.8 : W * 0.88, nH, 'wave']];
      const folk = people.map(([id, fx, h, pose]) => { const L2 = figureLayers(id, fx, feet, h, { pose }); return `<g class="bob">${L2.colour}${L2.lines}</g>`; }).join('');
      const arcs = land ? [0.3, 0.55, 0.8].map((f, k) => { const x0 = px + pw * f - nH * 0.35, y0 = feet - nH * 0.8; return `<path d="M${f1(x0)} ${f1(y0)}q-12 12 0 24M${f1(x0 - 12)} ${f1(y0 - 8)}q-20 20 0 40" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".8"/>`; }).join('') : '';
      art = `<g><g transform="translate(${f1(px)} ${f1(py)})"><rect class="unroll" width="${f1(pw)}" height="${f1(ph)}" fill="#1B6FCB" stroke="${CHALK}" stroke-width="3"/><path d="M0 ${f1(ph * 0.5)}H${f1(pw)}M${f1(pw * 0.5)} 0V${f1(ph)}" stroke="${CHALK}" stroke-opacity=".25" stroke-width="1.4"/></g>${notes}<path d="M${f1(px)} ${f1(py)}q-30 ${f1(ph / 2)} 0 ${f1(ph)}" fill="none" stroke="${CHALK}" stroke-width="5"/><g filter="url(#chalk1)" fill="none" stroke="${CHALK}" stroke-linecap="round"><path d="M0 ${f1(feet)}H${W}" stroke-width="2.8"/></g>${arcs}${folk}</g>`;
    }
    const bm = bloomMasks(W, H, W * 0.7, H * 0.6, W * 1.4);
    const cap = this.captions[i];
    const nr = land ? R(L + 8, B - 120, Math.min(640, W * 0.62), 100) : R(L, B - 130, W - 2 * L, 110);
    const skip = R(Rr - 84, T + 84, 84, 84);
    app.root.innerHTML = `<div class="screen opening${app.reduced ? ' reduced' : ''}" data-screen="opening" data-panel="${i}"><svg class="L bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${bm}</defs>${back(W, H, i === 2 ? 1 : 1, app.lite)}<g class="panel">${art}</g><rect width="${W}" height="${H}" fill="url(#vig)"/></svg>
<svg class="L frm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${frameSvg(W, H, ins)}</svg>
<div class="L ui"><div class="tapall" id="tap" role="button" aria-label="Next picture" tabindex="0"></div>${noteCard(app.lines[cap].text, nr)}
${button({ name: 'home', label: 'HOME', icon: 'home', rect: R(L, T, 72, 72) })}${button({ name: 'sound', label: this.app.session.settings.sound ? 'SOUND' : 'MUTED', icon: this.app.session.settings.sound ? 'sound' : 'soundoff', rect: R(Rr - 72, T, 72, 72) })}${button({ name: 'skip', label: 'SKIP', icon: 'skip', rect: skip })}
<div class="dots">${[0, 1, 2].map((k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
    this.el = app.root.firstElementChild; const q = (s2) => this.el.querySelector(s2);
    q('#tap').addEventListener('click', () => this.next());
    q('[data-pt="skip"]').addEventListener('click', (e) => { e.stopPropagation(); app.fx.tick(); app.finishOpening(); });
    q('[data-pt="home"]').addEventListener('click', (e) => { e.stopPropagation(); app.home(); });
    q('[data-pt="sound"]').addEventListener('click', (e) => { e.stopPropagation(); app.toggleSetting('sound'); this.draw(); });
    q('[data-pt="note"]').addEventListener('click', (e) => { e.stopPropagation(); app.speak(app.lines[cap], true); });
    app.speak(app.lines[cap]);
    if (i === 2 && !reduced()) { const r = q('.unroll'); this.anims.push(tween(900, (t) => { r.style.transform = `translateX(${f1((1 - t) * 60)}px)`; r.style.opacity = f1(t); }, { ease: ease.inOutCubic })); }
  }
  get captions() { return ['OPEN1', 'OPEN2', 'OPEN3']; }
  next() { this.app.fx.tick(); if (this.i >= 2) return this.app.finishOpening(); this.i += 1; this.draw(); }
  hook() { return { screen: 'opening', family: null, ready: true }; }
}

/* ============================== QUESTION + GROWN-UPS ============================== */
export function tornSheet() {
  return `<svg class="torn" viewBox="0 0 220 120" aria-hidden="true"><path d="M10 14H96L84 40L104 58L90 84L98 106H10z" fill="#1B6FCB" stroke="#F4F9FF" stroke-width="3" stroke-linejoin="round"/><path d="M124 12H210V106H110L122 84L108 60L128 40z" fill="#1B6FCB" stroke="#F4F9FF" stroke-width="3" stroke-linejoin="round" transform="translate(6 4) rotate(3 160 60)"/><path d="M24 38H72M24 56H64M24 74H76M140 40H190M140 58H182" stroke="#F4F9FF" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/></svg>`;
}

export function askModal(app, cfg, cb) {
  const { W, H } = app; const land = W > H; const w = Math.min(land ? 720 : 660, W - 48), h = 344; const x = (W - w) / 2, y = Math.max(24, (H - h) / 2);
  const m = app.root.querySelector('#modal') || (() => { const d = document.createElement('div'); d.className = 'L modal'; d.id = 'modal'; app.root.firstElementChild.appendChild(d); return d; })();
  const bw = (w - 24 * 3) / 2;
  m.innerHTML = `<div class="dim"></div><div class="card ask" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${h}px"><div class="pic">${cfg.pic === 'torn' ? tornSheet() : `<span class="bigico">${ICONS[cfg.pic || 'rack']}</span>`}</div><p class="q" aria-live="polite">${esc(cfg.line.text)}</p>
${button({ name: 'keep', label: cfg.no, icon: cfg.noIcon || 'keep', rect: R(24, h - 116, bw, 96), cls: 'gold' })}${button({ name: 'erase', label: cfg.yes, icon: cfg.yesIcon || 'erase', rect: R(48 + bw, h - 116, bw, 96), primary: true })}</div>`;
  m.hidden = false; m.classList.add('in'); const done = (ok) => { m.hidden = true; m.classList.remove('in'); m.innerHTML = ''; cb(ok); };
  m.querySelector('[data-pt="keep"]').addEventListener('click', () => { app.fx.tick(); done(false); }); m.querySelector('[data-pt="erase"]').addEventListener('click', () => { app.fx.tick(); done(true); });
  app.speak(cfg.line);
}

export function grownModal(app) {
  const { W, H } = app; const land = W > H; const w = Math.min(land ? 880 : 700, W - 40), h = Math.min(H - 40, land ? 580 : 780); const x = (W - w) / 2, y = (H - h) / 2;
  const m = app.root.querySelector('#modal');
  m.innerHTML = `<div class="dim"></div><div class="card spec" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(h)}px"><h2>A note for grown-ups</h2><div class="cols">
<h3>What this teaches</h3><p>Balance and the centre of mass, symmetry (the middle of a roof, a build and its mirror image), stable bases, levers and counterweights, spans and slopes, reading a plan (front, side and top views), counting volume, and service: listening to a need before building.</p>
<h3>Talk about it</h3><p>"Where did you put the post so the roof did not tip, and how could you tell?"</p>
<h3>Try away from the screen</h3><p>"Balance a ruler on a pencil. Put a coin on one end. Where must the pencil move?"</p>
<h3>Credits</h3><p>Brick Yard is part of Sparkle Games. Fonts: Architects Daughter and Barlow Condensed (SIL Open Font Licence). All drawings, rules and sounds are made in code.</p><p class="vc">${esc(VOICE_CREDIT || '')}</p></div>
${button({ name: 'replay-open', label: 'REPLAY THE OPENING', icon: 'replay', rect: R(24, h - 96, (w - 72) / 2, 76) })}${button({ name: 'close', label: 'CLOSE', icon: 'close', rect: R(48 + (w - 72) / 2, h - 96, (w - 72) / 2, 76), primary: true })}</div>`;
  m.hidden = false; m.classList.add('in');
  m.querySelector('[data-pt="close"]').addEventListener('click', () => { m.hidden = true; m.classList.remove('in'); m.innerHTML = ''; });
  m.querySelector('[data-pt="replay-open"]').addEventListener('click', () => { m.hidden = true; m.innerHTML = ''; app.replayOpening(); });
}
