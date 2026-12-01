// Ember Rebound — everything the eye sees.
// One job: draw the reef, the player, the enemies, the shots, the HUD and
// the title / pause / game-over screens. No rules live here.

import { COLORS, TUNING, WORLD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLanternIcon(ctx, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = lit ? COLORS.ember : '#3a3358';
  roundRect(ctx, -s * 0.45, -s * 0.5, s * 0.9, s, s * 0.2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? '#fff3d6' : '#241d3d';
  ctx.fillRect(-s * 0.28, -s * 0.28, s * 0.56, s * 0.56);
  ctx.fillStyle = lit ? COLORS.emberHot : '#3a3358';
  ctx.fillRect(-s * 0.55, -s * 0.72, s * 1.1, s * 0.22);
  ctx.restore();
}

function drawBackground(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  for (const s of game.stars) {
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Far reef silhouettes.
  ctx.fillStyle = COLORS.reefFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.height);
  for (let x = 0; x <= WORLD.width; x += 80) {
    ctx.lineTo(x, WORLD.height - 90 - 46 * Math.sin(x * 0.006 + 1.7));
  }
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.reef;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.height);
  for (let x = 0; x <= WORLD.width; x += 64) {
    ctx.lineTo(x, WORLD.height - 44 - 26 * Math.sin(x * 0.011 + 4.2));
  }
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.closePath();
  ctx.fill();
  // Soft arena edge.
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16.5, WORLD.arenaTop + 0.5, WORLD.width - 33, WORLD.height - WORLD.arenaTop - 17);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (!p.alive) return;
  // Trail.
  for (const t of p.trail) {
    ctx.globalAlpha = (t.life / 0.25) * 0.35;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(t.x, t.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = p.invuln > 0 && Math.floor(game.time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  // Shield arc.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.aim);
  ctx.strokeStyle = COLORS.shield;
  ctx.globalAlpha = (blink ? 0.35 : 1) * 0.9;
  ctx.lineWidth = 5;
  ctx.shadowColor = COLORS.shield;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, TUNING.shieldReach, -p.shieldArc / 2, p.shieldArc / 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.restore();
  ctx.globalAlpha = 1;
  // Body: a glowing wisp with a lantern core.
  ctx.save();
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 22;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stored embers orbit the player.
  for (let i = 0; i < p.stored; i++) {
    const a = game.time * 2.4 + (i / Math.max(1, p.stored)) * Math.PI * 2;
    const ex = p.x + Math.cos(a) * (p.radius + 14);
    const ey = p.y + Math.sin(a) * (p.radius + 14);
    ctx.save();
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(ex, ey, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Dash cooldown pip.
  if (p.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(244, 241, 255, 0.35)';
    ctx.fillRect(p.x - 14, p.y + p.radius + 8, 28, 3);
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(p.x - 14, p.y + p.radius + 8, 28 * (1 - p.dashCooldown / TUNING.dashCooldown), 3);
  }
}

function drawEnemy(ctx, game, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 24;
  } else {
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  if (e.type === 'drifter') {
    // A pulsing ember wisp.
    const r = e.radius * (1 + 0.08 * Math.sin(e.wobble * 2));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.3, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.35, -r * 0.3, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'darter') {
    // A sharp shard that charges.
    ctx.rotate(Math.atan2(game.player.y - e.y, game.player.x - e.x));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(e.radius + 8, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.3, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e.radius * 0.3, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'spinner') {
    // A three-armed spinner.
    ctx.rotate(e.spin);
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(e.radius + 6, 0);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The Cinder King: a crowned ember mass.
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2b0a1e';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.16) * e.radius * 0.62, Math.sin(a - 0.16) * e.radius * 0.62);
      ctx.lineTo(Math.cos(a) * e.radius * 1.05, Math.sin(a) * e.radius * 1.05);
      ctx.lineTo(Math.cos(a + 0.16) * e.radius * 0.62, Math.sin(a + 0.16) * e.radius * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.32, -e.radius * 0.1, 7, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.32, -e.radius * 0.1, 7, 0, Math.PI * 2);
    ctx.fill();
    // Boss health bar.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(-e.radius, -e.radius - 18, e.radius * 2, 7);
    ctx.fillStyle = COLORS.boss;
    ctx.fillRect(-e.radius, -e.radius - 18, e.radius * 2 * (e.hp / e.maxHp), 7);
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = 'rgba(8, 8, 26, 0.55)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.hudHeight);
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.hudHeight + 0.5);
  ctx.lineTo(WORLD.width, WORLD.hudHeight + 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Wave, top-left.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WAVE', 28, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(Math.max(1, game.wave)), 28, 50);
  // Score, top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('S C O R E', WORLD.width / 2, 22);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), WORLD.width / 2, 50);
  // Combo under the score.
  if (game.combo >= 3) {
    ctx.fillStyle = COLORS.ember;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${game.multiplier.toFixed(1)}  (${game.combo} hits)`, WORLD.width / 2, 70);
  }
  // Lives (lanterns), top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LANTERNS', WORLD.width - 28, 22);
  for (let i = 0; i < TUNING.maxLives; i++) {
    drawLanternIcon(ctx, WORLD.width - 40 - i * 34, 50, 22, i < game.lives);
  }
  // Stored embers, bottom-left as pips.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('STORED EMBERS', 28, WORLD.height - 22);
  for (let i = 0; i < TUNING.maxStored; i++) {
    ctx.save();
    if (i < game.player.stored) {
      ctx.shadowColor = COLORS.ember;
      ctx.shadowBlur = 8;
      ctx.fillStyle = COLORS.ember;
    } else {
      ctx.fillStyle = '#2c2450';
    }
    ctx.beginPath();
    ctx.arc(150 + i * 24, WORLD.height - 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Best score, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, WORLD.width - 28, WORLD.height - 22);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 6, 20, 0.62)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.shadowColor = COLORS.emberHot;
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER REBOUND', WORLD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Catch their fire. Throw it back.', WORLD.width / 2, 306);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to drift  ·  mouse aims your lantern shield  ·  click or SPACE to hurl stored embers', WORLD.width / 2, 380);
  ctx.fillText('SHIFT to dash  ·  P pause  ·  M mute  ·  reflected embers hit hardest — close catches pay extra', WORLD.width / 2, 412);
  ctx.fillStyle = COLORS.player;
  ctx.font = '800 26px system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('— PRESS ENTER TO PLAY —', WORLD.width / 2, 500);
  ctx.globalAlpha = 1;
  if (game.best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${game.best}`, WORLD.width / 2, 548);
  }
  ctx.textAlign = 'left';
}

function drawWaveBanner(ctx, game) {
  if (game.waveBanner <= 0) return;
  const a = Math.min(1, game.waveBanner / 0.5, (2.2 - game.waveBanner) / 0.3 + 0.4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.shadowColor = COLORS.shield;
  ctx.shadowBlur = 26;
  ctx.fillText(game.waveBannerText, WORLD.width / 2, 250);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10, 4, 18, 0.72)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.orb;
  ctx.font = '800 76px system-ui, sans-serif';
  ctx.shadowColor = COLORS.orb;
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', WORLD.width / 2, 260);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', WORLD.width / 2, 330);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(game.score), WORLD.width / 2, 396);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(`Wave reached: ${Math.max(1, game.wave)}    ·    Enemies down: ${game.kills}    ·    Embers caught: ${game.caught}`, WORLD.width / 2, 460);
  if (game.score >= game.best && game.score > 0) {
    ctx.fillStyle = COLORS.ember;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', WORLD.width / 2, 502);
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(`Best score: ${game.best}`, WORLD.width / 2, 502);
  }
  if (game.gameOverTimer > 0.8) {
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.player;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('— PRESS ENTER TO PLAY AGAIN —', WORLD.width / 2, 566);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(6, 6, 20, 0.6)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', WORLD.width / 2, 380);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', WORLD.width / 2, 428);
  ctx.textAlign = 'left';
}

export function drawGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, game);
  for (const pu of game.powerups) {
    ctx.save();
    const bob = Math.sin(pu.bob) * 4;
    ctx.translate(pu.x, pu.y + bob);
    ctx.shadowColor = pu.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = pu.color;
    ctx.beginPath();
    ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#12081f';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.kind === 'wide' ? 'W' : pu.kind === 'swift' ? 'S' : pu.kind === 'heart' ? '+' : 'M', 0, 1);
    ctx.restore();
  }
  for (const e of game.enemies) drawEnemy(ctx, game, e);
  for (const orb of game.orbs) {
    const r = orb.radius * (1 + 0.12 * Math.sin(orb.pulse));
    ctx.save();
    ctx.shadowColor = COLORS.orb;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.orb;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd9de';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const ember of game.embers) {
    ctx.save();
    ctx.shadowColor = COLORS.emberHot;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, game);
  for (const pp of game.popups) {
    ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
    ctx.fillStyle = pp.color;
    ctx.font = `800 ${pp.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  drawHud(ctx, game);
  drawWaveBanner(ctx, game);
  if (game.flashRed > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${Math.min(0.28, game.flashRed)})`;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }
  ctx.restore();
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'gameover') drawGameOver(ctx, game);
  if (game.paused && game.state === 'playing') drawPause(ctx, game);
}
