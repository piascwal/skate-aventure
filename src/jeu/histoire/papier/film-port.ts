/* Le premier film : MAT est le père, MAR-1 le fils. Un soir sur le port, le fils apporte l'affiche du Grand
   Contest ; ils se promettent de le faire ensemble, et l'on traverse d'un trait les lieux qui les attendent. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bouge, claque, dit, joue, roule } from './outils';
import { type DecorPapier, type FilmPapier, type PlanPapier } from './types';

const PORT: DecorPapier = { lieu: 'port', x0: -450, x1: 450, foule: null };

/** Le livre s'ouvre : le port se déplie autour de MAT, assis au bout de sa journée. */
const OUVERTURE: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'calme', mesures: 4 }],
  decors: [{ ...PORT, ouvre: 0.4, lenteur: 2.8 }],
  pistes: [joue('mat', 'p8_assis', [0, mesures(4)], { x: 24, z: 10 }, { sens: -1 })],
  camera: [
    { t: 0, x: 0, y: 40, dist: 820, tour: -26, haut: 34 },
    { t: 1.8, x: 0, y: 90, dist: 760, tour: -16, haut: 20 },
    { t: mesures(4), x: 10, y: 44, dist: 330, tour: 6, haut: 7 },
  ],
  mots: dit('recit', 'LE PORT. LA FIN D’UNE LONGUE JOURNÉE.', 1.9, mesures(4)),
  sons: [
    [0.7, 'reception'],
    [1.1, 'reception'],
    [1.5, 'reception'],
  ],
};

/** Le fils arrive à toute allure et l'affiche tombe du ciel. */
const AFFICHE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'ska', mesures: 3 }],
  raccord: true,
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_assis', [0, 0.9], { x: 24, z: 10 }, { sens: -1 }),
    joue('mat', 'p8_surprise', [0.9, mesures(3)], { x: 28, z: 10 }, { sens: -1 }),
    bouge(
      'mar-1',
      'p8_sk_pousse',
      [0, 1.1],
      [
        { t: 0, x: -330, z: 26 },
        { t: 1.1, x: -56, z: 14, f: 'sortie' },
      ],
    ),
    joue('mar-1', 'p8_victoire', [1.1, mesures(3)], { x: -56, z: 14 }, { images: [1, 1, 0] }),
  ],
  affiche: { debut: 1.2, x: -14, z: -14, lignes: ['LE GRAND', 'CONTEST', 'ON CHERCHE', 'DES LÉGENDES'] },
  camera: [
    { t: 0, x: 10, y: 44, dist: 330, tour: 6, haut: 7 },
    { t: 1, x: -20, y: 40, dist: 300, tour: -26, haut: 9 },
    { t: 1.75, x: -14, y: 42, dist: 300, tour: -14, haut: 6 },
    { t: 2.05, x: -14, y: 42, dist: 205, tour: -4, haut: 4, f: 'sortie' },
    { t: mesures(3), x: -12, y: 42, dist: 190, tour: 8, haut: 4, f: 'lineaire' },
  ],
  secousses: [1.7],
  sons: [[1.7, 'paf']],
  mots: dit('mar-1', 'PAPA ! REGARDE ! ON S’INSCRIT TOUS LES DEUX !', 0.7, mesures(3)),
};

/** Contrechamp : la caméra passe derrière l'épaule du fils. */
const DOUTE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'doute', mesures: 3 }],
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_hausse_epaules', [0, 2.4], { x: 26, z: 4 }, { sens: -1, boucle: true }),
    joue('mat', 'p8_gene', [2.4, mesures(3)], { x: 26, z: 4 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, mesures(3)], { x: -30, z: 30 }),
  ],
  camera: [
    { t: 0, x: 12, y: 34, dist: 150, tour: -42, haut: 9 },
    { t: mesures(3), x: 16, y: 34, dist: 128, tour: -30, haut: 6, f: 'lineaire' },
  ],
  mots: dit('mat', 'MOI ? J’AI PLUS L’ÂGE, FISTON.', 0.3, mesures(3)),
};

/** Gros plan sur le fils, vu d'en bas : c'est lui le plus grand. */
const REPONSE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'doute', mesures: 3 }],
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_repos', [0, mesures(3)], { x: 26, z: -26 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, 0.7], { x: -26, z: 14 }),
    joue('mar-1', 'p8_lancer', [0.7, mesures(3)], { x: -26, z: 14 }, { images: [1] }),
  ],
  camera: [
    { t: 0, x: -14, y: 26, dist: 150, tour: 34, haut: -5, roulis: -4 },
    { t: mesures(3), x: -10, y: 27, dist: 118, tour: 22, haut: -6, roulis: 2, f: 'lineaire' },
  ],
  mots: dit('mar-1', 'T’ES LE MEILLEUR SKATEUR DU MONDE. ET MOI, J’APPRENDS VITE.', 0.2, mesures(3)),
};

/** Les poings se touchent, et le refrain éclate au même instant. */
const CHOC = mesures(2);

/** La promesse : poing contre poing. Ce geste revient avant chaque départ. */
const PROMESSE: PlanPapier = {
  duree: mesures(4),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'refrain', mesures: 2 },
  ],
  // le public sort de nulle part au moment où les poings se touchent
  decors: [{ ...PORT, foule: CHOC }],
  ferveur: 1,
  pistes: [
    joue('mat', 'p8_fierte', [0, CHOC - 0.12], { x: 26, z: 8 }, { sens: -1 }),
    joue('mat', 'p8_coup', [CHOC - 0.12, CHOC + 1.3], { x: 16, z: 8 }, { sens: -1, images: [0, 1, 1, 1] }),
    joue('mat', 'p8_joie', [CHOC + 1.3, mesures(4)], { x: 24, z: 8 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, CHOC - 0.12], { x: -26, z: 8 }),
    bouge(
      'mar-1',
      'p8_coup',
      [CHOC - 0.12, CHOC + 1.3],
      [
        { t: CHOC - 0.12, x: -15, z: 8 },
        { t: CHOC + 0.03, x: -15, y: 5, z: 8 },
      ],
      { images: [0, 1, 1, 1] },
    ),
    joue('mar-1', 'p8_victoire', [CHOC + 1.3, mesures(4)], { x: -24, z: 8 }),
  ],
  camera: [
    { t: 0, x: 0, y: 30, dist: 210, tour: -16, haut: 5 },
    { t: CHOC - 0.12, x: 0, y: 27, dist: 165, tour: -6, haut: 3 },
    { t: CHOC + 0.04, x: 0, y: 26, dist: 84, tour: 0, haut: 1, f: 'sortie' },
    { t: CHOC + 1.1, x: 0, y: 26, dist: 76, tour: 10, haut: 1, roulis: 3, f: 'lineaire' },
    { t: CHOC + 1.5, x: 0, y: 40, dist: 250, tour: 20, haut: 10, f: 'sortie' },
    { t: mesures(4), x: 0, y: 42, dist: 265, tour: 26, haut: 11, f: 'lineaire' },
  ],
  secousses: [CHOC],
  sons: [
    [CHOC, 'paf'],
    [CHOC + 0.18, 'acclamation'],
  ],
  flashs: [CHOC],
  mots: [
    ...dit('mat', 'ALORS ON LE FAIT ENSEMBLE.', 0.2, CHOC - 0.1),
    claque('ENSEMBLE !', CHOC, mesures(4), { y: 36 }),
    ...dit('recit', 'POING CONTRE POING. C’EST PROMIS.', CHOC + 0.4, mesures(4)),
  ],
};

const VITESSE = 330;
const LONGUEUR = 860;
const DEPART = 200;
const passe = (lieu: number) => (lieu * LONGUEUR - DEPART) / VITESSE;

/** Le voyage : ils roulent sans s'arrêter, et les lieux de l'aventure se plient et se déplient derrière eux. */
const VOYAGE: PlanPapier = {
  duree: mesures(8),
  musique: [{ genre: 'refrain', mesures: 8 }],
  ferveur: 0.8,
  decors: (['port', 'hangar', 'ville', 'plage'] as const).map((lieu, i) => ({
    lieu,
    x0: i * LONGUEUR,
    // la dernière va plus loin que l'image finale
    x1: (i + 1) * LONGUEUR + (i === 3 ? 900 : 0),
    ...(i > 0 ? { ouvre: passe(i) - 0.75 } : {}),
    ...(i < 3 ? { ferme: passe(i + 1) - 0.45 } : {}),
  })),
  pistes: [
    ...roule('mat', [0, mesures(8)], { x: DEPART + 26, z: 4, vitesse: VITESSE }, [
      { t: 1.95, duree: 0.8, hauteur: 58, anim: 'p8_sk_kickflip' },
      { t: 4.55, duree: 0.85, hauteur: 66, anim: 'p8_sk_method' },
      { t: 7.15, duree: 0.95, hauteur: 80, anim: 'p8_sk_christ' },
    ]),
    ...roule('mar-1', [0, mesures(8)], { x: DEPART - 34, z: 26, vitesse: VITESSE }, [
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
    { t: mesures(8), x: 10, y: 60, dist: 430, tour: -10, haut: 14 },
  ],
  sons: [1.95, 4.55, 7.15].flatMap((t) => [[t, 'ollie'] as const, [t + 0.95, 'reception'] as const]),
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
  duree: mesures(3),
  musique: [{ genre: 'envol', mesures: 3 }],
  ferveur: 1,
  decors: [{ lieu: 'port', x0: -300, x1: 1900 }],
  parcours: BOUCLE,
  pistes: (['mat', 'mar-1'] as const).map((qui, i) => ({
    qui,
    anim: 'p8_sk_roule',
    debut: 0,
    fin: mesures(3),
    surPiste: true,
    cles: [
      { t: 0, s: 150 - i * 62 },
      { t: mesures(3), s: 1560 - i * 62 },
    ],
  })),
  camera: [
    { t: 0, x: 330, y: 34, dist: 330, tour: -48, haut: 7 },
    { t: 1.9, x: 520, y: 100, dist: 420, tour: -4, haut: 3 },
    { t: 2.9, x: 560, y: 84, dist: 400, tour: 30, haut: 9 },
    { t: mesures(3), x: 880, y: 34, dist: 340, tour: 40, haut: 7 },
  ],
  mots: [
    ...dit('recit', 'DEVENIR DES LÉGENDES DU SKATE.', 0.3, mesures(3)),
    claque('LÉGENDES', mesures(2), mesures(3)),
  ],
  secousses: [mesures(2)],
  sons: [
    [0.4, 'boost'],
    [mesures(2), 'acclamation'],
  ],
};

/** Main dans la main devant le soleil couchant ; puis le titre. */
const MAIN_DANS_LA_MAIN: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'final', mesures: 4 }],
  decors: [PORT],
  pistes: [
    joue('mat', 'p8_poignee_main', [0, mesures(4)], { x: -13, z: 20 }, { images: [0] }),
    joue('mar-1', 'p8_lancer', [0, mesures(4)], { x: 12.5, z: 20 }, { images: [1], sens: -1 }),
  ],
  camera: [
    { t: 0, x: 0, y: 26, dist: 120, tour: 12, haut: 1 },
    { t: 2.4, x: 0, y: 28, dist: 135, tour: 6, haut: 1, f: 'lineaire' },
    { t: mesures(4), x: 0, y: 66, dist: 400, tour: -8, haut: 6 },
  ],
  mots: [
    ...dit('recit', 'MAIN DANS LA MAIN.', 0.2, mesures(4)),
    claque('SKATE AND SON', mesures(2), mesures(4), { taille: 3.6 }),
  ],
  // le titre tombe sur le dernier accord
  secousses: [mesures(2)],
  sons: [[mesures(2), 'acclamation']],
};

export const FILM_PORT: FilmPapier = {
  plans: [OUVERTURE, AFFICHE, DOUTE, REPONSE, PROMESSE, VOYAGE, LOOPING, MAIN_DANS_LA_MAIN],
};
