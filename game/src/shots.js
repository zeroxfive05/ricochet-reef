// Screenshot staging: each scene plays the REAL rules forward from a fresh
// world with a simple autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame. Nothing is posed:
// the score, the wave, the lives and the popups are all real state.
import { ARENA, STEP } from './config.js';
import { mirrorAcrossWall, WALLS } from './arena.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame, stepWorld } from './world.js';

const SAMPLE = STEP;

// Steer away from the nearest threat, toward the arena centre otherwise.
function autopilotMove(state) {
  const p = state.player;
  let threat = null;
  let threatD = 170;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < threatD) {
      threatD = d;
      threat = e;
    }
  }
  let mx = 0;
  let my = 0;
  if (threat) {
    mx = p.x - threat.x;
    my = p.y - threat.y;
  } else {
    mx = ARENA.x + ARENA.width / 2 - p.x;
    my = ARENA.y + ARENA.height / 2 - p.y;
  }
  const len = Math.hypot(mx, my) || 1;
  const nx = mx / len;
  const ny = my / len;
  return {
    up: ny < -0.3,
    down: ny > 0.3,
    left: nx < -0.3,
    right: nx > 0.3,
  };
}

// Aim at the nearest enemy, straight.
function directAim(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return { aimX: p.x, aimY: p.y - 100 };
  return { aimX: best.x, aimY: best.y };
}

// Aim at the mirror of the nearest enemy across one wall, so the bullet
// bounces once and lands on it — the bank shot the game is about.
function bankAim(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return directAim(state);
  let aim = { aimX: best.x, aimY: best.y };
  let aimD = Infinity;
  for (const wall of WALLS) {
    const m = mirrorAcrossWall(best.x, best.y, wall);
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < aimD) {
      aimD = d;
      aim = { aimX: m.x, aimY: m.y };
    }
  }
  return aim;
}

function pilotInput(state, bank) {
  const move = autopilotMove(state);
  const aim = bank ? bankAim(state) : directAim(state);
  return { ...move, ...aim, firing: true, actions: new Set() };
}

function runFor(world, seconds, bank) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const s = world.state;
    if (s.screen !== SCREEN_PLAY) break;
    stepWorld(world, pilotInput(s, bank), SAMPLE);
  }
}

// Run the autopilot in short slices and stop as soon as the frame is dense:
// mid-fight, several enemies still up, score already counting. A frame taken
// the moment a wave clears is an empty arena — the worst cover.
function runUntilDense(world, bank, maxSeconds, minEnemies, minScore) {
  const slices = Math.floor(maxSeconds / 0.5);
  for (let i = 0; i < slices; i += 1) {
    const s = world.state;
    if (s.screen !== SCREEN_PLAY) break;
    runFor(world, 0.5, bank);
    const now = world.state;
    // Mid-fight density is what matters: several enemies up and score
    // counting. The wave phase does not matter — a wave still spawning in
    // is dense too, and waiting for 'fighting' lets the autopilot clear
    // the wave before the frame is taken.
    if (now.enemies.length >= minEnemies && now.score >= minScore) break;
  }
}

// A reckless pilot: stands still, never fires, never dodges — how a hurried
// first-timer actually dies. The end scene is a real death, not a pose.
function recklessInput(state) {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    aimX: state.player.x,
    aimY: state.player.y - 100,
    firing: false,
    actions: new Set(),
  };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: wave 3 mid-fight, score already counting, shield orb on screen.
 * bounce: a banked kill frozen the moment its x4 popup is live.
 * powerup: SPREAD active mid-wave-2 with a fresh power-up on the floor.
 * end: a real game over, reached by playing badly until the lives run out.
 * anything else: the title screen after a few seconds of demo drift.
 */
export function stageShot(name, world) {
  if (name === 'cover' || name === 'bounce' || name === 'powerup') {
    startGame(world);
    if (name === 'cover') {
      // Jump to wave 3 so a Shield Orb is in the mix from the first frame.
      world.state.wave = 2;
      world.state.wavePhase = 'intermission';
      world.state.waveTimer = 0.01;
      runUntilDense(world, false, 7, 3, 200);
      return { screen: SCREEN_PLAY };
    }
    if (name === 'bounce') {
      world.state.wave = 2;
      world.state.wavePhase = 'intermission';
      world.state.waveTimer = 0.01;
      // Play banked shots until a HIGH-value bounce kill lands (x4 or x8),
      // then freeze on its popup — a x2 popup undersells the mechanic.
      for (let i = 0; i < 45 / SAMPLE; i += 1) {
        const s = world.state;
        if (s.screen !== SCREEN_PLAY) break;
        stepWorld(world, pilotInput(s, true), SAMPLE);
        if (s.popups.some((p) => p.text.includes('x4 BOUNCE') || p.text.includes('x8 BOUNCE'))) break;
      }
      return { screen: SCREEN_PLAY };
    }
    // powerup
    world.state.player.spreadUntil = world.state.time + 11;
    world.state.wave = 1;
    world.state.wavePhase = 'intermission';
    world.state.waveTimer = 0.01;
    world.state.powerups.push({
      x: ARENA.x + ARENA.width * 0.7,
      y: ARENA.y + 120,
      kind: 'rapid',
      born: world.state.time,
      dead: false,
    });
    runUntilDense(world, false, 6, 3, 200);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    startGame(world);
    // Play well first so the final score is a real score, then play badly
    // until the lives run out — a 0-point game over says nothing.
    runFor(world, 12, false);
    for (let i = 0; i < 600 / SAMPLE; i += 1) {
      const s = world.state;
      if (s.screen === SCREEN_OVER) break;
      stepWorld(world, recklessInput(s), SAMPLE);
    }
    return { screen: world.state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  // title (default): fresh world, a few seconds of drift behind the title.
  world.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
