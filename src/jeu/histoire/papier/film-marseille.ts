/* 1. Marseille. Le FISE invite ceux dont les vidéos font un million de vues. Le père et le fils roulent bien, mais seuls
   dans leur coin : ils iront apprendre chez les plus grands, un lieu après l'autre. Une planche vide, huit places. */
import { mesures } from '../../musique/partition';
import { check } from './check';
import { echange } from './echange';
import { bouge, claque, dit, joue } from './outils';
import { ligne, scene } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const PORT = scene('port');

/** Le livre s'ouvre : le port se déplie autour de MAT, qui s'échauffe avec bruit. */
const OUVERTURE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'calme', mesures: 3 }],
  decors: [{ ...PORT, ouvre: 0.2, lenteur: 1.9 }],
  pistes: [joue('mat', 'p8_etirement', [0, mesures(3)], { x: 24, z: 10 }, { sens: -1, boucle: true })],
  camera: [
    { t: 0, x: 0, y: 40, dist: 820, tour: -26, haut: 34 },
    { t: 1.5, x: 0, y: 90, dist: 740, tour: -14, haut: 18 },
    { t: mesures(3), x: 6, y: 46, dist: 320, tour: 6, haut: 7 },
  ],
  sons: [
    [0.6, 'reception'],
    [1.1, 'reception'],
  ],
  mots: [claque('MARSEILLE', mesures(1) + 0.5, mesures(3), { taille: 4 })],
};

const TOMBE = 1.7;
const COMBIEN = 2.85;
const ZERO = 4.2;

const AFFICHE: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'ska', mesures: 4 }],
  raccord: true,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_etirement', [0, TOMBE - 0.2], { x: 30, z: 10 }, { sens: -1, boucle: true }),
    joue('mat', 'p8_surprise', [TOMBE - 0.2, COMBIEN], { x: 30, z: 10 }, { sens: -1 }),
    joue('mat', 'p8_reflexion', [COMBIEN, mesures(4)], { x: 30, z: 10 }, { sens: -1, boucle: true }),
    bouge(
      'mar-1',
      'p8_sk_pousse',
      [0, 1.1],
      [
        { t: 0, x: -330, z: 26 },
        { t: 1.1, x: -60, z: 14, f: 'sortie' },
      ],
    ),
    joue('mar-1', 'p8_lancer', [1.1, ZERO], { x: -60, z: 14 }, { images: [1] }),
    joue('mar-1', 'p8_reac_epaules', [ZERO, mesures(4)], { x: -60, z: 14 }),
  ],
  affiche: {
    debut: TOMBE - 0.5,
    x: -14,
    z: -14,
    lignes: ['FISE MONTPELLIER', '1 MILLION DE VUES', '=', 'VOUS ROULEZ !'],
  },
  camera: [
    { t: 0, x: 6, y: 46, dist: 320, tour: 6, haut: 7 },
    { t: 1.4, x: -14, y: 42, dist: 290, tour: -14, haut: 6 },
    { t: TOMBE + 0.3, x: -14, y: 42, dist: 200, tour: -4, haut: 4, f: 'sortie' },
    { t: mesures(4), x: -12, y: 40, dist: 180, tour: 10, haut: 3, f: 'lineaire' },
  ],
  secousses: [TOMBE],
  sons: [[TOMBE, 'paf']],
  mots: [
    ...dit('mar-1', 'UN MILLION DE VUES ET ON Y EST !', 0.9, COMBIEN),
    ...dit('mat', 'ON EN A COMBIEN ?', COMBIEN, ZERO),
    ...dit('mar-1', 'ZÉRO.', ZERO, mesures(4)),
  ],
};

const LES_MEILLEURS = echange({
  lieu: 'port',
  mesures: 3,
  genre: 'doute',
  repliques: [
    { t: 0.05, qui: 'mar-1', texte: 'ICI, ON EST LES MEILLEURS.', mat: 'p8_fierte', mar1: 'p8_reac_parle' },
    { t: 2, qui: 'mat', texte: 'ICI, ON N’EST QUE DEUX.', mat: 'p8_hausse_epaules', mar1: 'p8_reac_blase' },
  ],
});

const PROMESSE = 1.9;

/** La planche neuve, et ses huit places vides. */
const VOYAGE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'montee', mesures: 3 }],
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_fierte', [0, mesures(3)], { x: 36, z: -14 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, PROMESSE], { x: -40, y: 3, z: -4 }),
    joue('mar-1', 'p8_victoire', [PROMESSE, mesures(3)], { x: -40, y: 3, z: -4 }, { boucle: true }),
  ],
  planche: { x: 0, y: 15, z: 22, stickers: [], colle: 0 },
  camera: [
    { t: 0, x: 0, y: 32, dist: 210, tour: 12, haut: 5 },
    { t: mesures(3), x: 0, y: 28, dist: 152, tour: -5, haut: 3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'ON VA APPRENDRE CHEZ LES PLUS GRANDS.', 0.05, PROMESSE),
    ...dit('mar-1', 'UN LIEU, UNE LÉGENDE, UN STICKER !', PROMESSE, mesures(3)),
  ],
};

const VIDEO = ligne({
  lieu: 'port',
  mesures: 3,
  viseur: 1,
  sauts: {
    mat: [{ t: 1.1, duree: 0.9, hauteur: 74, anim: 'p8_sk_kickflip' }],
    mar1: [{ t: 1.3, duree: 0.9, hauteur: 72, anim: 'p8_sk_method' }],
  },
  camera: [
    { t: 0, x: -10, y: 40, dist: 270, tour: -30, haut: 2 },
    { t: 1.6, x: -20, y: 40, dist: 290, tour: 4, haut: -1 },
    { t: mesures(3), x: -10, y: 42, dist: 300, tour: 32, haut: 6 },
  ],
  mots: [],
});

export const FILM_MARSEILLE: FilmPapier = {
  plans: [OUVERTURE, AFFICHE, LES_MEILLEURS, VOYAGE, VIDEO, check({ lieu: 'port', gestes: 1, video: 1 })],
};
