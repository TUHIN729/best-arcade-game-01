// Emberlight — the entrypoint (Node 22, standard library only). It hands
// the game in: copies game/ and screenshots/ from beside this file into
// the output directory and writes /output/dossier.json with the vendored
// make.fun library, so the judge can read the game from the dossier alone.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed — the grader mounts it and
// owns it — only its previous contents are cleared, so a second run writes
// exactly the same bytes as the first.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function countTree(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries += 1;
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) bytes += lstatSync(path).size;
    }
  }
  return { entries, bytes };
}

clearContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'))
    : [];
  console.log(
    `main.ts: wrote ${out} — game/ (${countTree(join(out, 'game')).entries} entries), ` +
    `${shots.length} screenshot(s), dossier.json (${dossier.length} bytes)`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const game = existsSync(join(out, 'game')) ? countTree(join(out, 'game')) : { entries: 0, bytes: 0 };
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'))
    : [];
  console.error(
    [
      'main.ts: no dossier.json written: buildDossier refused this entry.',
      `  game/: ${game.entries} entries, ${game.bytes} bytes (caps: ${caps.game_max_files} entries, ${caps.game_max_bytes} bytes)`,
      `  screenshots/: ${shots.length} files (cap: ${caps.screenshots?.max})`,
      `  (buildDossier stopped at the first it met: ${err.message})`,
    ].join('\n'),
  );
  process.exitCode = 1;
}
