// SPDX-License-Identifier: MIT
// Ember Rebound — the entrypoint program for make.fun's
// "Make the best arcade game" bounty (best-arcade-game-20261201-2000).
//
// It hands the game in: it copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json there with
// buildDossier from vendor/makefun-game.ts, the kit's library, unchanged.
// Run it with Node 22: `MAKEFUN_OUTPUT_DIR=out node main.ts`
// (outside the grader MAKEFUN_OUTPUT_DIR stands in for /output).

import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

if (resolve(outDir) === repoRoot) {
  throw new Error('refusing to use the repository root as the output directory');
}
for (const name of ['game', 'screenshots']) {
  if (!existsSync(join(repoRoot, name))) {
    throw new Error(`missing ${name}/ in ${repoRoot}: nothing to hand in`);
  }
}

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  cpSync(src, dst, { recursive: true });
  const entries = statSync(dst).isDirectory() ? 'dir' : 'file';
  console.log(`copied ${name}/ -> ${dst} (${entries})`);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
const dossierBytes = statSync(dossierPath).size;
if (dossierBytes > 1572864) {
  throw new Error(`dossier.json is ${dossierBytes} bytes, over the 1.5 MiB gate cap`);
}
console.log(`wrote ${dossierPath} (${dossierBytes} bytes)`);
