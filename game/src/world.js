// The game state: the bodies in the yard, the static segments they rest on, the presets,
// the scoring, and one fixed step of the world. Physics lives in physics.js; this file
// decides what exists and what counts.

import { FIELD, GRAVITY, STEP, TOOLS } from './config.js';
import { collideParticles, collideSegments, createParticle, integrate, makeBall, makeBox, makeChain, makePlank, makeWrecker, solveConstraints } from './physics.js';
import { createRandom, pick, range } from './random.js';

/** The static scenery: floor, side walls, a ramp on the left and a platform on the right. */
export function baseSegments() {
  const t = FIELD.toolbarW;
  const w = FIELD.width;
  const g = FIELD.groundY;
  return [
    { x1: t, y1: g, x2: w, y2: g }, // floor
    { x1: t, y1: 0, x2: t, y2: g }, // left wall (toolbar edge)
    { x1: w, y1: 0, x2: w, y2: g }, // right wall
    { x1: t, y1: g, x2: t + 170, y2: g - 110 }, // ramp
    { x1: 980, y1: 560, x2: 1220, y2: 560 }, // high platform (the tower's perch)
  ];
}

/** A fresh world: empty yard, normal gravity, grab tool, no score. */
export function createWorld(seed) {
  return {
    seed,
    random: createRandom(seed),
    bodies: [],
    segments: baseSegments(),
    gravityName: 'normal',
    wind: 0,
    paused: false,
    time: 0,
    score: 0,
    best: 0,
    tool: 'grab',
    // Bodies that started on the platform, watched for the topple score.
    watched: new Set(),
    message: '',
    messageUntil: 0,
  };
}

/** All the particles and constraints of every body, flattened for the solver. */
function gather(world) {
  const particles = [];
  const constraints = [];
  for (const body of world.bodies) {
    particles.push(...body.particles);
    constraints.push(...body.constraints);
  }
  return { particles, constraints };
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

/** Drop every dynamic body; the scenery stays. */
export function clearBodies(world) {
  world.bodies = [];
  world.watched.clear();
  world.score = 0;
  world.message = 'Yard cleared';
  world.messageUntil = world.time + 1.5;
}

/** Stack `rows` of crates on the high platform, each row one crate narrower. */
export function buildTower(world, rows = 5) {
  const baseY = 560;
  const crate = 52;
  let placed = 0;
  for (let row = 0; row < rows; row += 1) {
    const count = rows - row;
    const y = baseY - crate / 2 - row * (crate + 1);
    for (let i = 0; i < count; i += 1) {
      const x = 1100 - ((count - 1) * (crate + 2)) / 2 + i * (crate + 2);
      const body = addBody(world, makeBox(x, y, crate, crate, 0, 'wood'));
      world.watched.add(body);
      placed += 1;
    }
  }
  world.message = `Tower built: ${placed} crates`;
  world.messageUntil = world.time + 2;
}

/** A plank bridge between two posts, with a chain hanging underneath its middle. */
export function buildBridge(world) {
  const y = 470;
  // The deck beams the planks rest on: without them the planks would fall straight through.
  if (!world.bridgeSupports) {
    world.segments.push({ x1: 448, y1: y + 8, x2: 812, y2: y + 8 });
    world.bridgeSupports = true;
  }
  const postL = addBody(world, makeBox(430, FIELD.groundY - 70, 46, 140, 0, 'metal'));
  const postR = addBody(world, makeBox(830, FIELD.groundY - 70, 46, 140, 0, 'metal'));
  postL.particles.forEach((p) => { p.invMass = 0; });
  postR.particles.forEach((p) => { p.invMass = 0; });
  for (let i = 0; i < 5; i += 1) {
    const x = 480 + i * 72;
    addBody(world, makePlank(x, y, 76, 0, 'wood'));
  }
  addBody(world, makeChain(630, y - 6, 5, 15));
  world.message = 'Bridge built: walk the planks, swing the chain';
  world.messageUntil = world.time + 2;
}

/** A wrecking ball on a long chain, pulled aside and let go. */
export function buildWrecker(world, anchorX = 640, pullX = 420) {
  const wrecker = addBody(world, makeWrecker(anchorX, 60, 300, 34));
  // Lay the whole chain along the line from its anchor toward the pulled-aside ball, so no
  // link starts stretched: the ball hangs out to the side and swings back on its own.
  const anchor = wrecker.particles[0];
  const target = { x: pullX, y: 60 + (wrecker.particles.length - 1) * 16 };
  const dx = target.x - anchor.x;
  const dy = target.y - anchor.y;
  const len = Math.hypot(dx, dy);
  for (let i = 1; i < wrecker.particles.length; i += 1) {
    const p = wrecker.particles[i];
    p.x = anchor.x + (dx / len) * i * 16;
    p.y = anchor.y + (dy / len) * i * 16;
    p.px = p.x;
    p.py = p.y;
  }
  world.message = 'Wrecker ready: grab the ball and let go';
  world.messageUntil = world.time + 2;
}

/** A pyramid of crates on the floor, plus a bouncy ball to start the fun. */
export function buildPyramid(world) {
  const crate = 56;
  for (let row = 0; row < 4; row += 1) {
    const count = 4 - row;
    const y = FIELD.groundY - crate / 2 - row * (crate + 1);
    for (let i = 0; i < count; i += 1) {
      const x = 900 - ((count - 1) * (crate + 2)) / 2 + i * (crate + 2);
      addBody(world, makeBox(x, y, crate, crate, 0, 'wood'));
    }
  }
  addBody(world, makeBall(300, 200, 26, 'rubber'));
  world.message = 'Pyramid stacked';
  world.messageUntil = world.time + 2;
}

/** Rain: a shower of light balls in three colours from the top of the yard. */
export function rainBalls(world, count = 14) {
  const colours = ['ball', 'rubber', 'glass'];
  for (let i = 0; i < count; i += 1) {
    const x = range(world.random, 220, 1220);
    const y = range(world.random, 40, 180);
    const r = range(world.random, 12, 26);
    addBody(world, makeBall(x, y, r, pick(world.random, colours)));
  }
  world.message = `${count} balls incoming`;
  world.messageUntil = world.time + 1.5;
}

/** What a click in the field does with the current tool. */
export function spawnAt(world, tool, x, y) {
  const r = world.random;
  switch (tool) {
    case 'ball':
      return addBody(world, makeBall(x, y, range(r, 14, 24), pick(r, ['ball', 'ball', 'glass'])));
    case 'bouncy':
      return addBody(world, makeBall(x, y, range(r, 16, 24), 'rubber'));
    case 'heavy':
      return addBody(world, makeBall(x, y, range(r, 26, 34), 'heavy', true));
    case 'box':
      return addBody(world, makeBox(x, y, range(r, 44, 64), range(r, 44, 64), range(r, -0.4, 0.4), 'wood'));
    case 'plank':
      return addBody(world, makePlank(x, y, range(r, 110, 170), range(r, -0.5, 0.5), 'wood'));
    case 'chain':
      return addBody(world, makeChain(x, y, 6, 15));
    default:
      return null;
  }
}

/** Remove the body whose particle is closest to (x, y), when it is close enough. */
export function eraseAt(world, x, y) {
  let bestBody = null;
  let bestDist = 46;
  for (const body of world.bodies) {
    for (const p of body.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        bestBody = body;
      }
    }
  }
  if (bestBody === null) return false;
  world.bodies = world.bodies.filter((b) => b !== bestBody);
  world.watched.delete(bestBody);
  return true;
}

/** The nearest particle to (x, y) within reach, for grabbing. */
export function grabbable(world, x, y) {
  let best = null;
  let bestDist = 48;
  for (const body of world.bodies) {
    for (const p of body.particles) {
      if (p.invMass === 0) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
  }
  return best;
}

/** Cycle gravity normal -> low -> zero -> normal. */
export function cycleGravity(world) {
  world.gravityName = world.gravityName === 'normal' ? 'low' : world.gravityName === 'low' ? 'zero' : 'normal';
  world.message = `Gravity: ${world.gravityName}`;
  world.messageUntil = world.time + 1.5;
}

/** One fixed step: integrate, solve, collide, then score the topple. */
export function stepWorld(world, dt = STEP) {
  if (world.paused) return;
  world.time += dt;
  const { particles, constraints } = gather(world);
  const g = GRAVITY[world.gravityName];
  integrate(particles, world.wind, g);
  solveConstraints(constraints);
  collideParticles(particles);
  collideSegments(particles, world.segments);
  // A watched crate scores once it leaves its platform: below it or off its ends.
  for (const body of [...world.watched]) {
    const centre = body.particles.reduce((s, p) => s + p.y, 0) / body.particles.length;
    const cx = body.particles.reduce((s, p) => s + p.x, 0) / body.particles.length;
    if (centre > 580 || cx < 960 || cx > 1240) {
      world.watched.delete(body);
      world.score += 10;
      if (world.score > world.best) world.best = world.score;
    }
  }
}

/** The tool names, in toolbar order, for the renderer and the input handler. */
export function toolList() {
  return TOOLS.map((t) => t.id);
}
