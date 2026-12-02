// Drawing only: the night arena, the lantern skiff, the ash
// creatures, and the heads-up display — score at the top, lives in
// the corner, the wave count, title and game-over screens.

import { FIELD, FONT, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

const TAU = Math.PI * 2;

// A fixed starfield, dealt once from a plain formula so every frame
// shows the same sky.
const STARS = [];
for (let i = 0; i < 130; i += 1) {
  const x = ((i * 7919) % 1280) + ((i * 31) % 17);
  const y = ((i * 104729) % 720) + ((i * 13) % 11);
  STARS.push({ x, y, r: 0.8 + ((i * 7) % 10) / 6, tw: (i % 9) / 9 });
}

function drawBackdrop(ctx, time) {
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 820);
  grad.addColorStop(0, PALETTE.deep);
  grad.addColorStop(1, PALETTE.night);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of STARS) {
    const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.7 + star.tw * TAU));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.rim;
  ctx.lineWidth = 3;
  ctx.strokeRect(FIELD.wall, FIELD.wall, FIELD.width - FIELD.wall * 2, FIELD.height - FIELD.wall * 2);
  ctx.strokeStyle = 'rgba(120,140,255,0.16)';
  ctx.lineWidth = 1;
  for (let gx = FIELD.wall + 80; gx < FIELD.width - FIELD.wall; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(gx, FIELD.wall);
    ctx.lineTo(gx, FIELD.height - FIELD.wall);
    ctx.stroke();
  }
  for (let gy = FIELD.wall + 80; gy < FIELD.height - FIELD.wall; gy += 80) {
    ctx.beginPath();
    ctx.moveTo(FIELD.wall, gy);
    ctx.lineTo(FIELD.width - FIELD.wall, gy);
    ctx.stroke();
  }
}

function glowCircle(ctx, x, y, radius, colour, alpha) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, p, time) {
  if (p.dead > 0) return;
  for (const t of p.trail) {
    ctx.globalAlpha = t.life * 1.6;
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.arc(t.x, t.y, PLAYER.radius * 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = p.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  glowCircle(ctx, p.x, p.y, 74, PALETTE.lantern, blink ? 0.14 : 0.3);
  if (p.shield) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 6);
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 11, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.aim);
  ctx.globalAlpha = blink ? 0.45 : 1;
  // Paper-lantern hull: warm body, bright core, small nose toward aim.
  ctx.fillStyle = PALETTE.flame;
  ctx.beginPath();
  ctx.moveTo(PLAYER.radius + 9, 0);
  ctx.lineTo(PLAYER.radius * 0.2, PLAYER.radius * 0.72);
  ctx.lineTo(-PLAYER.radius * 0.85, PLAYER.radius * 0.5);
  ctx.lineTo(-PLAYER.radius * 0.85, -PLAYER.radius * 0.5);
  ctx.lineTo(PLAYER.radius * 0.2, -PLAYER.radius * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius * 0.78, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(146,64,14,0.55)';
  ctx.lineWidth = 2;
  for (const off of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius * 0.78, -0.9 + off, 0.9 + off);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.arc(1, 0, PLAYER.radius * 0.36, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawEnemy(ctx, e, time) {
  const scale = e.born > 0 ? 1 - e.born / 0.35 : 1;
  const r = e.radius * scale;
  if (r <= 0) return;
  const angle = Math.atan2(e.vy, e.vx);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(angle);
  const flash = e.flash > 0.4;
  if (e.kind === 'moth') {
    const flap = Math.sin(time * 16 + e.phase) * 0.35;
    ctx.fillStyle = flash ? '#ffffff' : PALETTE.moth;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-r * 0.15, side * r * 0.55);
      ctx.rotate(side * (0.55 + flap));
      ctx.beginPath();
      ctx.ellipse(0, side * r * 0.35, r * 0.85, r * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#ffd6e3';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#8a1038';
    ctx.beginPath();
    ctx.arc(r * 0.35, 0, r * 0.16, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.fillStyle = flash ? '#ffffff' : PALETTE.weaver;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(-r * 0.5, r * 0.85);
    ctx.lineTo(-r * 0.15, 0);
    ctx.lineTo(-r * 0.5, -r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#062a38';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.22, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'spitter') {
    ctx.fillStyle = flash ? '#ffffff' : PALETTE.spitter;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      const rr = i % 2 === 0 ? r : r * 0.62;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#173a05';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = flash ? '#ffffff' : PALETTE.brute;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + time * 0.4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a0a45';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - r, e.y - r - 12, r * 2, 5);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(e.x - r, e.y - r - 12, r * 2 * (e.hp / e.maxHp), 5);
  }
}

function drawPickup(ctx, pk, time) {
  const bob = Math.sin(time * 5 + pk.phase) * 3;
  const blink = pk.life < 2.5 && Math.floor(time * 8) % 2 === 0;
  if (blink) return;
  const colours = { core: PALETTE.core, spread: PALETTE.spread, shield: PALETTE.shield, life: PALETTE.life };
  const colour = colours[pk.kind];
  glowCircle(ctx, pk.x, pk.y + bob, 30, colour, 0.35);
  ctx.save();
  ctx.translate(pk.x, pk.y + bob);
  ctx.rotate(time * 2 + pk.phase);
  ctx.fillStyle = colour;
  if (pk.kind === 'core') {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, TAU);
    ctx.fill();
  } else if (pk.kind === 'spread') {
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(2, -2.5, 11, 5);
      ctx.restore();
    }
  } else if (pk.kind === 'shield') {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-12, -2, -6, -11, 0, -5);
    ctx.bezierCurveTo(6, -11, 12, -2, 0, 9);
    ctx.fill();
  }
  ctx.restore();
}

function text(ctx, value, x, y, size, colour, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function drawHud(ctx, state, best) {
  // Score at the top, large.
  text(ctx, 'SCORE', 640, 44, 17, PALETTE.muted, 'center', 600);
  text(ctx, String(state.score).padStart(6, '0'), 640, 76, 40, PALETTE.text, 'center', 800);
  if (state.combo > 1) {
    text(ctx, `COMBO x${state.combo}`, 640, 108, 19, PALETTE.lantern, 'center', 800);
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.fillRect(560, 120, 160, 5);
    ctx.fillStyle = PALETTE.lantern;
    ctx.fillRect(560, 120, 160 * Math.max(0, state.comboTimer / 3.2), 5);
  }
  // Lives in the top-left corner, as little lanterns.
  text(ctx, 'LIVES', 44, 44, 16, PALETTE.muted, 'left', 600);
  for (let i = 0; i < state.lives; i += 1) {
    const x = 56 + i * 34;
    glowCircle(ctx, x, 76, 20, PALETTE.lantern, 0.35);
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.arc(x, 76, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.beginPath();
    ctx.arc(x, 76, 4.5, 0, TAU);
    ctx.fill();
  }
  if (state.player.shield) text(ctx, 'SHIELD UP', 44, 104, 15, PALETTE.shield, 'left', 700);
  if (state.player.spreadTimer > 0) text(ctx, `TRIPLE ${Math.ceil(state.player.spreadTimer)}s`, 44, 126, 15, PALETTE.spread, 'left', 700);
  // Wave in the top-right corner.
  text(ctx, `WAVE ${Math.max(1, state.wave)}`, 1236, 52, 30, PALETTE.text, 'right', 800);
  const left = state.enemies.length + state.toSpawn;
  text(ctx, left > 0 ? `${left} ASH LEFT` : 'CLEAR!', 1236, 84, 16, PALETTE.muted, 'right', 600);
  text(ctx, `HI ${String(Math.max(best, state.score)).padStart(6, '0')}`, 1236, 108, 15, PALETTE.muted, 'right', 600);
  // Dash readiness, bottom-right.
  const ready = 1 - Math.max(0, state.player.dashCooldown) / PLAYER.dashCooldown;
  text(ctx, 'DASH', 1236, 664, 13, PALETTE.muted, 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(1156, 676, 80, 6);
  ctx.fillStyle = ready >= 1 ? PALETTE.shield : PALETTE.muted;
  ctx.fillRect(1156, 676, 80 * ready, 6);
  text(ctx, 'WASD move · MOUSE aim · CLICK fire · SHIFT dash · P pause', 44, 684, 14, 'rgba(154,163,199,0.75)', 'left', 500);
  if (state.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    text(ctx, state.banner, 640, 300, 44, PALETTE.lantern, 'center', 800);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  glowCircle(ctx, 640, 240, 210, PALETTE.lantern, 0.22);
  text(ctx, 'EMBER DRIFT', 640, 210, 84, PALETTE.lantern, 'center', 800);
  text(ctx, 'Keep the lantern lit. Burn the ash away.', 640, 268, 24, PALETTE.text, 'center', 500);
  const lines = [
    'WASD / ARROWS — move        MOUSE — aim        CLICK / SPACE — fire',
    'SHIFT / RIGHT-CLICK — dash through danger',
    'Skim past ash and orbs to GRAZE for bonus points. Chain kills to raise the combo.',
    'Grab cores, triple-shot and shields. Clear every wave. Three lanterns — make them last.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 340 + i * 34, 19, PALETTE.muted, 'center', 500));
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO PLAY', 640, 520, 28, PALETTE.text, 'center', 800);
  ctx.globalAlpha = 1;
  if (best > 0) text(ctx, `BEST ${String(best).padStart(6, '0')}`, 640, 566, 18, PALETTE.muted, 'center', 600);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(8,10,28,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'GAME OVER', 640, 190, 76, PALETTE.danger, 'center', 800);
  text(ctx, 'The last lantern went out.', 640, 244, 22, PALETTE.muted, 'center', 500);
  text(ctx, 'FINAL SCORE', 640, 310, 20, PALETTE.muted, 'center', 600);
  text(ctx, String(state.score).padStart(6, '0'), 640, 356, 64, PALETTE.lantern, 'center', 800);
  const accuracy = state.shots > 0 ? Math.round((state.hits / state.shots) * 100) : 0;
  text(ctx, `WAVE ${state.wave}   ·   KILLS ${state.kills}   ·   GRAZES ${state.grazes}   ·   ACCURACY ${accuracy}%`, 640, 420, 21, PALETTE.text, 'center', 600);
  if (state.score >= best && state.score > 0) text(ctx, 'NEW BEST!', 640, 458, 22, PALETTE.shield, 'center', 800);
  else text(ctx, `BEST ${String(best).padStart(6, '0')}`, 640, 458, 18, PALETTE.muted, 'center', 600);
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS R TO PLAY AGAIN', 640, 530, 26, PALETTE.text, 'center', 800);
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', 640, 330, 56, PALETTE.text, 'center', 800);
  text(ctx, 'Press P to keep drifting', 640, 384, 20, PALETTE.muted, 'center', 500);
}

/** Draw one frame: world, HUD, and the screen overlay for `screen`. */
export function drawFrame(ctx, state, screen, best) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 14;
    ctx.translate(Math.sin(state.time * 91) * mag, Math.cos(state.time * 83) * mag);
  }
  drawBackdrop(ctx, state.time);
  for (const pk of state.pickups) drawPickup(ctx, pk, state.time);
  for (const e of state.enemies) drawEnemy(ctx, e, state.time);
  for (const o of state.orbs) {
    glowCircle(ctx, o.x, o.y, 26, PALETTE.orb, 0.4);
    ctx.fillStyle = PALETTE.orb;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe3d6';
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.bullet;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, TAU);
    ctx.fill();
  }
  drawPlayer(ctx, state.player, state.time);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    text(ctx, pop.text, pop.x, pop.y, 18, PALETTE.lantern, 'center', 800);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  else if (screen === SCREEN_OVER) {
    drawHud(ctx, state, best);
    drawOver(ctx, state, best);
  } else {
    drawHud(ctx, state, best);
    if (screen === SCREEN_PAUSE) drawPause(ctx);
  }
}
