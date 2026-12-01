// Ember Rebound — the game itself.
// One job: own the state machine (title / playing / wave-clear / game over),
// run every rule (move, catch, throw, collide, score, combo, lives) and
// keep the score. Drawing lives in render.js, spawning in waves.js.

import { COLORS, SCORE, TUNING, WORLD, angleDiff, clamp, dist2, mulberry32 } from './config.js';
import { Ember, Enemy, Orb, Player, Popup, PowerUp, POWERUP_TYPES, burst } from './entities.js';
import { WaveDirector } from './waves.js';
import { SoundBank } from './audio.js';

const BEST_KEY = 'ember-rebound-best';

export class Game {
  constructor(canvas, input, options) {
    this.canvas = canvas;
    this.input = input;
    this.sound = new SoundBank();
    this.random = Math.random;
    this.seed = 0;
    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (err) {
      this.best = 0;
    }
    this.wave = 0;
    this.lives = TUNING.startLives;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.caught = 0;
    this.thrown = 0;
    this.waveBanner = 0;
    this.waveBannerText = '';
    this.gameOverTimer = 0;
    this.shake = 0;
    this.flashRed = 0;
    this.paused = false;
    this.player = new Player(WORLD.width / 2, WORLD.height / 2 + 80);
    this.enemies = [];
    this.orbs = [];
    this.embers = [];
    this.particles = [];
    this.powerups = [];
    this.popups = [];
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * WORLD.width,
        y: Math.random() * WORLD.height,
        r: 0.6 + Math.random() * 1.8,
        tw: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.4,
      });
    }
    this.director = new WaveDirector(this);
    this.demo = (options && options.shot) || null;
    if (this.demo === 'play' || this.demo === 'over') {
      this.seed = 20261201;
      this.random = mulberry32(this.seed);
      this.startGame();
      this.wave = 3;
      this.score = this.demo === 'over' ? 12840 : 3420;
      this.director.startWave(3);
      for (let i = 0; i < 6; i++) this.spawnEnemy(i % 3 === 0 ? 'spinner' : i % 2 === 0 ? 'darter' : 'drifter');
      for (let i = 0; i < 9; i++) {
        const a = this.random() * Math.PI * 2;
        this.orbs.push(new Orb(640 + Math.cos(a) * 260, 420 + Math.sin(a) * 180, Math.cos(a + 2.4) * 150, Math.sin(a + 2.4) * 150));
      }
      this.player.stored = 4;
      this.player.x = 640;
      this.player.y = 480;
      if (this.demo === 'over') {
        this.lives = 1;
        this.endGame();
      }
    }
  }

  get world() {
    return {
      arenaLeft: 16,
      arenaRight: WORLD.width - 16,
      arenaTop: WORLD.arenaTop,
      arenaBottom: WORLD.height - 16,
    };
  }

  get multiplier() {
    return Math.min(1 + this.combo * TUNING.comboStep, TUNING.comboCap);
  }

  startGame() {
    this.score = 0;
    this.wave = 0;
    this.lives = TUNING.startLives;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.caught = 0;
    this.thrown = 0;
    this.enemies = [];
    this.orbs = [];
    this.embers = [];
    this.particles = [];
    this.powerups = [];
    this.popups = [];
    this.player = new Player(WORLD.width / 2, WORLD.height / 2 + 80);
    this.player.stored = 0;
    this.state = 'playing';
    this.paused = false;
    this.sound.ensure();
    this.sound.play('start');
    this.director.startWave(1);
  }

  onWaveStart(wave, isBoss) {
    this.wave = wave;
    this.waveBanner = 2.2;
    this.waveBannerText = isBoss ? `WAVE ${wave} — THE CINDER KING` : `WAVE ${wave}`;
    this.sound.play(isBoss ? 'boss' : 'wave');
  }

  onWaveCleared() {
    const bonus = SCORE.waveClear * this.wave;
    this.score += bonus;
    this.addPopup(640, 300, `WAVE ${this.wave} CLEAR  +${bonus}`, COLORS.gold, 26);
    this.state = 'waveclear';
    this.waveBanner = 0;
    this.gameOverTimer = 2.4;
    this.sound.play('powerup');
  }

  spawnEnemy(type) {
    const random = this.random;
    const edge = Math.floor(random() * 4);
    let x;
    let y;
    if (edge === 0) {
      x = 60 + random() * 1160;
      y = WORLD.arenaTop + 30;
    } else if (edge === 1) {
      x = 60 + random() * 1160;
      y = WORLD.height - 60;
    } else if (edge === 2) {
      x = 60;
      y = WORLD.arenaTop + 40 + random() * 620;
    } else {
      x = WORLD.width - 60;
      y = WORLD.arenaTop + 40 + random() * 620;
    }
    const enemy = new Enemy(type, x, y, this.wave, random);
    this.enemies.push(enemy);
    burst(this.particles, x, y, enemy.color, 10, 120, random);
  }

  addScore(base, x, y, label) {
    const gained = Math.round(base * this.multiplier);
    this.score += gained;
    if (x !== undefined) {
      this.addPopup(x, y, label ? `${label} +${gained}` : `+${gained}`, COLORS.gold, 18);
    }
    return gained;
  }

  addPopup(x, y, text, color, size) {
    this.popups.push(new Popup(x, y, text, color, size));
  }

  hurtPlayer() {
    if (this.player.invuln > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.player.invuln = TUNING.invulnTime;
    this.player.stored = 0;
    this.shake = 14;
    this.flashRed = 0.35;
    this.sound.play('hurt');
    burst(this.particles, this.player.x, this.player.y, COLORS.player, 26, 320, this.random);
    if (this.lives <= 0) {
      this.endGame();
    }
  }

  endGame() {
    this.state = 'gameover';
    this.gameOverTimer = 0;
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch (err) {
        // Storage may be unavailable; the score on screen still stands.
      }
    }
    this.sound.play('gameover');
    burst(this.particles, this.player.x, this.player.y, COLORS.emberHot, 40, 380, this.random);
  }

  // The shield catches an enemy orb when it enters the shield arc.
  tryCatchOrb(orb) {
    const p = this.player;
    const dx = orb.x - p.x;
    const dy = orb.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > TUNING.shieldReach + orb.radius) return false;
    const ang = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(ang, p.aim)) > p.shieldArc / 2) return false;
    if (p.stored >= TUNING.maxStored) return false;
    p.stored += 1;
    this.caught += 1;
    const close = d < 42;
    if (close) {
      this.addScore(SCORE.catchClose, orb.x, orb.y, 'CLOSE CATCH');
    }
    this.sound.play('catch');
    burst(this.particles, orb.x, orb.y, COLORS.shield, 6, 140, this.random);
    return true;
  }

  throwEmbers() {
    const p = this.player;
    if (p.stored > 0) {
      const count = p.stored;
      p.stored = 0;
      this.thrown += count;
      const spread = 0.16;
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * spread;
        const a = p.aim + off;
        this.embers.push(new Ember(
          p.x + Math.cos(a) * 30,
          p.y + Math.sin(a) * 30,
          Math.cos(a) * TUNING.emberSpeed,
          Math.sin(a) * TUNING.emberSpeed,
          TUNING.emberDamage,
          TUNING.emberPierce,
        ));
      }
      this.sound.play('throw');
      burst(this.particles, p.x + Math.cos(p.aim) * 34, p.y + Math.sin(p.aim) * 34, COLORS.ember, 8, 200, this.random);
      return;
    }
    if (p.sparkCooldown <= 0) {
      p.sparkCooldown = TUNING.sparkCooldown;
      this.embers.push(new Ember(
        p.x + Math.cos(p.aim) * 30,
        p.y + Math.sin(p.aim) * 30,
        Math.cos(p.aim) * TUNING.sparkSpeed,
        Math.sin(p.aim) * TUNING.sparkSpeed,
        TUNING.sparkDamage,
        0,
      ));
      this.sound.play('spark');
    } else {
      this.sound.play('empty');
    }
  }

  dropPowerUp(x, y) {
    const roll = this.random();
    if (roll > TUNING.powerupDropChance) return;
    let kind;
    if (roll < TUNING.heartDropChance) {
      kind = 'heart';
    } else {
      kind = POWERUP_TYPES[Math.floor(this.random() * 3)];
    }
    this.powerups.push(new PowerUp(x, y, kind));
  }

  applyPowerUp(kind) {
    const p = this.player;
    if (kind === 'wide') {
      p.wideTimer = 10;
      this.addPopup(p.x, p.y - 34, 'WIDE LANTERN 10s', COLORS.powerWide, 20);
    } else if (kind === 'swift') {
      p.swiftTimer = 10;
      this.addPopup(p.x, p.y - 34, 'SWIFT THROW 10s', COLORS.powerSwift, 20);
    } else if (kind === 'heart') {
      this.lives = Math.min(TUNING.maxLives, this.lives + 1);
      this.addPopup(p.x, p.y - 34, '+1 LANTERN', COLORS.powerHeart, 20);
    } else if (kind === 'magnet') {
      p.magnetTimer = 12;
      this.addPopup(p.x, p.y - 34, 'EMBER MAGNET 12s', COLORS.powerMagnet, 20);
    }
    this.sound.play('powerup');
  }

  enemyShoot(enemy) {
    const p = this.player;
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    if (enemy.type === 'drifter') {
      this.orbs.push(new Orb(enemy.x, enemy.y, (dx / d) * enemy.orbSpeed, (dy / d) * enemy.orbSpeed));
    } else if (enemy.type === 'spinner') {
      const base = Math.atan2(dy, dx);
      for (const off of [-0.35, 0, 0.35]) {
        this.orbs.push(new Orb(
          enemy.x, enemy.y,
          Math.cos(base + off) * enemy.orbSpeed,
          Math.sin(base + off) * enemy.orbSpeed,
        ));
      }
    } else if (enemy.type === 'boss') {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + enemy.spin * 0.3;
        this.orbs.push(new Orb(enemy.x, enemy.y, Math.cos(a) * enemy.orbSpeed, Math.sin(a) * enemy.orbSpeed));
      }
      this.orbs.push(new Orb(enemy.x, enemy.y, (dx / d) * enemy.orbSpeed * 1.5, (dy / d) * enemy.orbSpeed * 1.5));
    }
  }

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flashRed > 0) this.flashRed -= dt;
    if (this.waveBanner > 0) this.waveBanner -= dt;
    for (const s of this.stars) {
      s.tw += dt * s.sp;
    }
    for (const pt of this.particles) pt.update(dt);
    this.particles = this.particles.filter((pt) => !pt.dead);
    for (const pp of this.popups) pp.update(dt);
    this.popups = this.popups.filter((pp) => !pp.dead);

    if (this.state === 'title') {
      if (this.input.pressed('Enter')) {
        this.sound.ensure();
        this.startGame();
      }
      return;
    }
    if (this.state === 'gameover') {
      this.gameOverTimer += dt;
      for (const e of this.enemies) e.update(dt, this.player, this.time, this.random);
      for (const o of this.orbs) o.update(dt);
      this.orbs = this.orbs.filter((o) => !o.dead);
      if (this.gameOverTimer > 0.8 && this.input.pressed('Enter')) {
        this.startGame();
      }
      return;
    }
    if (this.input.pressed('KeyP')) {
      this.paused = !this.paused;
    }
    if (this.input.pressed('KeyM')) {
      this.sound.setMuted(!this.sound.muted);
    }
    if (this.paused) return;

    if (this.state === 'waveclear') {
      this.gameOverTimer -= dt;
      this.player.update(dt, this.input, this.world);
      if (this.gameOverTimer <= 0) {
        this.state = 'playing';
        this.director.startWave(this.wave + 1);
      }
      return;
    }

    // --- playing ---
    this.sound.musicTick(dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    const input = this.input;
    if (input.pressed('ShiftLeft') || input.pressed('ShiftRight')) {
      this.player.tryDash(input);
    }
    this.player.update(dt, input, this.world);
    if (input.throwPressed) this.throwEmbers();
    this.director.update(dt);

    for (const e of this.enemies) {
      e.update(dt, this.player, this.time, this.random);
      if (e.shootEvery > 0) {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = e.shootEvery * (0.9 + this.random() * 0.2);
          this.enemyShoot(e);
        }
      }
    }

    // Orbs: fly, get caught by the shield, or hurt the player.
    for (const orb of this.orbs) {
      orb.update(dt);
      if (orb.dead) continue;
      if (this.tryCatchOrb(orb)) {
        orb.life = 0;
        continue;
      }
      const rr = orb.radius + this.player.radius - 6;
      if (dist2(orb.x, orb.y, this.player.x, this.player.y) < rr * rr) {
        orb.life = 0;
        this.hurtPlayer();
      }
    }
    this.orbs = this.orbs.filter((o) => !o.dead);

    // Embers: fly, hit enemies.
    for (const ember of this.embers) {
      ember.update(dt);
      if (ember.dead) continue;
      for (const enemy of this.enemies) {
        if (ember.hitSet.has(enemy)) continue;
        const rr = ember.radius + enemy.radius;
        if (dist2(ember.x, ember.y, enemy.x, enemy.y) < rr * rr) {
          enemy.hp -= ember.damage;
          enemy.flash = 0.12;
          ember.hitSet.add(enemy);
          burst(this.particles, ember.x, ember.y, COLORS.ember, 8, 220, this.random);
          if (ember.pierce <= 0) {
            ember.life = 0;
          } else {
            ember.pierce -= 1;
          }
          if (enemy.hp <= 0) {
            this.killEnemy(enemy);
          }
          if (ember.life <= 0) break;
        }
      }
    }
    this.embers = this.embers.filter((e) => !e.dead);
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    // Enemies touching the player hurt and die (darters) or bounce off.
    for (const enemy of this.enemies) {
      const rr = enemy.radius + this.player.radius - 4;
      if (dist2(enemy.x, enemy.y, this.player.x, this.player.y) < rr * rr) {
        if (enemy.type === 'darter') {
          enemy.hp = 0;
          burst(this.particles, enemy.x, enemy.y, enemy.color, 18, 300, this.random);
          this.sound.play('kill');
        } else {
          const d = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) || 1;
          enemy.x += ((enemy.x - this.player.x) / d) * 40;
          enemy.y += ((enemy.y - this.player.y) / d) * 40;
        }
        this.hurtPlayer();
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    // Power-ups drift and get picked up.
    for (const pu of this.powerups) {
      pu.update(dt, this.player);
      const rr = pu.radius + this.player.radius;
      if (dist2(pu.x, pu.y, this.player.x, this.player.y) < rr * rr) {
        pu.life = 0;
        this.applyPowerUp(pu.kind);
        burst(this.particles, pu.x, pu.y, pu.color, 12, 200, this.random);
      }
    }
    this.powerups = this.powerups.filter((pu) => !pu.dead);

    // Magnet pulls loose orbs toward the player for easy catches.
    if (this.player.magnetTimer > 0) {
      for (const orb of this.orbs) {
        const d2 = dist2(orb.x, orb.y, this.player.x, this.player.y);
        if (d2 < TUNING.magnetRadius * TUNING.magnetRadius) {
          const d = Math.sqrt(d2) || 1;
          orb.vx += ((this.player.x - orb.x) / d) * 500 * dt;
          orb.vy += ((this.player.y - orb.y) / d) * 500 * dt;
        }
      }
    }
  }

  killEnemy(enemy) {
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = 4;
    this.addScore(enemy.score, enemy.x, enemy.y);
    this.sound.play('kill');
    burst(this.particles, enemy.x, enemy.y, enemy.color, enemy.type === 'boss' ? 60 : 22, enemy.type === 'boss' ? 420 : 300, this.random);
    if (enemy.type === 'boss') {
      this.shake = 18;
      this.addPopup(640, 320, 'CINDER KING DOWN!', COLORS.gold, 30);
      for (let i = 0; i < 3; i++) {
        this.dropPowerUp(enemy.x + (this.random() - 0.5) * 120, enemy.y + (this.random() - 0.5) * 120);
      }
    } else {
      this.dropPowerUp(enemy.x, enemy.y);
    }
  }
}
