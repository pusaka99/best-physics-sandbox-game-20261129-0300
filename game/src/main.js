// Boot: one canvas, one world, a fixed-step loop. With ?shot=<scene>&seed=<n> in the URL
// it stages that scene once and draws a single frame, for screenshots; otherwise it plays.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createWorld, buildPyramid, buildTower, buildWrecker } from './world.js';
import { applyGrab, attachInput, dragSpawn } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const world = createWorld(seed);
const pointer = attachInput(canvas, world);

/** The yard a fresh player sees: a tower to topple, a wrecker to swing, a pyramid to smash. */
function openingScene() {
  buildTower(world);
  buildWrecker(world);
  buildPyramid(world);
}

if (params.has('shot')) {
  stageShot(params.get('shot'), world);
  draw(ctx, world);
} else {
  openingScene();
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      applyGrab(pointer, STEP);
      dragSpawn(pointer, world, STEP);
      stepWorld(world, STEP);
    }
    draw(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the best topple score between visits, in this browser only.
try {
  const best = Number(window.localStorage.getItem(BEST_KEY) ?? '0');
  if (Number.isFinite(best)) world.best = best;
} catch {
  // Private mode or no storage: the score just does not persist.
}
setInterval(() => {
  try {
    window.localStorage.setItem(BEST_KEY, String(world.best));
  } catch {
    // See above.
  }
}, 5000);
