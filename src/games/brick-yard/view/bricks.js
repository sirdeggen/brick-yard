// Bricks and the marks drawn around them (docs 6.4): front face with a misregistered colour fill, an oblique top and
// right face, hatch, a printed weight, a white chalk outline; then scaffold, plumb line, bracket and dimensions.
import { KINDS, body } from '../engine/statics.js';
import { MAT, CHALK, INK, f1, esc } from './paper.js';
import { bloomTone, TONES } from './iso.js';

export const DX = 0.26, DY = -0.2;
const NAMES = { block: 'block', beam: 'beam', long: 'long beam', plank: 'plank', board: 'board', post: 'post', wedge: 'wedge right', wedgeL: 'wedge left', sign: 'bus sign', bucket: 'bucket', lamp: 'lamp' };
export const nameOf = (k, mat) => { const n = NAMES[k] || k; return mat === 'gold' && !['sign', 'bucket', 'lamp'].includes(k) ? `heavy ${n}` : mat === 'orange' && !['sign', 'bucket', 'lamp'].includes(k) ? `light ${n}` : n; };
export const weightOf = (it) => body(it).mass;
export const weightText = (m) => { const w = Math.round(m * 2) / 2; const i = Math.floor(w); return w < 1 ? '½' : w % 1 ? `${i}½` : String(w); };

/** Geometry helper: G = { x0, groundY, cell }. */
export const gx = (G, x) => G.x0 + x * G.cell;
export const gy = (G, y) => G.groundY - y * G.cell;

/** One brick as { fill, line, label } strings in screen px. `o.tag` shows the printed weight. */
export function brickParts(it, G, o = {}) {
  const bt = o.bloom ? bloomTone(it) : null; const bm = bt === TONES.sun ? 'gold' : bt === TONES.orange ? 'orange' : 'white';
  const k = KINDS[it.kind]; const m = o.bloom ? bm : (it.mat || 'white'); const mat = MAT[m] || MAT.white;
  const c = G.cell; const px = gx(G, it.x), pw = k.w * c, ph = k.h * c, py = gy(G, it.y + k.h);
  const dx = c * DX, dy = c * DY; const mis = 2;
  let fill = '', line = '', label = '';
  const lab = (cx, cy, t, sz = 0.34) => `<text x="${f1(cx)}" y="${f1(cy + c * sz * 0.36)}" font-size="${f1(c * sz)}" text-anchor="middle" fill="${INK}" fill-opacity=".82">${t}</text>`;
  if (k.tri) {
    const R = k.tri === 'R';
    const A = [px, py + ph], Bp = [px + pw, py + ph], T = R ? [px + pw, py] : [px, py];
    const tri = `M${f1(A[0])} ${f1(A[1])}L${f1(Bp[0])} ${f1(Bp[1])}L${f1(T[0])} ${f1(T[1])}z`;
    const slope = R ? `M${f1(A[0])} ${f1(A[1])}l${f1(dx)} ${f1(dy)}L${f1(T[0] + dx)} ${f1(T[1] + dy)}L${f1(T[0])} ${f1(T[1])}z` : `M${f1(Bp[0])} ${f1(Bp[1])}l${f1(dx)} ${f1(dy)}L${f1(T[0] + dx)} ${f1(T[1] + dy)}L${f1(T[0])} ${f1(T[1])}z`;
    fill += `<path d="${slope}" fill="${mat.top}"/>`;
    if (R) fill += `<path d="M${f1(Bp[0])} ${f1(Bp[1])}l${f1(dx)} ${f1(dy)}v${f1(-ph)}l${f1(-dx)} ${f1(-dy)}z" fill="${mat.side}"/>`;
    fill += `<path transform="translate(${mis} ${mis})" d="${tri}" fill="url(#m-${m})"/>`;
    line += `<path d="${tri}"/><path d="${slope}" stroke-opacity=".85"/>${R ? `<path d="M${f1(Bp[0])} ${f1(Bp[1])}l${f1(dx)} ${f1(dy)}v${f1(-ph)}l${f1(-dx)} ${f1(-dy)}" stroke-opacity=".85"/>` : ''}`;
    // a small chalk arrow showing the climb
    const a0 = R ? [px + pw * 0.28, py + ph * 0.78] : [px + pw * 0.72, py + ph * 0.78], a1 = R ? [px + pw * 0.62, py + ph * 0.48] : [px + pw * 0.38, py + ph * 0.48];
    line += `<path d="M${f1(a0[0])} ${f1(a0[1])}L${f1(a1[0])} ${f1(a1[1])}m${R ? -9 : 9} 1l${R ? 9 : -9} -1l${R ? 1 : -1} 9" stroke-opacity=".75" stroke-width="2"/>`;
    if (o.tag) label = lab(R ? px + pw * 0.7 : px + pw * 0.3, py + ph * 0.85, weightText(weightOf(it)), 0.3);
    return { fill, line, label };
  }
  if (it.kind === 'sign') {
    // a bus sign on a short pole, one cell square
    const post = `M${f1(px + pw * 0.44)} ${f1(py + ph)}h${f1(pw * 0.12)}v${f1(-ph * 0.34)}h${f1(-pw * 0.12)}z`;
    const plate = `M${f1(px + pw * 0.1)} ${f1(py + ph * 0.1)}h${f1(pw * 0.8)}v${f1(ph * 0.52)}h${f1(-pw * 0.8)}z`;
    fill += `<path transform="translate(${mis} ${mis})" d="${post}" fill="#AEBBD3"/><path transform="translate(${mis} ${mis})" d="${plate}" fill="#FF6A13"/><path d="M${f1(px + pw * 0.16)} ${f1(py + ph * 0.16)}h${f1(pw * 0.68)}v${f1(ph * 0.4)}h${f1(-pw * 0.68)}z" fill="#FFFFFF" transform="translate(${mis} ${mis})"/>`;
    line += `<path d="${post}"/><path d="${plate}"/>`;
    label = `<text x="${f1(px + pw / 2 + mis)}" y="${f1(py + ph * 0.46 + mis)}" font-size="${f1(c * 0.24)}" text-anchor="middle" fill="${INK}" style="font-family:'Barlow Condensed';font-weight:700;letter-spacing:.06em">BUS</text>`;
    if (o.tag) label += lab(px + pw * 0.5, py + ph * 0.92, '3', 0.26).replace(INK, CHALK);
    return { fill, line, label };
  }
  if (it.kind === 'rider') {
    // a child sitting on the board: hoodie, arms resting on the knees, legs and shoes, a face; the weight is a small tag plate
    const X = (f) => px + pw * f, Y = (f) => py + ph * f; const hx = X(0.5), hy = Y(0.25), hr = pw * 0.23; const sk = '#F2D0B1';
    const bodyD = `M${f1(X(0.2))} ${f1(Y(0.9))}Q${f1(X(0.14))} ${f1(Y(0.52))} ${f1(X(0.32))} ${f1(Y(0.44))}H${f1(X(0.68))}Q${f1(X(0.86))} ${f1(Y(0.52))} ${f1(X(0.8))} ${f1(Y(0.9))}z`;
    const legL = `M${f1(X(0.2))} ${f1(Y(0.78))}H${f1(X(0.04))}Q${f1(X(0.0))} ${f1(Y(0.78))} ${f1(X(0.0))} ${f1(Y(0.86))}V${f1(Y(0.97))}H${f1(X(0.3))}V${f1(Y(0.88))}z`;
    const legR = `M${f1(X(0.8))} ${f1(Y(0.78))}H${f1(X(0.96))}Q${f1(X(1.0))} ${f1(Y(0.78))} ${f1(X(1.0))} ${f1(Y(0.86))}V${f1(Y(0.97))}H${f1(X(0.7))}V${f1(Y(0.88))}z`;
    const armL = `M${f1(X(0.3))} ${f1(Y(0.5))}Q${f1(X(0.14))} ${f1(Y(0.6))} ${f1(X(0.1))} ${f1(Y(0.8))}`, armR = `M${f1(X(0.7))} ${f1(Y(0.5))}Q${f1(X(0.86))} ${f1(Y(0.6))} ${f1(X(0.9))} ${f1(Y(0.8))}`;
    const m2 = `translate(${mis} ${mis})`;
    fill += `<g transform="${m2}"><path d="${legL}" fill="#0A3C8C"/><path d="${legR}" fill="#0A3C8C"/><path d="${bodyD}" fill="#FF6A13"/><path d="${armL}" stroke="#FF6A13" stroke-width="${f1(pw * 0.11)}" stroke-linecap="round" fill="none"/><path d="${armR}" stroke="#FF6A13" stroke-width="${f1(pw * 0.11)}" stroke-linecap="round" fill="none"/><circle cx="${f1(X(0.1))}" cy="${f1(Y(0.8))}" r="${f1(pw * 0.06)}" fill="${sk}"/><circle cx="${f1(X(0.9))}" cy="${f1(Y(0.8))}" r="${f1(pw * 0.06)}" fill="${sk}"/><rect x="${f1(X(0.0))}" y="${f1(Y(0.9))}" width="${f1(pw * 0.3)}" height="${f1(ph * 0.07)}" fill="#FBF8EE"/><rect x="${f1(X(0.7))}" y="${f1(Y(0.9))}" width="${f1(pw * 0.3)}" height="${f1(ph * 0.07)}" fill="#FBF8EE"/></g>`
      + `<circle cx="${f1(hx + mis)}" cy="${f1(hy + mis)}" r="${f1(hr)}" fill="${sk}"/><path transform="${m2}" d="M${f1(hx - hr)} ${f1(hy)}Q${f1(hx - hr)} ${f1(hy - hr * 1.3)} ${f1(hx + hr * 0.1)} ${f1(hy - hr * 1.2)}Q${f1(hx + hr)} ${f1(hy - hr * 1.1)} ${f1(hx + hr)} ${f1(hy - hr * 0.2)}Q${f1(hx + hr * 0.3)} ${f1(hy - hr * 0.8)} ${f1(hx - hr)} ${f1(hy)}z" fill="#4A3224"/>`
      + `<circle cx="${f1(hx - hr * 0.38)}" cy="${f1(hy + hr * 0.1)}" r="${f1(hr * 0.13)}" fill="${INK}"/><circle cx="${f1(hx + hr * 0.38)}" cy="${f1(hy + hr * 0.1)}" r="${f1(hr * 0.13)}" fill="${INK}"/><path d="M${f1(hx - hr * 0.3)} ${f1(hy + hr * 0.5)}q${f1(hr * 0.3)} ${f1(hr * 0.3)} ${f1(hr * 0.6)} 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    line += `<path d="${legL}"/><path d="${legR}"/><path d="${bodyD}"/><path d="${armL}" stroke-opacity=".7"/><path d="${armR}" stroke-opacity=".7"/><circle cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(hr)}"/>`;
    if (o.tag) { const tx = X(0.74), ty = Y(0.02), tw = pw * 0.26; label = `<rect x="${f1(tx)}" y="${f1(ty)}" width="${f1(tw)}" height="${f1(tw)}" rx="3" fill="#06265E" stroke="${CHALK}" stroke-width="1.6"/><text x="${f1(tx + tw / 2)}" y="${f1(ty + tw * 0.76)}" font-size="${f1(tw * 0.78)}" text-anchor="middle" fill="${CHALK}">${weightText(weightOf(it))}</text>`; }
    return { fill, line, label };
  }
  const front = `M${f1(px)} ${f1(py)}h${f1(pw)}v${f1(ph)}h${f1(-pw)}z`;
  const top = `M${f1(px)} ${f1(py)}l${f1(dx)} ${f1(dy)}h${f1(pw)}l${f1(-dx)} ${f1(-dy)}z`;
  const side = `M${f1(px + pw)} ${f1(py)}l${f1(dx)} ${f1(dy)}v${f1(ph)}l${f1(-dx)} ${f1(-dy)}z`;
  fill += `<path d="${side}" fill="${mat.side}"/><path d="${top}" fill="${mat.top}"/><rect x="${f1(px + mis)}" y="${f1(py + mis)}" width="${f1(pw)}" height="${f1(ph)}" fill="url(#m-${m})"/>`;
  if (mat.hatch && !o.bloom) fill += `<rect x="${f1(px + mis)}" y="${f1(py + mis)}" width="${f1(pw)}" height="${f1(ph)}" fill="url(#${m === 'gold' ? 'hatch-gold' : 'dots-orange'})"/>`;
  // a soft bevel: light edge on the top-left of the front face
  fill += `<path d="M${f1(px + mis + 2)} ${f1(py + mis + ph - 2)}V${f1(py + mis + 2)}H${f1(px + mis + pw - 2)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
  line += `<rect x="${f1(px)}" y="${f1(py)}" width="${f1(pw)}" height="${f1(ph)}"/><path d="${top}" stroke-opacity=".85"/><path d="${side}" stroke-opacity=".85"/>`;
  // unit marks: every cell of a long brick is a block wide, so counting is possible
  if (k.w > 1 && it.kind !== 'board') { let m = ''; for (let i = 1; i < k.w; i++) m += `M${f1(px + i * c)} ${f1(py + 5)}v${f1(ph - 10)}`; line += `<path d="${m}" stroke-opacity=".32" stroke-width="1.5" stroke-dasharray="4 5"/>`; }
  if (it.kind === 'board') for (const t of [0.35, 5.65]) fill += `<circle cx="${f1(px + t * c + mis)}" cy="${f1(py + ph / 2 + mis)}" r="${f1(c * 0.07)}" fill="#AEBBD3"/>`;
  if (it.kind === 'post') line += `<path d="M${f1(px)} ${f1(py + ph / 2)}h${f1(pw)}" stroke-opacity=".35" stroke-width="1.6"/>`;
  if (it.kind === 'bucket') { fill += `<path transform="translate(${mis} ${mis})" d="M${f1(px + pw * 0.18)} ${f1(py + ph * 0.12)}h${f1(pw * 0.64)}l${f1(-pw * 0.08)} ${f1(ph * 0.76)}h${f1(-pw * 0.48)}z" fill="#FF6A13"/>`; line += `<path d="M${f1(px + pw * 0.18)} ${f1(py + ph * 0.12)}h${f1(pw * 0.64)}l${f1(-pw * 0.08)} ${f1(ph * 0.76)}h${f1(-pw * 0.48)}z M${f1(px + pw * 0.26)} ${f1(py + ph * 0.12)}q${f1(pw * 0.24)} ${f1(-ph * 0.34)} ${f1(pw * 0.48)} 0" stroke-width="2"/>`; }
  if (it.kind === 'lamp') { fill += `<circle cx="${f1(px + pw / 2 + mis)}" cy="${f1(py + ph / 2 + mis)}" r="${f1(c * 0.26)}" fill="#FFE88F"/>`; line += `<circle cx="${f1(px + pw / 2)}" cy="${f1(py + ph / 2)}" r="${f1(c * 0.26)}" stroke-width="2"/>`; }
  if (o.tag && !['bucket', 'lamp'].includes(it.kind)) label = lab(px + pw / 2 + 1, py + ph / 2, weightText(weightOf(it)), it.kind === 'post' ? 0.3 : 0.34);
  else if (o.tag) label = lab(px + pw / 2 + 1, py + ph * 0.55, weightText(weightOf(it)), 0.28);
  return { fill, line, label };
}

/** All bricks, lowest and left first. With `split` every brick is its own group (plain strokes) so it can be moved. */
export function bricksSvg(items, G, o = {}) {
  const order = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  if (o.split) {
    let all = '';
    for (const it of order) { const p = brickParts(it, G, o); all += `<g data-id="${esc(it.id ?? '')}">${p.fill}<g fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".95">${p.line}</g>${p.label}</g>`; }
    return all;
  }
  let fill = '', line = '', label = '';
  for (const it of order) {
    const p = brickParts(it, G, o);
    fill += o.noId ? `<g>${p.fill}</g>` : `<g data-id="${esc(it.id ?? '')}">${p.fill}</g>`; line += p.line; label += p.label;
  }
  return `<g>${fill}</g><g filter="url(#chalk3)" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".95">${line}</g><g>${label}</g>`;
}

/** Scaffold: tubes and ledgers beside the build, props under anything that spans open water. Chalk, thin, half bright. */
export function scaffoldSvg(items, G, puzzle, o = {}) {
  if (!items.length) return '';
  const bodies = items.map((it) => body(it));
  const minX = Math.min(...bodies.map((b) => b.x)), maxX = Math.max(...bodies.map((b) => b.x + b.w)); const top = Math.max(...bodies.map((b) => b.y + b.h));
  const c = G.cell; let d = '';
  const x1 = gx(G, minX) - c * 0.2, x2 = gx(G, maxX) + c * 0.46; const y0 = gy(G, 0);
  // two tubes with short ledgers and cross braces at every level, like the scaffold around a real build
  for (const [x, dir] of [[x1, 1], [x2, -1]]) {
    d += `M${f1(x)} ${f1(y0)}V${f1(gy(G, top) - c * 0.3)}`;
    for (let y = 0; y <= top + 0.01; y += 1) d += `M${f1(x)} ${f1(gy(G, y))}h${f1(dir * c * 0.34)}`;
    for (let y = 0; y < top - 0.01; y += 1) d += `M${f1(x)} ${f1(gy(G, y))}L${f1(x + dir * c * 0.34)} ${f1(gy(G, y + 1))}`;
  }
  const water = (puzzle.keepout || []);
  for (const b of bodies) {
    if (b.y < 0.5 || b.tri || b.noTop) continue;
    const bed = water.find((w) => b.x + b.w / 2 >= w.x && b.x + b.w / 2 <= w.x + w.w && b.y >= w.y);
    if (!bed) continue;
    for (const t of [0.25, 0.75]) { const x = gx(G, b.x + b.w * t); d += `M${f1(x)} ${f1(gy(G, b.y))}L${f1(x - c * 0.18)} ${f1(gy(G, bed.y))}M${f1(x)} ${f1(gy(G, b.y))}L${f1(x + c * 0.18)} ${f1(gy(G, bed.y))}`; }
  }
  return `<g class="scaffold" fill="none" stroke="${CHALK}" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"><path d="${d}"/></g>`;
}

/** The plumb line from the balance point and the bracket on the base level (docs 3.4). p = livePlumb() result, base = y of the base. */
export function plumbSvg(p, base, G, { chalk = false } = {}) {
  if (!p || p.left == null) return '';
  const c = G.cell; const x0 = gx(G, p.cx), y0 = gy(G, p.cy), x1 = gx(G, p.hit), y1 = gy(G, base);
  const l = gx(G, p.left), r = gx(G, p.right); const by = y1 + 10;
  const ok = p.inside; const col = ok ? (chalk ? CHALK : '#FFC20E') : '#FF6A13';
  const bob = ok
    ? `<circle cx="${f1(x1)}" cy="${f1(y1 - 9)}" r="9" fill="${chalk ? 'none' : '#FFC20E'}" stroke="${CHALK}" stroke-width="2"/>`
    : `<g class="swing" style="transform-origin:${f1(x0)}px ${f1(y0)}px"><circle cx="${f1(x1)}" cy="${f1(y1 - 9)}" r="9" fill="#FF6A13" stroke="${CHALK}" stroke-width="2"/></g>`;
  const line = `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1 - 18)}" stroke="${col}" stroke-width="3.2" ${ok ? 'stroke-dasharray="2 7"' : 'stroke-dasharray="9 7"'} stroke-linecap="round" fill="none"/>`;
  const br = `<path d="M${f1(l)} ${f1(by - 7)}v14M${f1(r)} ${f1(by - 7)}v14M${f1(l)} ${f1(by)}H${f1(r)}" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round" ${ok ? '' : 'stroke-dasharray="7 7"'}/>`;
  const tick = ok ? `<path d="M${f1(x1)} ${f1(by - 11)}v22" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>` : '';
  const spot = `<circle cx="${f1(x0)}" cy="${f1(y0)}" r="5" fill="${col}" stroke="${CHALK}" stroke-width="1.6"/>`;
  return `<g class="plumb">${line}${br}${tick}${bob}${spot}</g>`;
}

/** A dimension mark between two x values (cells) at a pixel height. */
export function dimSvg(G, xa, xb, y, label, { above = false } = {}) {
  const a = gx(G, xa), b = gx(G, xb);
  const ty = above ? y - 10 : y + 27;
  return `<g stroke="${CHALK}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-opacity=".9"><path d="M${f1(a)} ${f1(y - 8)}v16M${f1(b)} ${f1(y - 8)}v16M${f1(a)} ${f1(y)}H${f1(b)}M${f1(a + 9)} ${f1(y - 5)}L${f1(a)} ${f1(y)}l9 5M${f1(b - 9)} ${f1(y - 5)}L${f1(b)} ${f1(y)}l-9 5"/></g><text x="${f1((a + b) / 2)}" y="${f1(ty)}" font-size="20" fill="${CHALK}" text-anchor="middle">${esc(label)}</text>`;
}
export function dimV(G, x, ya, yb, label) {
  const px = gx(G, x), a = gy(G, ya), b = gy(G, yb);
  return `<g stroke="${CHALK}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-opacity=".9"><path d="M${f1(px - 8)} ${f1(a)}h16M${f1(px - 8)} ${f1(b)}h16M${f1(px)} ${f1(a)}V${f1(b)}M${f1(px - 5)} ${f1(a - 9)}L${f1(px)} ${f1(a)}l5 -9M${f1(px - 5)} ${f1(b + 9)}L${f1(px)} ${f1(b)}l5 9"/></g><text x="${f1(px + 14)}" y="${f1((a + b) / 2 + 7)}" font-size="20" fill="${CHALK}">${esc(label)}</text>`;
}

/** A rack drawer picture: the brick drawn to fit a box. */
export function drawerPicture(kind, mat, w, h, tag = true) {
  const k = KINDS[kind]; const s = Math.min((w - 20) / (k.w + DX), (h - 36) / (k.h + 0.2), 36);
  const G = { x0: (w - k.w * s - s * DX) / 2, groundY: h - 28, cell: s };
  const p = brickParts({ kind, mat, x: 0, y: 0 }, G, { tag });
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" class="dpic">${p.fill}<g filter="url(#chalk-fine)" fill="none" stroke="${CHALK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${p.line}</g>${p.label}</svg>`;
}
