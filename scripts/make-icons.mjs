import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

function create(w, h) {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) };
}

function blend(img, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  const sa = a / 255;
  const da = img.data[i + 3] / 255;
  const out = sa + da * (1 - sa);
  if (out <= 0) return;
  img.data[i] = (r * sa + img.data[i] * da * (1 - sa)) / out;
  img.data[i + 1] = (g * sa + img.data[i + 1] * da * (1 - sa)) / out;
  img.data[i + 2] = (b * sa + img.data[i + 2] * da * (1 - sa)) / out;
  img.data[i + 3] = out * 255;
}

const BLUE_TOP = [27, 111, 203, 255];
const BLUE_BOTTOM = [11, 63, 148, 255];
const CHALK = [244, 249, 255, 255];
const BRICKS = [
  { top: [255, 255, 255, 255], left: [251, 248, 238, 255], right: [174, 187, 211, 255] },
  { top: [255, 178, 122, 255], left: [255, 106, 19, 255], right: [201, 74, 0, 255] },
  { top: [255, 232, 143, 255], left: [255, 194, 14, 255], right: [201, 143, 0, 255] },
];
const SUNFLOWER = [255, 194, 14, 255];

function fillSolid(img, color) {
  const [r, g, b, a] = color;
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r;
    img.data[i + 1] = g;
    img.data[i + 2] = b;
    img.data[i + 3] = a;
  }
}

function fillCircle(img, cx, cy, rad, color) {
  const [r, g, b, a] = color;
  const y0 = Math.max(0, Math.floor(cy - rad - 1));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + rad + 1));
  const x0 = Math.max(0, Math.floor(cx - rad - 1));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + rad + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const cov = Math.max(0, Math.min(1, rad + 0.75 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function fillEllipse(img, cx, cy, rx, ry, color, rot = 0) {
  const [r, g, b, a] = color;
  const pad = Math.max(rx, ry) + 2;
  const y0 = Math.max(0, Math.floor(cy - pad));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + pad));
  const x0 = Math.max(0, Math.floor(cx - pad));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + pad));
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const d = Math.hypot(lx / rx, ly / ry);
      const cov = Math.max(0, Math.min(1, 1.08 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov * 0.92 + (d < 1 ? a * 0.08 : 0));
    }
  }
}

function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillPoly(img, pts, color) {
  const [r, g, b, a] = color;
  let minX = img.w;
  let minY = img.h;
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const y0 = Math.max(0, Math.floor(minY));
  const x1 = Math.min(img.w - 1, Math.ceil(maxX));
  const y1 = Math.min(img.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let hits = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        if (pointInPoly(x + ox, y + oy, pts)) hits += 1;
      }
      if (hits) blend(img, x, y, r, g, b, a * (hits / 4));
    }
  }
}

function fillBackground(img) {
  const s = img.w;
  for (let y = 0; y < s; y += 1) {
    const t = y / (s - 1);
    for (let x = 0; x < s; x += 1) {
      const i = (y * s + x) * 4;
      const diag = (t + x / (s - 1)) / 2;
      for (let c = 0; c < 3; c += 1) img.data[i + c] = BLUE_TOP[c] + (BLUE_BOTTOM[c] - BLUE_TOP[c]) * diag;
      img.data[i + 3] = 255;
    }
  }
  // a faint blueprint grid
  const step = s / 8;
  for (let k = 1; k < 8; k += 1) {
    const at = Math.round(k * step);
    for (let t = 0; t < s; t += 1) {
      for (const [x, y] of [[at, t], [t, at]]) blend(img, x, y, 205, 235, 255, 40);
    }
  }
}

function line(img, x0, y0, x1, y1, w, color) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w / 2);
  const ny = (dx / len) * (w / 2);
  fillPoly(img, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], color);
}

/** An isometric brick: top rhombus, left and right faces, a white chalk outline. cx, cy is the bottom centre of the front corner. */
function brick(img, cx, cy, a, h, cols, w) {
  const f = a * 0.5;
  const top = [[cx - a, cy - h], [cx, cy - h - f], [cx + a, cy - h], [cx, cy - h + f]];
  const left = [[cx - a, cy - h], [cx, cy - h + f], [cx, cy + f], [cx - a, cy]];
  const right = [[cx, cy - h + f], [cx + a, cy - h], [cx + a, cy], [cx, cy + f]];
  fillPoly(img, left, cols.left);
  fillPoly(img, right, cols.right);
  fillPoly(img, top, cols.top);
  for (const poly of [left, right, top]) for (let i = 0; i < poly.length; i += 1) line(img, poly[i][0], poly[i][1], poly[(i + 1) % poly.length][0], poly[(i + 1) % poly.length][1], w, CHALK);
}

function drawScene(img, k) {
  const s = img.w;
  const U = (n) => s / 2 + (n - s / 2) * k;
  const a = s * 0.22 * k;
  const h = s * 0.15 * k;
  const w = Math.max(2, s * 0.012 * k);
  const base = U(s * 0.74);
  const x = s / 2;
  BRICKS.forEach((cols, i) => brick(img, x, base - i * h * 0.98, a * (1 - i * 0.08), h, cols, w));
  // plumb line from the top brick to a bracket under the tower
  const topY = base - 2 * h * 0.98 - h * 0.5;
  const bobY = U(s * 0.9);
  for (let y = topY; y < bobY - s * 0.03; y += s * 0.04 * k) line(img, x, y, x, y + s * 0.02 * k, w * 0.8, SUNFLOWER);
  fillCircle(img, x, bobY, s * 0.028 * k, SUNFLOWER);
  line(img, x - a * 0.9, U(s * 0.9) + s * 0.012, x + a * 0.9, U(s * 0.9) + s * 0.012, w, CHALK);
  line(img, x - a * 0.9, U(s * 0.9) - s * 0.02, x - a * 0.9, U(s * 0.9) + s * 0.04, w, CHALK);
  line(img, x + a * 0.9, U(s * 0.9) - s * 0.02, x + a * 0.9, U(s * 0.9) + s * 0.04, w, CHALK);
}

function render(size, maskable) {
  const img = create(size, size);
  fillBackground(img);
  drawScene(img, maskable ? 0.74 : 0.92);
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];

for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}
