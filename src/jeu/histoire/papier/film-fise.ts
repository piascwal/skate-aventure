/* 7. Le FISE de Montpellier. C'est la gamelle qui a passé le million : les voilà invités. Et cette fois, chaque
   figure part et retombe au même instant. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { claque, dit, joue } from './outils';
import { ligne, scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier, type Saut } from './types';

const VUES = bilan({
  video: 6,
  titre: 'THE BIG ONE',
  extrait: 'crash',
  stickers: ['port', 'hangar', 'ville', 'plage', 'san-francisco', 'big-one'],
  de: 640000,
  vers: 9800000,
  commentaires: [
    { t: 0.7, de: 'MAMIE', texte: 'RIEN DE CASSÉ ?' },
    { t: 1.7, de: 'YANIS', texte: 'JE PLEURE DE RIRE. RESPECT.' },
    { t: 3.1, de: 'LE FISE', texte: 'LE MILLION EST PASSÉ. ON VOUS ATTEND !' },
  ],
});

const LUE = 2.05;

const INVITATION: PlanPapier = {
  duree: mesures(3),
  musique: [
    { genre: 'montee', mesures: 1 },
    { genre: 'ska', mesures: 2 },
  ],
  decors: [scene('big-one')],
  affiche: { debut: 0.1, x: 0, z: 2, lignes: ['INVITATION', 'FISE', 'MONTPELLIER', 'PÈRE ET FILS'] },
  pistes: [
    joue('mat', 'p8_surprise', [0, 0.7], { x: 50, z: 6 }, { sens: -1 }),
    joue('mat', 'p8_reflexion', [0.7, mesures(3)], { x: 50, z: 6 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, LUE], { x: -52, z: 8 }),
    joue('mar-1', 'p8_lancer', [LUE, mesures(3)], { x: -52, z: 8 }, { images: [1] }),
  ],
  camera: [
    { t: 0, x: 0, y: 40, dist: 260, tour: 14, haut: 4 },
    { t: 0.7, x: 0, y: 36, dist: 190, tour: 4, haut: 2, f: 'sortie' },
    { t: mesures(3), x: 0, y: 35, dist: 165, tour: -6, haut: 1, f: 'lineaire' },
  ],
  secousses: [0.6],
  sons: [[0.6, 'paf']],
  mots: [
    ...dit('mat', 'TOUT ÇA POUR UNE GAMELLE.', 0.35, LUE + 0.15),
    ...dit('mar-1', 'LA PLUS BELLE. ON Y VA ?', LUE + 0.15, mesures(3)),
  ],
};

const ARRIVEE = traversee({
  de: 'big-one',
  vers: 'fise',
  mesures: 3,
  genre: 'refrain',
  sauts: {
    mat: [{ t: 1.9, duree: 0.85, hauteur: 60, anim: 'p8_sk_method' }],
    mar1: [{ t: 1.9, duree: 0.85, hauteur: 60, anim: 'p8_sk_method' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: 24, haut: 8 },
    { t: 2, x: 0, y: 42, dist: 350, tour: -4, haut: 1 },
    { t: mesures(3), x: 0, y: 72, dist: 450, tour: -24, haut: 10 },
  ],
  mots: [claque('FISE DE MONTPELLIER', 2.2, mesures(3))],
});

const ENSEMBLE: readonly Saut[] = [
  { t: 0.55, duree: 0.8, hauteur: 50, anim: 'p8_sk_kickflip' },
  { t: 1.65, duree: 0.85, hauteur: 58, anim: 'p8_sk_indy' },
  { t: 2.8, duree: 0.95, hauteur: 70, anim: 'p8_sk_nosegrab' },
];

/** Six vidéos qu'ils skatent côte à côte. Celle-là, ils la skatent ensemble. */
const DUO = ligne({
  lieu: 'fise',
  mesures: 3,
  viseur: 7,
  avance: [-44, -44],
  sauts: { mat: ENSEMBLE, mar1: ENSEMBLE },
  camera: [
    { t: 0, x: -10, y: 36, dist: 260, tour: 32, haut: 5 },
    { t: 1.9, x: -10, y: 42, dist: 280, tour: 2, haut: 1 },
    { t: mesures(3), x: -10, y: 48, dist: 290, tour: -30, haut: -2 },
  ],
  mots: [],
});

export const FILM_FISE: FilmPapier = {
  ton: 4,
  plans: [VUES, INVITATION, ARRIVEE, DUO, check({ lieu: 'fise', gestes: 7, video: 7 })],
};
