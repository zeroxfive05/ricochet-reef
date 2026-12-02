// The reef walls: every bullet that touches one comes back, faster in worth.
// Pure geometry — reflect a velocity, count the bounce, say which wall it was.
import { ARENA } from './config.js';

export function clampToArena(x, y, radius) {
  return {
    x: Math.min(ARENA.x + ARENA.width - radius, Math.max(ARENA.x + radius, x)),
    y: Math.min(ARENA.y + ARENA.height - radius, Math.max(ARENA.y + radius, y)),
  };
}

export function insideArena(x, y, margin = 0) {
  return (
    x >= ARENA.x - margin &&
    x <= ARENA.x + ARENA.width + margin &&
    y >= ARENA.y - margin &&
    y <= ARENA.y + ARENA.height + margin
  );
}

// Move a point by (vx, vy) * dt, reflecting off the walls. Returns the new
// position, the reflected velocity, and how many walls it hit this step.
export function bounceMove(x, y, vx, vy, radius, dt) {
  let nx = x + vx * dt;
  let ny = y + vy * dt;
  let nvx = vx;
  let nvy = vy;
  let hits = 0;
  const left = ARENA.x + radius;
  const right = ARENA.x + ARENA.width - radius;
  const top = ARENA.y + radius;
  const bottom = ARENA.y + ARENA.height - radius;
  if (nx < left) {
    nx = left + (left - nx);
    nvx = -nvx;
    hits += 1;
  } else if (nx > right) {
    nx = right - (nx - right);
    nvx = -nvx;
    hits += 1;
  }
  if (ny < top) {
    ny = top + (top - ny);
    nvy = -nvy;
    hits += 1;
  } else if (ny > bottom) {
    ny = bottom - (ny - bottom);
    nvy = -nvy;
    hits += 1;
  }
  return { x: nx, y: ny, vx: nvx, vy: nvy, hits };
}

// Mirror a target point across one wall, for bank-shot aiming: aim at the
// mirror and the bullet bounces into the real target.
export function mirrorAcrossWall(tx, ty, wall) {
  if (wall === 'left') return { x: 2 * ARENA.x - tx, y: ty };
  if (wall === 'right') return { x: 2 * (ARENA.x + ARENA.width) - tx, y: ty };
  if (wall === 'top') return { x: tx, y: 2 * ARENA.y - ty };
  return { x: tx, y: 2 * (ARENA.y + ARENA.height) - ty };
}

export const WALLS = ['left', 'right', 'top', 'bottom'];
