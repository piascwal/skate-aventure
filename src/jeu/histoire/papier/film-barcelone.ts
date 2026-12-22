/* 3. Barcelone. La gamelle du père a plu. Une course dans la ville : le premier choisit la musique du van. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { claque, dit, joue } from './outils';
import { ligne, scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const VUES = bilan({
  clip: 2,
  titre: 'HANGAR 13',
  stickers: ['port', 'hangar'],
  de: 12,
  vers: 843,
  commentaires: [
    { t: 2.1, de: 'INÈS', texte: 'LE PÈRE TOMBE TRÈS BIEN.' },
    { t: 3.3, de: 'SAMI', texte: 'ON VEUT D’AUTRES ARCHIVES !' },
  ],
});

const ARRIVEE = traversee({
  de: 'hangar',
  vers: 'ville',
  mesures: 3,
  genre: 'ska',
  sauts: {
    mat: [{ t: 1.8, duree: 0.8, hauteur: 58, anim: 'p8_sk_shoveit' }],
    mar1: [{ t: 2, duree: 0.8, hauteur: 54, anim: 'p8_sk_heelflip' }],
  },
  camera: [
    { t: 0, x: 0, y: 36, dist: 300, tour: 26, haut: 5 },
    { t: 2, x: 0, y: 36, dist: 340, tour: -8, haut: 4 },
    { t: mesures(3), x: 10, y: 66, dist: 430, tour: -28, haut: 14 },
  ],
  mots: [
    ...dit('mar-1', 'LE PREMIER AU BOUT CHOISIT LA MUSIQUE !', 0.2, mesures(3)),
    claque('BARCELONE', 2.3, mesures(3), { taille: 4 }),
  ],
});

/** Le fils part derrière et finit devant. */
const COURSE = ligne({
  lieu: 'ville',
  mesures: 3,
  viseur: 3,
  avance: [-110, 80],
  sauts: {
    mat: [{ t: 0.9, duree: 0.85, hauteur: 60, anim: 'p8_sk_hardflip' }],
    mar1: [{ t: 2, duree: 0.95, hauteur: 66, anim: 'p8_sk_indy' }],
  },
  camera: [
    { t: 0, x: -30, y: 36, dist: 310, tour: 34, haut: 4 },
    { t: 1.9, x: 0, y: 46, dist: 350, tour: 4, haut: 1 },
    { t: mesures(3), x: 40, y: 44, dist: 290, tour: -30, haut: 4 },
  ],
  mots: [],
});

const REPLIQUE = 2.1;

/** Musique douce : celle du père. Pas pour longtemps. */
const MUSIQUE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'calme', mesures: 3 }],
  decors: [scene('ville')],
  pistes: [
    joue('mat', 'p8_essouffle', [0, 0.9], { x: 26, z: 2 }, { sens: -1, boucle: true }),
    joue('mat', 'p8_hausse_epaules', [0.9, REPLIQUE], { x: 26, z: 2 }, { sens: -1 }),
    joue('mat', 'p8_peur', [REPLIQUE, mesures(3)], { x: 26, z: 2 }, { sens: -1 }),
    joue('mar-1', 'p8_repos', [0, REPLIQUE], { x: -28, z: 16 }),
    joue('mar-1', 'p8_victoire', [REPLIQUE, mesures(3)], { x: -28, z: 16 }, { boucle: true }),
  ],
  camera: [
    { t: 0, x: 14, y: 34, dist: 175, tour: -22, haut: 4 },
    { t: REPLIQUE - 0.05, x: 14, y: 35, dist: 150, tour: -16, haut: 3, f: 'lineaire' },
    { t: REPLIQUE + 0.2, x: -10, y: 29, dist: 140, tour: 22, haut: -4, f: 'sortie' },
    { t: mesures(3), x: -10, y: 29, dist: 122, tour: 14, haut: -5, roulis: -4, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'JE T’AI LAISSÉ GAGNER.', 0.3, REPLIQUE),
    ...dit('mar-1', 'MERCI. PUNK ROCK, ALORS !', REPLIQUE + 0.1, mesures(3)),
  ],
};

export const FILM_BARCELONE: FilmPapier = {
  ton: -2,
  plans: [VUES, ARRIVEE, COURSE, MUSIQUE, check({ lieu: 'ville', gestes: 3, clip: 3 })],
};
