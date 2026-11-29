// The screenshot scenes behind ?shot=cover|build|play|flight. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, so the frame is what a short game
// really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { buildBridge, buildPyramid, buildTower, buildWrecker, rainBalls, stepWorld } from './world.js';

/** Step the world forward `seconds` of fixed steps. */
function playFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(world);
}

/**
 * Set `world` to the named scene and return the tool the toolbar should show selected.
 * Any other name is the cover.
 */
export function stageShot(name, world) {
  if (name === 'build') {
    buildBridge(world);
    rainBalls(world, 6);
    playFor(world, 1.6);
    world.tool = 'box';
    return;
  }
  if (name === 'play') {
    buildPyramid(world);
    rainBalls(world, 12);
    playFor(world, 2.4);
    world.tool = 'ball';
    return;
  }
  if (name === 'flight') {
    buildTower(world);
    buildWrecker(world, 820, 560);
    playFor(world, 1.2);
    world.tool = 'grab';
    return;
  }
  // Cover: the tower, and the wrecker swung into it mid-collapse.
  buildTower(world);
  buildWrecker(world, 820, 560);
  playFor(world, 2.6);
  world.tool = 'grab';
}
