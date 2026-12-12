// Submission packager: copies game/ and screenshots/ next to this file into
// the output directory, then writes dossier.json via the vendored helper.
// Node 22 standard library only; plain TypeScript, no build step.
import { cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function copyFolderIfPresent(name) {
  try {
    await cp(join(here, name), join(outputDir, name), { recursive: true });
    console.log(`copied ${name}/ -> ${join(outputDir, name)}`);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      console.log(`no ${name}/ folder next to main.ts, skipping copy`);
      return;
    }
    throw error;
  }
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  await copyFolderIfPresent("game");
  await copyFolderIfPresent("screenshots");

  let dossier;
  try {
    dossier = buildDossier(outputDir, DOSSIER_CAPS);
  } catch (error) {
    console.error("failed to build dossier:", error);
    process.exitCode = 1;
    return;
  }

  const dossierPath = join(outputDir, "dossier.json");
  await writeFile(dossierPath, dossier);
  console.log(`wrote ${dossierPath}`);
}

main().catch((error) => {
  console.error("packaging failed:", error);
  process.exitCode = 1;
});
