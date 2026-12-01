// Ember Rebound — the wave director.
// One job: decide what spawns, when, and where, and tell the game when a
// wave is cleared. Spawn tables come from config.js.

import { wavePlan } from './config.js';

export class WaveDirector {
  constructor(game) {
    this.game = game;
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.spawnEvery = 1;
    this.betweenTimer = 0;
    this.active = false;
  }

  startWave(wave) {
    const plan = wavePlan(wave);
    this.wave = wave;
    this.active = true;
    this.spawnEvery = plan.spawnEvery;
    this.spawnTimer = 0.6;
    this.queue = [];
    const types = ['drifter', 'darter', 'spinner'];
    for (const type of types) {
      for (let i = 0; i < plan.queue[type]; i++) this.queue.push(type);
    }
    // Shuffle the queue so the wave arrives mixed, not in blocks.
    const random = this.game.random;
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    if (plan.isBoss) this.queue.push('boss');
    this.game.onWaveStart(wave, plan.isBoss);
  }

  update(dt) {
    if (!this.active) return;
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnEvery;
        const type = this.queue.shift();
        this.game.spawnEnemy(type);
      }
      return;
    }
    if (this.game.enemies.length === 0) {
      this.active = false;
      this.game.onWaveCleared();
    }
  }

  get remaining() {
    return this.queue.length + this.game.enemies.length;
  }

  get spawning() {
    return this.active && this.queue.length > 0;
  }
}
