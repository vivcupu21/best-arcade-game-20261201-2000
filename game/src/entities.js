// Ember Rebound — the things that move.
// One job: the data and per-entity motion of the player, enemies, shots,
// pickups, particles and floating score text. Rules live in game.js.

import { COLORS, ENEMY_TYPES, TUNING, clamp, dist2 } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = TUNING.playerRadius;
    this.aim = -Math.PI / 2;
    this.stored = 0;
    this.invuln = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDirX = 0;
    this.dashDirY = -1;
    this.sparkCooldown = 0;
    this.wideTimer = 0;
    this.swiftTimer = 0;
    this.magnetTimer = 0;
    this.alive = true;
    this.trail = [];
  }

  get shieldArc() {
    return TUNING.shieldArc * (this.wideTimer > 0 ? 1.45 : 1);
  }

  get throwRate() {
    return this.swiftTimer > 0 ? 0.1 : 0.22;
  }

  update(dt, input, world) {
    const ax = input.moveX;
    const ay = input.moveY;
    const len = Math.hypot(ax, ay) || 1;
    const nx = ax / len;
    const ny = ay / len;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dashDirX * TUNING.dashSpeed;
      this.vy = this.dashDirY * TUNING.dashSpeed;
    } else {
      this.vx += nx * TUNING.playerAccel * dt;
      this.vy += ny * TUNING.playerAccel * dt;
      const damp = Math.exp(-TUNING.playerFriction * dt);
      this.vx *= damp;
      this.vy *= damp;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > TUNING.playerSpeed) {
        this.vx = (this.vx / speed) * TUNING.playerSpeed;
        this.vy = (this.vy / speed) * TUNING.playerSpeed;
      }
    }
    this.x = clamp(this.x + this.vx * dt, world.arenaLeft + this.radius, world.arenaRight - this.radius);
    this.y = clamp(this.y + this.vy * dt, world.arenaTop + this.radius, world.arenaBottom - this.radius);
    this.aim = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.sparkCooldown > 0) this.sparkCooldown -= dt;
    if (this.wideTimer > 0) this.wideTimer -= dt;
    if (this.swiftTimer > 0) this.swiftTimer -= dt;
    if (this.magnetTimer > 0) this.magnetTimer -= dt;
    this.trail.push({ x: this.x, y: this.y, life: 0.25 });
    if (this.trail.length > 14) this.trail.shift();
    for (const t of this.trail) t.life -= dt;
    this.trail = this.trail.filter((t) => t.life > 0);
  }

  tryDash(input) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    const mx = input.moveX;
    const my = input.moveY;
    if (mx === 0 && my === 0) return false;
    const len = Math.hypot(mx, my);
    this.dashDirX = mx / len;
    this.dashDirY = my / len;
    this.dashTimer = TUNING.dashTime;
    this.dashCooldown = TUNING.dashCooldown;
    return true;
  }
}

export class Enemy {
  constructor(type, x, y, wave, random) {
    const def = ENEMY_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.radius = def.radius;
    this.hp = def.hp + (type === 'boss' ? wave * 2 : Math.floor((wave - 1) / 4));
    this.maxHp = this.hp;
    this.speed = def.speed * (1 + (wave - 1) * 0.045);
    this.score = def.score;
    this.shootEvery = def.shootEvery;
    this.orbSpeed = def.orbSpeed;
    this.color = def.color;
    this.shootTimer = 1.2 + random() * 1.4;
    this.angle = random() * Math.PI * 2;
    this.orbitDir = random() < 0.5 ? -1 : 1;
    this.wobble = random() * Math.PI * 2;
    this.flash = 0;
    this.spawnedAt = 0;
    this.spin = 0;
  }

  update(dt, player, time, random) {
    this.wobble += dt * 2;
    this.spin += dt;
    if (this.flash > 0) this.flash -= dt;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const d = Math.hypot(dx, dy) || 1;
    if (this.type === 'drifter') {
      const wob = Math.sin(this.wobble) * 0.5;
      const px = dx / d + -dy / d * wob * 0.4;
      const py = dy / d + dx / d * wob * 0.4;
      this.x += px * this.speed * dt;
      this.y += py * this.speed * dt;
      if (d < 150) {
        this.x -= (dx / d) * this.speed * 0.7 * dt;
        this.y -= (dy / d) * this.speed * 0.7 * dt;
      }
    } else if (this.type === 'darter') {
      const charge = 1 + Math.max(0, 1 - d / 420) * 0.7;
      this.x += (dx / d) * this.speed * charge * dt;
      this.y += (dy / d) * this.speed * charge * dt;
    } else if (this.type === 'spinner') {
      this.angle += this.orbitDir * dt * 0.55;
      const wantR = 240;
      const tx = player.x + Math.cos(this.angle) * wantR;
      const ty = player.y + Math.sin(this.angle) * wantR;
      this.x += (tx - this.x) * Math.min(1, dt * 1.6);
      this.y += (ty - this.y) * Math.min(1, dt * 1.6);
    } else if (this.type === 'boss') {
      this.angle += dt * 0.25;
      const tx = 640 + Math.cos(this.angle) * 300;
      const ty = 380 + Math.sin(this.angle * 0.7) * 150;
      this.x += (tx - this.x) * Math.min(1, dt * 0.8);
      this.y += (ty - this.y) * Math.min(1, dt * 0.8);
    }
    this.x = clamp(this.x, 30, 1250);
    this.y = clamp(this.y, 110, 770);
  }
}

export class Orb {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = 9;
    this.life = 7;
    this.pulse = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.pulse += dt * 6;
  }

  get dead() {
    return this.life <= 0 || this.x < -20 || this.x > 1300 || this.y < 60 || this.y > 820;
  }
}

export class Ember {
  constructor(x, y, vx, vy, damage, pierce) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = 8;
    this.damage = damage;
    this.pierce = pierce;
    this.life = 1.6;
    this.hitSet = new Set();
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  get dead() {
    return this.life <= 0 || this.x < -20 || this.x > 1300 || this.y < 60 || this.y > 820;
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.exp(-2.2 * dt);
    this.vy *= Math.exp(-2.2 * dt);
    this.life -= dt;
  }

  get dead() {
    return this.life <= 0;
  }
}

export function burst(particles, x, y, color, count, speed, random) {
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2;
    const s = speed * (0.3 + random() * 0.7);
    particles.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 2 + random() * 3.5, 0.4 + random() * 0.5));
  }
}

export const POWERUP_TYPES = ['wide', 'swift', 'heart', 'magnet'];

export class PowerUp {
  constructor(x, y, kind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.radius = 16;
    this.life = 9;
    this.bob = Math.random() * Math.PI * 2;
    this.color =
      kind === 'wide' ? COLORS.powerWide
      : kind === 'swift' ? COLORS.powerSwift
      : kind === 'heart' ? COLORS.powerHeart
      : COLORS.powerMagnet;
  }

  update(dt, player) {
    this.bob += dt * 3;
    this.life -= dt;
    if (player.magnetTimer > 0) {
      const d2 = dist2(this.x, this.y, player.x, player.y);
      if (d2 < TUNING.magnetRadius * TUNING.magnetRadius) {
        const d = Math.sqrt(d2) || 1;
        this.x += ((player.x - this.x) / d) * 260 * dt;
        this.y += ((player.y - this.y) / d) * 260 * dt;
      }
    }
  }

  get dead() {
    return this.life <= 0;
  }
}

export class Popup {
  constructor(x, y, text, color, size) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.size = size || 18;
    this.life = 0.9;
    this.maxLife = 0.9;
  }

  update(dt) {
    this.y -= 42 * dt;
    this.life -= dt;
  }

  get dead() {
    return this.life <= 0;
  }
}
