// Controls: chamfered drafting cells, chalk pictograms, the note card, stamps (docs 6.7). Every control is a real <button>
// with a drawn background, positioned from layout rectangles.
import { CHALK, INK, esc, f1 } from './paper.js';

const I = (d, extra = '') => `<svg viewBox="0 0 64 64" class="ico" aria-hidden="true"><g fill="none" stroke="${CHALK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${d}</g>${extra}</svg>`;
export const ICONS = {
  home: I('<path d="M10 32L32 12L54 32M16 28V52H48V28M27 52V38H37V52"/>'),
  hint: I('<path d="M14 30Q12 16 26 16H38Q52 16 50 30L48 42Q44 52 32 52Q20 52 16 42z"/><path d="M12 22Q4 26 8 40Q14 38 16 30M52 22Q60 26 56 40Q50 38 48 30"/><circle cx="25" cy="32" r="2.4"/><circle cx="39" cy="32" r="2.4"/><path d="M28 40Q32 43 36 40M22 16Q32 6 42 16"/>'),
  plumb: I('<path d="M32 6V30"/><path d="M32 30L26 44H38z"/><path d="M32 44V58M18 58H46"/><circle cx="32" cy="8" r="3"/>'),
  undo: I('<path d="M22 20L12 30L22 40"/><path d="M14 30H38Q54 30 54 44Q54 52 44 52H30"/>'),
  rack: I('<path d="M10 24H54V50H10zM10 24L16 14H48L54 24"/><path d="M26 34H38"/>'),
  lever: I('<path d="M12 50H52M20 50V44H44V50"/><path d="M32 44V16"/><circle cx="32" cy="12" r="6"/>'),
  speaker: I('<path d="M10 24H20L32 14V50L20 40H10z"/><path d="M40 22Q48 32 40 42M46 16Q58 32 46 48"/>'),
  sound: I('<path d="M22 46V14L50 8V40"/><circle cx="16" cy="46" r="7"/><circle cx="44" cy="40" r="7"/><path d="M22 24L50 18"/>'),
  soundoff: I('<path d="M22 46V14L50 8V40"/><circle cx="16" cy="46" r="7"/><circle cx="44" cy="40" r="7"/><path d="M22 24L50 18"/><path d="M8 8L56 56" stroke-width="4.4"/>'),
  muted: I('<path d="M10 24H20L32 14V50L20 40H10z"/><path d="M42 24L58 40M58 24L42 40" stroke-opacity="0"/><path d="M8 8L56 56" stroke-width="4.4"/>'),
  voiceoff: I('<path d="M10 24H20L32 14V50L20 40H10z"/><path d="M40 22L56 42M56 22L40 42"/>'),
  grown: I('<circle cx="22" cy="14" r="6"/><path d="M12 54V30Q12 22 22 22Q32 22 32 30V54M40 30Q48 24 52 34V54H40"/><circle cx="46" cy="22" r="5"/>'),
  plans: I('<path d="M8 22H56V52H8zM8 22L14 12H50L56 22"/><path d="M20 38H44M32 30V46"/>'),
  free: I('<path d="M12 52L18 34L44 8L56 20L30 46z"/><path d="M12 52L18 46M38 14L50 26"/>'),
  elevBench: I('<path d="M4 54H60"/><path d="M14 54V32H24V54M40 54V32H50V54"/><path d="M8 32H56V22H8z"/><path d="M28 22V10H38V22"/><path d="M33 6V2" stroke-dasharray="2 3"/>'),
  cube: I('<path d="M32 8L54 20V44L32 56L10 44V20z"/><path d="M10 20L32 32L54 20M32 32V56"/>'),
  eraser: I('<path d="M10 40L30 14L52 30L36 52H20z"/><path d="M20 52H54M22 28L40 44"/>'),
  flip: I('<path d="M8 50H28L8 24z"/><path d="M56 50H36L56 24z"/><path d="M32 8V56" stroke-dasharray="4 5"/>'),
  left: I('<path d="M38 12L18 32L38 52"/><path d="M20 32H52"/>'),
  right: I('<path d="M26 12L46 32L26 52"/><path d="M44 32H12"/>'),
  mat: I('<path d="M10 26H44V50H10zM10 26L18 16H52L44 26M44 26L52 16V40L44 50"/><path d="M16 34L30 46M24 32L38 44" stroke-dasharray="1 5"/>'),
  snap: I('<path d="M8 44H56M8 36V52M24 40V48M40 40V48M56 36V52"/><path d="M16 20L48 20M16 14V26M48 14V26"/>'),
  wind: I('<path d="M8 22H36Q46 22 46 14Q46 8 40 8M8 34H46Q56 34 56 42Q56 50 48 50M8 46H28"/>'),
  save: I('<path d="M12 10H44L54 20V54H12z"/><path d="M22 10V26H42V10M22 54V38H44V54"/>'),
  stay: I('<circle cx="32" cy="32" r="12"/><path d="M6 32Q32 8 58 32Q32 56 6 32"/>'),
  street: I('<path d="M8 46L32 34L56 46L32 58z"/><path d="M16 38V24L26 20V34M38 34V18L48 24V40"/>'),
  next: I('<path d="M22 12L44 32L22 52"/><path d="M10 32H40"/>'),
  skip: I('<path d="M14 14L38 32L14 50zM46 14V50"/>'),
  keep: I('<path d="M12 14H40L52 26V54H12z"/><path d="M20 38L28 46L44 30"/>'),
  erase: I('<path d="M12 14H40L52 26V54H12z"/><path d="M22 28L42 48M42 28L22 48"/>'),
  close: I('<path d="M14 14L50 50M50 14L14 50"/>'),
  replay: I('<path d="M50 24Q42 10 28 12Q12 14 12 32Q12 50 30 52Q44 52 50 40"/><path d="M52 12V26H38"/>'),
  look: I('<circle cx="28" cy="28" r="14"/><path d="M38 38L54 54"/>'),
  trash: I('<path d="M14 18H50M24 18V10H40V18M18 18L20 54H44L46 18"/>'),
  cart: I('<path d="M8 20H18L24 42H48L54 24H20"/><circle cx="28" cy="52" r="4"/><circle cx="44" cy="52" r="4"/>'),
};

/** The one sound button of every working screen: speaker with waves, speaker with a cross (voice off), speaker struck out (all off). */
export const soundLook = (st) => (st.sound ? (st.voice ? { label: 'ALL ON', icon: 'speaker' } : { label: 'VOICE OFF', icon: 'voiceoff' }) : { label: 'ALL OFF', icon: 'muted' });

// bench toggles show what they change: the brick colour, the snap ruler, the windsock
const IF = (fills, d) => `<svg viewBox="0 0 64 64" class="ico" aria-hidden="true">${fills}<g fill="none" stroke="${CHALK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const brick = (c) => IF(`<path d="M10 28H44V52H10z" fill="${c}"/><path d="M10 28L20 16H54L44 28z" fill="${c}" fill-opacity=".7"/><path d="M44 28L54 16V40L44 52z" fill="${c}" fill-opacity=".45"/>`, '<path d="M10 28H44V52H10zM10 28L20 16H54L44 28M44 28L54 16V40L44 52"/>');
const ruler = (n) => { let t = ''; for (let i = 0; i <= n; i++) t += `M${8 + (48 / n) * i} ${i % 2 === 0 || n === 4 ? 30 : 36}V46`; return I(`<path d="M6 46H58"/><path d="${t}"/>`); };
Object.assign(ICONS, {
  matwhite: brick('#FFFFFF'), matgold: brick('#FFC20E'), matorange: brick('#FF6A13'),
  snapwhole: I('<path d="M6 46H58"/><path d="M8 28V46M32 28V46M56 28V46"/><path d="M8 20H32M8 15V25M32 15V25" stroke-opacity=".8"/>'), snaphalf: I('<path d="M6 46H58"/><path d="M8 28V46M20 36V46M32 28V46M44 36V46M56 28V46"/>'), snapquarter: ruler(8),
  windcalm: IF('<path d="M18 14H44L40 42H18z" fill="#FF6A13" fill-opacity=".85"/>', '<path d="M14 8V58M18 14H44L40 42H18"/><path d="M26 14L24 42M34 14L32 42"/>'),
  windbreeze: IF('<path d="M16 14L52 16L50 30L16 32z" fill="#FF6A13" fill-opacity=".85"/>', '<path d="M12 8V58M16 14L52 16L50 30L16 32"/><path d="M30 15L29 31M40 16L39 30M20 44H44M26 52H52" stroke-opacity=".8"/>'),
  windgale: IF('<path d="M16 12L58 12L58 26L16 26z" fill="#FF6A13" fill-opacity=".85"/>', '<path d="M12 6V58M16 12H58V26H16"/><path d="M30 12V26M44 12V26M8 40H46M14 48H58M8 56H40" stroke-opacity=".85"/>'),
});

const cham = (w, h, c = 14) => `M${c} 0H${w}V${h - c}L${w - c} ${h}H0V${c}z`;

/** Build one button. o: { name, label, icon, rect, primary, cls, aria, pressed, small, extra } */
export function button(o) {
  const { x, y, w, h } = o.rect; const c = Math.min(14, h / 4);
  const path = cham(w, h, c);
  const label = o.label ? `<span class="lab">${esc(o.label)}</span>` : '';
  const ico = o.icon && ICONS[o.icon] ? ICONS[o.icon] : '';
  const cls = ['cell', o.primary ? 'prim' : '', o.cls || '', o.icon ? 'has-ico' : '', o.label ? 'has-lab' : ''].filter(Boolean).join(' ');
  return `<button class="${cls}" type="button" data-pt="${esc(o.name)}" aria-label="${esc(o.aria || o.label || o.name)}"${o.pressed != null ? ` aria-pressed="${o.pressed}"` : ''} style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(h)}px">`
    + `<svg class="cb" viewBox="0 0 ${f1(w)} ${f1(h)}" width="${f1(w)}" height="${f1(h)}" aria-hidden="true"><path class="sh" d="${path}" transform="translate(4 5)"/><path class="bf" d="${path}"/><path class="bo" d="${path}" filter="url(#chalk-fine)"/></svg>`
    + `<span class="in">${ico}${label}${o.extra || ''}</span></button>`;
}

/** The note card: a paper card with a tape strip, the speaker mark and the line. Tap it to hear it again. */
export function noteCard(text, rect, { who = '' } = {}) {
  const { x, y, w, h } = rect;
  return `<button class="note" type="button" data-pt="note" aria-label="Hear it again: ${esc(text)}" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(h)}px"><i class="tape"></i><span class="spk">${ICONS.speaker.replace(CHALK, INK)}</span><span class="txt" aria-live="polite">${esc(text)}</span></button>`;
}

/** A stamp: an orange ring with a word, rotated. */
export const stamp = (text, cls = '') => `<div class="stamp ${cls}"><svg viewBox="0 0 220 96" aria-hidden="true"><rect x="5" y="5" width="210" height="86" rx="12" fill="none" stroke="#FF6A13" stroke-width="4"/><rect x="12" y="12" width="196" height="72" rx="8" fill="none" stroke="#FF6A13" stroke-width="1.6"/></svg><span>${esc(text)}</span></div>`;

/** Drafting-sheet frame: a double rule, crop marks and a ruler along the top edge. */
export function frameSvg(W, H, ins = {}) {
  const m = 10; const x0 = m + (ins.left || 0), y0 = m + (ins.top || 0), x1 = W - m - (ins.right || 0), y1 = H - m - (ins.bottom || 0);
  let ticks = ''; for (let x = x0 + 30; x < x1 - 20; x += 24) ticks += `M${f1(x)} ${y0 + 8}v${(Math.round((x - x0) / 24) % 5 === 0) ? 11 : 6}`;
  const crops = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].map(([x, y, a, b]) => `M${x - a * 6} ${y}h${a * 18}M${x} ${y - b * 6}v${b * 18}`).join('');
  return `<g fill="none" stroke="${CHALK}" stroke-linecap="round"><g filter="url(#chalk4)"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" stroke-width="3"/><rect x="${x0 + 8}" y="${y0 + 8}" width="${x1 - x0 - 16}" height="${y1 - y0 - 16}" stroke-width="1.4" stroke-opacity=".7"/><path d="${crops}" stroke-width="2" stroke-opacity=".7"/></g><path d="${ticks}" stroke-width="1.4" stroke-opacity=".35"/></g>`;
}

/** The title block: ruled rectangle at the bottom right of a sheet. */
export function titleBlock(rect, line1, line2, scale = '1:20') {
  const { x, y, w, h } = rect;
  return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#06265E" fill-opacity=".93"/><g filter="url(#chalk4)" fill="none" stroke="${CHALK}" stroke-width="2.4"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"/><path d="M${f1(x)} ${f1(y + h * 0.5)}H${f1(x + w)}M${f1(x + w * 0.68)} ${f1(y + h * 0.5)}V${f1(y + h)}"/></g><text class="tb1" x="${f1(x + 10)}" y="${f1(y + h * 0.43)}" fill="${CHALK}">${esc(line1)}</text><text class="tb2" x="${f1(x + 10)}" y="${f1(y + h * 0.86)}" fill="${CHALK}">${esc(line2)}</text><text class="tb2" x="${f1(x + w * 0.68 + 10)}" y="${f1(y + h * 0.88)}" fill="${CHALK}">${scale}</text>`;
}

/** A small face for a choice card: skin, the hair colour and style from the cast list, eyes and a smile. */
export function faceSvg(c) {
  const hair = c.hair; const long = c.style === 'long' || c.style === 'bun' && false;
  return `<svg class="face" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><g stroke="#06265E" stroke-width="2.4" stroke-linejoin="round">${long ? `<path d="M9 40Q6 8 32 8Q58 8 55 40L57 58H44L44 34H20L20 58H7z" fill="${hair}"/>` : ''}<circle cx="32" cy="36" r="19" fill="#F2D0B1"/><path d="M13 34Q12 9 32 9Q52 9 51 34Q44 22 32 22Q20 22 13 34z" fill="${hair}"/>${c.style === 'bun' ? `<circle cx="32" cy="7" r="6" fill="${hair}"/>` : ''}</g><circle cx="25" cy="38" r="2.4" fill="#06265E"/><circle cx="39" cy="38" r="2.4" fill="#06265E"/><path d="M26 46q6 5 12 0" fill="none" stroke="#06265E" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}
