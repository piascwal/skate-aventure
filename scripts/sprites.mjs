/* Récupère les images du jeu depuis sprite-bank (voir sprites.json) :
   1. trouve l'étiquette la plus récente de la version majeure demandée (v2 → v2.x le plus haut) ;
   2. la télécharge une fois dans .cache/sprite-bank/<étiquette> ;
   3. lance le script de la banque, qui copie dans public/sprites/ les seules images demandées par
      games/skate-aventure.json (publié dans la banque).
   SPRITE_BANK_DIR=<dossier> utilise une copie locale de la banque (pour essayer une banque pas encore publiée). */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const config = JSON.parse(readFileSync(join(RACINE, 'sprites.json'), 'utf8'));
const SORTIE = join(RACINE, 'public', 'sprites');
const CACHE = join(RACINE, '.cache');

/** Étiquette la plus récente de la forme v<majeur>.<n>, ou la version exacte demandée. */
function derniereEtiquette() {
  if (/^v\d+\.\d+$/.test(config.version)) return config.version;
  const sortie = execFileSync('git', ['ls-remote', '--tags', config.repo], { encoding: 'utf8' });
  const motif = new RegExp(`refs/tags/${config.version}\\.(\\d+)$`);
  const numeros = sortie
    .split('\n')
    .map((ligne) => motif.exec(ligne.trim())?.[1])
    .filter((n) => n !== undefined)
    .map(Number);
  if (!numeros.length) throw new Error(`Aucune étiquette ${config.version}.x dans ${config.repo}`);
  return `${config.version}.${Math.max(...numeros)}`;
}

function banque() {
  if (process.env.SPRITE_BANK_DIR) return { dossier: process.env.SPRITE_BANK_DIR, etiquette: 'locale' };
  const etiquette = derniereEtiquette();
  const dossier = join(CACHE, 'sprite-bank', etiquette);
  if (!existsSync(join(dossier, 'scripts'))) {
    rmSync(dossier, { recursive: true, force: true });
    mkdirSync(dossier, { recursive: true });
    execFileSync('git', ['clone', '--quiet', '--depth', '1', '--branch', etiquette, config.repo, dossier], {
      stdio: 'inherit',
    });
  }
  return { dossier, etiquette };
}

const { dossier, etiquette } = banque();
const vide = (nom) => join(CACHE, 'inutilises', nom);
const destinations = [
  join(SORTIE, 'personnages'),
  join(SORTIE, 'props'),
  join(SORTIE, 'npcs'),
  vide('multimons'),
  vide('monde'),
  join(SORTIE, 'animations'),
  vide('quartiers'),
  join(SORTIE, 'icones'),
];
mkdirSync(SORTIE, { recursive: true });
execFileSync('node', [join(dossier, 'scripts', 'copy-for-game.mjs'), config.game, ...destinations], {
  stdio: 'inherit',
});
writeFileSync(join(SORTIE, 'banque.json'), `${JSON.stringify({ etiquette })}\n`);
console.log(`sprite-bank ${etiquette} copiée dans public/sprites`);
