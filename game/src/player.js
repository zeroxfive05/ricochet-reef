// SPARK, the player's ship: WASD to move, mouse to aim, hold to fire.
// Power-ups are timers on the ship, not inventory — grab, use, lose.
import { ARENA, PLAYER } from './config.js';
import { clampToArena } from './arena.js';
import { fireBullets } from './bullets.js';

export function createPlayer() {
  return {
    x: ARENA.x + ARENA.width / 2,
    y: ARENA.y + ARENA.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    invuln: 0,
    fireCooldown: 0,
    spreadUntil: 0,
    rapidUntil: 0,
    shield: false,
    alive: true,
  };
}

export function stepPlayer(state, input, dt, sfx) {
  const p = state.player;
  if (!p.alive) return;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  p.x += mx * PLAYER.speed * dt;
  p.y += my * PLAYER.speed * dt;
  const clamped = clampToArena(p.x, p.y, p.radius);
  p.x = clamped.x;
  p.y = clamped.y;
  p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  if (p.invuln > 0) p.invuln -= dt;
  p.fireCooldown -= dt;
  if (input.firing && p.fireCooldown <= 0) {
    fireBullets(state, p.angle);
    const interval = p.rapidUntil > state.time ? PLAYER.fireInterval / 2 : PLAYER.fireInterval;
    p.fireCooldown = interval;
    sfx.shoot();
  }
}

export function grantPowerup(state, kind) {
  const p = state.player;
  if (kind === 'spread') p.spreadUntil = state.time + 12;
  else if (kind === 'rapid') p.rapidUntil = state.time + 10;
  else if (kind === 'shield') p.shield = true;
}
