// RICOCHET REEF — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes dossier.json there with the kit's buildDossier, so the
// judge reads exactly the game the browser plays. Run it locally with:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output. The program
// is deterministic: two runs over the same repository write the same bytes,
// because it copies files in sorted order and never stamps a time.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const REPO = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, from RULES.txt: game/ at most 993 files and
// directories and 48 MiB, index.html at most 1 MiB, 3–4 screenshots at most
// 256 KiB each, dossier text at most 160 KiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const fmt = (n: number): string => n.toLocaleString('en-US');

interface TreeProblem {
  where: string;
  what: string;
}

// Walk a directory tree and collect every way it breaks the caps, so a local
// run prints all of them at once instead of stopping at the first.
function checkTree(root: string, label: string, maxEntries: number, maxBytes: number, maxPathBytes: number): TreeProblem[] {
  const problems: TreeProblem[] = [];
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    problems.push({ where: label, what: 'missing or not a directory' });
    return problems;
  }
  let entries = 0;
  let bytes = 0;
  const biggest: { path: string; bytes: number }[] = [];
  const walk = (dir: string, rel: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > maxPathBytes) {
        problems.push({ where: `${label}/${path}`, what: `path is ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPathBytes)})` });
      }
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, path);
      } else if (entry.isFile()) {
        const size = lstatSync(full).size;
        bytes += size;
        biggest.push({ path, bytes: size });
      } else {
        problems.push({ where: `${label}/${path}`, what: 'not a plain file (game/ holds plain files and directories only)' });
      }
    }
  };
  walk(root, '');
  if (entries > maxEntries) {
    problems.push({ where: label, what: `${fmt(entries)} files and directories (max ${fmt(maxEntries)})` });
  }
  if (bytes > maxBytes) {
    const top = biggest.sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${f.path} (${fmt(f.bytes)} B)`).join(', ');
    problems.push({ where: label, what: `${fmt(bytes)} bytes in all (max ${fmt(maxBytes)}); largest: ${top}` });
  }
  const index = join(root, 'index.html');
  if (label === 'game') {
    if (!existsSync(index)) problems.push({ where: 'game/index.html', what: 'missing (the page a browser opens)' });
    else if (statSync(index).size > INDEX_HTML_MAX_BYTES) {
      problems.push({ where: 'game/index.html', what: `${fmt(statSync(index).size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})` });
    }
  }
  return problems;
}

// The gate's per-screenshot cap (RULES.txt): 256 KiB, not the dossier's own
// 4 MiB ceiling — a 3 MiB screenshot would pass the wrong check and fail the gate.
const SHOT_MAX_BYTES = 262144;

function checkShots(dir: string): TreeProblem[] {
  const problems: TreeProblem[] = [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    problems.push({ where: 'screenshots/', what: 'missing or not a directory' });
    return problems;
  }
  const names = readdirSync(dir)
    .filter((n) => {
      try {
        return lstatSync(join(dir, n)).isFile() && !n.startsWith('.');
      } catch {
        return false;
      }
    })
    .sort();
  if (names.length === 0) problems.push({ where: 'screenshots/', what: 'holds no image (the first by name is the cover)' });
  if (names.length > DOSSIER_MAX_IMAGES) {
    problems.push({ where: 'screenshots/', what: `${names.length} files (max ${DOSSIER_MAX_IMAGES})` });
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    const full = join(dir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push({ where: `screenshots/${name}`, what: 'name must be letters, digits and . _ -, 1–128 characters, not starting with . or -' });
    }
    const size = lstatSync(full).size;
    if (size > SHOT_MAX_BYTES) {
      problems.push({ where: `screenshots/${name}`, what: `${fmt(size)} bytes (max ${fmt(SHOT_MAX_BYTES)})` });
    }
    const head = readFileSync(full).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push({ where: `screenshots/${name}`, what: 'neither a PNG nor a JPEG' });
    }
  }
  return problems;
}

function freshCopy(from: string, to: string): void {
  if (existsSync(to)) rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(OUT, { recursive: true });
freshCopy(join(REPO, 'game'), join(OUT, 'game'));
if (existsSync(join(REPO, 'screenshots'))) {
  freshCopy(join(REPO, 'screenshots'), join(OUT, 'screenshots'));
}

const problems: TreeProblem[] = [
  ...checkTree(join(OUT, 'game'), 'game', CAPS.game_max_files ?? 993, CAPS.game_max_bytes ?? 50331648, CAPS.game_path_max_bytes ?? GAME_PATH_MAX_BYTES),
  ...checkShots(join(OUT, 'screenshots')),
];

let dossier: Uint8Array;
try {
  dossier = buildDossier(OUT, CAPS);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const lines = problems.length > 0
    ? problems.map((p) => `  ${p.where}: ${p.what}`)
    : ['  (no pre-check problem found — buildDossier refused on its own)'];
  console.error(
    ['main.ts: no dossier.json written: buildDossier refuses this entry:', ...lines, `(buildDossier stopped at: ${err.message})`].join('\n'),
  );
  process.exitCode = 1;
  process.exit(1);
}
if (problems.length > 0) {
  // buildDossier passed, but the walk found something it tolerates that the
  // gate may not: say so loudly and refuse to hand in a doubtful entry.
  console.error(
    ['main.ts: dossier built, but the pre-check found problems the gate may refuse:', ...problems.map((p) => `  ${p.where}: ${p.what}`)].join('\n'),
  );
  process.exitCode = 1;
  process.exit(1);
}

writeFileSync(join(OUT, 'dossier.json'), dossier);
const gameFiles = readdirSync(join(OUT, 'game'), { recursive: true }).length;
const shots = readdirSync(join(OUT, 'screenshots')).filter((n) => !n.startsWith('.')).length;
console.log(`ricochet-reef: handed in ${gameFiles} game entries, ${shots} screenshots, dossier.json ${fmt(dossier.length)} bytes`);
