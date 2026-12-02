// RICOCHET REEF — tuning constants. One place holds every number the game
// balances on, so a balance change is a one-line edit, never a hunt.
export const VIEW = { width: 1280, height: 800 };

// The arena is the reef: HUD lives above it, the walls bounce every bullet.
export const ARENA = { x: 40, y: 96, width: 1200, height: 664 };

export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;

export const PLAYER = {
  radius: 14,
  speed: 350,
  fireInterval: 0.16,
  bulletSpeed: 760,
  bulletRadius: 4,
  startLives: 3,
  invulnSeconds: 2,
  respawnKnock: 260,
};

export const BULLET = {
  maxBounces: 6,
  // Damage grows with bounces: 1 + bounces, capped at 4 (a 3+ bounce shot).
  maxBonusDamage: 3,
  // Score multiplier per bounce: 2^bounces, capped at x8 (3 bounces).
  maxBounceMult: 8,
};

export const COMBO = {
  windowSeconds: 2.5,
  cap: 20,
  // Score multiplier: 1 + 0.1 per combo step, capped at x3.
  perStep: 0.1,
  maxMult: 3,
};

export const WAVE = {
  baseCount: 4,
  perWave: 2,
  spawnGapSeconds: 0.45,
  clearBonus: 250,
  intermissionSeconds: 1.4,
};

export const ENEMY = {
  drifter: { hp: 1, radius: 16, speed: 58, score: 10, name: 'DRIFTER' },
  darter: { hp: 1, radius: 13, speed: 92, score: 20, name: 'DARTER' },
  spinner: { hp: 2, radius: 15, speed: 84, score: 30, name: 'SPINNER' },
  shieldOrb: { hp: 3, radius: 18, speed: 46, score: 50, name: 'SHIELD ORB' },
  darterTelegraphSeconds: 0.55,
  darterChargeSpeed: 540,
  darterRecoverSeconds: 1.3,
  spinnerWobbleHz: 2.2,
};

export const POWERUP = {
  dropChance: 0.12,
  radius: 15,
  fallSpeed: 46,
  spreadSeconds: 12,
  rapidSeconds: 10,
  kinds: ['spread', 'rapid', 'shield'],
};

export const BEST_KEY = 'ricochet-reef-best';
export const HIT_STOP_SECONDS = 0.045;
export const SHAKE_MAX = 14;
