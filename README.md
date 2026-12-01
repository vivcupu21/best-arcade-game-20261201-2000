# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/vivcupu21/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/vivcupu21/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Ember Rebound** — a complete original arcade game: you are the last lantern-keeper of a floating reef. Ember wisps drift in and spit fire; your lantern shield catches their orbs, and you hurl the stored fire back. Reflected embers hit hardest, close catches pay extra, and every fifth wave brings the Cinder King. Three lanterns stand between you and the dark.

## Run it

```sh
npx serve game
```

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No build step, no network requests, no assets to download — the game is plain HTML, CSS and JavaScript, with synthesized Web Audio sound.

## How to play

- **WASD / arrow keys** — drift
- **Mouse** — aim the lantern shield
- **Click / SPACE** — hurl all stored embers at the cursor (or a weak spark when empty)
- **SHIFT** — dash
- **P** — pause · **M** — mute · **ENTER** — start / play again

Catch enemy orbs in the shield arc to store embers (up to 6). Kills build a combo multiplier up to x5; taking a hit resets it. Enemies drop power-ups: Wide Lantern, Swift Throw, Ember Magnet, and rare +1 Lantern. Waves escalate in count and speed; the boss arrives on waves 5, 10, 15…

## Layout

- `main.ts` — the entrypoint program (Node 22): copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
- `game/index.html` — the playable game, static files only
- `game/src/` — the game's source, one job per file: `config.js` (tuning), `input.js` (keyboard + mouse), `audio.js` (synthesized sound), `entities.js` (player, enemies, shots, pickups), `waves.js` (wave director), `game.js` (rules, scoring, states), `render.js` (all drawing + HUD), `main.js` (bootstrap + frame loop)
- `screenshots/` — real renders of the game's own code in a browser
- `vendor/makefun-game.ts` — the kit's library, copied unchanged

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
