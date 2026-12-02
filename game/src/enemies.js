// The four enemy kinds and how a wave is built. Shield Orbs are the twist
// made flesh: a direct shot only sparks off them — only a bounced bullet bites.
import { ARENA, ENEMY, WAVE } from './config.js';

export const KIND_DRIFTER = 'drifter';
export const KIND_DARTER = 'darter';
export const KIND_SPINNER = 'spinner';
export const KIND_SHIELD = 'shieldOrb';

export function waveMix(wave) {
  const kinds = [];
  if (wave >= 4) kinds.push(KIND_DARTER);
  if (wave >= 3) kinds.push(KIND_SHIELD);
  if (wave >= 2) kinds.push(KIND_SPINNER);
  kinds.push(KIND_DRIFTER);
  return kinds;
}

export function waveSize(wave) {
  return WAVE.baseCount + WAVE.perWave * wave;
}

// Pick the next kind to spawn for this wave: drifters always, the rest join
// as the waves climb, so the mix reads differently every wave.
export function pickSpawnKind(rng, wave) {
  const roll = rng.next();
  if (wave >= 4 && roll < 0.22) return KIND_DARTER;
  if (wave >= 3 && roll < 0.36) return KIND_SHIELD;
  if (wave >= 2 && roll < 0.56) return KIND_SPINNER;
  return KIND_DRIFTER;
}

function edgeSpawn(rng) {
  const side = rng.int(0, 3);
  const m = 30;
  if (side === 0) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.width - m), y: ARENA.y + m };
  if (side === 1) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.width - m), y: ARENA.y + ARENA.height - m };
  if (side === 2) return { x: ARENA.x + m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.height - m) };
  return { x: ARENA.x + ARENA.width - m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.height - m) };
}

export function spawnEnemy(state, kind) {
  const cfg = ENEMY[kind];
  const at = edgeSpawn(state.rng);
  const speed = cfg.speed + state.wave * 2.5;
  state.enemies.push({
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    radius: cfg.radius,
    hp: cfg.hp,
    maxHp: cfg.hp,
    speed,
    score: cfg.score,
    name: cfg.name,
    born: state.time,
    phase: state.rng.range(0, Math.PI * 2),
    mode: 'approach',
    modeTimer: 0,
    tx: 0,
    ty: 0,
    flash: 0,
    dead: false,
  });
}

function steerToward(e, tx, ty, dt, speed) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.vx = (dx / d) * speed;
  e.vy = (dy / d) * speed;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}

export function stepEnemies(state, dt) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.flash > 0) e.flash -= dt;
    if (e.kind === KIND_DRIFTER || e.kind === KIND_SHIELD) {
      // Slow, steady hunt with a lazy wobble — the baseline threat.
      const wob = Math.sin(state.time * 1.6 + e.phase) * 0.5;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += ((dx / d) * e.speed + -dy / d * wob * 30) * dt;
      e.y += ((dy / d) * e.speed + dx / d * wob * 30) * dt;
    } else if (e.kind === KIND_SPINNER) {
      // Sine-weave approach: readable, dodgeable, never a straight line.
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const perp = Math.sin(state.time * ENEMY.spinnerWobbleHz + e.phase) * 90;
      e.x += ((dx / d) * e.speed + -dy / d * perp) * dt;
      e.y += ((dy / d) * e.speed + dx / d * perp) * dt;
    } else if (e.kind === KIND_DARTER) {
      // Telegraph, then charge: the wind-up is the warning, the line is the tell.
      e.modeTimer -= dt;
      if (e.mode === 'approach') {
        steerToward(e, p.x, p.y, dt, e.speed);
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < 280 && e.modeTimer <= 0) {
          e.mode = 'telegraph';
          e.modeTimer = ENEMY.darterTelegraphSeconds;
        }
      } else if (e.mode === 'telegraph') {
        if (e.modeTimer <= 0) {
          e.mode = 'charge';
          e.tx = p.x;
          e.ty = p.y;
          e.modeTimer = 0.7;
        }
      } else if (e.mode === 'charge') {
        steerToward(e, e.tx, e.ty, dt, ENEMY.darterChargeSpeed);
        if (e.modeTimer <= 0) {
          e.mode = 'recover';
          e.modeTimer = ENEMY.darterRecoverSeconds;
        }
      } else {
        if (e.modeTimer <= 0) {
          e.mode = 'approach';
          e.modeTimer = 0;
        }
      }
    }
    // Enemies stay inside the reef; the walls are theirs too.
    e.x = Math.min(ARENA.x + ARENA.width - e.radius, Math.max(ARENA.x + e.radius, e.x));
    e.y = Math.min(ARENA.y + ARENA.height - e.radius, Math.max(ARENA.y + e.radius, e.y));
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
}

// A Shield Orb shrugs off a bullet that has never bounced. That is the rule
// the whole game teaches: bank it first, then it counts.
export function bulletHurts(bullet, enemy) {
  if (enemy.kind === KIND_SHIELD && bullet.bounces === 0) return false;
  return true;
}
