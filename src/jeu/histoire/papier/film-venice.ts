/* 4. Venice Beach. On leur réclame un looping. Un arrêt devant l'océan, puis ils le prennent ensemble, sans un mot. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { claque, dit, joue } from './outils';
import { scene, traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const VUES = bilan({
  video: 3,
  titre: 'BARCELONE',
  extrait: 'course',
  stickers: ['port', 'hangar', 'ville'],
  de: 843,
  vers: 21400,
  commentaires: [
    { t: 0.9, de: 'LÉO', texte: 'J’AVAIS MISÉ SUR LE PÈRE…' },
    { t: 2.3, de: 'KAYLA', texte: 'SANS LOOPING, PAS DE MILLION. VENEZ À VENICE BEACH !' },
  ],
});

const ARRIVEE = traversee({
  de: 'ville',
  vers: 'plage',
  mesures: 3,
  genre: 'refrain',
  sauts: {
    mat: [{ t: 2, duree: 0.9, hauteur: 70, anim: 'p8_sk_ange' }],
    mar1: [{ t: 1.8, duree: 0.85, hauteur: 60, anim: 'p8_sk_nosegrab' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: -24, haut: 8 },
    { t: 2.2, x: 0, y: 40, dist: 340, tour: 4, haut: 1 },
    { t: mesures(3), x: 10, y: 70, dist: 440, tour: 26, haut: 12 },
  ],
  mots: [
    ...dit('mat', 'ÇA SE TROUVE OÙ, UN LOOPING ?', 0.1, 2.1),
    ...dit('mar-1', 'LÀ OÙ IL FAIT BEAU.', 2.1, mesures(3)),
    claque('VENICE BEACH', 2.3, mesures(3)),
  ],
});

const REPONSE = 2.35;

const PAUSE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'calme', mesures: 3 }],
  decors: [scene('plage')],
  pistes: [
    joue('mat', 'p8_assis', [0, mesures(3)], { x: 20, z: 0 }, { sens: -1 }),
    joue('mar-1', 'p8_accroupi', [0, mesures(3)], { x: -20, z: 6 }),
  ],
  camera: [
    { t: 0, x: 0, y: 70, dist: 420, tour: 20, haut: 8 },
    { t: 1.6, x: 0, y: 30, dist: 190, tour: 6, haut: 3 },
    { t: mesures(3), x: 4, y: 28, dist: 140, tour: -8, haut: 2, f: 'lineaire' },
  ],
  mots: [
    ...dit('mar-1', 'TU FAISAIS COMMENT, SANS TÉLÉPHONE ?', 0.2, REPONSE),
    ...dit('mat', 'JE TOMBAIS SANS TÉMOINS.', REPONSE, mesures(3)),
  ],
};

const VAGUE = new Tortue(0, 0).droit(560).boucle(96).droit(1100).fin(0, 'sol');

/** Côte à côte, tête en bas, sans se dire un mot. */
const LOOPING: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'envol', mesures: 3 }],
  viseur: 4,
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
    { t: 1.9, x: 560, y: 90, dist: 490, tour: 4, haut: 2 },
    { t: 2.9, x: 620, y: 78, dist: 450, tour: -28, haut: 8 },
    { t: mesures(3), x: 960, y: 36, dist: 340, tour: -38, haut: 7 },
  ],
  sons: [[0.4, 'boost']],
  mots: [],
};

export const FILM_VENICE: FilmPapier = {
  ton: 3,
  plans: [VUES, ARRIVEE, PAUSE, LOOPING, check({ lieu: 'plage', gestes: 4, video: 4 })],
};
