// Ember Rebound — bootstrap and frame loop.
// One job: size the canvas, own requestAnimationFrame, feed input to the
// game each frame, and expose a tiny debug handle for play-testing.

import { WORLD } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  // Backing store only: CSS (#wrap) owns the displayed size, so the game
  // scales down cleanly on smaller windows while staying crisp on hidpi.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD.width * dpr;
  canvas.height = WORLD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const input = new Input(canvas);
input.attach();
const game = new Game(canvas, input, { shot });

// A small handle for automated play-testing: state, score and wave, plus a
// way to force the game-over screen without waiting for a natural death,
// and a snapshot of the live scene so a test bot can aim and move.
window.__ember = {
  state: () => game.state,
  score: () => game.score,
  wave: () => game.wave,
  lives: () => game.lives,
  gameOver: () => {
    if (game.state === 'playing' || game.state === 'waveclear') {
      game.lives = 1;
      game.hurtPlayer();
    }
  },
  snapshot: () => ({
    player: { x: game.player.x, y: game.player.y, stored: game.player.stored },
    orbs: game.orbs.map((o) => ({ x: o.x, y: o.y })),
    enemies: game.enemies.map((e) => ({ x: e.x, y: e.y, type: e.type })),
    enemyCount: game.enemies.length,
    orbCount: game.orbs.length,
    banner: game.waveBanner,
    lives: game.lives,
  }),
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  game.update(dt);
  drawGame(ctx, game);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
