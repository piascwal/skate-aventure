/* Avant le hangar : MAT revient là où il a appris, et transmet à son fils la seule leçon qui compte. */
import { mesures } from '../../musique/partition';
import { claque, dit, joue } from './outils';
import { ligne, poings, scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const ARRIVEE = traversee({
  de: 'port',
  vers: 'hangar',
  mesures: 4,
  genre: 'ska',
  sauts: {
    mat: [{ t: 2.5, duree: 0.85, hauteur: 62, anim: 'p8_sk_melon' }],
    mar1: [{ t: 2.7, duree: 0.8, hauteur: 52, anim: 'p8_sk_ollie' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 340, tour: -28, haut: 7 },
    { t: 2.4, x: 20, y: 36, dist: 340, tour: 10, haut: 5 },
    { t: mesures(4), x: 10, y: 60, dist: 420, tour: 30, haut: 12 },
  ],
  mots: [
    ...dit('recit', 'PREMIÈRE ÉTAPE SUR LA ROUTE DES LÉGENDES.', 0.4, 3.4),
    claque('LE HANGAR', 3.4, mesures(4), { taille: 4 }),
  ],
});

/** Il s'arrête, il regarde : trente ans plus tôt, c'était lui le petit. */
const SOUVENIR: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'calme', mesures: 4 }],
  decors: [scene('hangar')],
  pistes: [
    joue('mat', 'p8_regarde_autour', [0, 3], { x: 20, z: 0 }, { boucle: true }),
    joue('mat', 'p8_parle', [3, mesures(4)], { x: 20, z: 0 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, mesures(4)], { x: -28, z: 16 }),
  ],
  camera: [
    { t: 0, x: 0, y: 92, dist: 560, tour: -30, haut: 14 },
    { t: 2.8, x: 0, y: 46, dist: 280, tour: -8, haut: 5 },
    { t: mesures(4), x: 4, y: 36, dist: 165, tour: 10, haut: 2, f: 'lineaire' },
  ],
  mots: dit('mat', 'C’EST ICI QUE J’AI APPRIS. J’AVAIS TON ÂGE.', 0.8, mesures(4)),
};

const QUESTION: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'doute', mesures: 3 }],
  decors: [scene('hangar')],
  pistes: [
    joue('mat', 'p8_repos', [0, 1.9], { x: 24, z: 0 }, { sens: -1 }),
    joue('mat', 'p8_rire', [1.9, mesures(3)], { x: 24, z: 0 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_lancer', [0, 1.9], { x: -24, z: 14 }, { images: [1] }),
    joue('mar-1', 'p8_repos', [1.9, mesures(3)], { x: -24, z: 14 }),
  ],
  camera: [
    { t: 0, x: -14, y: 27, dist: 125, tour: 30, haut: -4 },
    { t: 1.85, x: -12, y: 27, dist: 115, tour: 24, haut: -4, f: 'lineaire' },
    { t: 2.2, x: 18, y: 38, dist: 125, tour: -20, haut: 3, f: 'sortie' },
    { t: mesures(3), x: 18, y: 38, dist: 115, tour: -26, haut: 3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mar-1', 'ET TU TOMBAIS SOUVENT ?', 0.2, 1.9),
    ...dit('mat', 'TOUT LE TEMPS !', 2.05, mesures(3)),
  ],
};

const RELEVE = mesures(2);

/** La leçon, puis la musique repart avec eux. */
const LECON: PlanPapier = {
  duree: mesures(3),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'refrain', mesures: 1 },
  ],
  decors: [scene('hangar', RELEVE)],
  ferveur: 1,
  pistes: [
    joue('mat', 'p8_montre', [0, RELEVE], { x: 24, z: 4 }, { sens: -1 }),
    joue('mat', 'p8_joie', [RELEVE, mesures(3)], { x: 24, z: 4 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, RELEVE], { x: -26, z: 12 }),
    joue('mar-1', 'p8_victoire', [RELEVE, mesures(3)], { x: -26, z: 12 }, { boucle: true }),
  ],
  camera: [
    { t: 0, x: 0, y: 34, dist: 190, tour: -20, haut: 5 },
    { t: RELEVE, x: 0, y: 32, dist: 130, tour: 4, haut: 2, f: 'lineaire' },
    { t: mesures(3), x: 0, y: 46, dist: 290, tour: 16, haut: 9, f: 'sortie' },
  ],
  secousses: [RELEVE],
  flashs: [RELEVE],
  sons: [[RELEVE, 'acclamation']],
  mots: [
    ...dit('mat', 'LE SECRET : SE RELEVER. ENSEMBLE.', 0.1, RELEVE),
    claque('ON SE RELÈVE !', RELEVE, mesures(3)),
  ],
};

const RUN = ligne({
  lieu: 'hangar',
  mesures: 4,
  sauts: {
    mat: [
      { t: 0.7, duree: 0.8, hauteur: 60, anim: 'p8_sk_heelflip' },
      { t: 2.9, duree: 1, hauteur: 84, anim: 'p8_sk_superman' },
    ],
    mar1: [
      { t: 0.95, duree: 0.8, hauteur: 56, anim: 'p8_sk_kickflip' },
      { t: 3.1, duree: 0.95, hauteur: 78, anim: 'p8_sk_indy' },
    ],
  },
  camera: [
    { t: 0, x: 20, y: 36, dist: 260, tour: 34, haut: 3 },
    { t: 1.6, x: 0, y: 40, dist: 330, tour: 6, haut: 12 },
    { t: 3.2, x: -20, y: 36, dist: 300, tour: -22, haut: -3 },
    { t: mesures(4), x: 0, y: 52, dist: 400, tour: -34, haut: 10 },
  ],
  mots: dit('recit', 'DEUX MINUTES DE RUN. ET UN JURY QUI REGARDE.', 0.4, mesures(4)),
});

export const FILM_HANGAR: FilmPapier = {
  ton: 2,
  plans: [
    ARRIVEE,
    SOUVENIR,
    QUESTION,
    LECON,
    RUN,
    poings('hangar', 'MONTRE-LEUR !', dit('recit', 'POING CONTRE POING.', 0.2, mesures(3))),
  ],
};
