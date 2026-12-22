/* Avant la plage : loin de chez eux, une pause face à la mer ; et pour la première fois, c'est le fils qui mène. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bouge, claque, dit, joue } from './outils';
import { poings, scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const ARRIVEE = traversee({
  de: 'ville',
  vers: 'plage',
  mesures: 4,
  genre: 'ska',
  sauts: {
    mat: [{ t: 2.6, duree: 0.9, hauteur: 70, anim: 'p8_sk_ange' }],
    mar1: [{ t: 2.4, duree: 0.85, hauteur: 60, anim: 'p8_sk_nosegrab' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: -24, haut: 8 },
    { t: 2.5, x: 0, y: 40, dist: 340, tour: 6, haut: 1 },
    { t: mesures(4), x: 10, y: 70, dist: 450, tour: 28, haut: 12 },
  ],
  mots: [
    ...dit('recit', 'LE BOUT DE LA ROUTE. L’AUTRE CÔTÉ DU MONDE.', 0.4, 3.4),
    claque('LA CALIFORNIE', 3.4, mesures(4), { taille: 3.6 }),
  ],
});

/** Assis face aux vagues : le seul moment où personne ne roule. */
const PAUSE: PlanPapier = {
  duree: mesures(6),
  musique: [{ genre: 'calme', mesures: 6 }],
  decors: [scene('plage')],
  pistes: [
    joue('mat', 'p8_assis', [0, 4], { x: 20, z: 0 }, { sens: -1 }),
    joue('mat', 'p8_amour', [4, mesures(6)], { x: 22, z: 0 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_accroupi', [0, 4], { x: -18, z: 6 }),
    joue('mar-1', 'p8_repos', [4, mesures(6)], { x: -18, z: 6 }),
  ],
  camera: [
    { t: 0, x: 0, y: 110, dist: 620, tour: 24, haut: 10 },
    { t: 2.6, x: 0, y: 40, dist: 240, tour: 8, haut: 4 },
    { t: 4, x: 0, y: 28, dist: 160, tour: -4, haut: 2, f: 'lineaire' },
    { t: mesures(6), x: 2, y: 32, dist: 140, tour: -16, haut: 2, f: 'lineaire' },
  ],
  mots: [
    ...dit('mar-1', 'ON EST LOIN DE LA MAISON, PAPA.', 1.4, 4),
    ...dit('mat', 'LA MAISON, C’EST TOI, MOI, ET NOS PLANCHES.', 4, mesures(6)),
  ],
};

const PART = mesures(2);

/** Le fils prend les devants. */
const SUIS_MOI: PlanPapier = {
  duree: mesures(4),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'refrain', mesures: 2 },
  ],
  decors: [{ lieu: 'plage', x0: -900, x1: 1700, foule: PART }],
  ferveur: 1,
  pistes: [
    joue('mar-1', 'p8_lancer', [0, PART], { x: 24, z: 16 }, { images: [1] }),
    bouge(
      'mar-1',
      'p8_sk_pousse',
      [PART, mesures(4)],
      [
        { t: PART, x: 24, z: 16 },
        { t: mesures(4), x: 860, z: 16 },
      ],
    ),
    joue('mat', 'p8_surprise', [0, 1.3], { x: -24, z: 0 }),
    joue('mat', 'p8_rire', [1.3, PART + 0.4], { x: -24, z: 0 }, { boucle: true }),
    bouge(
      'mat',
      'p8_sk_pousse',
      [PART + 0.4, mesures(4)],
      [
        { t: PART + 0.4, x: -24, z: 0 },
        { t: mesures(4), x: 720, z: 0 },
      ],
    ),
  ],
  camera: [
    { t: 0, x: 0, y: 30, dist: 170, tour: -26, haut: -3 },
    { t: PART, x: 6, y: 32, dist: 145, tour: -8, haut: 1, f: 'lineaire' },
    { t: PART + 0.6, x: 90, y: 36, dist: 300, tour: 14, haut: 6, f: 'entree' },
    { t: mesures(4), x: 770, y: 42, dist: 330, tour: 32, haut: 9, f: 'lineaire' },
  ],
  secousses: [PART],
  sons: [
    [PART, 'boost'],
    [PART + 0.2, 'acclamation'],
  ],
  mots: [
    ...dit('mar-1', 'SUIS-MOI ! C’EST MOI LE PROF !', 0.1, PART),
    claque('À FOND !', PART, mesures(4), { taille: 4 }),
  ],
};

const RAYON = 96;
const VAGUE = new Tortue(0, 0).droit(560).boucle(RAYON).droit(1100).fin(0, 'sol');

/** Un looping face à l'océan, le fils devant. */
const LOOPING: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'envol', mesures: 3 }],
  ferveur: 1,
  decors: [{ lieu: 'plage', x0: -500, x1: 2100 }],
  parcours: VAGUE,
  pistes: (['mar-1', 'mat'] as const).map((qui, i) => ({
    qui,
    anim: 'p8_sk_roule',
    debut: 0,
    fin: mesures(3),
    surPiste: true,
    cles: [
      { t: 0, s: 170 - i * 66 },
      { t: mesures(3), s: 1700 - i * 66 },
    ],
  })),
  camera: [
    { t: 0, x: 360, y: 36, dist: 340, tour: 40, haut: 8 },
    { t: 1.9, x: 560, y: 104, dist: 430, tour: 4, haut: 2 },
    { t: 2.9, x: 620, y: 86, dist: 410, tour: -28, haut: 8 },
    { t: mesures(3), x: 960, y: 36, dist: 340, tour: -38, haut: 7 },
  ],
  sons: [[0.4, 'boost']],
  mots: dit('recit', 'LE PÈRE A OUVERT LA ROUTE. LE FILS LA PROLONGE.', 0.2, mesures(3)),
};

export const FILM_PLAGE: FilmPapier = {
  ton: 3,
  plans: [
    ARRIVEE,
    PAUSE,
    SUIS_MOI,
    LOOPING,
    poings('plage', 'SURFE LE BÉTON !', dit('recit', 'POING CONTRE POING.', 0.2, mesures(3))),
  ],
};
