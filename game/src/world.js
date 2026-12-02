// The game itself: state, wave flow, scoring, lives, collisions. The loop
// calls step() in fixed 1/60 s slices; rendering never touches these numbers.
// Scoring, the rule that pays for risk: kill = base x 2^bounces (cap x8)
// x combo (1 + 0.1/step, cap x3). A point-blank kill pays 10; a 3-bounce kill
// at full combo pays 240.
import { ARENA, BEST_KEY, COMBO, HIT_STOP_SECONDS, PLAYER, POWERUP, STEP, WAVE } from './config.js';
import { createRandom } from './random.js';
import { bulletDamage, bulletScoreMult, stepBullets } from './bullets.js';
import { bulletHurts, pickSpawnKind, spawnEnemy, stepEnemies, waveSize } from './enemies.js';
import { createPlayer, grantPowerup, stepPlayer } from './player.js';
import { spawnBurst, spawnPopup, stepParticles } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;

export function createWorld(seed) {
  const world = {
    rng: createRandom(seed),
    seed,
    state: null,
    best: 0,
    sfx: null,
  };
  world.state = freshState(world);
  return world;
}

function freshState(world) {
  return {
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    lives: PLAYER.startLives,
    wave: 0,
    wavePhase: 'idle',
    waveTimer: 0,
    toSpawn: 0,
    spawnTimer: 0,
    player: createPlayer(),
    bullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    popups: [],
    shake: 0,
    hitStop: 0,
    flashRed: 0,
    banner: '',
    bannerTimer: 0,
    deathCause: '',
    stats: { shotsFired: 0, shotsHit: 0, bounceKills: 0, maxBounces: 0 },
    rng: world.rng,
  };
}

export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private windows: the best score lasts this visit only.
  }
}

export function startGame(world) {
  const s = freshState(world);
  s.screen = SCREEN_PLAY;
  s.best = world.best;
  world.state = s;
  nextWave(world);
}

function nextWave(world) {
  const s = world.state;
  s.wave += 1;
  s.wavePhase = 'spawning';
  s.toSpawn = waveSize(s.wave);
  s.spawnTimer = 0.3;
  s.banner = `WAVE ${s.wave}`;
  s.bannerTimer = 1.4;
}

function scoreKill(world, enemy, bullet) {
  const s = world.state;
  if (s.comboTimer > 0) s.combo = Math.min(s.combo + 1, COMBO.cap);
  else s.combo = 1;
  s.comboTimer = COMBO.windowSeconds;
  const bounceMult = bulletScoreMult(bullet);
  const comboMult = Math.min(1 + (s.combo - 1) * COMBO.perStep, COMBO.maxMult);
  const points = Math.round(enemy.score * bounceMult * comboMult);
  s.score += points;
  s.kills += 1;
  if (bullet.bounces > 0) s.stats.bounceKills += 1;
  s.stats.maxBounces = Math.max(s.stats.maxBounces, bullet.bounces);
  const label =
    bullet.bounces > 0
      ? `+${points}  x${bounceMult} BOUNCE`
      : `+${points}`;
  spawnPopup(s, enemy.x, enemy.y - 10, label, bullet.bounces >= 2 ? '#ffd23e' : '#e8f6ff', bullet.bounces >= 2);
  return points;
}

function killEnemy(world, enemy, bullet) {
  const s = world.state;
  enemy.dead = true;
  scoreKill(world, enemy, bullet);
  const colors = { drifter: '#ff5d8f', darter: '#ff9f1c', spinner: '#b388ff', shieldOrb: '#39d0ff' };
  spawnBurst(s, enemy.x, enemy.y, colors[enemy.kind] ?? '#ffffff', enemy.kind === 'shieldOrb' ? 22 : 14);
  s.hitStop = Math.max(s.hitStop, HIT_STOP_SECONDS);
  world.sfx.kill(bullet.bounces);
  if (s.rng.next() < POWERUP.dropChance) {
    s.powerups.push({
      x: enemy.x,
      y: enemy.y,
      kind: s.rng.pick(POWERUP.kinds),
      born: s.time,
      dead: false,
    });
  }
}

function hurtPlayer(world, enemy) {
  const s = world.state;
  const p = s.player;
  if (p.invuln > 0 || !p.alive) return false;
  if (p.shield) {
    p.shield = false;
    enemy.dead = true;
    spawnBurst(s, enemy.x, enemy.y, '#7dffd4', 18);
    spawnPopup(s, p.x, p.y - 24, 'SHIELD BLOCKED IT!', '#7dffd4', true);
    p.invuln = 1;
    world.sfx.powerup();
    return false;
  }
  s.lives -= 1;
  s.deathCause = enemy.name;
  s.flashRed = 0.45;
  s.shake = 1;
  s.combo = 0;
  s.comboTimer = 0;
  spawnBurst(s, p.x, p.y, '#ff5d5d', 26, 320);
  world.sfx.hit();
  if (s.lives <= 0) {
    p.alive = false;
    endGame(world);
    return true;
  }
  // Knock the player away from what hit them, then a breather.
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  p.x = Math.min(ARENA.x + ARENA.width - p.radius, Math.max(ARENA.x + p.radius, p.x + (dx / d) * 60));
  p.y = Math.min(ARENA.y + ARENA.height - p.radius, Math.max(ARENA.y + p.radius, p.y + (dy / d) * 60));
  p.invuln = PLAYER.invulnSeconds;
  return true;
}

function endGame(world) {
  const s = world.state;
  s.screen = SCREEN_OVER;
  if (s.score > world.best) {
    world.best = s.score;
    saveBest(s.score);
  }
  s.banner = '';
  world.sfx.gameOver();
}

function collideBullets(world) {
  const s = world.state;
  for (const b of s.bullets) {
    if (b.dead) continue;
    for (const e of s.enemies) {
      if (e.dead) continue;
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const rr = b.radius + e.radius;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (!bulletHurts(b, e)) {
        b.dead = true;
        spawnBurst(s, b.x, b.y, '#9adfff', 6, 140);
        spawnPopup(s, e.x, e.y - 26, 'BOUNCE ONLY!', '#39d0ff');
        world.sfx.spark();
        break;
      }
      s.stats.shotsHit += 1;
      e.hp -= bulletDamage(b);
      e.flash = 0.12;
      b.dead = true;
      spawnBurst(s, b.x, b.y, '#ffffff', 5, 160);
      if (e.hp <= 0) killEnemy(world, e, b);
      break;
    }
  }
  s.bullets = s.bullets.filter((b) => !b.dead);
}

function collidePlayer(world) {
  const s = world.state;
  const p = s.player;
  if (!p.alive) return;
  for (const e of s.enemies) {
    if (e.dead) continue;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const rr = p.radius + e.radius - 2;
    if (dx * dx + dy * dy > rr * rr) continue;
    if (hurtPlayer(world, e)) return;
    e.dead = true;
    spawnBurst(s, e.x, e.y, '#ff5d5d', 12);
    break;
  }
  s.enemies = s.enemies.filter((e) => !e.dead);
  for (const pu of s.powerups) {
    if (pu.dead) continue;
    const dx = p.x - pu.x;
    const dy = p.y - pu.y;
    const rr = p.radius + POWERUP.radius + 6;
    if (dx * dx + dy * dy > rr * rr) continue;
    pu.dead = true;
    grantPowerup(s, pu.kind);
    spawnPopup(s, p.x, p.y - 28, pu.kind.toUpperCase() + '!', '#7dffd4', true);
    world.sfx.powerup();
  }
  s.powerups = s.powerups.filter((pu) => !pu.dead);
}

function stepWave(world, dt) {
  const s = world.state;
  if (s.wavePhase === 'spawning') {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0 && s.toSpawn > 0) {
      spawnEnemy(s, pickSpawnKind(s.rng, s.wave));
      s.toSpawn -= 1;
      s.spawnTimer = WAVE.spawnGapSeconds;
    }
    if (s.toSpawn === 0) s.wavePhase = 'fighting';
  } else if (s.wavePhase === 'fighting') {
    if (s.enemies.length === 0) {
      s.score += WAVE.clearBonus;
      s.wavePhase = 'intermission';
      s.waveTimer = WAVE.intermissionSeconds;
      s.banner = `WAVE CLEAR  +${WAVE.clearBonus}`;
      s.bannerTimer = 1.4;
      world.sfx.waveClear();
    }
  } else if (s.wavePhase === 'intermission') {
    s.waveTimer -= dt;
    if (s.waveTimer <= 0) nextWave(world);
  }
  for (const pu of s.powerups) pu.y += POWERUP.fallSpeed * dt;
  s.powerups = s.powerups.filter((pu) => pu.y < ARENA.y + ARENA.height - 4 && !pu.dead);
}

// One fixed step of the real game. Returns an event bitmask (hit / over).
export function stepWorld(world, input, dt = STEP) {
  const s = world.state;
  if (s.screen !== SCREEN_PLAY) return EVENT_NONE;
  if (s.hitStop > 0) {
    s.hitStop -= dt;
    return EVENT_NONE;
  }
  s.time += dt;
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.combo = 0;
  }
  if (s.bannerTimer > 0) s.bannerTimer -= dt;
  if (s.flashRed > 0) s.flashRed -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.6);

  stepPlayer(s, input, dt, world.sfx);
  stepBullets(s, dt, (b) => world.sfx.bounce(b.bounces));
  stepEnemies(s, dt);
  stepWave(world, dt);
  collideBullets(world);
  const before = s.lives;
  collidePlayer(world);
  stepParticles(s, dt);
  if (s.screen === SCREEN_OVER) return EVENT_OVER;
  if (s.lives < before) return EVENT_HIT;
  return EVENT_NONE;
}
