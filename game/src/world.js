// Game state + rules for Lantern Keep. One file, one job: the simulation only.
// Phases: 'title' | 'playing' | 'gameover'. The beam burns wisps before they
// reach the lantern; oil is lives; waves escalate; combos pay for risk.
import {
  W, LANTERN_X, LANTERN_Y, BEAM_LEN, BEAM_HALF, BEAM_HALF_FOCUS,
  BEAM_DPS, BEAM_DPS_FOCUS, LANTERN_R, MAX_OIL, COMBO_WINDOW, TYPES,
} from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({ x: rng.range(0, W), y: rng.range(0, 560), r: rng.range(0.6, 2.2), p: rng.range(0, Math.PI * 2), s: rng.range(0.5, 2) });
  }
  return {
    seed, rng, stars,
    phase: 'title', time: 0, score: 0, best: 0,
    oil: MAX_OIL, wave: 1, kills: 0, combo: 0, comboTimer: 0,
    beamAngle: -Math.PI / 2, beamTarget: -Math.PI / 2, focus: false,
    wisps: [], queue: [], spawnT: 0, spawnGap: 1,
    particles: [], popups: [], shake: 0, flash: 0,
    banner: '', bannerT: 0, intermission: 0,
    autoplay: false, finalScore: 0, finalWave: 1, ambientT: 0,
  };
}

function buildWave(world) {
  const n = world.wave;
  const count = 8 + n * 4;
  const q = [];
  for (let i = 0; i < count; i++) {
    const roll = world.rng.next();
    const type = n < 2 ? (roll < 0.8 ? 'ember' : 'shade')
      : n < 4 ? (roll < 0.55 ? 'ember' : roll < 0.85 ? 'shade' : 'brute')
      : (roll < 0.4 ? 'ember' : roll < 0.75 ? 'shade' : 'brute');
    q.push({ type, delay: i * Math.max(0.3, 0.85 - n * 0.06) + world.rng.range(0, 0.5) });
  }
  world.queue = q;
  world.spawnT = 0.6;
}

function spawnWisp(world, type) {
  const t = TYPES[type];
  const edge = world.rng.next();
  let x, y;
  if (edge < 0.7) { x = world.rng.range(50, W - 50); y = -24; }
  else if (edge < 0.85) { x = -24; y = world.rng.range(40, 420); }
  else { x = W + 24; y = world.rng.range(40, 420); }
  const speed = t.speed * (1 + (world.wave - 1) * 0.09) * world.rng.range(0.9, 1.15);
  world.wisps.push({
    type, x, y, hp: t.hp, maxHp: t.hp, speed, r: t.r,
    wob: world.rng.range(0, Math.PI * 2), wobSpeed: world.rng.range(1.2, 2.6),
    wobAmp: world.rng.range(14, 34), score: t.score,
  });
}

export function startGame(world) {
  world.phase = 'playing';
  world.score = 0; world.oil = MAX_OIL; world.wave = 1; world.kills = 0;
  world.combo = 0; world.comboTimer = 0;
  world.wisps = []; world.particles = []; world.popups = [];
  world.beamAngle = -Math.PI / 2; world.beamTarget = -Math.PI / 2;
  world.shake = 0; world.flash = 0; world.intermission = 0;
  buildWave(world);
  world.banner = 'WAVE 1 — THEY COME FROM THE DARK';
  world.bannerT = 2.2;
}

function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function inBeam(world, w) {
  const dx = w.x - LANTERN_X, dy = w.y - (LANTERN_Y - 38);
  const dist = Math.hypot(dx, dy);
  if (dist > BEAM_LEN || dist < 10) return false;
  const half = world.focus ? BEAM_HALF_FOCUS : BEAM_HALF;
  return Math.abs(angDiff(Math.atan2(dy, dx), world.beamAngle)) < half;
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng.next() * Math.PI * 2;
    const sp = world.rng.range(40, 240);
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: world.rng.range(0.3, 0.8), max: 0.8, color, r: world.rng.range(2, 5) });
  }
}

function mult(world) { return 1 + Math.min(world.combo, 20) * 0.1; }

function killWisp(world, w, sfx) {
  const t = TYPES[w.type];
  const pts = Math.round(w.score * mult(world) * (world.focus ? 1.5 : 1));
  world.score += pts;
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = COMBO_WINDOW;
  world.popups.push({ x: w.x, y: w.y - 10, text: `+${pts}`, life: 0.9, max: 0.9, color: '#ffe9a8' });
  burst(world, w.x, w.y, t.glow, w.type === 'brute' ? 22 : 12);
  if (sfx) sfx.burn();
}

function lanternHit(world, w, sfx) {
  world.oil -= 1;
  world.combo = 0; world.comboTimer = 0;
  world.shake = 14; world.flash = 0.55;
  world.popups.push({ x: LANTERN_X, y: LANTERN_Y - 90, text: 'THE LIGHT DIMS!', life: 1.1, max: 1.1, color: '#ff5a5a' });
  burst(world, w.x, w.y, '#ff5a5a', 16);
  if (sfx) sfx.hit();
  if (world.oil <= 0) {
    world.phase = 'gameover';
    world.finalScore = world.score;
    world.finalWave = world.wave;
    if (world.score > world.best) world.best = world.score;
    if (sfx) sfx.over();
  }
}

// Autopilot for deterministic staged shots: aim at the nearest wisp, focus
// on brutes or clusters. Also used for the title-screen ambient sweep.
function autopilot(world) {
  if (world.wisps.length === 0) { world.beamTarget = -Math.PI / 2 + Math.sin(world.time * 0.5) * 0.9; world.focus = false; return; }
  let best = null, bestD = Infinity;
  for (const w of world.wisps) {
    const d = Math.hypot(w.x - LANTERN_X, w.y - LANTERN_Y);
    if (d < bestD) { bestD = d; best = w; }
  }
  world.beamTarget = Math.max(-Math.PI + 0.08, Math.min(-0.08, Math.atan2(best.y - (LANTERN_Y - 38), best.x - LANTERN_X)));
  let inCone = 0;
  for (const w of world.wisps) if (inBeam(world, w)) inCone++;
  world.focus = best.type === 'brute' || inCone >= 3;
}

export function updateWorld(world, dt, input, sfx) {
  world.time += dt;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.8);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.bannerT > 0) world.bannerT -= dt;
  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) { p.y -= 34 * dt; p.life -= dt; }
  world.popups = world.popups.filter((p) => p.life > 0);

  if (world.phase === 'title') {
    world.ambientT += dt;
    if (world.wisps.length < 5 && world.rng.next() < dt * 0.7) {
      spawnWisp(world, world.rng.pick(['ember', 'shade']));
    }
    for (const w of world.wisps) { w.y += w.speed * 0.4 * dt; w.x += Math.sin(world.time * w.wobSpeed + w.wob) * 12 * dt; }
    world.wisps = world.wisps.filter((w) => w.y < 700);
    world.beamTarget = -Math.PI / 2 + Math.sin(world.time * 0.45) * 1.0;
    world.focus = false;
    world.beamAngle += angDiff(world.beamTarget, world.beamAngle) * Math.min(1, dt * 3);
    return;
  }
  if (world.phase !== 'playing') return;

  // Aim: mouse, arrow keys, or autopilot.
  if (world.autoplay) autopilot(world);
  else if (input) {
    const a = Math.atan2(input.mouseY - (LANTERN_Y - 38), input.mouseX - LANTERN_X);
    world.beamTarget = Math.max(-Math.PI + 0.08, Math.min(-0.08, a));
    if (input.keys.has('ArrowLeft')) world.beamTarget -= dt * 2.6;
    if (input.keys.has('ArrowRight')) world.beamTarget += dt * 2.6;
    world.beamTarget = Math.max(-Math.PI + 0.08, Math.min(-0.08, world.beamTarget));
    world.focus = input.mouseDown || input.keys.has('Space');
  }
  const turn = 7.5 * dt;
  const diff = angDiff(world.beamTarget, world.beamAngle);
  world.beamAngle += Math.max(-turn, Math.min(turn, diff));

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // Spawning.
  if (world.queue.length > 0) {
    world.spawnT -= dt;
    while (world.queue.length > 0 && world.queue[0].delay <= 0) {
      spawnWisp(world, world.queue.shift().type);
    }
    for (const q of world.queue) q.delay -= dt;
  } else if (world.wisps.length === 0) {
    // Wave cleared.
    if (world.intermission <= 0) {
      const bonus = 100 * world.wave;
      world.score += bonus;
      world.banner = `WAVE ${world.wave} CLEAR  +${bonus}`;
      world.bannerT = 2.0;
      if (world.wave % 4 === 0 && world.oil < MAX_OIL) {
        world.oil += 1;
        world.banner += '  ·  +1 OIL';
      }
      world.intermission = 2.0;
      if (sfx) sfx.wave();
    }
    world.intermission -= dt;
    if (world.intermission <= 0) {
      world.wave += 1;
      buildWave(world);
      world.banner = `WAVE ${world.wave} — FASTER, HUNGRIER`;
      world.bannerT = 2.0;
    }
  }

  // Wisps drift toward the lantern.
  const dead = new Set();
  for (const w of world.wisps) {
    const dx = LANTERN_X - w.x, dy = (LANTERN_Y - 20) - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const wob = Math.sin(world.time * w.wobSpeed + w.wob) * w.wobAmp;
    w.x += (dx / d) * w.speed * dt + (-dy / d) * wob * dt;
    w.y += (dy / d) * w.speed * dt + (dx / d) * wob * dt;
    if (inBeam(world, w)) {
      w.hp -= (world.focus ? BEAM_DPS_FOCUS : BEAM_DPS) * dt;
      if (w.hp <= 0) { killWisp(world, w, sfx); dead.add(w); continue; }
    }
    if (d < LANTERN_R) { lanternHit(world, w, sfx); dead.add(w); if (world.phase !== 'playing') break; }
  }
  if (dead.size) world.wisps = world.wisps.filter((w) => !dead.has(w));
}
