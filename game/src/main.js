// Ember Drift — boot and game loop. Wires input, world, renderer
// and sound together; runs the simulation at a fixed step with an
// accumulator so play feels the same on every display. With
// ?shot=<scene>&seed=<n> it stages one settled frame instead.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { drawFrame, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_DASH, EVENT_GRAZE, EVENT_HURT, EVENT_KILL, EVENT_OVER,
  EVENT_PICKUP, EVENT_SHOOT, EVENT_WAVE_CLEAR, makeWorld,
} from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

let viewScale = 1;
let viewX = 0;
let viewY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  viewX = (canvas.width - FIELD.width * viewScale) / 2;
  viewY = (canvas.height - FIELD.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  return { x: (px - viewX) / viewScale, y: (py - viewY) / viewScale };
}

function draw(state, screen, best) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07081a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);
  drawFrame(ctx, state, screen, best);
}

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be unavailable (private mode); the game plays on.
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 1;

if (shot) {
  const world = makeWorld(seed);
  const staged = stageShot(shot, world);
  draw(world.state, staged.screen, staged.best);
  status.textContent = `Ember Drift staged scene ${shot}: score ${world.state.score}, wave ${world.state.wave}.`;
} else {
  const world = makeWorld((Date.now() % 2147483647) || 7);
  const input = makeInput(canvas, toField);
  const audio = makeAudio();
  let best = loadBest();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce() {
    const s = world.state;
    status.textContent = screen === SCREEN_OVER
      ? `Game over. Final score ${s.score}. Wave ${s.wave}.`
      : `Score ${s.score}. Lives ${s.lives}. Wave ${Math.max(1, s.wave)}.`;
  }

  function playSounds(events) {
    if (events & EVENT_SHOOT) audio.shoot();
    if (events & EVENT_KILL) audio.kill(world.state.combo);
    if (events & EVENT_GRAZE) audio.graze();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HURT) audio.hurt();
    if (events & EVENT_DASH) audio.graze();
    if (events & EVENT_WAVE_CLEAR) audio.waveClear();
    if (events & EVENT_OVER) audio.gameOver();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const presses = input.takePresses();
    if (presses.mute) audio.toggleMute();
    if (presses.start || presses.dash) audio.unlock();

    if (screen === SCREEN_TITLE) {
      world.state.time += STEP;
      if (presses.start) {
        world.reset();
        screen = SCREEN_PLAY;
        announce();
      }
    } else if (screen === SCREEN_OVER) {
      world.state.time += STEP;
      if (presses.start) {
        world.reset();
        screen = SCREEN_PLAY;
        announce();
      }
    } else if (screen === SCREEN_PAUSE) {
      if (presses.pause || presses.start) screen = SCREEN_PLAY;
    } else {
      if (presses.pause) {
        screen = SCREEN_PAUSE;
      } else {
        accumulator += Math.min(0.25, (now - last) / 1000);
        let stepped = false;
        while (accumulator >= STEP) {
          const events = world.step(STEP, {
            moveX: input.moveX,
            moveY: input.moveY,
            aimX: input.aimX,
            aimY: input.aimY,
            firing: input.firing,
            dash: presses.dash,
          });
          presses.dash = false;
          playSounds(events);
          accumulator -= STEP;
          stepped = true;
          if (world.state.over) {
            screen = SCREEN_OVER;
            if (world.state.score > best) {
              best = world.state.score;
              saveBest(best);
            }
            announce();
            break;
          }
        }
        if (stepped && Math.floor(world.state.time * 2) !== Math.floor((world.state.time - STEP) * 2)) announce();
      }
    }
    last = now;
    draw(world.state, screen, best);
  }
  requestAnimationFrame(frame);
}
