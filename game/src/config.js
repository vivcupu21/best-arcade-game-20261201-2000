// Ember Rebound — tuning, palette and wave tables.
// One job: every number the game balances on lives here, so tuning never
// hides inside gameplay code.

export const WORLD = {
  width: 1280,
  height: 800,
  hudHeight: 76,
  arenaTop: 84,
};

export const COLORS = {
  bgTop: '#0b1030',
  bgBottom: '#1a0b2e',
  reef: '#241447',
  reefFar: '#1a0e33',
  star: '#cfe4ff',
  player: '#5ef2e2',
  playerCore: '#eafffb',
  shield: '#7df9ff',
  ember: '#ffb347',
  emberHot: '#ff7b2f',
  orb: '#ff5d7a',
  drifter: '#ff8fa3',
  darter: '#c77dff',
  spinner: '#ffd166',
  boss: '#ff4d6d',
  powerWide: '#7df9ff',
  powerSwift: '#9dff6e',
  powerHeart: '#ff6b9d',
  powerMagnet: '#e0aaff',
  text: '#f4f1ff',
  textDim: '#9d94c7',
  gold: '#ffd166',
};

export const TUNING = {
  playerRadius: 18,
  playerSpeed: 340,
  playerAccel: 2600,
  playerFriction: 6.5,
  shieldReach: 58,
  shieldArc: Math.PI * 0.62,
  maxStored: 6,
  sparkCooldown: 0.32,
  sparkSpeed: 620,
  sparkDamage: 1,
  emberSpeed: 780,
  emberDamage: 3,
  emberPierce: 1,
  dashCooldown: 1.6,
  dashSpeed: 900,
  dashTime: 0.16,
  invulnTime: 2.0,
  startLives: 3,
  maxLives: 5,
  orbCatchBonus: 25,
  waveClearBonus: 250,
  comboStep: 0.1,
  comboCap: 5,
  magnetRadius: 220,
  powerupDropChance: 0.16,
  heartDropChance: 0.03,
};

export const SCORE = {
  drifter: 100,
  darter: 150,
  spinner: 200,
  boss: 2000,
  catchClose: 25,
  waveClear: 250,
};

export const ENEMY_TYPES = {
  drifter: {
    radius: 20,
    hp: 1,
    speed: 62,
    score: SCORE.drifter,
    shootEvery: 2.4,
    orbSpeed: 170,
    color: COLORS.drifter,
  },
  darter: {
    radius: 15,
    hp: 1,
    speed: 185,
    score: SCORE.darter,
    shootEvery: 0,
    orbSpeed: 0,
    color: COLORS.darter,
  },
  spinner: {
    radius: 22,
    hp: 2,
    speed: 48,
    score: SCORE.spinner,
    shootEvery: 3.1,
    orbSpeed: 150,
    color: COLORS.spinner,
  },
  boss: {
    radius: 54,
    hp: 42,
    speed: 34,
    score: SCORE.boss,
    shootEvery: 1.5,
    orbSpeed: 190,
    color: COLORS.boss,
  },
};

// How many of each enemy a wave fields, and how fast they arrive.
export function wavePlan(wave) {
  const isBoss = wave % 5 === 0;
  const drifters = Math.min(3 + wave, 14);
  const darters = wave >= 2 ? Math.min(1 + Math.floor(wave * 0.7), 10) : 0;
  const spinners = wave >= 3 ? Math.min(Math.floor((wave - 1) * 0.6), 7) : 0;
  return {
    isBoss,
    queue: { drifter: drifters, darter: darters, spinner: spinners },
    spawnEvery: Math.max(0.55, 1.35 - wave * 0.07),
    speedScale: 1 + (wave - 1) * 0.045,
    hpBonus: Math.floor((wave - 1) / 4),
    bossHp: ENEMY_TYPES.boss.hp + wave * 2,
  };
}

// Deterministic PRNG (mulberry32) so screenshot mode replays identically.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
