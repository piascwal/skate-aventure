/* 8. Le contest, la nuit, devant la mairie. Tout le monde les attend, et ils parlent du retour. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { bouge, claque, dit, joue } from './outils';
import { scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const VUES = bilan({
  video: 7,
  titre: 'LE FISE',
  acquis: 'ON SAIT VOLER À DEUX',
  extrait: 'duo',
  stickers: ['port', 'hangar', 'ville', 'plage', 'san-francisco', 'big-one', 'fise'],
  de: 9800000,
  vers: 12000000,
  commentaires: [
    { t: 0.6, de: 'MAMIE', texte: 'JE SUIS AU PREMIER RANG.' },
    { t: 1.8, de: 'JADE', texte: 'JE SUIS À CÔTÉ, ELLE HURLE. CE SOIR, GAGNEZ LE CONTEST !' },
  ],
});

const ARRIVEE = traversee({
  de: 'fise',
  vers: 'contest',
  mesures: 3,
  genre: 'refrain',
  sauts: {
    mat: [{ t: 1.8, duree: 0.85, hauteur: 58, anim: 'p8_sk_ollie' }],
    mar1: [{ t: 1.8, duree: 0.85, hauteur: 58, anim: 'p8_sk_ollie' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: -26, haut: 7 },
    { t: 2, x: 0, y: 44, dist: 360, tour: 0, haut: 0 },
    { t: mesures(3), x: 10, y: 84, dist: 480, tour: 14, haut: 2 },
  ],
  mots: [
    ...dit('mat', 'MAMIE EST DANS LE PUBLIC ?', 0.1, 2.1),
    ...dit('mar-1', 'ON L’ENTEND D’ICI.', 2.1, mesures(3)),
    claque('LE CONTEST', 2.3, mesures(3), { taille: 4 }),
  ],
});

const VENUS = ['nora', 'tomas', 'lani', 'joe', 'victor'] as const;
const [ON_VEUT_VOIR, A_VOUS] = [1.7, 3.2];
const place = (i: number) => -58 + i * 46;

/** Ceux qui leur ont tout appris ont fait le voyage. */
const TOUS_VENUS: PlanPapier = {
  duree: mesures(4),
  musique: [{ genre: 'ska', mesures: 4 }],
  ferveur: 0.3,
  decors: [scene('contest')],
  figurants: VENUS.map((qui, i) => ({
    qui,
    cles: [{ t: 0, x: place(i), z: i % 2 ? 2 : -12 }],
    sens: -1,
    parle: qui === 'nora' ? [[ON_VEUT_VOIR, A_VOUS]] : [],
    montre: qui === 'victor' ? [[A_VOUS, mesures(4)]] : [],
    crie: qui === 'nora' || qui === 'victor' ? [] : [[0, ON_VEUT_VOIR - 0.2]],
  })),
  pistes: [
    joue('mat', 'p8_surprise', [0, ON_VEUT_VOIR], { x: -112, z: 4 }),
    joue('mat', 'p8_fierte', [ON_VEUT_VOIR, mesures(4)], { x: -112, z: 4 }, { boucle: true }),
    bouge(
      'mar-1',
      'p8_marche_skate',
      [0, ON_VEUT_VOIR],
      [
        { t: 0, x: -200, z: 14 },
        { t: ON_VEUT_VOIR, x: -146, z: 14 },
      ],
      { boucle: true },
    ),
    joue('mar-1', 'p8_repos', [ON_VEUT_VOIR, mesures(4)], { x: -146, z: 14 }),
  ],
  camera: [
    { t: 0, x: -122, y: 34, dist: 170, tour: -16, haut: 3 },
    { t: ON_VEUT_VOIR - 0.3, x: -60, y: 38, dist: 250, tour: -6, haut: 3 },
    { t: A_VOUS, x: -20, y: 38, dist: 230, tour: 4, haut: 2, f: 'lineaire' },
    { t: mesures(4), x: 92, y: 38, dist: 190, tour: 14, haut: 2 },
  ],
  mots: [
    ...dit('mat', 'ILS SONT TOUS VENUS ?!', 0.05, ON_VEUT_VOIR),
    ...dit('nora', 'ON VEUT VOIR ÇA.', ON_VEUT_VOIR, A_VOUS),
    ...dit('victor', 'À VOUS DE NOUS APPRENDRE.', A_VOUS, mesures(4)),
  ],
};

const [R1, R2, R3] = [1.4, 2.72, 4.18];
const FIN = mesures(4);

const AVANT_LE_RUN: PlanPapier = {
  duree: FIN,
  musique: [{ genre: 'calme', mesures: 4 }],
  ferveur: 0.1,
  decors: [scene('contest')],
  pistes: [
    joue('mat', 'p8_assis', [0, FIN], { x: 20, z: 0 }, { sens: -1 }),
    joue('mar-1', 'p8_accroupi', [0, FIN], { x: -20, z: 6 }),
  ],
  camera: [
    { t: 0, x: 0, y: 92, dist: 470, tour: 12, haut: 2 },
    { t: 1.3, x: 0, y: 34, dist: 200, tour: 4, haut: 2 },
    { t: FIN, x: 2, y: 28, dist: 140, tour: -8, haut: 2, f: 'lineaire' },
  ],
  mots: [
    ...dit('mar-1', 'ET SI ON PERD ?', 0.05, R1),
    ...dit('mat', 'ON RENTRE EN VAN.', R1, R2),
    ...dit('mar-1', 'ET SI ON GAGNE ?', R2, R3),
    ...dit('mat', 'EN VAN.', R3, FIN),
  ],
};

export const FILM_CONTEST: FilmPapier = {
  ton: 0,
  plans: [VUES, ARRIVEE, TOUS_VENUS, AVANT_LE_RUN, check({ lieu: 'contest', gestes: 8, video: 8 })],
};
