/* 3. Barcelone. La gamelle a plu, et Kiro a dit « le vieux ». Le père a quelque chose à prouver ; le fils aussi. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { echange } from './echange';
import { claque, dit } from './outils';
import { ligne, traversee } from './scenes';
import { type FilmPapier } from './types';

const VUES = bilan({
  video: 2,
  titre: 'HANGAR 13',
  extrait: 'gamelle',
  stickers: ['port', 'hangar'],
  de: 12,
  vers: 843,
  commentaires: [
    { t: 0.9, de: 'INÈS', texte: 'LE PÈRE TOMBE TRÈS BIEN.' },
    { t: 2.3, de: 'KIRO', texte: 'J’AVAIS RAISON ! LE VIEUX NE TIENDRA PAS À BARCELONE.' },
  ],
});

const LE_VIEUX = echange({
  lieu: 'hangar',
  mesures: 3,
  genre: 'doute',
  repliques: [
    { t: 0.05, qui: 'mat', texte: 'LE VIEUX ?!', mat: 'p8_surprise', mar1: 'p8_victoire' },
    { t: 1.25, qui: 'mat', texte: 'PRENDS TON CASQUE.', mat: 'p8_bouder', mar1: 'p8_repos' },
    { t: 2.62, qui: 'mar-1', texte: 'JE L’AI DÉJÀ.', mat: 'p8_bouder', mar1: 'p8_repos' },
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
  mots: [claque('BARCELONE', 2.3, mesures(3), { taille: 4 })],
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
  mots: [...dit('mar-1', 'ALORS, LE VIEUX ?', 2.2, mesures(3))],
});

export const FILM_BARCELONE: FilmPapier = {
  ton: -2,
  plans: [VUES, LE_VIEUX, ARRIVEE, COURSE, check({ lieu: 'ville', gestes: 3, video: 3 })],
};
