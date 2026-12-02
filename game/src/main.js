// Boot + main loop for Lantern Keep. ?shot=start|play|end&seed=N renders one
// staged frame (for screenshots); otherwise the game runs live.
import { createWorld, startGame, updateWorld } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { Sfx } from './audio.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 2147483647));
const sfx = new Sfx();

if (params.get('shot')) {
  runShot(ctx, params.get('shot'), seed);
  window.__shotReady = true;
} else {
  const world = createWorld(seed);
  const input = attachInput(canvas);
  let paused = false;
  let last = performance.now();
  window.__lanternKeep = { world, phase: () => world.phase, score: () => world.score };

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.consumePressed('KeyP') && world.phase === 'playing') paused = !paused;
    if (!paused) {
      if (world.phase === 'title' && (input.consumePressed('Space') || input.consumeClick())) { sfx.start(); startGame(world); }
      else if (world.phase === 'gameover' && (input.consumePressed('KeyR') || input.consumeClick())) { sfx.start(); startGame(world); }
      else if (world.phase === 'playing' && input.consumePressed('KeyR')) { startGame(world); }
      updateWorld(world, dt, input, sfx);
    }
    draw(ctx, world);
    input.endFrame();
    window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
