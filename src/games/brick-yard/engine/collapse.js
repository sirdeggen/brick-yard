// The picture of a fall. Statics has already decided; matter-js (loaded only now) just plays it out slowly.
import { KINDS, DENSITY } from './statics.js';

/** pieces: [{id, kind, x, y}] in cells; moving: ids; px: {x0, groundY, cell}. onFrame(poses) with { id: {dx, dy, a} } in px and radians. */
export async function collapse({ pieces, moving, solids, px, onFrame, ms = 4200, scale = 0.85, gust = 0 }) {
  let M;
  try { M = (await import('matter-js')).default; } catch { M = null; }
  const c = px.cell; const X = (x) => px.x0 + x * c; const Y = (y) => px.groundY - y * c;
  const movSet = new Set(moving); const poses = {};
  if (!M) return fallback(pieces, moving, c, onFrame, ms);
  const engine = M.Engine.create({ gravity: { x: 0, y: 1 } }); engine.timing.timeScale = scale;
  const bodies = new Map();
  for (const s of solids) if (s.w > 0) M.Composite.add(engine.world, M.Bodies.rectangle(X(s.x) + (s.w * c) / 2, Y(s.y + s.h) + (s.h * c) / 2, s.w * c, s.h * c, { isStatic: true, friction: 0.8 }));
  for (const p of pieces) {
    const k = KINDS[p.kind]; const w = k.w * c, h = k.h * c; const cx = X(p.x) + w / 2, cy = Y(p.y + k.h) + h / 2;
    let b;
    if (k.tri) { const R = k.tri === 'R'; b = M.Bodies.fromVertices(cx, cy, [[{ x: -w / 2, y: h / 2 }, { x: w / 2, y: h / 2 }, R ? { x: w / 2, y: -h / 2 } : { x: -w / 2, y: -h / 2 }]], { isStatic: !movSet.has(p.id), friction: 0.6, restitution: 0.04 }) || M.Bodies.rectangle(cx, cy, w, h, { isStatic: !movSet.has(p.id) }); }
    else b = M.Bodies.rectangle(cx, cy, w, h, { isStatic: !movSet.has(p.id), friction: 0.6, frictionStatic: 0.7, restitution: 0.04, density: 0.002 * (DENSITY[p.mat || 'white'] ?? 1) });
    b.plugin = { id: p.id, cx, cy, ang: 0, area: (k.tri ? 0.5 : 1) * w * h, dens: 1 }; bodies.set(p.id, b); M.Composite.add(engine.world, b);
  }
  // a floor under everything that falls, at the lowest ground in sight
  const floor = Math.max(...solids.map((s) => Y(s.y))) + 1;
  M.Composite.add(engine.world, M.Bodies.rectangle(px.x0 + 5 * c, floor + 30, 40 * c, 60, { isStatic: true, friction: 0.9 }));
  // the wind gives the first push: a tiny nudge so a balanced-looking tower really goes over
  for (const id of moving) { const b = bodies.get(id); if (b) M.Body.applyForce(b, b.position, { x: 0.00016 * b.mass, y: 0 }); }
  await new Promise((resolve) => {
    let t0 = 0; let calm = 0; let moved = false;
    const step = (now) => {
      if (!t0) t0 = now; const el = now - t0;
      if (gust && el < 3000) for (const id of moving) { const b = bodies.get(id); if (b) M.Body.applyForce(b, b.position, { x: gust * b.plugin.area * 0.002 * 0.001 * (b.plugin.dens || 1), y: 0 }); }
      M.Engine.update(engine, 1000 / 60);
      let fast = 0;
      for (const id of moving) {
        const b = bodies.get(id); if (!b) continue;
        const o = { dx: b.position.x - b.plugin.cx, dy: b.position.y - b.plugin.cy, a: b.angle }; poses[id] = o;
        if (Math.abs(o.dx) > 3 || Math.abs(o.dy) > 3 || Math.abs(o.a) > 0.04) moved = true;
        fast = Math.max(fast, b.speed + Math.abs(b.angularSpeed) * 10);
      }
      onFrame(poses);
      // calm only counts once something has really moved, so a tower that is still deciding is not cut short
      calm = moved && fast < 0.3 ? calm + 1 : 0;
      // the fall always ends at rest: a hard stop only if it never settles
      if (calm > 28 || (!moved && el > 3200) || el > ms + 2200) resolve(); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  try { M.World.clear(engine.world); M.Engine.clear(engine); } catch { /* done */ }
  return poses;
}

function fallback(pieces, moving, c, onFrame, ms) {
  return new Promise((resolve) => {
    let t0 = 0; const poses = {};
    const step = (now) => {
      if (!t0) t0 = now; const t = Math.min(1, (now - t0) / (ms * 0.5)); const e = t * t;
      moving.forEach((id, i) => { poses[id] = { dx: (i % 2 ? 1 : -1) * c * 0.5 * e, dy: c * 0.3 * e * (1 + i * 0.2), a: (i % 2 ? 1 : -1) * 0.5 * e }; });
      onFrame(poses); if (t < 1) requestAnimationFrame(step); else resolve(poses);
    };
    requestAnimationFrame(step);
  });
}
