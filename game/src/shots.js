// Staged screenshot scenes behind ?shot=cover|title|wave|over.
// Each scene plays the real rules forward from a fresh world with a
// simple autopilot — aim at the nearest ash, keep clear of threats,
// chase cores — so every frame is a moment a real game reaches, and
// the same seed always settles on the same frame. The staged frame
// then holds still for the camera.

import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function nearestEnemy(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function autopilotInput(state, skill) {
  const p = state.player;
  const target = nearestEnemy(state);
  let moveX = 0;
  let moveY = 0;
  // Flee the closest threats, weighted by closeness.
  for (const e of state.enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 230) {
      const w = (230 - d) / 230;
      moveX += (dx / d) * w * 2.2;
      moveY += (dy / d) * w * 2.2;
    }
  }
  for (const o of state.orbs) {
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) {
      moveX += (dx / d) * 1.6;
      moveY += (dy / d) * 1.6;
    }
  }
  // Drift to the nearest pickup when nothing is close.
  let pickup = null;
  let pickupD = Infinity;
  for (const pk of state.pickups) {
    const d = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
    if (d < pickupD) {
      pickupD = d;
      pickup = pk;
    }
  }
  if (pickup && Math.abs(moveX) + Math.abs(moveY) < 0.4) {
    moveX += (pickup.x - p.x) / 200;
    moveY += (pickup.y - p.y) / 200;
  }
  // Stay off the walls.
  if (p.x < 180) moveX += 0.8;
  if (p.x > FIELD.width - 180) moveX -= 0.8;
  if (p.y < 180) moveY += 0.8;
  if (p.y > FIELD.height - 180) moveY -= 0.8;
  const len = Math.hypot(moveX, moveY);
  if (len > 1) {
    moveX /= len;
    moveY /= len;
  }
  const aimX = target ? target.x + target.vx * 0.12 : p.x;
  const aimY = target ? target.y + target.vy * 0.12 : p.y - 100;
  const threatD = target ? Math.hypot(target.x - p.x, target.y - p.y) : Infinity;
  return {
    moveX: moveX * skill,
    moveY: moveY * skill,
    aimX,
    aimY,
    firing: target !== null,
    dash: skill >= 1 && threatD < 95 && p.dashCooldown <= 0,
  };
}

function runUntil(world, condition, maxSeconds, skill) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    world.step(STEP, autopilotInput(world.state, skill));
    if (condition(world.state)) return true;
  }
  return condition(world.state);
}

/** Set `world` to the named scene; returns the screen and best to draw. */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'title') {
    // Attract drift behind the title: the lantern holds still while
    // the first ash gathers around it.
    runUntil(world, () => false, 3, 0.5);
    const idle = { moveX: 0, moveY: 0, aimX: FIELD.width / 2, aimY: 120, firing: false, dash: false };
    for (let i = 0; i < 300; i += 1) {
      state.player.invulnerable = 1;
      world.step(STEP, idle);
    }
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.85;
    state.player.invulnerable = 0;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'over') {
    // A careless pilot: slow dodging, no dash. The ash wins.
    runUntil(world, (s) => s.over, 600, 0.28);
    return { screen: SCREEN_OVER, best: state.score };
  }
  if (name === 'wave') {
    // Deep into the run: a late wave with brutes and spitters up.
    runUntil(world, (s) => s.wave >= 7 && s.enemies.length >= 7, 900, 1);
    runUntil(world, () => false, 1.2, 1);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  // cover: a busy mid-run wave, combo lit, pickups on the field.
  runUntil(world, (s) => s.wave >= 3 && s.enemies.length >= 8 && s.combo >= 3 && s.bullets.length >= 3, 600, 1);
  return { screen: SCREEN_PLAY, best: state.score };
}
