// People and Rivet (docs 6.5). Flat colour, a two-tone cel shade, a white chalk outline, and the colour plate
// printed 2.5 px off. A pose is a table of joint angles. An unserved neighbour is a chalk drawing; on success the
// fills bloom into colour. All shapes are in local units: feet at (0,0), a standing child 150 units tall.
import { CAST, SKIN } from '../../../cast.js';
import { CHALK, INK, cel, mix, f1 } from './paper.js';

const R = Math.PI / 180;
const SK = SKIN; const SK_D = '#D9A98A';
const W = '#FBF8EE', OR = '#FF6A13', SUN = '#FFC20E', BL = '#0A3C8C', LEAF = '#2FB36E';

export const POSES = {
  idle: { sl: 12, el: 6, sr: -12, er: -6, head: 0 },
  listen: { sl: 18, el: 20, sr: -10, er: -6, head: -4 },
  think: { sl: 12, el: 6, sr: -70, er: -120, head: 10, eyes: 'up' },
  work: { sl: 12, el: 6, sr: -110, er: -30, head: -4 },
  glad: { sl: 150, el: 10, sr: -150, er: -10, head: 0, eyes: 'happy', mouth: 'open', hop: true },
  rain: { sl: 40, el: 60, sr: -20, er: -20, head: 6, leaf: true },
  night: { sl: 25, el: 10, sr: -12, er: -6, head: 0 },
  wave: { sl: 12, el: 6, sr: -165, er: 20, head: 0, eyes: 'happy', mouth: 'smile' },
};

const pt = (x, y) => `${f1(x)} ${f1(y)}`;
/** A bent limb as one outline: points p[i] with radii r[i], ending in a round hand/foot of radius `cap`. */
function limb(P, Rr, cap = 0) {
  const n = P.length; const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const nor = P.map((p, i) => { const a = dir(P[Math.max(0, i - 1)], p), b = dir(p, P[Math.min(n - 1, i + 1)]); const m = [a[0] + b[0], a[1] + b[1]]; const l = Math.hypot(...m) || 1; return [-m[1] / l, m[0] / l]; });
  const Lp = P.map((p, i) => [p[0] + nor[i][0] * Rr[i], p[1] + nor[i][1] * Rr[i]]); const Rp = P.map((p, i) => [p[0] - nor[i][0] * Rr[i], p[1] - nor[i][1] * Rr[i]]);
  let d = `M${pt(...Lp[0])}`; for (let i = 1; i < n; i++) d += `L${pt(...Lp[i])}`;
  if (cap) d += `A${cap} ${cap} 0 1 1 ${pt(...Rp[n - 1])}`; else d += `L${pt(...Rp[n - 1])}`;
  for (let i = n - 2; i >= 0; i--) d += `L${pt(...Rp[i])}`;
  return d + 'z';
}
const circ = (x, y, r) => `M${pt(x - r, y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** Hands and arm paths for a pose. side -1 is screen left. */
function arm(side, a, e, lens = [21, 19]) {
  const S = [side * 15, -93]; const a1 = a * R, a2 = (a + e) * R;
  const E = [S[0] - Math.sin(a1) * lens[0], S[1] + Math.cos(a1) * lens[0]];
  const H = [E[0] - Math.sin(a2) * lens[1], E[1] + Math.cos(a2) * lens[1]];
  return { S, E, H };
}

const OUTFITS = {
  audrey: { top: W, sleeve: 'short', bottom: BL, bib: SUN, shoe: BL, hat: OR, belt: true },
  olivia: { top: SUN, sleeve: 'short', dress: true, shoe: BL, collar: true },
  hugh: { top: OR, sleeve: 'long', bottom: BL, shoe: W, under: W },
  bella: { top: W, sleeve: 'long', coat: true, bottom: BL, shoe: OR },
  mia: { top: SUN, sleeve: 'long', coat: true, bottom: BL, shoe: BL, hood: true },
  luke: { top: OR, sleeve: 'long', bottom: BL, shoe: W, hood: true },
  tristan: { top: W, sleeve: 'short', bottom: BL, shoe: OR, cap: OR },
  mommy: { top: SUN, sleeve: 'long', bottom: BL, shoe: BL, under: W, tall: 1.1, cardigan: true },
  daddy: { top: OR, sleeve: 'long', bottom: BL, shoe: BL, under: W, tall: 1.1, vest: true },
};

function hairShapes(style, col, hat) {
  const back = [], front = [];
  const cap = `M-26 -118Q-29 -151 0 -151Q29 -151 26 -118Q23 -133 11 -137Q1 -128 -11 -136Q-21 -131 -26 -118z`;
  if (style === 'long') {
    back.push(`M-27 -112Q-33 -152 0 -153Q33 -152 27 -112L31 -76Q27 -66 20 -72L19 -104H-19L-20 -72Q-27 -66 -31 -76z`);
    front.push(cap);
  } else if (style === 'bun') { back.push(circ(0, -156, 10)); front.push(cap); }
  else if (style === 'ponytail') { back.push(`M16 -132Q42 -132 40 -100Q39 -78 30 -82Q33 -104 22 -118z`); front.push(cap); }
  else if (style === 'swept') front.push(`M-26 -118Q-30 -152 2 -152Q30 -151 26 -118Q24 -130 14 -134Q4 -146 -6 -132Q-18 -130 -26 -118z`);
  else front.push(cap);
  return { back, front, col };
}

/**
 * One person. o: { pose (name or table), state 'chalk'|'colour', blink, prop }.
 * Returns { fill, line, face, faceChalk, back } strings in local units, plus hands for props.
 */
export function person(id, pose = 'idle', o = {}) {
  const P = typeof pose === 'string' ? POSES[pose] || POSES.idle : pose; const c = CAST[id]; const out = OUTFITS[id] || OUTFITS.audrey;
  const sc = out.tall || 1;
  const fills = []; const lines = []; const back = [];
  const F = (d, col, o2 = {}) => fills.push(`<path d="${d}" fill="${o2.flat ? col : cel(col, o2.dark)}"${col === SK ? ' data-sk' : ''}/>`);
  const Lk = (d, o2 = {}) => lines.push(`<path d="${d}"${o2.fill ? ` fill="${CHALK}" fill-opacity=".0"` : ''}${o2.w ? ` stroke-width="${o2.w}"` : ''}${o2.op ? ` stroke-opacity="${o2.op}"` : ''}/>`);
  const both = (d, col, o2) => { F(d, col, o2); Lk(d, o2); };
  const hairCol = c.hair; const hs = hairShapes(c.style, hairCol, out.hat || out.cap);
  // back hair
  for (const d of hs.back) { back.push([d, hairCol]); }
  // legs
  const legCol = out.dress ? SK : out.bottom || BL; const hip = -54; const spread = P.spread ?? 2;
  const legs = [-1, 1].map((s) => limb([[s * 8, hip], [s * (10 + spread), -26], [s * (11 + spread), -7]], [8.6, 7.4, 6.6]));
  legs.forEach((d, i) => { const s = i ? 1 : -1; both(d, legCol); const shoe = `M${pt(s * (11 + spread) - 8.5, -9)}h17q3 0 3 4v6h${s > 0 ? -22 : -22}z`; const sx = s * (11 + spread); both(`M${pt(sx - 8, -9)}h16q4 0 4 5v4h-24v-4q0 -5 4 -5z`, out.shoe, { dark: 0.3 }); });
  // torso
  const torso = `M-16 -97Q-19 -76 -15 -52H15Q19 -76 16 -97Q0 -102 -16 -97z`;
  if (out.dress) { both(`M-16 -97Q-19 -76 -17 -64L-27 -38Q0 -30 27 -38L17 -64Q19 -76 16 -97Q0 -102 -16 -97z`, out.top); Lk(`M-17 -64Q0 -57 17 -64`, { op: 0.5, w: 1.8 }); }
  else {
    both(torso, out.under && !out.coat ? out.under : out.top);
    if (out.coat) { both(`M-16 -97Q-19 -76 -17 -46H17Q19 -76 16 -97Q0 -102 -16 -97z`, out.top); Lk(`M0 -100V-46`, { op: 0.55, w: 1.8 }); }
    if (out.bib) { both(`M-9 -83H9V-60H-9z`, out.bib); both(`M-11 -97L-8 -83M11 -97L8 -83`, out.bib, { flat: true }); Lk(`M-15 -58H15`, { op: 0.6 }); both(`M-15 -60H15V-52H-15z`, out.bib); }
    if (out.vest || out.cardigan) { both(`M-16 -97Q-19 -76 -15 -52H-5L-4 -98z`, out.top); both(`M16 -97Q19 -76 15 -52H5L4 -98z`, out.top); }
    if (out.under && !out.coat && !out.vest && !out.cardigan) { both(`M-15 -97H15L12 -76H-12z`, out.under); }
    if (out.hood) { both(`M-14 -99Q0 -90 14 -99Q8 -103 0 -103Q-8 -103 -14 -99z`, mix(out.top, '#06265E', 0.12)); }
    if (out.belt) { both(`M-14 -57H14V-52H-14z`, '#0A3C8C'); both(circ(11, -54, 4), '#FFC20E'); }
  }
  if (out.collar) { both(`M-9 -99L0 -90L9 -99Q0 -103 -9 -99z`, W); }
  // arms
  const AL = arm(-1, P.sl, P.el, [21 * sc, 19 * sc]), AR = arm(1, P.sr, P.er, [21 * sc, 19 * sc]);
  const sleeveLong = out.sleeve === 'long'; const sleeveCol = out.cardigan || out.vest || out.coat ? (out.under && out.vest ? out.under : out.top) : out.top;
  for (const [A, side] of [[AL, -1], [AR, 1]]) {
    const upper = limb([A.S, A.E, A.H], [6.4, 5.4, 4.6], 7.4);
    const arm1 = out.vest ? W : sleeveCol;
    fills.push(`<path d="${upper}" fill="${sleeveLong ? cel(arm1) : cel(SK)}"${sleeveLong ? '' : ' data-sk'}/>`);
    if (!sleeveLong) { const upperOnly = limb([A.S, [A.S[0] + (A.E[0] - A.S[0]) * 0.8, A.S[1] + (A.E[1] - A.S[1]) * 0.8]], [6.8, 6.4], 0); fills.push(`<path d="${upperOnly}" fill="${cel(out.top)}"/>`); }
    fills.push(`<circle cx="${f1(A.H[0])}" cy="${f1(A.H[1])}" r="7.4" fill="${cel(SK)}" data-sk/>`);
    Lk(upper);
  }
  // head
  const hy = -123 * (sc > 1 ? 1.02 : 1);
  const head = circ(0, hy, 24);
  F(circ(-24, hy + 2, 5.5), SK, { flat: true }); F(circ(24, hy + 2, 5.5), SK, { flat: true }); Lk(`M-24 ${hy - 3.5}a5.5 5.5 0 0 0 0 11`); Lk(`M24 ${hy - 3.5}a5.5 5.5 0 0 1 0 11`);
  F(head, SK); Lk(`M-23.5 ${hy + 5}A24 24 0 0 0 23.5 ${hy + 5}`);
  fills.push(`<path d="M-24 ${hy + 2}Q-18 ${hy + 24} 0 ${hy + 24}Q18 ${hy + 24} 24 ${hy + 2}Q22 ${hy + 8} 0 ${hy + 9}Q-22 ${hy + 8} -24 ${hy + 2}z" fill="${SK_D}" fill-opacity=".38" data-sk/>`);
  for (const d of hs.front) both(d, hairCol);
  if (out.hat) { both(`M-28 -138Q-28 -162 0 -163Q28 -162 28 -138z`, out.hat); both(`M-32 -138H32V-132H-32z`, out.hat, { dark: 0.3 }); Lk(`M0 -163V-139`, { op: 0.55, w: 1.8 }); fills.push(`<rect x="-3" y="-163" width="6" height="24" fill="${SUN}"/>`); }
  if (out.cap) { both(`M-27 -137Q-26 -158 0 -158Q26 -158 27 -137z`, out.cap); both(`M10 -139Q34 -141 38 -134Q26 -131 10 -133z`, out.cap, { dark: 0.3 }); }
  if (out.hood && out.top === SUN && false) {}
  // face
  const eyeY = hy + 2; const ink = [];
  let eyes; const look = P.eyes;
  const ex = P.head ? P.head * 0.12 : 0;
  if (look === 'happy') eyes = `<path d="M${pt(-13 + ex, eyeY)}q5 -7 10 0M${pt(3 + ex, eyeY)}q5 -7 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else if (o.blink) eyes = `<path d="M${pt(-13 + ex, eyeY + 1)}q5 3 10 0M${pt(3 + ex, eyeY + 1)}q5 3 10 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  else { const oy = look === 'up' ? -2.4 : 0; const ox = look === 'up' ? -1.5 : 0; eyes = `<ellipse cx="${f1(-8 + ex)}" cy="${f1(eyeY)}" rx="3.2" ry="4.2" fill="${INK}"/><ellipse cx="${f1(8 + ex)}" cy="${f1(eyeY)}" rx="3.2" ry="4.2" fill="${INK}"/><circle cx="${f1(-7 + ex + ox)}" cy="${f1(eyeY - 1.6 + oy)}" r="1.2" fill="#fff"/><circle cx="${f1(9 + ex + ox)}" cy="${f1(eyeY - 1.6 + oy)}" r="1.2" fill="#fff"/>`; }
  const my = hy + 13;
  const mouth = P.mouth === 'open' ? `<path d="M${pt(-7 + ex, my - 1)}q7 11 14 0z" fill="#B0361F" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` : `<path d="M${pt(-6 + ex, my)}q6 ${P.mouth === 'smile' ? 8 : 5} 12 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  const brows = look === 'up' ? `<path d="M${pt(-13, eyeY - 9)}q5 -3 9 0M${pt(4, eyeY - 10)}q5 -3 9 1" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".7"/>` : `<path d="M${pt(-13, eyeY - 8)}q5 -2.5 9 0M${pt(4, eyeY - 8)}q5 -2.5 9 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  const lids = `<ellipse class="lid" cx="${f1(-8 + ex)}" cy="${f1(eyeY)}" rx="5" ry="5.4" fill="${SK}"/><ellipse class="lid" cx="${f1(8 + ex)}" cy="${f1(eyeY)}" rx="5" ry="5.4" fill="${SK}"/>`;
  const blush = `<circle cx="-15" cy="${f1(hy + 10)}" r="4.6" fill="#FF9E80" opacity=".6"/><circle cx="15" cy="${f1(hy + 10)}" r="4.6" fill="#FF9E80" opacity=".6"/>`;
  const faceChalkEyes = look === 'happy' ? `<path d="M${pt(-13 + ex, eyeY)}q5 -7 10 0M${pt(3 + ex, eyeY)}q5 -7 10 0"/>` : `<circle cx="${f1(-8 + ex)}" cy="${f1(eyeY)}" r="3"/><circle cx="${f1(8 + ex)}" cy="${f1(eyeY)}" r="3"/>`;
  const faceChalk = `<g fill="none" stroke="${CHALK}" stroke-width="2.4" stroke-linecap="round">${faceChalkEyes}<path d="M${pt(-6 + ex, my)}q6 ${P.mouth === 'open' ? 9 : 5} 12 0"/></g>`;
  const tilt = P.head || 0;
  return { fill: fills.join(''), line: lines.join(''), back, face: `${brows}${eyes}${look === 'happy' ? '' : lids}${mouth}`, blush, faceChalk, hands: { l: AL.H, r: AR.H }, tilt, hy, sc, out };
}

/** Props that sit in the hands. Returns { fill, line } in local units. */
function propFor(id, pose, hands, t = 0) {
  const P = typeof pose === 'string' ? POSES[pose] || POSES.idle : pose;
  const HL = hands.l, HR = hands.r; let fill = '', line = '';
  const F = (d, col) => { fill += `<path d="${d}" fill="${cel(col)}"/>`; }; const Lk = (d, w) => { line += `<path d="${d}"${w ? ` stroke-width="${w}"` : ''}/>`; };
  if (id === 'olivia') { const [x, y] = HL; F(`M${pt(x - 9, y - 6)}q8 -14 20 -6q6 4 2 10q-10 6 -22 -4z`, '#4FC3E8'); F(`M${pt(x + 9, y - 14)}q8 -8 9 -2q-3 6 -9 2z`, '#4FC3E8'); Lk(`M${pt(x - 9, y - 6)}q8 -14 20 -6q6 4 2 10q-10 6 -22 -4z M${pt(x + 9, y - 14)}q8 -8 9 -2q-3 6 -9 2z`, 2); fill += `<circle cx="${f1(x + 14)}" cy="${f1(y - 14)}" r="1.6" fill="${INK}"/>`; fill += `<path d="M${pt(x + 18, y - 12)}l5 1.5l-5 1z" fill="${SUN}"/>`; }
  if (id === 'hugh') { const [x, y] = HR; const kx = x + 20 + t, ky = y - 70; F(`M${pt(kx, ky - 24)}L${pt(kx + 16, ky)}L${pt(kx, ky + 28)}L${pt(kx - 16, ky)}z`, OR); Lk(`M${pt(kx, ky - 24)}L${pt(kx + 16, ky)}L${pt(kx, ky + 28)}L${pt(kx - 16, ky)}zM${pt(kx, ky - 24)}V${pt(0, ky + 28).split(' ')[1]}M${pt(kx - 16, ky)}H${kx + 16}`, 2); Lk(`M${pt(x, y)}Q${pt(x + 8, y - 30)} ${pt(kx, ky + 28)}`, 1.8); Lk(`M${pt(kx, ky + 28)}l-7 12l7 -3l7 3z`, 1.8); }
  if (id === 'bella') { const x = (HL[0] + HR[0]) / 2, y = (HL[1] + HR[1]) / 2 - 6; F(`M${pt(x - 17, y + 6)}Q${pt(x - 17, y - 16)} ${pt(x, y - 16)}Q${pt(x + 17, y - 16)} ${pt(x + 17, y + 6)}z`, SUN); F(`M${pt(x - 17, y + 6)}Q${pt(x - 24, y - 2)} ${pt(x - 19, y - 8)}Q${pt(x - 18, y - 2)} ${pt(x - 10, y - 2)}z`, W); Lk(`M${pt(x - 17, y + 6)}Q${pt(x - 17, y - 16)} ${pt(x, y - 16)}Q${pt(x + 17, y - 16)} ${pt(x + 17, y + 6)}z`, 2); for (let i = 0; i < 7; i++) Lk(`M${pt(x - 10 + i * 4, y - 13 + Math.abs(i - 3) * 1.5)}l${i - 3}-6`, 1.6); fill += `<circle cx="${f1(x - 14)}" cy="${f1(y - 2)}" r="1.6" fill="${INK}"/>`; }
  if (id === 'luke') { const [x, y] = HL; F(circ(x + 2, y + 2, 11), W); Lk(circ(x + 2, y + 2, 11) + `M${pt(x - 9, y + 2)}q11 -8 22 0M${pt(x + 2, y - 9)}q-8 11 0 22`, 1.8); }
  if (id === 'tristan') { const l = HL, r = HR; const ty = Math.max(l[1], r[1]) + 14; F(`M${pt(l[0] - 6, ty)}L${pt(r[0] + 34, ty - 6)}L${pt(r[0] + 26, ty + 22)}L${pt(l[0] + 6, ty + 20)}z`, W); fill += `<path d="M${pt(l[0] - 6, ty)}L${pt(r[0] + 34, ty - 6)}l-4 6L${pt(l[0], ty + 6)}z" fill="${SUN}"/>`; Lk(`M${pt(l[0] - 6, ty)}L${pt(r[0] + 34, ty - 6)}L${pt(r[0] + 26, ty + 22)}L${pt(l[0] + 6, ty + 20)}zM${pt(l[0], ty)}L${pt(l[0] - 4, ty - 4)}M${pt(r[0] + 30, ty - 4)}L${pt(r[0] + 40, ty - 14)}`, 2); fill += `<circle cx="${f1(r[0] + 28)}" cy="${f1(ty + 28)}" r="9" fill="${cel(BL)}"/>`; Lk(circ(r[0] + 28, ty + 28, 9) , 2); }
  if (id === 'mommy') { const [x, y] = HR; F(`M${pt(x - 10, y - 4)}h20l-3 22h-14z`, OR); Lk(`M${pt(x - 10, y - 4)}h20l-3 22h-14zM${pt(x - 8, y - 4)}q8 -12 16 0`, 2); }
  if (id === 'daddy') { const [x, y] = HR; F(`M${pt(x - 7, y)}h14v18h-14z`, SUN); Lk(`M${pt(x - 7, y)}h14v18h-14zM${pt(x - 5, y)}q5 -9 10 0`, 2); fill += `<rect x="${f1(x - 5)}" y="${f1(y + 3)}" width="10" height="12" fill="#FFE88F"/>`; }
  if (id === 'audrey') { const [x, y] = HL; F(`M${pt(x - 10, y - 4)}h20v10h-20z`, W); Lk(`M${pt(x - 10, y - 4)}h20v10h-20zM${pt(x - 6, y - 4)}v10`, 2); }
  if (P.leaf) { const [x, y] = HL; F(`M${pt(x - 6, y - 4)}Q${pt(x - 44, y - 46)} ${pt(x + 16, y - 62)}Q${pt(x + 54, y - 40)} ${pt(x + 8, y - 8)}z`, LEAF); Lk(`M${pt(x - 6, y - 4)}Q${pt(x - 44, y - 46)} ${pt(x + 16, y - 62)}Q${pt(x + 54, y - 40)} ${pt(x + 8, y - 8)}zM${pt(x - 4, y - 6)}Q${pt(x + 10, y - 32)} ${pt(x + 22, y - 54)}`, 2); }
  return { fill, line };
}

/**
 * Draw a person. Returns { colour, chalk } where colour holds the fills (to bloom) and chalk the lines plus the face.
 * cx, gy: feet position in px; height in px (a child is 150 units tall in local space).
 */
export function personSvg(id, cx, gy, height, { pose = 'idle', blink = false, flip = false, t = 0 } = {}) {
  const p = person(id, pose, { blink }); const k = height / 150 / (p.sc > 1 ? p.sc * 0.93 : 1) * (p.sc > 1 ? 1 : 1);
  const kk = (height / 150) / 1; const sw = 2.8 / kk; const prop = propFor(id, pose, p.hands, t);
  const fx = flip ? -1 : 1;
  const wrap = (inner, extra = '') => `<g transform="translate(${f1(cx)} ${f1(gy)}) scale(${f1(kk * fx * 1000) / 1000} ${f1(kk * 1000) / 1000})${extra}">${inner}</g>`;
  const tilt = p.tilt ? `rotate(${p.tilt * 0.5} 0 ${f1(p.hy + 24)})` : '';
  const backFill = p.back.map(([d, col]) => `<path d="${d}" fill="${cel(col)}"/>`).join(''); const backLine = p.back.map(([d]) => `<path d="${d}"/>`).join('');
  const colour = wrap(`<g transform="translate(${f1(1.8 / kk)} ${f1(1.8 / kk)})">${backFill}${p.fill}${prop.fill}</g><g transform="translate(0 0)">${p.face}${p.blush}</g>`);
  const lines = wrap(`<g fill="none" stroke="${CHALK}" stroke-width="${f1(sw)}" stroke-linejoin="round" stroke-linecap="round">${backLine}${p.line}${prop.line}</g>`);
  const body = p.fill.replace(/<(path|circle)[^>]*data-sk[^>]*\/>/g, '');
  return { colour, lines, faceChalk: wrap(p.faceChalk), chalkFills: wrap(`<g fill="#0A3C8C" fill-opacity=".3">${p.back.map(([d]) => `<path d="${d}"/>`).join('')}${body.replace(/fill="[^"]+"/g, 'fill="#0A3C8C" fill-opacity=".5"')}</g><g fill="#EAF4FF" fill-opacity=".1">${p.back.map(([d]) => `<path d="${d}"/>`).join('')}${body.replace(/fill="[^"]+"/g, 'fill="#EAF4FF" fill-opacity=".1"')}</g>`), h: height };
}

/** A figure as finished markup. state 'chalk' = still waiting (a drawing), 'colour' = served. */
export function figure(id, cx, gy, height, { pose = 'idle', state = 'colour', cls = '', ...rest } = {}) {
  const s = personSvg(id, cx, gy, height, { pose, ...rest });
  const chalkOnly = state === 'chalk';
  return `<g class="fig ${cls}" data-fig="${id}">${chalkOnly ? s.chalkFills : s.colour}<g filter="url(#chalk-fine)">${s.lines}${chalkOnly ? s.faceChalk : ''}</g></g>`;
}
/** The same figure split into a colour layer and a line layer, for the bloom mask. */
export function figureLayers(id, cx, gy, height, o = {}) {
  const s = personSvg(id, cx, gy, height, o);
  return { colour: s.colour, chalkFills: s.chalkFills, chalkInv: `<g mask="url(#bmi)">${s.chalkFills}</g>`, lines: `<g filter="url(#chalk-fine)">${s.lines}</g>`, faceChalk: s.faceChalk };
}

// ---------------- Rivet ----------------
/** Rivet the yard dog, in local units: sitting height about 100. Never speaks. */
export function rivetParts(state = 'sit', { blink = false } = {}) {
  const fills = []; const lines = []; const ink = []; const Fl = (d, c, flat) => fills.push(`<path d="${d}" fill="${flat ? c : cel(c, 0.18)}"/>`); const Lk = (d, w) => lines.push(`<path d="${d}"${w ? ` stroke-width="${w}"` : ''}/>`);
  const droop = state === 'droop'; const glad = state === 'glad'; const think = state === 'think'; const point = state === 'point'; const sleep = state === 'sleep';
  if (sleep) {
    Fl(`M-40 -8Q-44 -40 -10 -44Q30 -48 42 -22Q46 -6 30 -3H-30Q-40 -3 -40 -8z`, W); Lk(`M-40 -8Q-44 -40 -10 -44Q30 -48 42 -22Q46 -6 30 -3H-30Q-40 -3 -40 -8z`);
    Fl(`M-38 -14Q-20 -30 -2 -20Q-14 -4 -34 -4z`, SUN); Lk(`M-38 -14Q-20 -30 -2 -20Q-14 -4 -34 -4z`);
    Fl(`M18 -22Q4 -52 30 -46Q40 -34 28 -20z`, SUN); Lk(`M18 -22Q4 -52 30 -46Q40 -34 28 -20z`);
    Fl(circ(-26, -26, 17), W); Lk(circ(-26, -26, 17));
    ink.push(`<path d="M-36 -26q5 4 10 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="-33" cy="-18" rx="4.5" ry="3.4" fill="${INK}"/>`);
    Fl(`M-40 -34Q-26 -46 -12 -38L-14 -34Q-28 -40 -38 -30z`, OR); Lk(`M-40 -34Q-26 -46 -12 -38L-14 -34Q-28 -40 -38 -30z`);
    return { fill: fills.join(''), line: lines.join(''), ink: ink.join(''), earL: '', earR: '', tail: '' };
  }
  const hy = droop ? -62 : -72;
  // tail (behind)
  const tail = `<g class="tail"><path d="M24 -14Q52 -20 50 -48Q48 -62 40 -60Q42 -40 22 -26z" fill="${cel(W, 0.18)}"/><path d="M50 -48Q48 -62 40 -60Q44 -52 46 -44z" fill="${SUN}"/></g>`; const tailL = `<path d="M24 -14Q52 -20 50 -48Q48 -62 40 -60Q42 -40 22 -26z"/>`;
  // body
  Fl(`M-30 -4Q-38 -30 -22 -52Q0 -66 22 -52Q38 -30 30 -4z`, W); Lk(`M-30 -4Q-38 -30 -22 -52Q0 -66 22 -52Q38 -30 30 -4z`);
  Fl(`M-14 -50Q-30 -44 -26 -24Q-14 -26 -6 -38z`, SUN, false); Lk(`M-14 -50Q-30 -44 -26 -24Q-14 -26 -6 -38z`, 2);
  // front paws
  const raise = glad ? -8 : 0; Fl(`M-16 -4Q-18 -28 -10 -30Q-4 -28 -4 -4z`, W); Lk(`M-16 -4Q-18 -28 -10 -30Q-4 -28 -4 -4z`, 2.2);
  if (point) { Fl(`M6 -34Q22 -46 34 -38Q36 -32 28 -30Q18 -32 8 -22z`, W); Lk(`M6 -34Q22 -46 34 -38Q36 -32 28 -30Q18 -32 8 -22z`, 2.2); } else { Fl(`M4 -4Q4 -28 10 -30Q18 -28 16 -4z`, W); Lk(`M4 -4Q4 -28 10 -30Q18 -28 16 -4z`, 2.2); }
  // head
  const hx = think ? 4 : 0; const rot = think ? 15 : point ? -8 : 0;
  const head = `<g transform="translate(${hx} 0) rotate(${rot} 0 ${hy + 18})">`;
  const earsLow = droop ? 14 : 0;
  const earL = `<g class="ear-l"><path d="M-18 ${hy - 10}Q-44 ${hy - 14 + earsLow} -42 ${hy + 24 + earsLow}Q-30 ${hy + 28 + earsLow} -22 ${hy + 6}z" fill="${cel(SUN, 0.2)}"/></g>`;
  const earR = `<g class="ear-r"><path d="M18 ${hy - 10}Q44 ${hy - 14 + earsLow} 42 ${hy + 24 + earsLow}Q30 ${hy + 28 + earsLow} 22 ${hy + 6}z" fill="${cel(SUN, 0.2)}"/></g>`;
  const earLl = `<path d="M-18 ${hy - 10}Q-44 ${hy - 14 + earsLow} -42 ${hy + 24 + earsLow}Q-30 ${hy + 28 + earsLow} -22 ${hy + 6}z"/>`, earRl = `<path d="M18 ${hy - 10}Q44 ${hy - 14 + earsLow} 42 ${hy + 24 + earsLow}Q30 ${hy + 28 + earsLow} 22 ${hy + 6}z"/>`;
  const faceF = `<path d="${circ(0, hy, 26)}" fill="${cel(W, 0.15)}"/><ellipse cx="0" cy="${hy + 10}" rx="14" ry="10" fill="#fff"/>`;
  const faceL = `<path d="${circ(0, hy, 26)}"/><path d="M-14 ${hy + 10}q0 -9 14 -9q14 0 14 9q0 10 -14 10q-14 0 -14 -10z" stroke-width="2"/>`;
  const hat = `<path d="M-24 ${hy - 14}Q-22 ${hy - 40} 0 ${hy - 41}Q22 ${hy - 40} 24 ${hy - 14}z" fill="${cel(OR, 0.2)}"/><path d="M-30 ${hy - 14}H30V${hy - 9}H-30z" fill="${cel(OR, 0.32)}"/>`;
  const hatL = `<path d="M-24 ${hy - 14}Q-22 ${hy - 40} 0 ${hy - 41}Q22 ${hy - 40} 24 ${hy - 14}zM-30 ${hy - 14}H30V${hy - 9}H-30zM0 ${hy - 41}V${hy - 15}" stroke-width="2.4"/>`;
  const ey = hy + 2; const eyes = glad ? `<path d="M-13 ${ey}q5 -7 10 0M3 ${ey}q5 -7 10 0" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>` : blink ? `<path d="M-13 ${ey + 1}q5 3 10 0M3 ${ey + 1}q5 3 10 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : `<circle cx="-8" cy="${ey + (think ? -2 : 0)}" r="3.6" fill="${INK}"/><circle cx="8" cy="${ey + (think ? -2 : 0)}" r="3.6" fill="${INK}"/><circle cx="-7" cy="${ey - 1.5}" r="1.2" fill="#fff"/><circle cx="9" cy="${ey - 1.5}" r="1.2" fill="#fff"/>`;
  const brows = droop ? `<path d="M-14 ${ey - 8}l9 3M14 ${ey - 8}l-9 3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>` : '';
  const nose = `<ellipse cx="0" cy="${hy + 6}" rx="5" ry="3.8" fill="${INK}"/><path d="M0 ${hy + 9}v4M0 ${hy + 13}q-5 4 -9 0M0 ${hy + 13}q5 4 9 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>${glad ? `<path d="M-4 ${hy + 14}q4 12 8 0z" fill="#FF6A8A"/>` : ''}`;
  return { fill: [tail, fills.join(''), head, earL, earR, faceF, hat, '</g>'].join(''), line: `${tailL}${lines.join('')}${head}${earLl}${earRl}${faceL}${hatL}</g>`, ink: `${head}${brows}${eyes}${nose}</g>`, earL: '', earR: '', tail: '' };
}

export function rivetSvg(cx, gy, height, { state = 'sit', cls = '', blink = false } = {}) {
  if (state === 'walk') return rivetWalk(cx, gy, height, cls);
  const r = rivetParts(state, { blink }); const k = height / 100; const sw = 2.6 / k; const tr = `translate(${f1(cx)} ${f1(gy)}) scale(${f1(k * 1000) / 1000})`;
  return `<g class="rivet ${cls}" data-state="${state}"><g transform="${tr}"><g transform="translate(${f1(2.5 / k)} ${f1(2.5 / k)})">${r.fill}</g></g><g filter="url(#chalk-fine)"><g transform="${tr}"><g fill="none" stroke="${CHALK}" stroke-width="${f1(sw)}" stroke-linejoin="round" stroke-linecap="round">${r.line}</g></g></g><g transform="${tr}">${r.ink}</g></g>`;
}

function rivetWalk(cx, gy, height, cls) {
  const k = height / 100; const tr = `translate(${f1(cx)} ${f1(gy)}) scale(${f1(k * 1000) / 1000})`; const sw = 2.6 / k;
  const frame = (a) => {
    const legs = a ? [[-30, 8], [-12, -6], [14, 8], [30, -6]] : [[-30, -6], [-12, 8], [14, -6], [30, 8]];
    const lg = legs.map(([x, dx]) => `M${x - 5} -26Q${x + dx * 0.4} -14 ${x + dx} -3H${x + dx + 10}Q${x + dx + 11} -9 ${x + 7} -26z`);
    const body = `M-44 -40Q-46 -62 -14 -64Q26 -66 44 -52Q52 -42 44 -32Q10 -24 -36 -26Q-44 -28 -44 -40z`;
    const head = `M30 -58Q34 -84 58 -80Q76 -76 76 -60Q74 -48 56 -50Q40 -48 30 -58z`;
    const hat = `M38 -78Q44 -96 62 -92Q72 -88 72 -76z`; const brim = `M34 -76H78V-72H34z`;
    const ear = `M44 -76Q30 -70 34 -48Q46 -46 52 -62z`; const tail = `M-44 -44Q-62 -52 -58 -72Q-50 -66 -42 -52z`;
    return { fill: `<path d="${tail}" fill="${SUN}"/>${lg.map((d) => `<path d="${d}" fill="${cel(W, 0.2)}"/>`).join('')}<path d="${body}" fill="${cel(W, 0.18)}"/><path d="M-40 -34Q-30 -62 -6 -62Q-8 -40 -30 -28z" fill="${SUN}"/><path d="${head}" fill="${cel(W, 0.15)}"/><path d="${ear}" fill="${SUN}"/><path d="${hat}" fill="${cel(OR, 0.2)}"/><path d="${brim}" fill="${cel(OR, 0.32)}"/>`, line: `${lg.map((d) => `<path d="${d}"/>`).join('')}<path d="${body}"/><path d="${head}"/><path d="${ear}"/><path d="${tail}"/><path d="${hat}"/><path d="${brim}"/>`, ink: `<circle cx="64" cy="-64" r="3.4" fill="${INK}"/><ellipse cx="76" cy="-62" rx="4.4" ry="3.6" fill="${INK}"/>` };
  };
  const a = frame(true), b = frame(false);
  const draw = (f, c) => `<g class="${c}"><g transform="${tr}"><g transform="translate(${f1(2.5 / k)} ${f1(2.5 / k)})">${f.fill}</g></g><g filter="url(#chalk-fine)"><g transform="${tr}"><g fill="none" stroke="${CHALK}" stroke-width="${f1(sw)}" stroke-linejoin="round">${f.line}</g></g></g><g transform="${tr}">${f.ink}</g></g>`;
  return `<g class="rivet walk ${cls}" data-state="walk">${draw(a, 'wk-a')}${draw(b, 'wk-b')}</g>`;
}
