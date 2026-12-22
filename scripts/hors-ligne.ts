/* Greffon Vite : une fois dist/ complet, relève l'empreinte de chaque fichier et écrit sw.js, qui garde le jeu
   dans l'appareil. Tout ce que le build ajoute (morceau chargé à part, nouvelle image) suit sans rien faire. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { type Plugin } from 'vite';

const MODELE = new URL('../src/hors-ligne/service-worker.js', import.meta.url);
/** jamais gardés : version.json dit s'il y a du nouveau en ligne, sw.js est géré par le navigateur */
const EXCLUS = new Set(['version.json', 'sw.js']);

/** Chemin de chaque fichier du dossier et son empreinte (au format de l'attribut `integrity`). */
export function empreintes(dossier: string): Record<string, string> {
  const fichiers = readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name))
    .map((f) => [relative(dossier, f).split(sep).join('/'), f] as const)
    .filter(([chemin]) => !EXCLUS.has(chemin))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return Object.fromEntries(
    fichiers.map(([chemin, f]) => [
      chemin,
      `sha256-${createHash('sha256').update(readFileSync(f)).digest('base64')}`,
    ]),
  );
}

export const serviceWorker = (fichiers: Record<string, string>): string =>
  readFileSync(MODELE, 'utf8').replace('= __FICHIERS__', () => `= ${JSON.stringify(fichiers)}`);

export function horsLigne(): Plugin {
  let dist = '';
  return {
    name: 'hors-ligne',
    apply: 'build',
    configResolved(c) {
      dist = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      writeFileSync(join(dist, 'sw.js'), serviceWorker(empreintes(dist)));
    },
  };
}
