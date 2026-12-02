// Deterministic staged screenshots: ?shot=start|play|end&seed=N
// start: title over an ambient scene. play: autopilot plays ~14s. end: the
// lantern falls — autopilot off, beam parked, wisps walk in until game over.
import { createWorld, startGame, updateWorld } from './world.js';
import { draw } from './render.js';
import { Sfx } from './audio.js';

const silent = new Sfx();
silent.enabled = false;

export function runShot(ctx, mode, seed) {
  const world = createWorld(seed);
  if (mode === 'start') {
    world.phase = 'title';
    for (let i = 0; i < 60 * 6; i++) updateWorld(world, 1 / 60, null, silent);
    draw(ctx, world);
    return world;
  }
  if (mode === 'play') {
    startGame(world);
    world.autoplay = true;
    for (let i = 0; i < 60 * 20; i++) updateWorld(world, 1 / 60, null, silent);
    world.autoplay = false;
    draw(ctx, world);
    return world;
  }
  // end: bank some score first, then the beam parks and the dark walks in.
  startGame(world);
  world.autoplay = true;
  for (let i = 0; i < 60 * 18; i++) updateWorld(world, 1 / 60, null, silent);
  world.autoplay = false;
  world.beamTarget = -Math.PI / 2;
  for (let i = 0; i < 60 * 120 && world.phase !== 'gameover'; i++) updateWorld(world, 1 / 60, null, silent);
  if (world.phase !== 'gameover') {
    // Force the fall so the shot always shows the game-over screen.
    world.oil = 0;
    world.phase = 'gameover';
    world.finalScore = world.score;
    world.finalWave = world.wave;
  }
  draw(ctx, world);
  return world;
}
