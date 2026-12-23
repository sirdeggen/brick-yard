// The chalk drawing of the place behind each sheet, drawn once as a plate: white line now, colour when it blooms
// (docs 6.8). S = the sheet rectangle, G = { cell, groundY, x0 }. All drawings stand on the ground line.
import { Plate, CHALK, rng, f1 } from './paper.js';

const LEAF = '#2FB36E', LEAF_D = '#1E8A52', SUN = '#FFC20E', OR = '#FF6A13', W = '#FBF8EE', SKY = '#4FC3E8', DEEP = '#0A3C8C', VIO = '#8E5BD0';

const circle = (cx, cy, r) => `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0z`;
/** A scalloped leaf cloud: one outline for the whole canopy. */
function canopy(P, cx, cy, r, rnd, colour, n = 11) {
  const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd() * 0.2; const rr = r * (0.92 + rnd() * 0.22); pts.push([cx + Math.cos(a) * rr * 1.12, cy + Math.sin(a) * rr * 0.9]); }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 1; i <= n; i++) { const p = pts[i % n], q = pts[i - 1]; const dist = Math.hypot(p[0] - q[0], p[1] - q[1]); d += `A${f1(dist * 0.62)} ${f1(dist * 0.62)} 0 0 1 ${f1(p[0])} ${f1(p[1])}`; }
  P.add(d + 'z', colour, { cel: 0.22 });
  for (let i = 0; i < 5; i++) { const a = rnd() * 6.283, dd = r * (0.25 + rnd() * 0.45); const lx = cx + Math.cos(a) * dd, ly = cy + Math.sin(a) * dd * 0.8; P.add(`M${f1(lx - r * 0.1)} ${f1(ly)}q${f1(r * 0.1)} ${f1(-r * 0.14)} ${f1(r * 0.2)} 0`, null, { w: 1.6, lop: 0.55 }); }
}
/** A round apple tree: trunk and a cluster canopy with fruit. */
function tree(P, x, gy, r, rnd, { fruit = true, lean = 0, canopy = LEAF, apple = SUN } = {}) {
  const th = r * 1.1, tw = r * 0.13;
  P.add(`M${f1(x - tw)} ${f1(gy)}Q${f1(x - tw * 0.6 + lean * 0.3)} ${f1(gy - th * 0.6)} ${f1(x - tw * 0.5 + lean)} ${f1(gy - th)}h${f1(tw)}Q${f1(x + tw * 0.6 + lean * 0.3)} ${f1(gy - th * 0.6)} ${f1(x + tw)} ${f1(gy)}z`, '#C94A00', { cel: 0.1 });
  const cx = x + lean * 1.2, cy = gy - th - r * 0.55;
  // one scalloped cloud for the whole canopy, with a few leaf strokes inside
  const n = 11; const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd() * 0.2; const rr = r * (0.92 + rnd() * 0.22); pts.push([cx + Math.cos(a) * rr * 1.12, cy + Math.sin(a) * rr * 0.9]); }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 1; i <= n; i++) { const p = pts[i % n], q = pts[i - 1]; const dist = Math.hypot(p[0] - q[0], p[1] - q[1]); d += `A${f1(dist * 0.62)} ${f1(dist * 0.62)} 0 0 1 ${f1(p[0])} ${f1(p[1])}`; }
  P.add(d + 'z', canopy, { cel: 0.22 });
  for (let i = 0; i < 4; i++) { const a = rnd() * 6.283, dd = r * (0.25 + rnd() * 0.4); const lx = cx + Math.cos(a) * dd, ly = cy + Math.sin(a) * dd * 0.8; P.add(`M${f1(lx - r * 0.12)} ${f1(ly)}q${f1(r * 0.12)} ${f1(-r * 0.16)} ${f1(r * 0.24)} 0`, null, { w: 1.6, lop: 0.55 }); }
  if (fruit) for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, dd = rnd() * r * 0.78; P.spot(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd * 0.8, Math.max(3.2, r * 0.07), apple); }
}
function house(P, x, gy, w, h, roof = OR, { door = true, win = 2, lop } = {}) {
  P.rect(x, gy - h, w, h, W, lop ? { lop } : {});
  P.add(`M${f1(x - w * 0.08)} ${f1(gy - h)}L${f1(x + w / 2)} ${f1(gy - h - w * 0.4)}L${f1(x + w * 1.08)} ${f1(gy - h)}z`, roof, { cel: 0.2, ...(lop ? { lop } : {}) });
  P.shade(`M${f1(x + w)} ${f1(gy - h)}V${f1(gy)}h${f1(-w * 0.22)}V${f1(gy - h)}z`, 0.14);
  if (door) P.rect(x + w * 0.42, gy - h * 0.5, w * 0.16, h * 0.5, SUN);
  for (let i = 0; i < win; i++) P.rect(x + w * (win === 1 ? 0.4 : 0.12 + i * 0.58), gy - h * 0.82, w * 0.2, h * 0.24, SKY, { w: 1.8 });
}
const hillPath = (S, gy, pts) => { let d = `M${f1(S.x)} ${f1(gy)}`; pts.forEach(([fx, fy], i) => { d += `${i ? 'T' : 'L'}${f1(S.x + fx * S.w)} ${f1(gy - fy)}`; }); return d + `L${f1(S.x + S.w)} ${f1(gy)}z`; };
function sunSymbol(P, cx, cy, r, colour = SUN, rays = 16) {
  P.circle(cx, cy, r, colour, { w: 2.6 });
  for (let i = 0; i < rays; i++) { const a = (i / rays) * 6.283, r1 = r * 1.36, r2 = r * (i % 2 ? 1.7 : 2.1); P.add(`M${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1)}L${f1(cx + Math.cos(a) * r2)} ${f1(cy + Math.sin(a) * r2)}`, null, { w: 2.2 }); }
}
function picket(P, x0, x1, gy, h, pw) {
  for (let x = x0; x + pw <= x1; x += pw * 1.55) P.add(`M${f1(x)} ${f1(gy)}V${f1(gy - h)}l${f1(pw / 2)} ${f1(-pw * 0.5)}l${f1(pw / 2)} ${f1(pw * 0.5)}V${f1(gy)}z`, W, { cel: 0.12, w: 2 });
  P.add(`M${f1(x0 - 4)} ${f1(gy - h * 0.72)}H${f1(x1)}M${f1(x0 - 4)} ${f1(gy - h * 0.28)}H${f1(x1)}`, null, { w: 2 });
}
const stars = (P, S, gy, n, rnd, maxY) => { for (let i = 0; i < n; i++) { const x = S.x + rnd() * S.w, y = S.y + 20 + rnd() * (maxY - S.y - 20); P.add(`M${f1(x - 5)} ${f1(y)}h10M${f1(x)} ${f1(y - 5)}v10`, null, { w: 1.6, lop: 0.8 }); } };
function cloudBand(P, S, y, n, rnd, c) { for (let i = 0; i < n; i++) { const x = S.x + (i + rnd() * 0.7) * (S.w / n), w = c * (1.6 + rnd() * 1.4); P.add(`M${f1(x)} ${f1(y)}q${f1(w * 0.2)} ${f1(-c * 0.35)} ${f1(w * 0.45)} ${f1(-c * 0.1)}q${f1(w * 0.2)} ${f1(-c * 0.3)} ${f1(w * 0.45)} ${f1(c * 0.1)}q${f1(w * 0.3)} ${f1(c * 0.05)} ${f1(w * 0.3)} ${f1(c * 0.2)}H${f1(x)}z`, '#D6ECFF', { op: 0.5, w: 2 }); } }

/** The focal disc of a sheet (sun or moon) with room for its rays: goal words keep off it. */
export function focalOf(n, S, G) {
  const c = G.cell; const gy = G.groundY; const land = S.w > S.h; const left = S.x;
  if (n === 1 || n === 6) return { x: left + S.w * (land ? 0.78 : 0.74), y: gy - c * (land ? 3.4 : 3.6), r: c * 0.55 * 2.2 };
  if (n === 3) return { x: left + S.w * 0.68, y: S.y + c * 1.1, r: c * 0.42 * 2.3 };
  if (n === 4) return { x: left + S.w * 0.14, y: gy - c * 1.0, r: c * 0.34 * 2 };
  if (n === 5) return { x: left + S.w * 0.2, y: S.y + c * 1.1, r: c * 0.9 };
  return null;
}

export function plate(n, S, G) {
  const P = new Plate(); const c = G.cell; const gy = G.groundY; const rnd = rng(100 + n * 17); const anim = []; const land = S.w > S.h;
  const right = S.x + S.w, left = S.x;
  if (n === 1 || n === 6) { // dawn on Orchard Row (6 is the morning after the wind)
    const sx = left + S.w * (land ? 0.78 : 0.74), sy = gy - c * (land ? 3.4 : 3.6);
    sunSymbol(P, sx, sy, c * 0.55);
    // two ranges of hills, a flock of birds and two cloud bands fill the sky
    P.add(hillPath(S, gy, [[0.0, c * 2.4], [0.2, c * 3.1], [0.4, c * 2.2], [0.6, c * 2.9], [0.8, c * 2.1], [1, c * 2.6]]), '#3FA4EA', { op: 0.45, w: 2, lop: 0.3 });
    P.add(hillPath(S, gy, [[0.0, c * 1.3], [0.18, c * 1.9], [0.38, c * 1.2], [0.55, c * 1.8], [0.74, c * 1.1], [0.9, c * 1.6], [1, c * 1.2]]), '#5BB6F0', { op: 0.6, w: 2, lop: 0.4 });
    P.shade(hillPath(S, gy, [[0.0, c * 1.3], [0.18, c * 1.9], [0.38, c * 1.2], [0.55, c * 1.8], [0.74, c * 1.1], [0.9, c * 1.6], [1, c * 1.2]]), 0.1);
    cloudBand(P, S, S.y + c * (land ? 1.0 : 1.4), land ? 3 : 2, rnd, c * 0.8); 
    for (let i = 0; i < 5; i++) { const bx = left + S.w * (0.22 + i * 0.045 + rnd() * 0.02), by = S.y + c * (1.6 + (i % 2) * 0.35 + rnd() * 0.2); P.add(`M${f1(bx - 9)} ${f1(by)}q9 -9 9 0q0 -9 9 0`, null, { w: 2, lop: 0.8 }); }
    // rooftops far left
    const hw = c * 1.1; [[0.02, 1.0, 1.1], [0.17, 0.9, 1.5], [0.3, 1.1, 1.0]].forEach(([fx, wv, hv], i) => house(P, left + S.w * fx, gy - c * 0.02, hw * wv, c * hv, OR, { win: 1, door: i !== 1, lop: 0.55 }));
    // trees, big enough to matter
    const tr = c * (land ? 0.92 : 0.78); const xs = land ? [0.5, 0.67, 0.83, 0.34, 0.2] : [0.36, 0.55, 0.74, 0.18, 0.9]; const sizes = [1.05, 1.2, 0.95, 0.9, 0.8];
    xs.forEach((fx, i) => tree(P, left + S.w * fx, gy - c * 0.02, tr * sizes[i], rnd, { fruit: i % 2 === 0 }));
    picket(P, right - c * 2.3, right - c * 0.2, gy - c * 0.02, c * 1.0, c * 0.24);
    P.add(`M${f1(left + S.w * 0.05)} ${f1(gy + c * 0.18)}Q${f1(left + S.w * 0.45)} ${f1(gy + c * 0.3)} ${f1(right - c * 0.2)} ${f1(gy + c * 0.15)}`, null, { w: 2, dash: '2 11' });
    anim.push(`<g class="mist m1" filter="url(#soft8)"><rect x="${f1(left - 120)}" y="${f1(gy - c * 1.9)}" width="${f1(S.w * 0.8)}" height="${f1(c * 0.3)}" rx="${f1(c * 0.15)}" fill="#fff" opacity=".13"/><rect x="${f1(left + S.w * 0.2)}" y="${f1(gy - c * 0.95)}" width="${f1(S.w * 0.9)}" height="${f1(c * 0.26)}" rx="${f1(c * 0.13)}" fill="#fff" opacity=".1"/></g>`);
  } else if (n === 2) { // the bus stop in rain
    cloudBand(P, S, S.y + c * 1.0, land ? 5 : 3, rnd, c);
    // road in the distance, with a dashed centre line
    const ry = gy - c * 0.34;
    P.add(`M${f1(left)} ${f1(ry)}H${f1(right)}V${f1(gy - c * 0.02)}H${f1(left)}z`, '#0A3C8C', { op: 0.9 });
    P.add(`M${f1(left)} ${f1(ry + c * 0.16)}H${f1(right)}`, null, { w: 2.6, dash: '18 16' });
    // a bus far right
    const bx = right - c * (land ? 2.7 : 2.2), bw = c * 2.4, bh = c * 0.95;
    P.add(`M${f1(bx)} ${f1(ry - c * 0.02)}v${f1(-bh + 14)}q0 -14 14 -14h${f1(bw - 28)}q14 0 14 14v${f1(bh - 14)}z`, OR, { cel: 0.2 });
    for (let i = 0; i < 4; i++) P.rect(bx + c * 0.2 + i * c * 0.52, ry - bh + c * 0.14, c * 0.4, c * 0.3, SKY, { w: 1.8 });
    P.circle(bx + c * 0.45, ry - 2, c * 0.16, '#0A3C8C'); P.circle(bx + bw - c * 0.45, ry - 2, c * 0.16, '#0A3C8C');
    // stop pole + timetable + lamp
    const px = left + S.w * (land ? 0.06 : 0.07);
    P.add(`M${f1(px - 3)} ${f1(gy)}V${f1(gy - c * 2.4)}h6V${f1(gy)}z`, '#AEBBD3'); P.rect(px - c * 0.34, gy - c * 2.7, c * 0.68, c * 0.62, W); P.rect(px - c * 0.26, gy - c * 2.62, c * 0.52, c * 0.14, OR);
    const lx = right - c * 0.35; P.add(`M${f1(lx - 3)} ${f1(gy)}V${f1(gy - c * 2.9)}q0 ${f1(-c * 0.25)} ${f1(-c * 0.45)} ${f1(-c * 0.25)}h-4v6h6q${f1(c * 0.3)} 0 ${f1(c * 0.3)} ${f1(c * 0.3)}V${f1(gy)}z`, '#AEBBD3');
    P.circle(lx - c * 0.5, gy - c * 3.08, c * 0.2, SUN); anim.push(`<circle cx="${f1(lx - c * 0.5)}" cy="${f1(gy - c * 3.08)}" r="${f1(c * 0.9)}" fill="#FFE88F" opacity=".13"/>`);
    // a tree bent by the wind
    tree(P, left + S.w * (land ? 0.33 : 0.42), gy - c * 0.36, c * 0.55, rnd, { lean: c * 0.35, fruit: false });
    // puddles
    for (const fx of [0.2, 0.55, 0.8]) P.add(`M${f1(left + S.w * fx - c * 0.5)} ${f1(gy + c * 0.12)}q${f1(c * 0.5)} ${f1(-c * 0.12)} ${f1(c)} 0q${f1(-c * 0.5)} ${f1(c * 0.12)} ${f1(-c)} 0z`, '#4FC3E8', { op: 0.5, w: 1.8 });
    anim.push(`<g class="rain">${Array.from({ length: land ? 70 : 54 }, () => { const x = left + rnd() * S.w, y = S.y + rnd() * S.h; return `<path d="M${f1(x)} ${f1(y)}l-3 20" />`; }).join('')}</g>`);
  } else if (n === 3) { // Willow Creek at noon
    const sx = left + S.w * 0.68, sy = S.y + c * 1.1;
    sunSymbol(P, sx, sy, c * 0.42, '#FFFFFF', 20);
    P.add(hillPath(S, gy, [[0, c * 1.1], [0.25, c * 1.5], [0.5, c * 1.0], [0.8, c * 1.6], [1, c * 1.1]]), '#5BB6F0', { op: 0.5, w: 2 });
    // willow at left
    const wx = left + S.w * (land ? 0.09 : 0.1);
    P.add(`M${f1(wx - c * 0.12)} ${f1(gy)}Q${f1(wx - c * 0.05)} ${f1(gy - c * 1.2)} ${f1(wx)} ${f1(gy - c * 1.9)}h${f1(c * 0.24)}Q${f1(wx + c * 0.2)} ${f1(gy - c * 1.2)} ${f1(wx + c * 0.14)} ${f1(gy)}z`, '#E4DDC8');
    canopy(P, wx + c * 0.1, gy - c * 2.2, c * 0.95, rnd, LEAF, 12);
    for (let i = 0; i < 12; i++) { const a = -0.9 + (i / 11) * 1.8 + Math.PI / 2; const sx2 = wx + c * 0.1 + Math.cos(a) * c * 0.85 - c * 0.0, sy2 = gy - c * 2.1 + Math.sin(a) * c * 0.7; P.add(`M${f1(sx2)} ${f1(sy2)}q${f1(Math.cos(a) * 6)} ${f1(c * 0.6)} ${f1(Math.cos(a) * 3)} ${f1(c * 1.0 + rnd() * c * 0.3)}`, null, { w: 2.2 }); }
    // reeds
    for (let i = 0; i < 6; i++) { const x = left + S.w * (0.2 + i * 0.012); P.add(`M${f1(x)} ${f1(gy)}q${f1(3 + i)} ${f1(-c * 0.5)} ${f1(i * 2)} ${f1(-c * (0.7 + (i % 3) * 0.12))}`, null, { w: 2.2 }); }
    // the library, right
    const lw = c * 3.2, lx = right - lw - c * 0.1, lh = c * 2.3;
    P.rect(lx, gy - lh, lw, lh, W); P.add(`M${f1(lx - c * 0.15)} ${f1(gy - lh)}L${f1(lx + lw / 2)} ${f1(gy - lh - c * 0.8)}L${f1(lx + lw + c * 0.15)} ${f1(gy - lh)}z`, OR, { cel: 0.2 });
    for (const fx of [0.06, 0.74]) P.rect(lx + lw * fx, gy - lh * 0.82, lw * 0.18, lh * 0.5, SKY, { w: 1.8 }); P.rect(lx + lw * 0.4, gy - lh * 0.55, lw * 0.2, lh * 0.55, SUN);
    P.add(`M${f1(lx + lw * 0.3)} ${f1(gy - lh + c * 0.12)}h${f1(lw * 0.4)}`, null, { w: 2 });
    for (let i = 0; i < 4; i++) P.add(`M${f1(lx + lw * (0.08 + i * 0.28))} ${f1(gy)}v${f1(-lh)}`, null, { w: 1.4, lop: 0.4 });
    // stones
    for (const fx of [0.2, 0.46]) P.add(`M${f1(left + S.w * fx)} ${f1(gy + c * 0.1)}q${f1(c * 0.2)} ${f1(-c * 0.28)} ${f1(c * 0.46)} 0z`, '#AEBBD3', { w: 1.8 });
    anim.push(`<g class="dragonfly"><path d="M-8 0q4 -6 8 0q4 -6 8 0M0 0h-4" stroke="#fff" stroke-width="2" fill="none"/></g>`);
  } else if (n === 4) { // Oak Hill at dusk
    stars(P, S, gy, land ? 12 : 8, rnd, gy - c * 3.2);
    P.add(hillPath(S, gy, [[0, c * 1.8], [0.3, c * 2.4], [0.6, c * 1.5], [1, c * 2.0]]), VIO, { op: 0.55, w: 2 });
    // the great oak with a treehouse platform
    const ox = left + S.w * (land ? 0.5 : 0.5), oR = c * 1.35;
    P.add(`M${f1(ox - c * 0.34)} ${f1(gy)}Q${f1(ox - c * 0.2)} ${f1(gy - c * 1.5)} ${f1(ox - c * 0.22)} ${f1(gy - c * 2.4)}h${f1(c * 0.5)}Q${f1(ox + c * 0.2)} ${f1(gy - c * 1.5)} ${f1(ox + c * 0.34)} ${f1(gy)}z`, '#E4DDC8');
    canopy(P, ox, gy - c * 3.3, oR * 1.05, rnd, LEAF, 14);
    P.rect(ox - c * 0.8, gy - c * 2.15, c * 1.6, c * 0.1, W); P.rect(ox - c * 0.6, gy - c * 2.9, c * 1.2, c * 0.75, OR, { cel: 0.2 }); P.rect(ox - c * 0.25, gy - c * 2.7, c * 0.5, c * 0.35, SUN);
    picket(P, left + c * 0.2, left + S.w * 0.28, gy - c * 0.02, c * 0.8, c * 0.2);
    // village windows below the hill line
    for (let i = 0; i < 8; i++) { const x = left + S.w * (0.62 + rnd() * 0.34), y = gy - c * (0.2 + rnd() * 0.7); P.rect(x, y, c * 0.16, c * 0.2, SUN, { w: 1.6 }); }
    house(P, right - c * 2.0, gy - c * 0.02, c * 0.9, c * 0.7, OR, { win: 1 }); house(P, right - c * 1.0, gy - c * 0.02, c * 0.8, c * 0.9, OR, { win: 1, door: false });
    sunSymbol(P, left + S.w * 0.14, gy - c * 1.0, c * 0.34, '#FF8A6A', 12);
    for (let i = 0; i < 3; i++) anim.push(`<circle class="fly f${i}" cx="${f1(left + S.w * (0.25 + i * 0.22))}" cy="${f1(gy - c * (0.5 + i * 0.35))}" r="3.4" fill="#FFE88F"/>`);
  } else if (n === 5) { // Orchard Row at night in the big wind
    stars(P, S, gy, land ? 14 : 10, rnd, gy - c * 3.6);
    // moon through clouds
    const mx = left + S.w * 0.2, my = S.y + c * 1.1;
    P.add(`M${f1(mx)} ${f1(my - c * 0.5)}a${f1(c * 0.5)} ${f1(c * 0.5)} 0 1 0 ${f1(c * 0.34)} ${f1(c * 0.82)}a${f1(c * 0.4)} ${f1(c * 0.4)} 0 1 1 ${f1(-c * 0.34)} ${f1(-c * 0.82)}z`, '#FFFFFF', { w: 2.6 });
    cloudBand(P, S, my + c * 0.4, land ? 4 : 3, rnd, c * 0.9);
    P.add(hillPath(S, gy, [[0, c * 1.0], [0.3, c * 1.4], [0.6, c * 0.9], [1, c * 1.2]]), '#1B4FA8', { op: 0.6, w: 2 });
    const tr = c * (land ? 0.7 : 0.58); const xs = land ? [0.34, 0.5, 0.66, 0.8, 0.9] : [0.3, 0.5, 0.7, 0.88, 0.14]; xs.forEach((fx, i) => tree(P, left + S.w * fx, gy - c * 0.02, tr * (0.85 + (i % 3) * 0.12), rnd, { lean: c * 0.5, fruit: false, canopy: '#1E8A52' }));
    // lanterns on poles
    for (const fx of [0.12, 0.42, 0.76]) { const x = left + S.w * fx; P.add(`M${f1(x - 2.5)} ${f1(gy)}V${f1(gy - c * 1.9)}h5V${f1(gy)}z`, '#AEBBD3'); P.add(`M${f1(x)} ${f1(gy - c * 1.9)}q${f1(c * 0.3)} ${f1(-c * 0.1)} ${f1(c * 0.3)} ${f1(c * 0.1)}`, null, { w: 2 }); P.rect(x + c * 0.18, gy - c * 1.82, c * 0.24, c * 0.34, SUN, { w: 2 }); anim.push(`<circle class="lamp" cx="${f1(x + c * 0.3)}" cy="${f1(gy - c * 1.65)}" r="${f1(c * 0.7)}" fill="#FFE88F" opacity=".14"/>`); }
    anim.push(`<g class="wind">${Array.from({ length: 6 }, (_, i) => { const y = S.y + c * (0.8 + i * 0.7) + rnd() * 20, x = left + rnd() * S.w * 0.5; return `<path d="M${f1(x)} ${f1(y)}q${f1(S.w * 0.2)} ${f1(-c * 0.3)} ${f1(S.w * 0.4)} 0q${f1(c * 0.3)} ${f1(c * 0.1)} ${f1(c * 0.8)} ${f1(-c * 0.1)}"/>`; }).join('')}</g>`);
    anim.push(`<g class="leaves">${Array.from({ length: 5 }, (_, i) => `<path class="lf l${i}" d="M0 0q8 -9 16 0q-8 9 -16 0z" fill="${i % 2 ? '#FF8A3D' : '#FFD94D'}" transform="translate(${f1(left + rnd() * S.w * 0.3)} ${f1(S.y + c * (1.8 + i * 0.6))})"/>`).join('')}</g>`);
  }
  return { chalk: P.chalk({ filter: `chalk${(n % 5) + 1}` }), colour: P.colour(), anim: anim.join(''), P };
}

/** A tall skyline for the title: roofs, trees, fence; returns a plate across width W with ground at gy. */
export function skyline(W, H, gy, c) {
  c *= 0.72; const P = new Plate(); const rnd = rng(77); const S = { x: 0, y: 0, w: W, h: H }; const land = W > H;
  P.add(hillPath(S, gy, [[0, c * 1.4], [0.2, c * 1.9], [0.45, c * 1.2], [0.7, c * 1.8], [1, c * 1.2]]), '#5BB6F0', { op: 0.5, w: 2, lop: 0.45 });
  cloudBand(P, { x: 0, y: 0, w: W, h: H }, gy - c * 4.4, land ? 4 : 3, rnd, c * 0.9);
  for (let i = 0; i < 6; i++) { const bx = W * (0.08 + i * 0.045 + rnd() * 0.02), by = gy - c * (3.4 + (i % 3) * 0.4 + rnd() * 0.3); P.add(`M${f1(bx - 10)} ${f1(by)}q10 -10 10 0q0 -10 10 0`, null, { w: 2, lop: 0.8 }); }
  const hs = land ? [[0.01, 1.25, 1.5], [0.12, 1.0, 1.2], [0.22, 1.4, 1.9], [0.62, 1.1, 1.3], [0.74, 1.3, 1.7], [0.87, 1.0, 1.1]] : [[0.0, 1.6, 1.7], [0.2, 1.3, 1.3], [0.55, 1.4, 1.9], [0.78, 1.5, 1.4]];
  hs.forEach(([fx, wv, hv], i) => house(P, W * fx, gy - c * 0.02, c * wv, c * hv, OR, { win: i % 2 ? 1 : 2 }));
  const T = new Plate(); const tx = land ? [0.38, 0.52, 0.47] : [0.4, 0.14, 0.9]; tx.forEach((fx, i) => tree(T, W * fx, gy - c * 0.02, c * (0.95 + (i % 2) * 0.2), rnd, { fruit: true }));
  picket(P, W * (land ? 0.3 : 0.62), W * (land ? 0.36 : 0.74), gy - c * 0.02, c * 0.9, c * 0.21);
  // the trees stand in front: the lines of the houses behind them are masked out so no ghost walls show through the leaves
  const occ = T.fills.join('').replace(/fill="[^"]+"/g, 'fill="#000"').replace(/ opacity="[^"]+"/g, '');
  const chalk = `<mask id="occ" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${occ}</mask><g mask="url(#occ)">${P.chalk({ filter: 'chalk2' })}</g>${T.chalk({ filter: 'chalk2' })}`;
  return { chalk, colour: P.colour() + T.colour(), P };
}
