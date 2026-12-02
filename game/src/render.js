// All drawing for Lantern Keep. One file, one job: render only.
import { W, H, LANTERN_X, LANTERN_Y, BEAM_LEN, BEAM_HALF, BEAM_HALF_FOCUS, MAX_OIL, TYPES } from './config.js';

function flame(ctx, x, y, s, color, flick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + flick * 0.08), s * (1 - flick * 0.06));
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(8, -6, 7, 4, 0, 8);
  ctx.bezierCurveTo(-7, 4, -8, -6, 0, -14);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, world) {
  const flick = Math.sin(world.time * 9) * 0.5 + Math.sin(world.time * 23) * 0.5;
  const gx = LANTERN_X, gy = LANTERN_Y - 38;
  // Warm glow around the glass.
  const glow = ctx.createRadialGradient(gx, gy, 4, gx, gy, 150);
  glow.addColorStop(0, 'rgba(255,190,80,0.5)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(gx, gy, 150, 0, Math.PI * 2); ctx.fill();
  // Stone base.
  ctx.fillStyle = '#3a3f52';
  ctx.beginPath();
  ctx.moveTo(gx - 34, LANTERN_Y + 22); ctx.lineTo(gx - 24, LANTERN_Y - 12);
  ctx.lineTo(gx + 24, LANTERN_Y - 12); ctx.lineTo(gx + 34, LANTERN_Y + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3040';
  ctx.fillRect(gx - 40, LANTERN_Y + 20, 80, 10);
  // Glass chamber.
  ctx.fillStyle = 'rgba(255,214,120,0.92)';
  ctx.beginPath();
  ctx.roundRect(gx - 20, gy - 34, 40, 52, 8);
  ctx.fill();
  // Flame inside.
  flame(ctx, gx, gy + 2, 1.5, '#ff9a2f', flick);
  flame(ctx, gx, gy + 4, 0.9, '#ffe9a8', flick);
  // Roof + cap.
  ctx.fillStyle = '#232838';
  ctx.beginPath();
  ctx.moveTo(gx - 28, gy - 34); ctx.lineTo(gx, gy - 62); ctx.lineTo(gx + 28, gy - 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a5068';
  ctx.fillRect(gx - 3, gy - 72, 6, 12);
}

function drawBeam(ctx, world) {
  const a = world.beamAngle;
  const half = world.focus ? BEAM_HALF_FOCUS : BEAM_HALF;
  const len = world.focus ? BEAM_LEN + 70 : BEAM_LEN;
  const ox = LANTERN_X, oy = LANTERN_Y - 38;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
  grad.addColorStop(0, world.focus ? 'rgba(255,236,170,0.9)' : 'rgba(255,196,80,0.62)');
  grad.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, len, a - half, a + half);
  ctx.closePath(); ctx.fill();
  // Hot core.
  ctx.fillStyle = world.focus ? 'rgba(255,250,220,0.75)' : 'rgba(255,230,150,0.35)';
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, len, a - half * 0.35, a + half * 0.35);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWisp(ctx, world, w) {
  const t = TYPES[w.type];
  const hurt = w.hp < w.maxHp * 0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, w.r * 2.4);
  g.addColorStop(0, t.glow);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  // Dark smoky body.
  ctx.fillStyle = hurt ? '#3a0d16' : '#160a24';
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = t.body;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (w.type === 'brute') {
    ctx.fillStyle = t.body;
    ctx.beginPath();
    ctx.moveTo(w.x - w.r * 0.7, w.y - w.r * 0.5); ctx.lineTo(w.x - w.r * 1.2, w.y - w.r * 1.3); ctx.lineTo(w.x - w.r * 0.2, w.y - w.r * 0.9);
    ctx.moveTo(w.x + w.r * 0.7, w.y - w.r * 0.5); ctx.lineTo(w.x + w.r * 1.2, w.y - w.r * 1.3); ctx.lineTo(w.x + w.r * 0.2, w.y - w.r * 0.9);
    ctx.fill();
  }
  // Eyes: two white dots, looking at the lantern.
  const ang = Math.atan2((LANTERN_Y - 20) - w.y, LANTERN_X - w.x);
  const ex = Math.cos(ang) * 3, ey = Math.sin(ang) * 3;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(w.x - 5 + ex, w.y - 3 + ey, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 5 + ex, w.y - 3 + ey, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff2f4e';
  ctx.beginPath(); ctx.arc(w.x - 5 + ex, w.y - 3 + ey, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 5 + ex, w.y - 3 + ey, 1.2, 0, Math.PI * 2); ctx.fill();
  // HP bar on brutes.
  if (w.type === 'brute') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(w.x - 20, w.y - w.r - 12, 40, 5);
    ctx.fillStyle = '#ff2f4e';
    ctx.fillRect(w.x - 20, w.y - w.r - 12, 40 * (w.hp / w.maxHp), 5);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = 'top';
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, W / 2, 14);
  // Oil (lives), top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cdd3ea';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('OIL', 24, 22);
  for (let i = 0; i < MAX_OIL; i++) {
    flame(ctx, 78 + i * 30, 30, 1.0, i < world.oil ? '#ff9a2f' : '#2a2f45', Math.sin(world.time * 7 + i));
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cdd3ea';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, W - 24, 18);
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillStyle = '#8b93b8';
  ctx.fillText(`${world.kills} burned`, W - 24, 48);
  // Combo under the score.
  if (world.combo >= 3) {
    const m = (1 + Math.min(world.combo, 20) * 0.1).toFixed(1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${m}  ·  ${world.combo} CHAIN`, W / 2, 54);
  }
  // Controls hint, bottom.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(205,211,234,0.55)';
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('MOUSE aim  ·  HOLD CLICK or SPACE to focus the beam  ·  ← → nudge  ·  P pause', W / 2, H - 26);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerT <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(world.banner, W / 2, 96);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 84px system-ui, sans-serif';
  ctx.fillText('LANTERN KEEP', W / 2, 150);
  ctx.fillStyle = '#ffb347';
  ctx.font = '400 26px system-ui, sans-serif';
  ctx.fillText('Hold the light. Burn the dark before it reaches you.', W / 2, 258);
  ctx.fillStyle = '#cdd3ea';
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('Aim with the MOUSE — hold CLICK or SPACE to focus the beam.', W / 2, 330);
  ctx.fillText('Embers 10 · Shades 15 · Brutes 30 — chains build your combo.', W / 2, 362);
  ctx.fillText('A wisp that touches the lantern costs 1 oil. Three oils, then dark.', W / 2, 394);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 26px system-ui, sans-serif';
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS SPACE TO BEGIN', W / 2, 470);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,2,6,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a5a';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('THE LIGHT GOES OUT', W / 2, 170);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '400 24px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 252);
  ctx.font = '700 72px system-ui, sans-serif';
  ctx.fillText(String(world.finalScore), W / 2, 336);
  ctx.fillStyle = '#cdd3ea';
  ctx.font = '400 22px system-ui, sans-serif';
  ctx.fillText(`You held until WAVE ${world.finalWave}  ·  ${world.kills} wisps burned`, W / 2, 420);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RELIGHT', W / 2, 490);
  ctx.restore();
}

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#04060f');
  sky.addColorStop(0.7, '#0a1030');
  sky.addColorStop(1, '#131a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  // Stars.
  for (const s of world.stars) {
    ctx.globalAlpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(world.time * s.s + s.p));
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Distant hills.
  ctx.fillStyle = '#0b0f24';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(320, 580, 640, 630);
  ctx.quadraticCurveTo(960, 676, W, 620);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // Ground.
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, LANTERN_Y + 30, W, H - LANTERN_Y - 30);

  if (world.phase !== 'gameover') drawBeam(ctx, world);
  for (const w of world.wisps) drawWisp(ctx, world, w);
  drawLantern(ctx, world);

  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Score popups.
  ctx.textAlign = 'center';
  ctx.font = '700 20px system-ui, sans-serif';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  if (world.phase === 'playing') { drawHud(ctx, world); drawBanner(ctx, world); }
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'gameover') { drawHud(ctx, world); drawGameOver(ctx, world); }

  // Red flash on lantern hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,40,40,${world.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
