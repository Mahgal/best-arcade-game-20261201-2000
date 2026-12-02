// Ember Drift — every tuning number and colour in one place.
// The arena is a fixed 1280x720 logical field; the renderer scales it
// to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720, wall: 26 };

/** Fixed simulation step: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 15,
  speed: 355,
  accel: 2600,
  fireRate: 7.5,
  bulletSpeed: 760,
  bulletLife: 0.95,
  invulnerable: 1.4,
  dashTime: 0.17,
  dashSpeed: 3.4,
  dashCooldown: 1.05,
  startLives: 3,
  maxLives: 5,
  grazeRadius: 46,
  grazePoints: 15,
};

export const COMBO = { window: 3.2, max: 8 };

export const ENEMY = {
  moth: { radius: 16, hp: 1, speed: 118, speedPerWave: 7, score: 50, wobble: 2.6 },
  weaver: { radius: 14, hp: 2, speed: 168, speedPerWave: 8, score: 100, zigzag: 5.2 },
  spitter: { radius: 17, hp: 3, speed: 92, speedPerWave: 4, score: 150, keepDistance: 270, shotEvery: 2.3, orbSpeed: 235 },
  brute: { radius: 30, hp: 7, speed: 58, speedPerWave: 3, score: 250, splitInto: 2 },
};

export const WAVE = {
  baseBudget: 7,
  budgetPerWave: 3,
  spawnEvery: 0.85,
  spawnShrink: 0.94,
  minSpawnEvery: 0.28,
  breather: 2.4,
  clearBonusPerWave: 100,
  clearBonusPerLife: 50,
};

export const DROP = {
  core: 0.34,
  spread: 0.07,
  shield: 0.05,
  life: 0.025,
  lifeFromWave: 5,
  spreadSeconds: 12,
  corePoints: 25,
  pickupRadius: 13,
  pickupLife: 9,
  magnetRadius: 120,
};

export const PALETTE = {
  night: '#0d1026',
  deep: '#151a3d',
  rim: '#2b3468',
  star: '#aeb8ff',
  lantern: '#ffd166',
  lanternCore: '#fff3c4',
  flame: '#ff8c42',
  bullet: '#ffe9a3',
  moth: '#ff5d8f',
  weaver: '#4dd8ff',
  spitter: '#9dff57',
  brute: '#c77dff',
  orb: '#ff6b4a',
  core: '#ffd166',
  spread: '#4dd8ff',
  shield: '#7dffcb',
  life: '#ff8fab',
  text: '#f4f6ff',
  muted: '#9aa3c7',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-drift.best';
