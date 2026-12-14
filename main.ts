// Stillwater — hand-in program for make.fun's best fishing game bounty.
// Copies the playable game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit's own library unchanged.

import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The bounty's caps: at most 4 screenshots, each at most 256 KiB,
// and a dossier of at most 1.5 MiB with its source text capped at 160 KiB.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
};

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) files += copyTree(src, dst);
    else if (entry.isFile()) { cpSync(src, dst); files += 1; }
  }
  return files;
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  const gameFiles = copyTree(join(here, "game"), join(outDir, "game"));
  const shotFiles = copyTree(join(here, "screenshots"), join(outDir, "screenshots"));
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  const bytes = statSync(join(outDir, "dossier.json")).size;
  console.log(
    `stillwater: handed in ${gameFiles} game files, ${shotFiles} screenshots, ` +
    `dossier.json ${bytes} bytes -> ${outDir}`,
  );
}

main();
