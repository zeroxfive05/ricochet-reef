// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Four screens: title, play, paused, game over.
//
// ?seed=N fixes the wave pattern. ?shot=cover|bounce|powerup|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. window.__game exposes the live state
// for play-testing: score, lives, wave, kills, and the raw arrays.
import { BEST_KEY, MAX_FRAME, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, readBest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, startGame, stepWorld } from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(seed);
world.best = readBest();
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const sfx = createAudio();
world.sfx = sfx;

// Live handle for play-testing: everything a test needs to prove the game
// really plays — real score, real lives, real wave, real kills.
window.__game = {
  world,
  get state() {
    return world.state;
  },
  get screen() {
    return world.state.screen;
  },
  version: 'ricochet-reef-1.0.0',
};

function confirm() {
  sfx.unlock();
  const s = world.state;
  if (s.screen === SCREEN_TITLE) startGame(world);
  else if (s.screen === SCREEN_OVER) startGame(world);
  else if (s.screen === SCREEN_PAUSED) s.screen = SCREEN_PLAY;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > MAX_FRAME) dt = MAX_FRAME;
    const inp = input.read();
    const s = world.state;
    if (inp.actions.has(ACTION_MUTE)) {
      sfx.toggleMute();
    }
    if (inp.actions.has(ACTION_RESTART) && (s.screen === SCREEN_PLAY || s.screen === SCREEN_OVER || s.screen === SCREEN_PAUSED)) {
      startGame(world);
    } else if (inp.actions.has(ACTION_PAUSE)) {
      if (s.screen === SCREEN_PLAY) s.screen = SCREEN_PAUSED;
      else if (s.screen === SCREEN_PAUSED) s.screen = SCREEN_PLAY;
    } else if (inp.actions.has(ACTION_CONFIRM)) {
      confirm();
    }
    if (s.screen === SCREEN_PLAY) {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        stepWorld(world, inp, STEP);
        acc -= STEP;
        guard += 1;
      }
      if (guard === 8) acc = 0;
    }
    renderer.draw(world.state, world.state.screen, world.best);
  }
  requestAnimationFrame(frame);
}
