// Isometric drawing (docs 3.10 and 5.2): axes at 30 degrees, painter's order by x - z, near cubes cover far ones.
import { CHALK, MAT, f1 } from './paper.js';
export const C = Math.cos(Math.PI / 6), S = 0.5;
export const proj = (o, u, x, z, y) => ({ x: o.x + (x + z) * C * u, y: o.y + (x - z) * S * u - y * u });
const pt = (p) => `${f1(p.x)} ${f1(p.y)}`;

/** An iso box at cell (x, z), height y, size dx, dz, dy. Returns { fill, line } with three shaded faces. */
export function isoBox(o, u, x, z, y, dx, dz, dy, mat = 'white', { top, left, right } = {}) {
  const m = MAT[mat] || MAT.white; const P = (a, b, c) => proj(o, u, a, b, c);
  const T = [P(x, z, y + dy), P(x + dx, z, y + dy), P(x + dx, z + dz, y + dy), P(x, z + dz, y + dy)];
  const Rr = [P(x + dx, z, y), P(x + dx, z + dz, y), P(x + dx, z + dz, y + dy), P(x + dx, z, y + dy)];
  const Lf = [P(x, z, y), P(x + dx, z, y), P(x + dx, z, y + dy), P(x, z, y + dy)];
  const d = (a) => `M${a.map(pt).join('L')}z`;
  const fill = `<path d="${d(Lf)}" fill="${left || m.b}"/><path d="${d(Rr)}" fill="${right || m.side}"/><path d="${d(T)}" fill="${top || m.top}"/>`;
  const line = `<path d="${d(Lf)}"/><path d="${d(Rr)}"/><path d="${d(T)}"/>`;
  return { fill, line, depth: x - z };
}
export function diamond(o, u, x, z, w, d, y = 0) {
  const P = (a, b) => proj(o, u, a, b, y); return `M${[P(x, z), P(x + w, z), P(x + w, z + d), P(x, z + d)].map(pt).join('L')}z`;
}
/** A slab: the platform a block stands on, 12 px thick, chalk grid on top. */
export function slab(o, u, w, d, { thick = 14, grid = true } = {}) {
  const P = (a, b, y = 0) => proj(o, u, a, b, y);
  const top = [P(0, 0), P(w, 0), P(w, d), P(0, d)]; const dn = (y) => [P(0, 0, y), P(w, 0, y), P(w, d, y), P(0, d, y)];
  const t = thick / u;
  const left = `M${pt(P(0, 0))}L${pt(P(w, 0))}L${pt(P(w, 0, -t))}L${pt(P(0, 0, -t))}z`; const right = `M${pt(P(w, 0))}L${pt(P(w, d))}L${pt(P(w, d, -t))}L${pt(P(w, 0, -t))}z`;
  let g = ''; if (grid) { for (let i = 1; i < w; i++) g += `M${pt(P(i, 0))}L${pt(P(i, d))}`; for (let j = 1; j < d; j++) g += `M${pt(P(0, j))}L${pt(P(w, j))}`; }
  return { fill: `<path d="${left}" fill="#072B6E"/><path d="${right}" fill="#0A3C8C"/><path d="M${top.map(pt).join('L')}z" fill="#1259B5" fill-opacity=".55"/>`, line: `<path d="${left}"/><path d="${right}"/><path d="M${top.map(pt).join('L')}z"/>`, grid: g, top };
}
/** The scale model of a solved layout: every brick extruded `depth` cells in z, placed with its lower left corner at tile (tx, tz). */
export function modelSvg(o, u, layout, { tx, tz, s = 0.4, depth = 1.6, tags = false, colour = false }) {
  const items = layout.map((q) => ({ ...q })); const parts = [];
  for (const q of items.sort((a, b) => a.x - b.x || a.y - b.y)) {
    const k = KIND_SIZE[q.kind]; if (!k) continue;
    parts.push(isoBox(o, u, tx + q.x * s, tz, Math.max(0, q.y) * s, k.w * s, depth * s, k.h * s, q.mat || 'white', colour ? bloomTone(q) : {}));
  }
  return parts;
}
export const TONES = {
  orange: { top: '#FFB27A', left: '#FF6A13', right: '#C94A00' },
  sun: { top: '#FFE88F', left: '#FFC20E', right: '#C98F00' },
  white: { top: '#FFFFFF', left: '#E4DDC8', right: '#AEBBD3' },
};
/** What a finished brick blooms into: roofs and boards safety orange, posts and beams sunflower, blocks orange and sunflower in turn. */
export function bloomTone(q) {
  const m = q.mat || 'white'; if (m === 'gold') return TONES.sun; if (m === 'orange') return TONES.orange;
  if (['plank', 'board', 'wedge', 'wedgeL', 'bucket', 'sign'].includes(q.kind)) return TONES.orange;
  if (['post', 'beam', 'long', 'lamp'].includes(q.kind)) return TONES.sun;
  return (Math.round(q.x) + Math.round(q.y)) % 2 ? TONES.sun : TONES.orange;
}
const KIND_SIZE = { block: { w: 1, h: 1 }, beam: { w: 2, h: 1 }, long: { w: 3, h: 1 }, plank: { w: 4, h: 1 }, board: { w: 6, h: 1 }, post: { w: 1, h: 2 }, wedge: { w: 2, h: 1 }, wedgeL: { w: 2, h: 1 }, sign: { w: 1, h: 1 }, bucket: { w: 1, h: 1 }, lamp: { w: 1, h: 1 } };
export const outline = (parts) => `<g filter="url(#chalk3)" fill="none" stroke="${CHALK}" stroke-width="1.8" stroke-linejoin="round" stroke-opacity=".9">${parts.map((p) => p.line).join('')}</g>`;
