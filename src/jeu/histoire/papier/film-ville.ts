/* Avant le centre-ville : le fils tombe, le père lui tend la main. Ils recommencent, et cette fois ça passe. */
import { mesures } from '../../musique/partition';
import { bouge, claque, dit, joue, roule } from './outils';
import { ligne, poings, scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const ARRIVEE = traversee({
  de: 'hangar',
  vers: 'ville',
  mesures: 4,
  genre: 'ska',
  sauts: {
    mat: [{ t: 2.4, duree: 0.8, hauteur: 58, anim: 'p8_sk_shoveit' }],
    mar1: [{ t: 2.6, duree: 0.8, hauteur: 54, anim: 'p8_sk_shoveit' }],
  },
  camera: [
    { t: 0, x: 0, y: 36, dist: 300, tour: 26, haut: 5 },
    { t: 2.6, x: 10, y: 36, dist: 340, tour: -10, haut: 4 },
    { t: mesures(4), x: 10, y: 66, dist: 440, tour: -30, haut: 14 },
  ],
  mots: [
    ...dit('recit', 'FINI LES MURS. TOUTE LA RUE EST À EUX.', 0.4, 3.4),
    claque('LA VILLE', 3.4, mesures(4), { taille: 4 }),
  ],
});

const VITESSE = 300;
const IMPACT = 2;

/** Le fils tente trop gros. Tout s'arrête. */
const CHUTE: PlanPapier = {
  duree: mesures(3),
  musique: [
    { genre: 'refrain', mesures: 1 },
    { genre: 'doute', mesures: 2 },
  ],
  ferveur: 0.1,
  decors: [{ lieu: 'ville', x0: -900, x1: 1500, foule: null }],
  pistes: [
    ...roule('mar-1', [0, IMPACT], { x: -600, z: 14, vitesse: VITESSE }, [
      { t: 1.05, duree: 0.95, hauteur: 92, anim: 'p8_sk_impossible' },
    ]),
    bouge(
      'mar-1',
      'p8_sk_chute',
      [IMPACT, IMPACT + 0.7],
      [
        { t: IMPACT, x: 0, z: 14 },
        { t: IMPACT + 0.7, x: 70, z: 14, f: 'sortie' },
      ],
    ),
    joue('mar-1', 'p8_ko', [IMPACT + 0.7, mesures(3)], { x: 70, z: 14 }, { images: [2] }),
    joue('mat', 'p8_repos', [0, IMPACT + 0.1], { x: -110, z: -16 }),
    joue('mat', 'p8_peur', [IMPACT + 0.1, mesures(3)], { x: -110, z: -16 }),
  ],
  camera: [
    { t: 0, x: -480, y: 36, dist: 300, tour: -16, haut: 5 },
    { t: 1.05, x: -270, y: 58, dist: 330, tour: -8, haut: 2, f: 'lineaire' },
    { t: 1.5, x: -150, y: 72, dist: 330, tour: -3, haut: 0, f: 'lineaire' },
    { t: IMPACT, x: -20, y: 34, dist: 240, tour: 4, haut: 3, f: 'lineaire' },
    { t: IMPACT + 0.5, x: 50, y: 18, dist: 150, tour: 14, haut: 8, roulis: 5, f: 'sortie' },
    { t: mesures(3), x: 40, y: 26, dist: 240, tour: 4, haut: 14, f: 'lineaire' },
  ],
  secousses: [IMPACT],
  sons: [
    [1.05, 'ollie'],
    [IMPACT, 'chute'],
  ],
  mots: dit('mar-1', 'AÏE… J’Y ARRIVE PAS.', IMPACT + 0.5, mesures(3)),
};

/** « Donne-moi la main » : le geste au centre de toute l'histoire. */
const MAIN: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'calme', mesures: 4 }],
  decors: [scene('ville')],
  pistes: [
    bouge(
      'mat',
      'p8_course',
      [0, 0.8],
      [
        { t: 0, x: -190, z: 10 },
        { t: 0.8, x: -26, z: 10, f: 'sortie' },
      ],
    ),
    joue('mat', 'p8_aider', [0.8, 3.4], { x: -22, z: 10 }),
    joue('mat', 'p8_poignee_main', [3.4, mesures(4)], { x: -13, z: 10 }, { images: [0] }),
    joue('mar-1', 'p8_ko', [0, 2.6], { x: 26, z: 14 }, { images: [2], sens: -1 }),
    joue('mar-1', 'p8_accroupi', [2.6, 3.4], { x: 16, z: 12 }, { sens: -1 }),
    joue('mar-1', 'p8_lancer', [3.4, mesures(4)], { x: 12.5, z: 10 }, { images: [1], sens: -1 }),
  ],
  camera: [
    { t: 0, x: -20, y: 32, dist: 250, tour: 26, haut: 9 },
    { t: 1.2, x: 0, y: 28, dist: 170, tour: 14, haut: 5 },
    { t: 3.4, x: 0, y: 26, dist: 125, tour: -4, haut: 2, f: 'lineaire' },
    { t: mesures(4), x: 0, y: 30, dist: 150, tour: -14, haut: 3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'DONNE-MOI LA MAIN.', 0.9, 2.9),
    ...dit('mat', 'TU TOMBES, JE TE RELÈVE. TOUJOURS.', 2.9, mesures(4)),
  ],
};

const ENCORE_PRET = mesures(2);

const ENCORE: PlanPapier = {
  duree: ENCORE_PRET,
  musique: [{ genre: 'montee', mesures: 2 }],
  decors: [scene('ville')],
  pistes: [
    joue('mat', 'p8_oui', [0, ENCORE_PRET], { x: 28, z: -20 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, 1.2], { x: -14, z: 18 }),
    joue('mar-1', 'p8_victoire', [1.2, ENCORE_PRET], { x: -14, z: 18 }, { images: [1] }),
  ],
  camera: [
    { t: 0, x: -6, y: 28, dist: 170, tour: 28, haut: -4 },
    { t: ENCORE_PRET, x: -12, y: 28, dist: 92, tour: 12, haut: -5, roulis: -3, f: 'lineaire' },
  ],
  mots: dit('mar-1', 'ENCORE ! ON RECOMMENCE !', 0.2, ENCORE_PRET),
};

const REUSSITE = ligne({
  lieu: 'ville',
  mesures: 4,
  sauts: {
    mat: [{ t: 2.95, duree: 0.95, hauteur: 80, anim: 'p8_sk_christ' }],
    mar1: [
      { t: 0.7, duree: 1, hauteur: 96, anim: 'p8_sk_impossible' },
      { t: 3.1, duree: 0.95, hauteur: 80, anim: 'p8_sk_method' },
    ],
  },
  camera: [
    { t: 0, x: -30, y: 34, dist: 230, tour: -24, haut: -2 },
    { t: 1.2, x: -45, y: 68, dist: 310, tour: 4, haut: -4 },
    { t: 2.4, x: 0, y: 40, dist: 320, tour: 24, haut: 9 },
    { t: mesures(4), x: 0, y: 50, dist: 390, tour: 36, haut: 12 },
  ],
  mots: [
    claque('ÇA PASSE !', 1.7, 3.4, { taille: 4 }),
    ...dit('recit', 'LA MÊME FIGURE. ET CETTE FOIS, DEBOUT.', 0.3, mesures(4)),
  ],
});

export const FILM_VILLE: FilmPapier = {
  ton: -2,
  plans: [
    ARRIVEE,
    CHUTE,
    MAIN,
    ENCORE,
    REUSSITE,
    poings('ville', 'LA RUE EST À VOUS', dit('recit', 'POING CONTRE POING.', 0.2, mesures(3))),
  ],
};
