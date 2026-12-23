// Shared drawing kit: the cyanotype paper, the chalk filters, the two-tone "cel" gradients and the plate builder
// (a drawing made twice: chalk lines on top, bloom colour underneath; docs 6.3 and 6.6).
export const CHALK = '#F4F9FF';
export const CHALK_DIM = '#B8D8F0';
export const INK = '#06265E';
export const NS = 'http://www.w3.org/2000/svg';

export const MAT = {
  white: { a: '#FFFFFF', b: '#E4DDC8', side: '#AEBBD3', top: '#FFFFFF', hatch: null },
  orange: { a: '#FF8A3D', b: '#FF6A13', side: '#C94A00', top: '#FFB27A', hatch: '#7A2A00' },
  gold: { a: '#FFD94D', b: '#FFC20E', side: '#C98F00', top: '#FFE88F', hatch: '#8A5E00' },
};

export const PALETTE = [
  null,
  { stops: ['#1B6FCB', '#1259B5', '#0B3F94'], glow: ['#FFB27A', 0.8, 0.62, 0.7, 0.55], name: 'dawn' },
  { stops: ['#0B3A86', '#0A2E6A', '#07225A'], glow: ['#9FD6FF', 0.3, 0.1, 0.7, 0.3], name: 'rain' },
  { stops: ['#2792E0', '#1E88D8', '#1566B8'], glow: ['#FFFFFF', 0.68, 0.14, 0.7, 0.5], name: 'noon' },
  { stops: ['#1D5BB8', '#15449A', '#0A2A6C'], glow: ['#FFB27A', 0.5, 0.92, 0.55, 0.42], name: 'dusk' },
  { stops: ['#04153C', '#082A66', '#06265E'], glow: ['#CDEBFF', 0.18, 0.14, 0.7, 0.25], name: 'night' },
];

let defsEl = null; const made = new Set();
const grain = () => {
  if (typeof document === 'undefined') return '';
  try {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); if (!g) return '';
    const d = g.createImageData(256, 256); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < d.data.length; i += 4) { const n = r(); d.data[i] = n > 0.5 ? 210 : 0; d.data[i + 1] = n > 0.5 ? 240 : 10; d.data[i + 2] = 255; d.data[i + 3] = Math.abs(n - 0.5) * 60; }
    g.putImageData(d, 0, 0); g.strokeStyle = 'rgba(200,235,255,.10)'; g.lineWidth = 1;
    for (let i = 0; i < 70; i++) { g.beginPath(); const x = r() * 256, y = r() * 256, a = r() * 6.28, l = 6 + r() * 18; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    return c.toDataURL();
  } catch { return ''; }
};

const chalkFilter = (id, seed, scale) => `<filter id="${id}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed + 5}" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.1 0 0 0 -0.78" result="c"/><feComposite in="d" in2="c" operator="in"/></filter>`;

export function ensureDefs(doc = globalThis.document) {
  if (defsEl || !doc) return;
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  const url = grain();
  let h = `<defs>${[4, 5, 6, 7, 8].map((s, i) => chalkFilter(`chalk${i + 1}`, s, 2.4)).join('')}${chalkFilter('chalk', 4, 2.4)}${chalkFilter('chalk-fine', 9, 1.4)}
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="soft8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#021A52" stop-opacity="0"/><stop offset="1" stop-color="#021A52" stop-opacity=".55"/></radialGradient>
<pattern id="hatch-gold" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V13" stroke="#8A5E00" stroke-opacity=".38" stroke-width="2.6"/></pattern>
<pattern id="dots-orange" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.7" fill="#7A2A00" fill-opacity=".34"/></pattern>
<linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FD3F2" stop-opacity=".5"/><stop offset="1" stop-color="#1E88D8" stop-opacity=".16"/></linearGradient><linearGradient id="waterOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FEAFF" stop-opacity=".85"/><stop offset="1" stop-color="#2AA8E8" stop-opacity=".5"/></linearGradient>
<radialGradient id="softblack"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="softwhite"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
${url ? `<pattern id="grain" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${url}" width="256" height="256"/></pattern>` : ''}
${Object.entries(MAT).map(([k, m]) => `<linearGradient id="m-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.a}"/><stop offset="1" stop-color="${m.b}"/></linearGradient>`).join('')}
${PALETTE.slice(1).map((p, i) => `<linearGradient id="paper${i + 1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.stops[0]}"/><stop offset=".55" stop-color="${p.stops[1]}"/><stop offset="1" stop-color="${p.stops[2]}"/></linearGradient><radialGradient id="glow${i + 1}" cx="${p.glow[1]}" cy="${p.glow[2]}" r="${p.glow[3]}"><stop offset="0" stop-color="${p.glow[0]}" stop-opacity="${p.glow[4]}"/><stop offset=".35" stop-color="${p.glow[0]}" stop-opacity="${p.glow[4] * 0.33}"/><stop offset="1" stop-color="${p.glow[0]}" stop-opacity="0"/></radialGradient>`).join('')}
</defs>`;
  svg.innerHTML = h; doc.body.prepend(svg); defsEl = svg;
}

/** A two-tone (cel) gradient for a colour: base on the left, a darker tone on the lower right. Returns url(#id). */
export function cel(hex, dark = 0.22) {
  const id = `cel-${hex.slice(1)}-${Math.round(dark * 100)}`;
  if (!made.has(id) && defsEl) {
    made.add(id); const sh = mix(hex, '#06265E', dark);
    defsEl.querySelector('defs').insertAdjacentHTML('beforeend', `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0.55"><stop offset="0" stop-color="${hex}"/><stop offset=".62" stop-color="${hex}"/><stop offset=".63" stop-color="${sh}"/><stop offset="1" stop-color="${sh}"/></linearGradient>`);
  }
  return `url(#${id})`;
}
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

export function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
export const f1 = (n) => Math.round(n * 10) / 10;
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * A plate is a drawing made once and shown twice: `chalk` (white line, faint white fill) and `colour` (the same shapes in
 * colour, shifted 2.5 px like a misprinted colour plate). `add(d, colour)` takes a path, `ellipse`, `circle` and `rect` helpers.
 */
export class Plate {
  constructor() { this.fills = []; this.lines = []; this.shades = []; }
  /** a soft ink shadow shape: gives the drawing form in both the chalk and the colour state */
  shade(d, a = 0.22) { this.shades.push(`<path d="${d}" fill="#021A52" fill-opacity="${a}"/>`); return this; }
  add(d, colour, o = {}) {
    const fill = colour || 'none';
    if (colour) this.fills.push(`<path d="${d}" fill="${o.cel ? cel(colour, o.cel) : colour}"${o.op != null ? ` opacity="${o.op}"` : ''}/>`);
    if (o.line !== false) this.lines.push(`<path d="${d}"${o.w ? ` stroke-width="${o.w}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.lop ? ` stroke-opacity="${o.lop}"` : ''}${fill === 'none' ? ' fill="none"' : ''}/>`);
    return this;
  }
  circle(cx, cy, r, colour, o = {}) { return this.add(`M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0z`, colour, o); }
  rect(x, y, w, h, colour, o = {}) { return this.add(`M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`, colour, o); }
  /** colour-only spot (no line), e.g. an apple */
  spot(cx, cy, r, colour) { this.fills.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${colour}"/>`); this.lines.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${CHALK}" fill-opacity=".25" stroke-width="1.6"/>`); return this; }
  raw(colourSvg, lineSvg) { if (colourSvg) this.fills.push(colourSvg); if (lineSvg) this.lines.push(lineSvg); return this; }
  chalk({ filter = 'chalk', w = 2.4, op = 0.9, inv = true } = {}) {
    const fl = this.fills.join('').replace(/fill="(#[0-9A-Fa-f]{6}|url\([^)]+\))"/g, 'fill="#EAF4FF" fill-opacity=".13"');
    return `<g fill="none" stroke="none"${inv ? ' mask="url(#bmi)"' : ''}>${fl}</g><g>${this.shades.join('')}</g><g filter="url(#${filter})" fill="none" stroke="${CHALK}" stroke-opacity="${op}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${this.lines.join('')}</g>`;
  }
  colour() { return `<g transform="translate(2.5 2.5)">${this.fills.join('')}</g>`; }
}

/** The two bloom masks: `bm` shows colour where the bloom has reached, `bmi` shows the chalk fill where it has not. */
export function bloomMasks(W, H, cx, cy, r) {
  return `<mask id="bm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><circle id="bmc" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#softwhite)"/></mask><mask id="bmi" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><circle id="bmic" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#softblack)"/></mask>`;
}
export function setBloom(root, r, cx, cy) {
  for (const id of ['bmc', 'bmic']) { const c = root.querySelector(`#${id}`); if (!c) continue; if (cx != null) { c.setAttribute('cx', f1(cx)); c.setAttribute('cy', f1(cy)); } c.setAttribute('r', f1(r)); }
}
