// The whole game world: one lantern skiff, its shots, four kinds of
// ash creatures, pickups, particles and waves. Pure simulation —
// no drawing, no DOM — stepped at a fixed rate so a run replays
// exactly. Events come back as flags for sound and screen shake.

import { COMBO, DROP, ENEMY, FIELD, PLAYER, WAVE } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_SHOOT = 1;
export const EVENT_KILL = 2;
export const EVENT_GRAZE = 4;
export const EVENT_PICKUP = 8;
export const EVENT_HURT = 16;
export const EVENT_WAVE_CLEAR = 32;
export const EVENT_OVER = 64;
export const EVENT_DASH = 128;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function makeWorld(seed) {
  const rand = makeRandom(seed);

  const state = {
    time: 0,
    score: 0,
    lives: PLAYER.startLives,
    wave: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    shots: 0,
    hits: 0,
    grazes: 0,
    over: false,
    waveState: 'breather',
    waveTimer: 0.6,
    toSpawn: 0,
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    player: null,
    bullets: [],
    orbs: [],
    enemies: [],
    pickups: [],
    particles: [],
    popups: [],
  };

  function freshPlayer() {
    return {
      x: FIELD.width / 2,
      y: FIELD.height * 0.68,
      vx: 0,
      vy: 0,
      aim: -Math.PI / 2,
      fireTimer: 0,
      invulnerable: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: -1,
      spreadTimer: 0,
      shield: false,
      dead: 0,
      trail: [],
    };
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = PLAYER.startLives;
    state.wave = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.kills = 0;
    state.shots = 0;
    state.hits = 0;
    state.grazes = 0;
    state.over = false;
    state.waveState = 'breather';
    state.waveTimer = 0.6;
    state.toSpawn = 0;
    state.spawnTimer = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.shake = 0;
    state.player = freshPlayer();
    state.bullets.length = 0;
    state.orbs.length = 0;
    state.enemies.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
  }

  function addScore(points, x, y, label) {
    const gained = Math.round(points * state.combo);
    state.score += gained;
    if (x !== undefined) {
      state.popups.push({ x, y, text: label || `+${gained}`, life: 0.9, maxLife: 0.9 });
    }
    return gained;
  }

  function bumpCombo() {
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboTimer = COMBO.window;
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rand.range(0, TAU);
      const v = rand.range(speed * 0.25, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: rand.range(0.3, 0.8),
        maxLife: 0.8,
        size: rand.range(2, 5),
        colour,
      });
    }
  }

  function spawnKind(wave) {
    const roll = rand.next();
    if (wave >= 4 && roll < 0.1) return 'brute';
    if (wave >= 3 && roll < 0.26) return 'spitter';
    if (wave >= 2 && roll < 0.52) return 'weaver';
    return 'moth';
  }

  function spawnEnemy(kind, x, y) {
    const spec = ENEMY[kind];
    const edge = rand.int(0, 3);
    const wall = FIELD.wall + 30;
    let sx = x;
    let sy = y;
    if (sx === undefined) {
      if (edge === 0) { sx = rand.range(wall, FIELD.width - wall); sy = wall; }
      else if (edge === 1) { sx = rand.range(wall, FIELD.width - wall); sy = FIELD.height - wall; }
      else if (edge === 2) { sx = wall; sy = rand.range(wall, FIELD.height - wall); }
      else { sx = FIELD.width - wall; sy = rand.range(wall, FIELD.height - wall); }
    }
    state.enemies.push({
      kind,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      hp: spec.hp + (kind === 'brute' ? Math.floor(state.wave / 3) : 0),
      maxHp: spec.hp + (kind === 'brute' ? Math.floor(state.wave / 3) : 0),
      radius: spec.radius,
      phase: rand.range(0, TAU),
      shotTimer: rand.range(1.2, spec.shotEvery || 2.3),
      flash: 0,
      grazed: false,
      born: 0.35,
    });
  }

  function startWave() {
    state.wave += 1;
    state.toSpawn = WAVE.baseBudget + WAVE.budgetPerWave * state.wave;
    state.spawnTimer = 0;
    state.waveState = 'fighting';
    state.banner = `WAVE ${state.wave}`;
    state.bannerTimer = 1.6;
  }

  function dropPickup(x, y) {
    const roll = rand.next();
    let kind = null;
    if (state.wave >= DROP.lifeFromWave && roll < DROP.life) kind = 'life';
    else if (roll < DROP.life + DROP.shield) kind = 'shield';
    else if (roll < DROP.life + DROP.shield + DROP.spread) kind = 'spread';
    else if (roll < DROP.life + DROP.shield + DROP.spread + DROP.core) kind = 'core';
    if (kind === null) return;
    state.pickups.push({
      kind, x, y,
      vx: rand.range(-30, 30),
      vy: rand.range(-30, 30),
      life: DROP.pickupLife,
      phase: rand.range(0, TAU),
    });
  }

  function killEnemy(enemy) {
    const spec = ENEMY[enemy.kind];
    state.kills += 1;
    bumpCombo();
    addScore(spec.score, enemy.x, enemy.y - enemy.radius);
    burst(enemy.x, enemy.y, enemy.kind === 'moth' ? '#ff5d8f' : enemy.kind === 'weaver' ? '#4dd8ff' : enemy.kind === 'spitter' ? '#9dff57' : '#c77dff', enemy.kind === 'brute' ? 26 : 12, 260);
    dropPickup(enemy.x, enemy.y);
    if (enemy.kind === 'brute') {
      state.shake = Math.max(state.shake, 0.35);
      for (let i = 0; i < spec.splitInto; i += 1) {
        spawnEnemy('moth', enemy.x + rand.range(-24, 24), enemy.y + rand.range(-24, 24));
      }
    }
  }

  function hurtPlayer() {
    const p = state.player;
    if (state.over) return true;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = PLAYER.invulnerable;
      burst(p.x, p.y, '#7dffcb', 16, 300);
      state.popups.push({ x: p.x, y: p.y - 30, text: 'SHIELD!', life: 1, maxLife: 1 });
      return false;
    }
    state.lives = Math.max(0, state.lives - 1);
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = Math.max(state.shake, 0.6);
    burst(p.x, p.y, '#ffd166', 30, 340);
    if (state.lives <= 0) {
      state.over = true;
      p.dead = 1;
      return true;
    }
    p.dead = 0.9;
    p.x = FIELD.width / 2;
    p.y = FIELD.height * 0.68;
    p.vx = 0;
    p.vy = 0;
    p.invulnerable = PLAYER.invulnerable + 0.6;
    p.spreadTimer = 0;
    return false;
  }

  function stepPlayer(dt, input, events) {
    const p = state.player;
    if (p.dead > 0) {
      p.dead -= dt;
      return events;
    }
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.spreadTimer = Math.max(0, p.spreadTimer - dt);
    p.fireTimer = Math.max(0, p.fireTimer - dt);

    const aimDx = input.aimX - p.x;
    const aimDy = input.aimY - p.y;
    if (aimDx * aimDx + aimDy * aimDy > 4) p.aim = Math.atan2(aimDy, aimDx);

    if (input.dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      const mx = input.moveX !== 0 || input.moveY !== 0 ? input.moveX : Math.cos(p.aim);
      const my = input.moveX !== 0 || input.moveY !== 0 ? input.moveY : Math.sin(p.aim);
      p.dashX = mx;
      p.dashY = my;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.05);
      events |= EVENT_DASH;
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashX * PLAYER.speed * PLAYER.dashSpeed;
      p.vy = p.dashY * PLAYER.speed * PLAYER.dashSpeed;
      p.trail.push({ x: p.x, y: p.y, life: 0.25 });
    } else {
      p.vx += (input.moveX * PLAYER.speed - p.vx) * Math.min(1, (PLAYER.accel / PLAYER.speed) * dt * 3);
      p.vy += (input.moveY * PLAYER.speed - p.vy) * Math.min(1, (PLAYER.accel / PLAYER.speed) * dt * 3);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const lo = FIELD.wall + PLAYER.radius;
    p.x = Math.min(FIELD.width - lo, Math.max(lo, p.x));
    p.y = Math.min(FIELD.height - lo, Math.max(lo, p.y));
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter((t) => t.life > 0);

    if (input.firing && p.fireTimer <= 0) {
      p.fireTimer = 1 / PLAYER.fireRate;
      const angles = p.spreadTimer > 0 ? [p.aim - 0.16, p.aim, p.aim + 0.16] : [p.aim];
      for (const angle of angles) {
        state.bullets.push({
          x: p.x + Math.cos(angle) * (PLAYER.radius + 4),
          y: p.y + Math.sin(angle) * (PLAYER.radius + 4),
          vx: Math.cos(angle) * PLAYER.bulletSpeed,
          vy: Math.sin(angle) * PLAYER.bulletSpeed,
          life: PLAYER.bulletLife,
        });
        state.shots += 1;
      }
      events |= EVENT_SHOOT;
    }
    return events;
  }

  function stepEnemies(dt) {
    const p = state.player;
    for (const e of state.enemies) {
      e.born = Math.max(0, e.born - dt);
      e.flash = Math.max(0, e.flash - dt * 6);
      const spec = ENEMY[e.kind];
      const speed = spec.speed + spec.speedPerWave * state.wave;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      if (e.kind === 'moth') {
        const wob = Math.sin(state.time * spec.wobble + e.phase) * 0.55;
        e.vx = (ux - uy * wob) * speed;
        e.vy = (uy + ux * wob) * speed;
      } else if (e.kind === 'weaver') {
        const zig = Math.sin(state.time * spec.zigzag + e.phase);
        e.vx = (ux - uy * zig * 0.9) * speed;
        e.vy = (uy + ux * zig * 0.9) * speed;
      } else if (e.kind === 'spitter') {
        const want = d > spec.keepDistance + 30 ? 1 : d < spec.keepDistance - 30 ? -0.7 : 0;
        const strafe = Math.sin(state.time * 1.4 + e.phase) * 0.5;
        e.vx = (ux * want - uy * strafe) * speed;
        e.vy = (uy * want + ux * strafe) * speed;
        e.shotTimer -= dt;
        if (e.shotTimer <= 0 && e.born <= 0 && p.dead <= 0) {
          e.shotTimer = spec.shotEvery * rand.range(0.85, 1.15);
          state.orbs.push({ x: e.x, y: e.y, vx: ux * spec.orbSpeed, vy: uy * spec.orbSpeed, life: 4, grazed: false });
        }
      } else {
        e.vx = ux * speed;
        e.vy = uy * speed;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const lo = FIELD.wall + e.radius * 0.6;
      e.x = Math.min(FIELD.width - lo, Math.max(lo, e.x));
      e.y = Math.min(FIELD.height - lo, Math.max(lo, e.y));
    }
  }

  function stepBullets(dt, events) {
    for (const b of state.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) continue;
      for (const e of state.enemies) {
        if (e.hp <= 0 || e.born > 0.15) continue;
        const rr = e.radius + 5;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          b.life = 0;
          e.hp -= 1;
          e.flash = 1;
          state.hits += 1;
          burst(b.x, b.y, '#ffe9a3', 3, 160);
          if (e.hp <= 0) {
            killEnemy(e);
            events |= EVENT_KILL;
          }
          break;
        }
      }
    }
    state.bullets = state.bullets.filter((b) => b.life > 0);
    state.enemies = state.enemies.filter((e) => e.hp > 0);
    return events;
  }

  function stepHazards(dt, events) {
    const p = state.player;
    for (const o of state.orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (o.x < FIELD.wall || o.x > FIELD.width - FIELD.wall || o.y < FIELD.wall || o.y > FIELD.height - FIELD.wall) o.life = 0;
    }
    state.orbs = state.orbs.filter((o) => o.life > 0);
    if (p.dead > 0 || state.over) return events;

    const hurtR = PLAYER.radius + 6;
    for (const o of state.orbs) {
      const d2 = dist2(o.x, o.y, p.x, p.y);
      if (d2 < hurtR * hurtR) {
        o.life = 0;
        if (p.invulnerable <= 0) {
          events |= EVENT_HURT;
          if (hurtPlayer()) events |= EVENT_OVER;
        }
      } else if (!o.grazed && d2 < PLAYER.grazeRadius * PLAYER.grazeRadius && p.invulnerable <= 0) {
        o.grazed = true;
        state.grazes += 1;
        bumpCombo();
        addScore(PLAYER.grazePoints, p.x, p.y - 26, 'GRAZE!');
        events |= EVENT_GRAZE;
      }
    }
    state.orbs = state.orbs.filter((o) => o.life > 0);

    for (const e of state.enemies) {
      if (e.born > 0) continue;
      const d2 = dist2(e.x, e.y, p.x, p.y);
      const touch = e.radius + PLAYER.radius - 2;
      if (d2 < touch * touch) {
        if (p.invulnerable <= 0) {
          e.hp = 0;
          burst(e.x, e.y, '#ff4d6d', 10, 220);
          events |= EVENT_HURT;
          if (hurtPlayer()) events |= EVENT_OVER;
        }
      } else if (!e.grazed && d2 < (PLAYER.grazeRadius + e.radius) ** 2 && p.invulnerable <= 0) {
        e.grazed = true;
        state.grazes += 1;
        bumpCombo();
        addScore(PLAYER.grazePoints, p.x, p.y - 26, 'GRAZE!');
        events |= EVENT_GRAZE;
      }
    }
    state.enemies = state.enemies.filter((e) => e.hp > 0);
    return events;
  }

  function stepPickups(dt, events) {
    const p = state.player;
    for (const pk of state.pickups) {
      pk.life -= dt;
      const d2 = dist2(pk.x, pk.y, p.x, p.y);
      if (p.dead <= 0 && d2 < DROP.magnetRadius * DROP.magnetRadius) {
        const d = Math.sqrt(d2) || 1;
        pk.vx += ((p.x - pk.x) / d) * 900 * dt;
        pk.vy += ((p.y - pk.y) / d) * 900 * dt;
      }
      pk.vx *= 1 - 2.2 * dt;
      pk.vy *= 1 - 2.2 * dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      if (p.dead <= 0 && d2 < (PLAYER.radius + DROP.pickupRadius + 4) ** 2) {
        pk.life = 0;
        events |= EVENT_PICKUP;
        if (pk.kind === 'core') {
          state.comboTimer = COMBO.window;
          addScore(DROP.corePoints, pk.x, pk.y - 14);
        } else if (pk.kind === 'spread') {
          p.spreadTimer = DROP.spreadSeconds;
          state.popups.push({ x: pk.x, y: pk.y - 14, text: 'TRIPLE!', life: 1.1, maxLife: 1.1 });
        } else if (pk.kind === 'shield') {
          p.shield = true;
          state.popups.push({ x: pk.x, y: pk.y - 14, text: 'SHIELD!', life: 1.1, maxLife: 1.1 });
        } else {
          state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
          state.popups.push({ x: pk.x, y: pk.y - 14, text: '+LIFE!', life: 1.2, maxLife: 1.2 });
        }
        burst(pk.x, pk.y, '#fff3c4', 8, 180);
      }
    }
    state.pickups = state.pickups.filter((pk) => pk.life > 0);
    return events;
  }

  function stepWaves(dt, events) {
    if (state.waveState === 'breather') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0 && !state.over) startWave();
      return events;
    }
    if (state.toSpawn > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const every = Math.max(WAVE.minSpawnEvery, WAVE.spawnEvery * WAVE.spawnShrink ** state.wave);
        state.spawnTimer = every;
        const batch = state.wave >= 6 ? 2 : 1;
        for (let i = 0; i < batch && state.toSpawn > 0; i += 1) {
          spawnEnemy(spawnKind(state.wave));
          state.toSpawn -= 1;
        }
      }
    } else if (state.enemies.length === 0 && !state.over) {
      const bonus = WAVE.clearBonusPerWave * state.wave + WAVE.clearBonusPerLife * state.lives;
      state.score += bonus;
      state.banner = `WAVE ${state.wave} CLEARED  +${bonus}`;
      state.bannerTimer = 2;
      state.waveState = 'breather';
      state.waveTimer = WAVE.breather;
      events |= EVENT_WAVE_CLEAR;
    }
    return events;
  }

  /** Advance one fixed step. `input` carries move, aim, firing, dash. */
  function step(dt, input) {
    let events = 0;
    state.time += dt;
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    state.shake = Math.max(0, state.shake - dt * 1.8);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    events = stepPlayer(dt, input, events);
    if (!state.over) {
      stepEnemies(dt);
      events = stepBullets(dt, events);
      events = stepHazards(dt, events);
      events = stepPickups(dt, events);
      events = stepWaves(dt, events);
    }
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 3 * dt;
      pt.vy *= 1 - 3 * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pop of state.popups) {
      pop.y -= 42 * dt;
      pop.life -= dt;
    }
    state.popups = state.popups.filter((pop) => pop.life > 0);
    return events;
  }

  reset();
  return { state, reset, step };
}
