// Verlet particle physics: points with a previous position, distance constraints between
// them, and static line segments for the floor, walls, ramps and platforms. Balls are one
// particle with a radius; boxes are four corner particles held square by six constraints;
// planks are two particles with one stiff constraint; chains are a run of particles.
// Nothing here knows about the game: world.js builds bodies out of these pieces.

import { BOUNCE, DRAG, ITERATIONS, STEP, SURFACE_FRICTION } from './config.js';

/** A point mass. `invMass` 0 pins it in place; `radius` is its collision size. */
export function createParticle(x, y, radius, invMass) {
  return { x, y, px: x, py: y, radius, invMass, bounce: 0.3 };
}

/** A distance constraint between two particles; `stiffness` 1 is perfectly rigid. */
export function createConstraint(a, b, stiffness) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiffness };
}

/** One verlet step for every particle: velocity is (now - before), gravity pulls it down. */
export function integrate(particles, gravityX, gravityY) {
  const dt2 = STEP * STEP;
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.invMass === 0) {
      p.px = p.x;
      p.py = p.y;
      continue;
    }
    const vx = (p.x - p.px) * DRAG;
    const vy = (p.y - p.py) * DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + gravityX * dt2;
    p.y += vy + gravityY * dt2;
  }
}

/** Pull every constraint back toward its rest length, split by inverse mass. */
export function solveConstraints(constraints, iterations = ITERATIONS) {
  for (let pass = 0; pass < iterations; pass += 1) {
    for (let i = 0; i < constraints.length; i += 1) {
      const c = constraints[i];
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0) continue;
      const diff = ((dist - c.rest) / dist) * c.stiffness;
      const wSum = c.a.invMass + c.b.invMass;
      if (wSum === 0) continue;
      const aShare = (c.a.invMass / wSum) * diff;
      const bShare = (c.b.invMass / wSum) * diff;
      c.a.x += dx * aShare;
      c.a.y += dy * aShare;
      c.b.x -= dx * bShare;
      c.b.y -= dy * bShare;
    }
  }
}

/** Push overlapping particles apart; the lighter one moves the most. */
export function collideParticles(particles) {
  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      const minDist = a.radius + b.radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq === 0 || distSq >= minDist * minDist) continue;
      const dist = Math.sqrt(distSq);
      const overlap = (minDist - dist) / dist;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const aShare = (a.invMass / wSum) * overlap;
      const bShare = (b.invMass / wSum) * overlap;
      a.x -= dx * aShare;
      a.y -= dy * aShare;
      b.x += dx * bShare;
      b.y += dy * bShare;
    }
  }
}

/**
 * Keep a particle out of a static segment: push it to `radius` from the line, kill the
 * velocity into the surface, and bleed off sideways speed as friction. Returns true on contact.
 */
export function collideSegment(p, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return false;
  let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  let nx = p.x - cx;
  let ny = p.y - cy;
  const dist = Math.hypot(nx, ny);
  if (dist >= p.radius) return false;
  if (dist === 0) {
    nx = -dy;
    ny = dx;
    const n = Math.hypot(nx, ny);
    nx /= n;
    ny /= n;
  } else {
    nx /= dist;
    ny /= dist;
  }
  p.x = cx + nx * p.radius;
  p.y = cy + ny * p.radius;
  // Velocity into the surface bounces back at the particle's restitution; the rest is friction.
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const vn = vx * nx + vy * ny;
  if (vn < 0) {
    const tx = -ny;
    const ty = nx;
    const vt = (vx * tx + vy * ty) * SURFACE_FRICTION;
    const bounceVn = -vn * p.bounce;
    p.px = p.x - (tx * vt + nx * bounceVn);
    p.py = p.y - (ty * vt + ny * bounceVn);
  }
  return true;
}

/** Run every particle against every static segment. */
export function collideSegments(particles, segments) {
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.invMass === 0) continue;
    for (let s = 0; s < segments.length; s += 1) collideSegment(p, segments[s]);
  }
}

// ---- body builders: each returns { kind, particles, constraints, ... } ----

/** A single ball. `material` picks its bounce and colour; `heavy` doubles its mass. */
export function makeBall(x, y, radius, material, heavy = false) {
  const p = createParticle(x, y, radius, heavy ? 1 / 4 : 1);
  p.bounce = BOUNCE[material] ?? 0.3;
  return { kind: 'ball', material, heavy, particles: [p], constraints: [] };
}

/** A box: four corner particles, four edges and two diagonals so it stays square. */
export function makeBox(x, y, w, h, angle, material) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([cx, cy]) => createParticle(x + cx * cos - cy * sin, y + cx * sin + cy * cos, Math.min(w, h) * 0.22, 1 / 2));
  for (const p of corners) p.bounce = BOUNCE[material] ?? 0.25;
  const c = (a, b) => createConstraint(corners[a], corners[b], 1);
  const constraints = [c(0, 1), c(1, 2), c(2, 3), c(3, 0), c(0, 2), c(1, 3)];
  return { kind: 'box', material, w, h, particles: corners, constraints };
}

/** A beam: two end particles and one stiff constraint, drawn as a thick line. */
export function makePlank(x, y, length, angle, material) {
  const dx = (Math.cos(angle) * length) / 2;
  const dy = (Math.sin(angle) * length) / 2;
  const a = createParticle(x - dx, y - dy, 7, 1 / 2);
  const b = createParticle(x + dx, y + dy, 7, 1 / 2);
  a.bounce = BOUNCE[material] ?? 0.25;
  b.bounce = BOUNCE[material] ?? 0.25;
  return { kind: 'plank', material, length, particles: [a, b], constraints: [createConstraint(a, b, 1)] };
}

/**
 * A chain hanging from a pinned top particle: `links` free particles below it, each joined
 * to the one above. The top particle never moves, so the chain swings from its anchor.
 */
export function makeChain(x, y, links, spacing, weightRadius = 14) {
  const particles = [createParticle(x, y, 4, 0)];
  for (let i = 1; i <= links; i += 1) particles.push(createParticle(x, y + i * spacing, i === links ? weightRadius : 4, 1));
  const constraints = [];
  for (let i = 0; i < particles.length - 1; i += 1) constraints.push(createConstraint(particles[i], particles[i + 1], 1));
  return { kind: 'chain', material: 'metal', particles, constraints };
}

/** A wrecking ball: a pinned anchor, a chain, and a heavy ball at its end. */
export function makeWrecker(x, y, chainLen, ballRadius) {
  const chain = makeChain(x, y, Math.max(2, Math.round(chainLen / 16)), 16);
  const end = chain.particles[chain.particles.length - 1];
  end.radius = ballRadius;
  end.invMass = 1 / 6;
  end.bounce = BOUNCE.heavy;
  chain.kind = 'wrecker';
  return chain;
}
