// Floodlight Strikers hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json with the kit's vendored buildDossier, byte for byte as the
// gate rebuilds it. Deterministic: same repository bytes in, same bytes out.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
const shots = ['1-match.jpg', '2-menu.jpg', '3-goal.jpg', '4-fulltime.jpg'];
console.log(`Floodlight Strikers handed in: game/, screenshots/ (${shots.join(', ')}), dossier.json`);
