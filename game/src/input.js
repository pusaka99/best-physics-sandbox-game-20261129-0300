// Mouse and keyboard: toolbar clicks pick a tool, field clicks spawn or grab, keys drive the
// presets. The toolbar's button rectangles come from render.js so clicks and drawing agree.

import { FIELD } from './config.js';
import { buildBridge, buildPyramid, buildTower, buildWrecker, clearBodies, cycleGravity, eraseAt, grabbable, rainBalls, spawnAt } from './world.js';
import { toolbarButtons } from './render.js';

/** Convert a pointer event to logical field coordinates (the canvas is 1280x720 inside). */
export function toField(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

/** Wire the canvas and the keyboard to a world. Returns the live pointer state. */
export function attachInput(canvas, world) {
  const pointer = { x: 0, y: 0, down: false, grabbed: null, spawnCooldown: 0 };

  function inToolbar(pos) {
    return pos.x < FIELD.toolbarW;
  }

  function pickToolAt(pos) {
    for (const b of toolbarButtons()) {
      if (pos.x >= b.x && pos.x < b.x + b.w && pos.y >= b.y && pos.y < b.y + b.h) return b.id;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const pos = toField(canvas, event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    if (inToolbar(pos)) {
      const tool = pickToolAt(pos);
      if (tool) world.tool = tool;
      return;
    }
    if (world.tool === 'grab') {
      pointer.grabbed = grabbable(world, pos.x, pos.y);
    } else if (world.tool === 'erase') {
      eraseAt(world, pos.x, pos.y);
    } else {
      spawnAt(world, world.tool, pos.x, pos.y);
      pointer.spawnCooldown = 0.12;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const pos = toField(canvas, event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    if (!pointer.down) return;
    if (world.tool === 'erase') eraseAt(world, pos.x, pos.y);
  });

  function release() {
    pointer.down = false;
    pointer.grabbed = null;
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const toolKeys = { 1: 'grab', 2: 'ball', 3: 'bouncy', 4: 'heavy', 5: 'box', 6: 'plank', 7: 'chain', 8: 'erase' };
    if (toolKeys[event.key]) {
      world.tool = toolKeys[event.key];
      return;
    }
    if (key === ' ') {
      world.paused = !world.paused;
      event.preventDefault();
    } else if (key === 't') buildTower(world);
    else if (key === 'b') buildBridge(world);
    else if (key === 'w') buildWrecker(world);
    else if (key === 'r') rainBalls(world);
    else if (key === 'p') buildPyramid(world);
    else if (key === 'g') cycleGravity(world);
    else if (key === 'c') clearBodies(world);
    else if (key === 'arrowleft') world.wind = Math.max(-260, world.wind - 40);
    else if (key === 'arrowright') world.wind = Math.min(260, world.wind + 40);
    else if (key === 'arrowup' || key === 'arrowdown') world.wind = 0;
  });

  return pointer;
}

/**
 * Called once per step while the pointer drags a particle: pull it toward the cursor with a
 * spring, and write its previous position so it carries no fling velocity of its own — the
 * throw comes from the hand's own motion.
 */
export function applyGrab(pointer, dt) {
  const p = pointer.grabbed;
  if (p === null || !pointer.down) return;
  const stiffness = 0.35;
  const nx = p.x + (pointer.x - p.x) * stiffness;
  const ny = p.y + (pointer.y - p.y) * stiffness;
  p.px = p.x;
  p.py = p.y;
  p.x = nx;
  p.y = ny;
}

/** Drag-spawning while the pointer is held down with a spawn tool (a stream of balls). */
export function dragSpawn(pointer, world, dt) {
  if (!pointer.down || pointer.grabbed !== null) return;
  if (world.tool === 'grab' || world.tool === 'erase') return;
  pointer.spawnCooldown -= dt;
  if (pointer.spawnCooldown <= 0 && pointer.x > FIELD.toolbarW) {
    spawnAt(world, world.tool, pointer.x, pointer.y);
    pointer.spawnCooldown = 0.12;
  }
}
