// What the neighbour does with the finished build (docs 6.9): the bird hops up, the cart rolls across, the chair rolls up.
// Each actor is a tiny drawing moved by a progress t in 0..1 along a path.
import { CHALK, INK, cel, f1 } from './paper.js';
import { KINDS, body } from '../engine/statics.js';
import { gx, gy } from './bricks.js';
import { figureLayers } from './figures.js';

/** Height of the walkable surface at x (cells): flat tops and wedge slopes, or null. */
export function surfaceY(p, bodies, x) {
  let best = null; const E = 1e-9;
  const take = (y) => { if (best == null || y > best) best = y; };
  for (const s of p.solids) if (s.w > 0 && x >= s.x - E && x <= s.x + s.w + E) take(s.y + s.h);
  for (const b of bodies) {
    if (b.noTop || x < b.x - E || x > b.x + b.w + E) continue;
    if (!b.tri) take(b.y + b.h); else take(b.tri === 'R' ? b.y + (b.h * (x - b.x)) / b.w : b.y + (b.h * (b.x + b.w - x)) / b.w);
  }
  return best;
}
const wheel = (cx, cy, r) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${cel('#0A3C8C')}" stroke="${CHALK}" stroke-width="2"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.3)}" fill="${CHALK}"/>`;

function pathPoints(p, bodies, from, to, step = 0.1) { const pts = []; let last = 0; for (let x = from; x <= to + 1e-6; x += step) { const y = surfaceY(p, bodies, x); pts.push([x, y ?? last]); last = y ?? last; } return pts; }
const at = (pts, t) => { const f = Math.min(pts.length - 1, Math.max(0, t * (pts.length - 1))); const i = Math.floor(f), j = Math.min(pts.length - 1, i + 1), u = f - i; return [pts[i][0] + (pts[j][0] - pts[i][0]) * u, pts[i][1] + (pts[j][1] - pts[i][1]) * u]; };

/** Returns { svg, ms, set(t, g) } for the neighbour's use of the build. */
export function actorFor(p, pieces, G, env = {}) {
  const c = G.cell; const bodies = [...(p.given || []).map((g, i) => body(g, i)), ...pieces.map((q, i) => body(q, i))];
  const use = p.use; const goal = p.goals[0];
  const mk = (inner, ms, fn) => ({ svg: `<g class="actor">${inner}</g>`, ms, set: (t, g) => fn(t, g) });
  const place = (g, x, y, rot = 0, sx = 1) => g.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${sx} 1)`);
  if (use === 'bird') {
    const gx0 = gx(G, p.at.x), gy0 = gy(G, 0); const tx = gx(G, (goal.x[0] + goal.x[1]) / 2), ty = gy(G, goal.y) - 2;
    const bird = `<g transform="scale(${c / 90})"><ellipse cx="0" cy="-12" rx="14" ry="10" fill="${cel('#4FC3E8')}" stroke="${CHALK}" stroke-width="2"/><circle cx="12" cy="-20" r="7" fill="${cel('#4FC3E8')}" stroke="${CHALK}" stroke-width="2"/><path d="M18 -20l8 2l-8 3z" fill="#FFC20E"/><path d="M-8 -14q-14 -10 -20 2q10 4 18 6z" fill="${cel('#4FC3E8')}" stroke="${CHALK}" stroke-width="2"/><circle cx="14" cy="-22" r="1.8" fill="${INK}"/></g>`;
    return mk(bird, 1100, (t, g) => { const x = gx0 + (tx - gx0) * t, arc = Math.sin(t * Math.PI) * c * 1.2, y = gy0 + (ty - gy0) * t - arc + Math.sin(t * 24) * 3 * (1 - t); place(g, x, y, (1 - t) * -8, t < 0.5 ? -1 : -1); });
  }
  if (use === 'view') { const x0 = gx(G, p.at.x), y0 = gy(G, 0); const tx = gx(G, (goal.x[0] + goal.x[1]) / 2), ty = gy(G, goal.y);
    const L = figureLayers(p.at.who, 0, 0, 70, { pose: 'glad' }); return mk(`<g mask="url(#bm)">${L.colour}</g>${L.chalkFills}${L.lines}`, 1400, (t, g) => { const e = t < 0.7 ? t / 0.7 : 1; place(g, x0 + (tx - x0) * e, y0 + (ty - y0) * e - Math.sin(e * Math.PI) * c * 0.8, 0); }); }
  if (use === 'hedgehog') { const room = goal; const x0 = gx(G, p.at.x), tx = gx(G, (room.x[0] + room.x[1]) / 2), y0 = gy(G, 0);
    const hh = `<g transform="scale(${c / 90})"><ellipse cx="0" cy="-14" rx="22" ry="14" fill="${cel('#FFC20E')}" stroke="${CHALK}" stroke-width="2"/><path d="M-22 -14q-6 -16 6 -22M-12 -26q-2 -14 10 -16M2 -28q4 -12 14 -10M14 -24q10 -6 14 2" stroke="${CHALK}" stroke-width="2.2" fill="none"/><circle cx="-14" cy="-10" r="2" fill="${INK}"/><ellipse cx="-24" cy="-8" rx="3" ry="2.4" fill="${INK}"/></g>`;
    return mk(hh, 1500, (t, g) => place(g, x0 + (tx - x0) * t, y0 + Math.abs(Math.sin(t * 14)) * -3, 0)); }
  if (use === 'people') { return mk('', 800, (t) => { env.moveFigs?.(t); }); }
  if (use === 'bus') { const y0 = gy(G, 0) - c * 0.36; const bw = c * 2.3; const x0 = env.right + 20, x1 = gx(G, 1.2);
    const bus = `<g transform="scale(${c / 90})"><rect x="0" y="-70" width="206" height="62" rx="12" fill="${cel('#FF6A13')}" stroke="${CHALK}" stroke-width="2.4"/>${[0, 1, 2, 3].map((i) => `<rect x="${14 + i * 46}" y="-60" width="34" height="24" fill="#4FC3E8" stroke="${CHALK}" stroke-width="1.8"/>`).join('')}${wheel(40, -6, 13)}${wheel(166, -6, 13)}</g>`;
    return mk(bus, 1700, (t, g) => place(g, x0 + (x1 - x0) * t - bw * 0, y0)); }
  if (use === 'rock') { return mk('', 1300, (t) => env.rock?.(Math.sin(t * Math.PI * 2) * (1 - t) * 2.4)); }
  if (use === 'cart' || use === 'wheelbarrow' || use === 'chair' || use === 'street') {
    const car = p.carry || { from: 0.5, to: 7.5 }; const to = use === 'chair' ? goal.to[0] : use === 'street' ? goal.to[0] : car.to; const from = use === 'chair' ? goal.from[0] : car.from;
    const pts = pathPoints(p, bodies, from, to); const speed = use === 'chair' ? 1 : 1.6; const ms = Math.max(1500, ((to - from) / speed) * 1000);
    const s = c / 90;
    const art = use === 'chair' ? `<g transform="scale(${s})"><path d="M-14 -50V-20H18L30 -2" stroke="${CHALK}" stroke-width="3" fill="none" stroke-linecap="round"/>${wheel(2, -16, 17)}${wheel(-20, -6, 6)}<rect x="-16" y="-52" width="6" height="34" fill="${cel('#FFC20E')}" stroke="${CHALK}" stroke-width="2"/><rect x="-14" y="-32" width="32" height="8" fill="${cel('#FFC20E')}" stroke="${CHALK}" stroke-width="2"/></g>`
      : use === 'wheelbarrow' ? `<g transform="scale(${s})"><path d="M-30 -34L-6 -20H30L40 -44H-18z" fill="${cel('#FFFFFF')}" stroke="${CHALK}" stroke-width="2.4"/><path d="M-30 -34L-52 -50" stroke="${CHALK}" stroke-width="3"/>${wheel(30, -12, 12)}<circle cx="10" cy="-50" r="9" fill="${cel('#FF6A13')}"/></g>`
      : use === 'street' ? `<g transform="scale(${s})">${[-50, 0, 50].map((x, i) => `<g transform="translate(${x} 0)"><circle cx="0" cy="-60" r="9" fill="${cel('#FFE88F')}" stroke="${CHALK}" stroke-width="2"/><rect x="-10" y="-46" width="20" height="38" rx="6" fill="${cel(i === 1 ? '#FF6A13' : '#FFC20E')}" stroke="${CHALK}" stroke-width="2"/></g>`).join('')}<circle cx="0" cy="-60" r="26" fill="#FFE88F" opacity=".25"/></g>`
      : `<g transform="scale(${s})"><rect x="-26" y="-48" width="52" height="30" rx="4" fill="${cel('#FFC20E')}" stroke="${CHALK}" stroke-width="2.4"/>${wheel(-14, -12, 11)}${wheel(14, -12, 11)}<path d="M-26 -40L-44 -52" stroke="${CHALK}" stroke-width="3"/></g>`;
    return mk(art, ms, (t, g) => { const [x, y] = at(pts, t); const [x2, y2] = at(pts, Math.min(1, t + 0.02)); const ang = Math.atan2(-(y2 - y) * c, (x2 - x) * c) * -57.3; place(g, gx(G, x), gy(G, y), x2 > x ? -ang * -1 : 0); }); }
  if (use === 'bucket') { const b = pieces.find((q) => q.kind === 'bucket'); const bx = gx(G, (b?.x ?? 6) + 0.5), by = gy(G, (b?.y ?? 3)); const py = gy(G, -1.2);
    return mk(`<g transform="scale(${c / 90})"><path d="M0 -14q8 12 0 20q-8 -8 0 -20z" fill="#4FC3E8" stroke="${CHALK}" stroke-width="2"/></g>`, 1400, (t, g) => { const k = (t * 3) % 1; place(g, bx, by + (py - by) * k * k, 0); g.setAttribute('opacity', t < 0.95 ? '1' : '0'); }); }
  if (use === 'lamp') { const tipX = gx(G, Math.max(...pieces.map((q) => q.x + KINDS[q.kind].w))), tipY = gy(G, 5);
    return mk(`<circle r="${f1(c * 0.9)}" fill="#FFE88F" opacity=".0"/><circle r="${f1(c * 0.2)}" fill="#FFC20E" stroke="${CHALK}" stroke-width="2"/>`, 1200, (t, g) => { place(g, tipX, gy(G, 0) - c * 0.2 - (1 - Math.abs(Math.sin(t * Math.PI))) * 0); g.firstChild.setAttribute('opacity', String(0.35 * Math.sin(t * Math.PI))); }); }
  return mk('', 400, () => {});
}
