import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';
import { GRID_H, GRID_W } from './jobs.js';
import { KINDS } from './kinds.js';

/**
 * The yard as rigid bodies. Bricks are matter.js blocks on a wooden table.
 * A breeze is a real sideways force. A narrow tower tips. A beam with only
 * one end on the bank rotates into the creek. Nothing here scores a win.
 */

const { Bodies, Body, Composite, Constraint, Events } = Matter;

const CELL = 48;
const TIP = 12;
const DROP = 0.42;
const STACK_FRAMES = 130;
const WIND_AT = 8;
const WIND = 0.00033;

function normTilt(radians) {
  let deg = (radians * 180) / Math.PI;
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;
  return deg;
}

function boot(job, { inset = 16 } = {}) {
  const worldH = GRID_H * CELL;
  const world = createWorld({
    width: GRID_W * CELL,
    height: worldH,
    gravity: 1,
    floor: false,
  });
  const engine = world.engine;
  engine.enableSleeping = false;
  engine.positionIterations = 18;
  engine.velocityIterations = 14;
  engine.constraintIterations = 6;
  const thick = 36;
  const ground = job.ground || [];
  for (let x = 0; x < GRID_W; x += 1) {
    if (!ground[x]) continue;
    const leftGap = x > 0 && !ground[x - 1];
    const rightGap = x < GRID_W - 1 && !ground[x + 1];
    const x0 = x * CELL + (leftGap ? inset : -1);
    const x1 = (x + 1) * CELL - (rightGap ? inset : -1);
    const w = Math.max(4, x1 - x0);
    const wall = world.addWall(x0 + w / 2, worldH + thick / 2 - 0.5, w, thick);
    wall.plugin = { ground: true };
  }
  world.addWall(-36, worldH / 2, 48, worldH * 4);
  world.addWall(GRID_W * CELL + 36, worldH / 2, 48, worldH * 4);
  const catcher = world.addWall(GRID_W * CELL / 2, worldH + CELL * 0.72, GRID_W * CELL + 120, 18);
  catcher.label = 'catcher';
  return { world, worldH };
}

function density(kind) {
  return kind.mass / (kind.w * kind.h * CELL * CELL);
}

/** Shared cells are split so two planks can share a pier without spawning inside each other. */
function resolveBoxes(pieces) {
  const boxes = pieces.map((piece) => {
    const kind = KINDS[piece.kind];
    return {
      piece,
      x0: piece.x,
      x1: piece.x + kind.w,
      y0: piece.y,
      y1: piece.y + kind.h,
    };
  });
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const ox0 = Math.max(a.x0, b.x0);
      const ox1 = Math.min(a.x1, b.x1);
      const oy0 = Math.max(a.y0, b.y0);
      const oy1 = Math.min(a.y1, b.y1);
      if (ox1 - ox0 < 0.08 || oy1 - oy0 < 0.08) continue;
      const mid = (ox0 + ox1) / 2;
      if (a.x0 <= b.x0) {
        a.x1 = Math.min(a.x1, mid - 0.03);
        b.x0 = Math.max(b.x0, mid + 0.03);
      } else {
        b.x1 = Math.min(b.x1, mid - 0.03);
        a.x0 = Math.max(a.x0, mid + 0.03);
      }
      if (a.x1 - a.x0 < 0.35) a.x1 = a.x0 + 0.35;
      if (b.x1 - b.x0 < 0.35) b.x0 = b.x1 - 0.35;
    }
  }
  return boxes;
}

function footprint(cx, cy, w, h) {
  let x = cx - w / 2;
  let y = cy - h / 2;
  const minY = cy < 0.25 ? -0.9 : 0;
  x = Math.min(GRID_W - w, Math.max(0, x));
  y = Math.min(GRID_H - h, Math.max(minY, y));
  return { x, y };
}

function poseFrom(body, worldH) {
  const plugin = body.plugin || {};
  const w = plugin.w || 1;
  const h = plugin.h || 1;
  const cx = body.position.x / CELL;
  const cy = (worldH - body.position.y) / CELL;
  const foot = footprint(cx, cy, w, h);
  return {
    id: plugin.id,
    kind: plugin.kind,
    turn: plugin.turn || 0,
    x: foot.x,
    y: foot.y,
    tilt: normTilt(body.angle),
  };
}

function woodOptions(kind, extra = {}) {
  return {
    friction: 0.92,
    frictionStatic: 2,
    restitution: 0.01,
    frictionAir: 0.02,
    density: density(kind),
    chamfer: { radius: 3 },
    ...extra,
  };
}

function addBody(world, body) {
  Composite.add(world.world, body);
  return body;
}

function spawnBox(box, world, worldH, extra = {}) {
  const { piece } = box;
  const kind = KINDS[piece.kind];
  const x0 = box.x0 * CELL + 0.7;
  const x1 = box.x1 * CELL - 0.7;
  const y0 = box.y0 * CELL + 0.7;
  const y1 = box.y1 * CELL - 0.7;
  const w = Math.max(8, x1 - x0);
  const h = Math.max(8, y1 - y0);
  const cx = (x0 + x1) / 2;
  const cy = worldH - (y0 + y1) / 2;
  let body;
  if (piece.kind === 'wheel') {
    body = Bodies.circle(cx, cy, Math.min(w, h) / 2, {
      friction: 0.9,
      frictionStatic: 0.9,
      restitution: 0.04,
      frictionAir: 0.01,
      density: density(kind),
      ...extra,
    });
  } else if (piece.kind === 'ramp') {
    const low = h * 0.14;
    const verts = piece.turn === 1
      ? [{ x: -w / 2, y: h / 2 }, { x: w / 2, y: h / 2 }, { x: w / 2, y: -h / 2 }, { x: -w / 2, y: h / 2 - low }]
      : [{ x: -w / 2, y: h / 2 }, { x: w / 2, y: h / 2 }, { x: w / 2, y: h / 2 - low }, { x: -w / 2, y: -h / 2 }];
    body = Bodies.fromVertices(cx, cy, [verts], {
      friction: 0.3,
      frictionStatic: 0.35,
      restitution: 0.01,
      frictionAir: 0.01,
      density: density(kind),
      ...extra,
    });
  } else if (piece.kind === 'arch') {
    const postW = CELL * 0.9;
    const postH = CELL * 0.9;
    const left = Bodies.rectangle(cx - CELL, cy + CELL * 0.46, postW, postH, { density: density(kind) });
    const right = Bodies.rectangle(cx + CELL, cy + CELL * 0.46, postW, postH, { density: density(kind) });
    const top = Bodies.rectangle(cx, cy - CELL * 0.46, CELL * 2.85, postH, { density: density(kind) });
    body = Body.create({
      parts: [left, right, top],
      friction: 0.9,
      frictionStatic: 1.4,
      restitution: 0.02,
      frictionAir: 0.02,
      ...extra,
    });
  } else {
    body = Bodies.rectangle(cx, cy, w, h, woodOptions(kind, extra));
  }
  body.plugin = {
    id: piece.id,
    kind: piece.kind,
    turn: piece.turn || 0,
    w: kind.w,
    h: kind.h,
  };
  return addBody(world, body);
}

function spawnFixed(job, world, worldH) {
  for (const piece of job.fixed || []) {
    const kind = KINDS[piece.kind];
    if (!kind) continue;
    spawnBox({
      piece,
      x0: piece.x,
      x1: piece.x + kind.w,
      y0: piece.y,
      y1: piece.y + kind.h,
    }, world, worldH, { isStatic: true });
  }
}

function startOf(body, worldH) {
  return {
    cx: body.position.x / CELL,
    cy: (worldH - body.position.y) / CELL,
  };
}

function problem(body, start, worldH) {
  const tilt = Math.abs(normTilt(body.angle));
  const cy = (worldH - body.position.y) / CELL;
  const drop = start.cy - cy;
  const slide = Math.abs(body.position.x / CELL - start.cx);
  if (drop > DROP) return 'dropped';
  if (tilt > TIP) return 'tipped';
  if (slide > 0.75 && tilt > 6) return 'tipped';
  return null;
}

function record(bodies, worldH) {
  return bodies.map((body) => poseFrom(body, worldH));
}

function listen(world, impacts, frameOf) {
  return world.onContact((pair) => {
    const a = pair.bodyA;
    const b = pair.bodyB;
    if (a.isStatic && b.isStatic) return;
    if (a.label === 'catcher' || b.label === 'catcher') return;
    const rel = Math.hypot((a.velocity?.x || 0) - (b.velocity?.x || 0), (a.velocity?.y || 0) - (b.velocity?.y || 0));
    if (rel < 0.08) return;
    const frame = frameOf();
    if (frame < 4) return;
    const prev = impacts.at(-1);
    if (prev && frame - prev.frame < 5) return;
    if (impacts.length >= 10) return;
    impacts.push({ frame, strength: Math.max(0.2, Math.min(1, rel / 1.4)) });
  });
}

function runFrames(world, count, each) {
  for (let i = 0; i < count; i += 1) {
    each?.(i);
    world.step(1000 / 60);
  }
}

function emptyResult(pieces) {
  return {
    failed: null,
    actorHint: null,
    fallenIds: [],
    frames: [{ pieces: pieces.map((piece) => ({ ...piece, tilt: 0 })), actors: [] }],
    impacts: [],
  };
}

function simulateStack(job, pieces) {
  if (!pieces.length) {
    if (job.cart) {
      return {
        failed: 'actor',
        actorHint: job.hint.actor || job.hint.goal,
        fallenIds: [],
        frames: [{ pieces: [], actors: [{ kind: 'cart', x: job.cart.from, y: 0, fell: true }] }],
        impacts: [],
      };
    }
    return emptyResult(pieces);
  }
  const { world, worldH } = boot(job);
  const impacts = [];
  let frame = 0;
  const unlisten = listen(world, impacts, () => frame);
  spawnFixed(job, world, worldH);
  const bodies = resolveBoxes(pieces).map((box) => spawnBox(box, world, worldH));
  const starts = new Map(bodies.map((body) => [body.plugin.id, startOf(body, worldH)]));
  let wind = 0;
  const blow = () => {
    if (!wind) return;
    for (const body of bodies) body.force.x += body.mass * wind;
  };
  Events.on(world.engine, 'beforeUpdate', blow);
  const breeze = job.breeze || 0;
  const frames = [];
  const cartHome = job.cart ? [{ kind: 'cart', x: job.cart.from, y: 0 }] : [];
  let failedEarly = null;
  try {
    for (let i = 0; i < STACK_FRAMES; i += 1) {
      frame = i;
      if (i === WIND_AT) {
        for (const body of bodies) {
          const hit = problem(body, starts.get(body.plugin.id), worldH);
          if (hit) failedEarly = 'dropped';
        }
        wind = breeze * WIND;
      }
      frames.push({ pieces: record(bodies, worldH), actors: cartHome });
      world.step(1000 / 60);
    }
    frames.push({ pieces: record(bodies, worldH), actors: cartHome });
    const fallenIds = [];
    let failed = failedEarly;
    for (const body of bodies) {
      const hit = problem(body, starts.get(body.plugin.id), worldH);
      if (!hit) continue;
      fallenIds.push(body.plugin.id);
      if (!failed) failed = breeze > 0 && !failedEarly && hit === 'tipped' ? 'tipped' : 'dropped';
    }
    let actorHint = null;
    if (!failed && job.cart) {
      const cart = rollCart(job, world, worldH, bodies, frames.at(-1).pieces);
      frames.push(...cart.frames);
      if (!cart.ok) {
        failed = 'actor';
        actorHint = job.hint.actor || job.hint.goal;
      }
    }
    return { failed, actorHint, fallenIds, frames, impacts };
  } finally {
    unlisten();
    Events.off(world.engine, 'beforeUpdate', blow);
    world.destroy();
  }
}

function surfaceAt(job, worldH, bodies, xPx) {
  let height = null;
  const col = Math.min(GRID_W - 1, Math.max(0, Math.floor(xPx / CELL)));
  if (job.ground?.[col]) height = 0;
  for (const body of bodies) {
    if (!body?.bounds || body.label === 'catcher') continue;
    if (xPx < body.bounds.min.x + 1 || xPx > body.bounds.max.x - 1) continue;
    const top = (worldH - body.bounds.min.y) / CELL;
    if (top < -0.2) continue;
    height = height == null ? top : Math.max(height, top);
  }
  return height;
}

function rollCart(job, world, worldH, bodies, settled) {
  const frames = [];
  let y = surfaceAt(job, worldH, bodies, job.cart.from * CELL) ?? 0;
  let ok = true;
  const steps = 56;
  const span = job.cart.to - job.cart.from;
  for (let i = 0; i <= steps; i += 1) {
    const x = job.cart.from + (span * i) / steps;
    const height = surfaceAt(job, worldH, bodies, x * CELL);
    let fell = false;
    if (height == null || y - height > 1.25) {
      ok = false;
      fell = true;
      y -= 0.18;
    } else {
      y += (height - y) * 0.5;
    }
    frames.push({
      pieces: settled.map((piece) => ({ ...piece })),
      actors: [{ kind: 'cart', x, y: Math.max(-0.7, y), fell }],
    });
    if (fell && y < -0.55) break;
  }
  return { ok, frames };
}

function findArm(job, pieces) {
  const post = (job.fixed || []).find((piece) => piece.kind === 'post');
  if (!post) return null;
  const top = post.y + KINDS.post.h;
  return pieces.find((piece) => {
    const kind = KINDS[piece.kind];
    if (!kind || (piece.kind !== 'long' && piece.kind !== 'beam' && piece.kind !== 'plank')) return false;
    if (piece.y !== top) return false;
    return piece.x < post.x + KINDS.post.w && piece.x + kind.w > post.x;
  }) || null;
}

function simulateCrane(job, pieces) {
  const armPiece = findArm(job, pieces);
  if (!armPiece) {
    const settled = simulateStack({ ...job, crane: null, breeze: 0 }, pieces);
    return {
      ...settled,
      failed: settled.failed || 'actor',
      actorHint: settled.failed ? null : 'arm',
    };
  }
  const { world, worldH } = boot(job, { inset: 4 });
  const impacts = [];
  let frame = 0;
  const unlisten = listen(world, impacts, () => frame);
  const postPiece = (job.fixed || []).find((piece) => piece.kind === 'post');
  const post = Bodies.rectangle(3.5 * CELL, worldH - CELL, 18, 2 * CELL, {
    isStatic: true,
    friction: 0.4,
    collisionFilter: { group: -4 },
  });
  addBody(world, post);
  const armKind = KINDS[armPiece.kind];
  const parts = [
    Bodies.rectangle(
      (armPiece.x + armKind.w / 2) * CELL,
      worldH - (armPiece.y + armKind.h / 2) * CELL,
      armKind.w * CELL - 2,
      armKind.h * CELL - 2,
      { density: density(armKind) },
    ),
  ];
  parts[0].plugin = { id: armPiece.id, kind: armPiece.kind, turn: 0, w: armKind.w, h: armKind.h };
  const riders = pieces.filter((piece) => piece !== armPiece && stacksOn(piece, armPiece));
  for (const piece of riders) {
    const kind = KINDS[piece.kind];
    const part = Bodies.rectangle(
      (piece.x + kind.w / 2) * CELL,
      worldH - (piece.y + kind.h / 2) * CELL,
      kind.w * CELL - 4,
      kind.h * CELL - 4,
      { density: density(kind) },
    );
    part.plugin = { id: piece.id, kind: piece.kind, turn: piece.turn || 0, w: kind.w, h: kind.h };
    parts.push(part);
  }
  const loose = pieces.filter((piece) => piece !== armPiece && !riders.includes(piece));
  const lever = Body.create({
    parts,
    frictionAir: 0.08,
    friction: 0.7,
    collisionFilter: { group: -4 },
  });
  addBody(world, lever);
  const fulcrum = { x: (postPiece.x + 0.5) * CELL, y: worldH - (postPiece.y + KINDS.post.h) * CELL };
  Composite.add(world.world, Constraint.create({
    bodyA: post,
    pointA: { x: fulcrum.x - post.position.x, y: fulcrum.y - post.position.y },
    bodyB: lever,
    pointB: { x: fulcrum.x - lever.position.x, y: fulcrum.y - lever.position.y },
    length: 0,
    stiffness: 1,
    damping: 0.5,
  }));
  const bucketMass = 1.35;
  const bucketLever = 72;
  const bucket = Bodies.circle(fulcrum.x + bucketLever, fulcrum.y + 10, 13, {
    density: bucketMass / (Math.PI * 13 * 13),
    frictionAir: 0.02,
    collisionFilter: { group: -4 },
    label: 'bucket',
  });
  addBody(world, bucket);
  Composite.add(world.world, Constraint.create({
    bodyA: lever,
    pointA: { x: fulcrum.x + bucketLever - lever.position.x, y: fulcrum.y - lever.position.y },
    bodyB: bucket,
    pointB: { x: 0, y: -8 },
    length: 18,
    stiffness: 0.7,
    damping: 0.2,
  }));
  const looseBodies = resolveBoxes(loose).map((box) => spawnBox(box, world, worldH));
  const tracked = [...parts, ...looseBodies];
  const frames = [];
  let maxTilt = 0;
  try {
    for (let i = 0; i < 150; i += 1) {
      frame = i;
      world.step(1000 / 60);
      maxTilt = Math.max(maxTilt, Math.abs(normTilt(lever.angle)));
      const bucketPose = {
        kind: 'bucket',
        x: bucket.position.x / CELL,
        y: (worldH - bucket.position.y) / CELL,
      };
      frames.push({ pieces: record(tracked, worldH), actors: [bucketPose] });
    }
    const balanced = maxTilt < 14;
    return {
      failed: balanced ? null : 'actor',
      actorHint: balanced ? null : 'balance',
      fallenIds: balanced ? [] : tracked.map((body) => body.plugin.id),
      frames,
      impacts,
    };
  } finally {
    unlisten();
    world.destroy();
  }
}

function stacksOn(piece, arm) {
  const kind = KINDS[piece.kind];
  const armKind = KINDS[arm.kind];
  if (!kind || !armKind) return false;
  if (piece.y < arm.y + armKind.h - 0.1) return false;
  const left = Math.max(piece.x, arm.x);
  const right = Math.min(piece.x + kind.w, arm.x + armKind.w);
  return right - left > 0.2;
}

function simulateMarble(job, pieces) {
  const { world, worldH } = boot(job, { inset: 2 });
  const impacts = [];
  let frame = 0;
  const unlisten = listen(world, impacts, () => frame);
  world.engine.gravity.x = 0.08;
  spawnFixed(job, world, worldH);
  const bodies = resolveBoxes(pieces).map((box) => spawnBox(box, world, worldH));
  const hasRamp = pieces.some((piece) => piece.kind === 'ramp');
  const ball = Bodies.circle(job.marble.x * CELL, worldH - (job.marble.y + 0.28) * CELL, 11, {
    friction: 0.04,
    frictionStatic: 0.5,
    restitution: 0.12,
    frictionAir: 0.001,
    density: 0.003,
    label: 'marble',
  });
  addBody(world, ball);
  const cupX = 7.15 * CELL;
  addBody(world, Bodies.rectangle(cupX, worldH - 10, 8, 30, { isStatic: true, friction: 0.6, label: 'cup' }));
  let hitRamp = false;
  const stopRamp = world.onContact((pair) => {
    const names = [pair.bodyA.label, pair.bodyB.label];
    if (!names.includes('marble')) return;
    const other = pair.bodyA.label === 'marble' ? pair.bodyB : pair.bodyA;
    if (other.plugin?.kind === 'ramp') hitRamp = true;
  });
  const frames = [];
  try {
    for (let i = 0; i < 200; i += 1) {
      frame = i;
      if (hasRamp && i < 28) ball.force.x += ball.mass * 0.0011;
      world.step(1000 / 60);
      frames.push({
        pieces: record(bodies, worldH),
        actors: [{
          kind: 'marble',
          x: ball.position.x / CELL,
          y: (worldH - ball.position.y) / CELL,
        }],
      });
    }
    const reached = ball.position.x / CELL >= 6.55 && hitRamp;
    const fallenIds = [];
    if (!reached) {
      /* The ramp itself may sit; the miss is the marble, not a fallen brick. */
    }
    return {
      failed: reached ? null : 'actor',
      actorHint: reached ? null : (job.hint.actor || 'slope'),
      fallenIds,
      frames,
      impacts,
    };
  } finally {
    stopRamp();
    unlisten();
    world.destroy();
  }
}

function findVehicle(pieces) {
  const wheels = pieces.filter((piece) => piece.kind === 'wheel');
  const beds = pieces.filter((piece) => piece.kind === 'beam' || piece.kind === 'long');
  for (const bed of beds) {
    const width = KINDS[bed.kind].w;
    let under = true;
    for (let x = bed.x; x < bed.x + width; x += 1) {
      if (!wheels.some((wheel) => wheel.x === x && wheel.y + 1 === bed.y)) under = false;
    }
    if (under && width >= 2) {
      return {
        bed,
        wheels: wheels.filter((wheel) => wheel.y + 1 === bed.y && wheel.x >= bed.x && wheel.x < bed.x + width),
      };
    }
  }
  return null;
}

function simulateWheels(job, pieces) {
  const vehicle = findVehicle(pieces);
  if (!vehicle) {
    const settled = simulateStack({ ...job, wheels: null }, pieces);
    return {
      ...settled,
      failed: settled.failed || 'actor',
      actorHint: settled.failed ? null : (job.hint.actor || 'wheels'),
    };
  }
  const { world, worldH } = boot(job, { inset: 2 });
  const impacts = [];
  let frame = 0;
  const unlisten = listen(world, impacts, () => frame);
  const riders = new Set([vehicle.bed.id, ...vehicle.wheels.map((wheel) => wheel.id)]);
  const loose = pieces.filter((piece) => !riders.has(piece.id));
  const bodies = [];
  let bedBody = null;
  const wheelBodies = [];
  for (const box of resolveBoxes(pieces.filter((piece) => riders.has(piece.id)))) {
    const body = spawnBox(box, world, worldH);
    bodies.push(body);
    if (box.piece.id === vehicle.bed.id) bedBody = body;
    if (box.piece.kind === 'wheel') wheelBodies.push(body);
  }
  for (const box of resolveBoxes(loose)) bodies.push(spawnBox(box, world, worldH));
  for (const wheel of wheelBodies) {
    Composite.add(world.world, Constraint.create({
      bodyA: bedBody,
      bodyB: wheel,
      pointA: {
        x: wheel.position.x - bedBody.position.x,
        y: wheel.position.y - bedBody.position.y,
      },
      length: 0,
      stiffness: 0.9,
      damping: 0.06,
    }));
  }
  const goal = job.wheels.to;
  let reached = false;
  const drive = () => {
    if (!bedBody) return;
    const origin = bedBody.position.x / CELL - KINDS[vehicle.bed.kind].w / 2;
    if (origin >= goal - 0.05) {
      reached = true;
      Body.setVelocity(bedBody, { x: 0, y: bedBody.velocity.y });
      for (const wheel of wheelBodies) Body.setAngularVelocity(wheel, 0);
      return;
    }
    for (const wheel of wheelBodies) Body.setAngularVelocity(wheel, 0.18);
  };
  Events.on(world.engine, 'beforeUpdate', drive);
  const frames = [];
  try {
    for (let i = 0; i < 170; i += 1) {
      frame = i;
      world.step(1000 / 60);
      frames.push({ pieces: record(bodies, worldH), actors: [] });
      if (reached && i > 20) {
        /* Park. A few more frames let the wheels stop. */
        if (i > frame + 12) break;
      }
    }
    // One extra settle after the motor stops, so the cart rests.
    if (reached) {
      for (let i = 0; i < 12; i += 1) {
        world.step(1000 / 60);
        frames.push({ pieces: record(bodies, worldH), actors: [] });
      }
    }
    return {
      failed: reached ? null : 'actor',
      actorHint: reached ? null : (job.hint.actor || 'wheels'),
      fallenIds: [],
      frames,
      impacts,
    };
  } finally {
    unlisten();
    Events.off(world.engine, 'beforeUpdate', drive);
    world.destroy();
  }
}

export function simulate(job, pieces) {
  if (!job) return emptyResult(pieces);
  if (job.crane) return simulateCrane(job, pieces);
  if (job.marble) return simulateMarble(job, pieces);
  if (job.wheels) return simulateWheels(job, pieces);
  return simulateStack(job, pieces);
}
