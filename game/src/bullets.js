// Player bullets: they never die on a wall. Each bounce adds damage and
// doubles the score the kill will pay — the whole game in one module.
import { BULLET, PLAYER } from './config.js';
import { bounceMove } from './arena.js';

export function fireBullets(state, angle) {
  const spread = state.player.spreadUntil > state.time;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const off of angles) {
    const a = angle + off;
    state.bullets.push({
      x: state.player.x + Math.cos(a) * (PLAYER.radius + 8),
      y: state.player.y + Math.sin(a) * (PLAYER.radius + 8),
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      px: state.player.x,
      py: state.player.y,
      bounces: 0,
      radius: PLAYER.bulletRadius,
      dead: false,
    });
  }
  state.stats.shotsFired += angles.length;
}

// Damage of a bullet right now: 1 + bounces, capped.
export function bulletDamage(bullet) {
  return 1 + Math.min(bullet.bounces, BULLET.maxBonusDamage);
}

// Score multiplier of a kill by this bullet: 2^bounces, capped at x8.
export function bulletScoreMult(bullet) {
  return Math.min(Math.pow(2, bullet.bounces), BULLET.maxBounceMult);
}

export function stepBullets(state, dt, onBounce) {
  for (const b of state.bullets) {
    b.px = b.x;
    b.py = b.y;
    const moved = bounceMove(b.x, b.y, b.vx, b.vy, b.radius, dt);
    b.x = moved.x;
    b.y = moved.y;
    b.vx = moved.vx;
    b.vy = moved.vy;
    if (moved.hits > 0) {
      b.bounces += moved.hits;
      onBounce(b);
      if (b.bounces > BULLET.maxBounces) b.dead = true;
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead);
}
