/* Le premier film : MAT est le père, MAR-1 le fils. Un soir sur le port, le fils apporte l'affiche du Grand
   Contest ; ils se promettent de le faire ensemble, et l'on traverse d'un trait les lieux qui les attendent. */
import { Tortue } from '../../geometrie/tortue';
import { bouge, claque, dit, joue, roule } from './outils';
import { type DecorPapier, type FilmPapier, type PlanPapier } from './types';

const PORT: DecorPapier = { lieu: 'port', x0: -450, x1: 450, foule: null };

/** Le livre s'ouvre : le port se déplie autour de MAT, assis au bout de sa journée. */
const OUVERTURE: PlanPapier = {
  duree: 5,
  decors: [{ ...PORT, ouvre: 0.4, lenteur: 2.8 }],
  pistes: [joue('mat', 'p8_assis', [0, 5], { x: 24, z: 10 }, { sens: -1 })],
  camera: [
    { t: 0, x: 0, y: 40, dist: 820, tour: -26, haut: 34 },
    { t: 1.8, x: 0, y: 90, dist: 760, tour: -16, haut: 20 },
    { t: 5, x: 10, y: 44, dist: 330, tour: 6, haut: 7 },
  ],
  mots: dit('recit', 'LE PORT. LA FIN D’UNE LONGUE JOURNÉE.', 1.9, 5),
  sons: [
    [0.7, 'reception'],
    [1.1, 'reception'],
    [1.5, 'reception'],
  ],
};

/** Le fils arrive à toute allure et l'affiche tombe du ciel. */
const AFFICHE: PlanPapier = {
  duree: 3.8,
  raccord: true,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_assis', [0, 0.9], { x: 24, z: 10 }, { sens: -1 }),
    joue('mat', 'p8_surprise', [0.9, 3.8], { x: 28, z: 10 }, { sens: -1 }),
    bouge(
      'mar-1',
      'p8_sk_pousse',
      [0, 1.1],
      [
        { t: 0, x: -330, z: 26 },
        { t: 1.1, x: -56, z: 14, f: 'sortie' },
      ],
    ),
    joue('mar-1', 'p8_victoire', [1.1, 3.8], { x: -56, z: 14 }, { images: [1, 1, 0] }),
  ],
  affiche: { debut: 1.2, x: -14, z: -14, lignes: ['LE GRAND', 'CONTEST', 'ON CHERCHE', 'DES LÉGENDES'] },
  camera: [
    { t: 0, x: 10, y: 44, dist: 330, tour: 6, haut: 7 },
    { t: 1, x: -20, y: 40, dist: 300, tour: -26, haut: 9 },
    { t: 1.75, x: -14, y: 42, dist: 300, tour: -14, haut: 6 },
    { t: 2.05, x: -14, y: 42, dist: 205, tour: -4, haut: 4, f: 'sortie' },
    { t: 3.8, x: -12, y: 42, dist: 190, tour: 8, haut: 4, f: 'lineaire' },
  ],
  secousses: [1.7],
  sons: [
    [0.95, 'etoile'],
    [1.7, 'paf'],
  ],
  mots: dit('mar-1', 'PAPA ! REGARDE ! ON S’INSCRIT TOUS LES DEUX !', 0.7, 3.8),
};

/** Contrechamp : la caméra passe derrière l'épaule du fils. */
const DOUTE: PlanPapier = {
  duree: 2.9,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_hausse_epaules', [0, 1.7], { x: 26, z: 4 }, { sens: -1, boucle: true }),
    joue('mat', 'p8_gene', [1.7, 2.9], { x: 26, z: 4 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, 2.9], { x: -30, z: 30 }),
  ],
  camera: [
    { t: 0, x: 12, y: 34, dist: 150, tour: -42, haut: 9 },
    { t: 2.9, x: 16, y: 34, dist: 128, tour: -30, haut: 6, f: 'lineaire' },
  ],
  mots: dit('mat', 'MOI ? J’AI PLUS L’ÂGE, FISTON.', 0.3, 2.9),
};

/** Gros plan sur le fils, vu d'en bas : c'est lui le plus grand. */
const REPONSE: PlanPapier = {
  duree: 3,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_repos', [0, 3], { x: 26, z: -26 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, 0.7], { x: -26, z: 14 }),
    joue('mar-1', 'p8_lancer', [0.7, 3], { x: -26, z: 14 }, { images: [1] }),
  ],
  camera: [
    { t: 0, x: -14, y: 26, dist: 150, tour: 34, haut: -5, roulis: -4 },
    { t: 3, x: -10, y: 27, dist: 118, tour: 22, haut: -6, roulis: 2, f: 'lineaire' },
  ],
  mots: dit('mar-1', 'T’ES LE MEILLEUR SKATEUR DU MONDE. ET MOI, J’APPRENDS VITE.', 0.3, 3),
};

/** La promesse : poing contre poing. Ce geste revient avant chaque départ. */
const PROMESSE: PlanPapier = {
  duree: 3.4,
  // le public sort de nulle part au moment où les poings se touchent
  decors: [{ ...PORT, foule: 1.12 }],
  ferveur: 1,
  pistes: [
    joue('mat', 'p8_fierte', [0, 1], { x: 26, z: 8 }, { sens: -1 }),
    joue('mat', 'p8_coup', [1, 2.4], { x: 16, z: 8 }, { sens: -1, images: [0, 1, 1, 1] }),
    joue('mat', 'p8_joie', [2.4, 3.4], { x: 24, z: 8 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, 1], { x: -26, z: 8 }),
    bouge(
      'mar-1',
      'p8_coup',
      [1, 2.4],
      [
        { t: 1, x: -15, z: 8 },
        { t: 1.15, x: -15, y: 5, z: 8 },
      ],
      { images: [0, 1, 1, 1] },
    ),
    joue('mar-1', 'p8_victoire', [2.4, 3.4], { x: -24, z: 8 }),
  ],
  camera: [
    { t: 0, x: 0, y: 30, dist: 210, tour: -16, haut: 5 },
    { t: 1, x: 0, y: 27, dist: 175, tour: -8, haut: 3 },
    { t: 1.16, x: 0, y: 26, dist: 84, tour: 0, haut: 1, f: 'sortie' },
    { t: 2.2, x: 0, y: 26, dist: 76, tour: 10, haut: 1, roulis: 3, f: 'lineaire' },
    { t: 2.6, x: 0, y: 40, dist: 250, tour: 20, haut: 10, f: 'sortie' },
    { t: 3.4, x: 0, y: 42, dist: 265, tour: 26, haut: 11, f: 'lineaire' },
  ],
  secousses: [1.12],
  sons: [
    [1.12, 'parfait'],
    [1.3, 'acclamation'],
  ],
  flashs: [1.12],
  mots: [
    ...dit('mat', 'ALORS ON LE FAIT ENSEMBLE.', 0.1, 1.05),
    claque('ENSEMBLE !', 1.12, 3.4, { y: 36 }),
    ...dit('recit', 'POING CONTRE POING. C’EST PROMIS.', 1.4, 3.4),
  ],
};

const VITESSE = 330;
const LONGUEUR = 860;
const DEPART = 200;
const passe = (lieu: number) => (lieu * LONGUEUR - DEPART) / VITESSE;

/** Le voyage : ils roulent sans s'arrêter, et les lieux de l'aventure se plient et se déplient derrière eux. */
const VOYAGE: PlanPapier = {
  duree: 10.2,
  ferveur: 0.8,
  decors: (['port', 'hangar', 'ville', 'plage'] as const).map((lieu, i) => ({
    lieu,
    x0: i * LONGUEUR,
    x1: (i + 1) * LONGUEUR,
    ...(i > 0 ? { ouvre: passe(i) - 0.75 } : {}),
    ...(i < 3 ? { ferme: passe(i + 1) - 0.45 } : {}),
  })),
  pistes: [
    ...roule('mat', [0, 10.2], { x: DEPART + 26, z: 4, vitesse: VITESSE }, [
      { t: 1.95, duree: 0.8, hauteur: 58, anim: 'p8_sk_kickflip' },
      { t: 4.55, duree: 0.85, hauteur: 66, anim: 'p8_sk_method' },
      { t: 7.15, duree: 0.95, hauteur: 80, anim: 'p8_sk_christ' },
    ]),
    ...roule('mar-1', [0, 10.2], { x: DEPART - 34, z: 26, vitesse: VITESSE }, [
      { t: 2.13, duree: 0.8, hauteur: 50, anim: 'p8_sk_ollie' },
      { t: 4.73, duree: 0.85, hauteur: 60, anim: 'p8_sk_indy' },
      { t: 7.33, duree: 0.95, hauteur: 76, anim: 'p8_sk_method' },
    ]),
  ],
  suit: 'mat',
  camera: [
    { t: 0, x: 0, y: 36, dist: 330, tour: 24, haut: 6 },
    { t: 1.9, x: 20, y: 40, dist: 270, tour: -6, haut: 5 },
    { t: 4.4, x: 30, y: 34, dist: 350, tour: -32, haut: 12 },
    { t: 7, x: 0, y: 40, dist: 290, tour: 4, haut: 4 },
    { t: 7.9, x: 0, y: 38, dist: 230, tour: 22, haut: -3 },
    { t: 10.2, x: 10, y: 60, dist: 430, tour: -10, haut: 14 },
  ],
  sons: [1.95, 4.55, 7.15].flatMap((t) => [
    [t, 'ollie'] as const,
    [t + 0.15, 'trick'] as const,
    [t + 0.95, 'reception'] as const,
  ]),
  mots: [
    ...dit('recit', 'UN PÈRE. UN FILS.', 0.4, 2.3),
    claque('LE HANGAR', 2.7, 4.4, { taille: 4 }),
    ...dit('recit', 'LA MÊME ROUTE, PLANCHE CONTRE PLANCHE.', 2.7, 5),
    claque('LA VILLE', 5.3, 7, { taille: 4 }),
    claque('LA CALIFORNIE', 7.9, 10, { taille: 3.6 }),
    ...dit('recit', 'ET UN RÊVE COMPLÈTEMENT FOU…', 5.4, 9.8),
  ],
};

const RAYON = 88;
const BOUCLE = new Tortue(0, 0).droit(520).boucle(RAYON).droit(900).fin(0, 'sol');

/** Le looping, filmé en tournant autour. */
const LOOPING: PlanPapier = {
  duree: 3.6,
  ferveur: 1,
  decors: [{ lieu: 'port', x0: -300, x1: 1900 }],
  parcours: BOUCLE,
  pistes: (['mat', 'mar-1'] as const).map((qui, i) => ({
    qui,
    anim: 'p8_sk_roule',
    debut: 0,
    fin: 3.6,
    surPiste: true,
    cles: [
      { t: 0, s: 150 - i * 62 },
      { t: 3.6, s: 1560 - i * 62 },
    ],
  })),
  camera: [
    { t: 0, x: 330, y: 34, dist: 330, tour: -48, haut: 7 },
    { t: 1.7, x: 520, y: 100, dist: 420, tour: -4, haut: 3 },
    { t: 2.6, x: 560, y: 84, dist: 400, tour: 30, haut: 9 },
    { t: 3.6, x: 880, y: 34, dist: 340, tour: 40, haut: 7 },
  ],
  mots: [...dit('recit', 'DEVENIR DES LÉGENDES DU SKATE.', 0.3, 3.6), claque('LÉGENDES', 2.3, 3.6)],
  secousses: [2.3],
  sons: [
    [0.4, 'boost'],
    [2.3, 'acclamation'],
  ],
};

/** Main dans la main devant le soleil couchant ; puis le titre. */
const MAIN_DANS_LA_MAIN: PlanPapier = {
  duree: 4.2,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_poignee_main', [0, 4.2], { x: -13, z: 20 }, { images: [0] }),
    joue('mar-1', 'p8_lancer', [0, 4.2], { x: 12.5, z: 20 }, { images: [1], sens: -1 }),
  ],
  camera: [
    { t: 0, x: 0, y: 26, dist: 120, tour: 12, haut: 1 },
    { t: 1.4, x: 0, y: 28, dist: 135, tour: 6, haut: 1, f: 'lineaire' },
    { t: 4.2, x: 0, y: 66, dist: 400, tour: -8, haut: 6 },
  ],
  mots: [...dit('recit', 'MAIN DANS LA MAIN.', 0.2, 4.2), claque('SKATE AND SON', 1.9, 4.2, { taille: 3.6 })],
  secousses: [1.9],
  sons: [[1.9, 'arrivee']],
};

export const FILM_PORT: FilmPapier = {
  plans: [OUVERTURE, AFFICHE, DOUTE, REPONSE, PROMESSE, VOYAGE, LOOPING, MAIN_DANS_LA_MAIN],
};
