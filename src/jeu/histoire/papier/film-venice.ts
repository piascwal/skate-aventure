/* 4. Venice Beach. Lani leur apprend à prendre de la vitesse sans pousser, comme sur une vague : de quoi passer le
   looping ensemble, sans un mot. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { echange } from './echange';
import { lecon } from './lecon';
import { claque, dit } from './outils';
import { traversee } from './scenes';
import { type FilmPapier, type PistePapier, type PlanPapier, type QuiPapier } from './types';

const VUES = bilan({
  video: 3,
  titre: 'BARCELONE',
  acquis: 'ON SAIT SLIDER',
  extrait: 'course',
  stickers: ['port', 'hangar', 'ville'],
  de: 843,
  vers: 21400,
  commentaires: [
    { t: 0.6, de: 'LÉO', texte: 'J’AVAIS MISÉ SUR LE PÈRE…' },
    { t: 1.8, de: 'KAYLA', texte: 'ET UN LOOPING ? À VENICE BEACH, LANI VOUS MONTRERA.' },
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

const LANI = echange({
  lieu: 'plage',
  mesures: 4,
  genre: 'calme',
  legende: 'lani',
  repliques: [
    { t: 0.05, qui: 'lani', texte: 'VOUS POUSSEZ TROP.', mat: 'p8_repos', mar1: 'p8_reac_blase' },
    {
      t: 1.95,
      qui: 'mat',
      texte: 'SINON, ON N’AVANCE PAS.',
      mat: 'p8_hausse_epaules',
      mar1: 'p8_reac_epaules',
    },
    { t: 3.55, qui: 'lani', texte: 'UNE VAGUE, ÇA NE SE POUSSE PAS.', mat: 'p8_reflexion', mar1: 'p8_repos' },
  ],
});

/** Deux vagues de béton. */
const BOSSES = new Tortue(-420, 0)
  .droit(280)
  .rejoint(-65, -34, 40)
  .rejoint(10, 0, 40)
  .rejoint(85, -34, 40)
  .rejoint(160, 0, 40)
  .droit(420)
  .fin(0, 'sol');

const surLaVague = (
  qui: QuiPapier,
  anim: string,
  [debut, fin]: readonly [number, number],
  cles: PistePapier['cles'],
): PistePapier => ({ qui, anim, debut, fin, surPiste: true, cles });

/** Il monte, s'arrête avant le sommet, et redescend à reculons. */
const recule = (qui: QuiPapier, sommet: number): PistePapier[] => [
  surLaVague(
    qui,
    'p8_sk_pousse',
    [0, 0.5],
    [
      { t: 0, s: sommet - 210 },
      { t: 0.5, s: sommet - 50 },
    ],
  ),
  surLaVague(
    qui,
    qui === 'mat' ? 'p8_sk_wobble' : 'p8_sk_manual',
    [0.5, mesures(1)],
    [
      { t: 0.5, s: sommet - 50 },
      { t: 0.8, s: sommet, f: 'sortie' },
      { t: mesures(1), s: sommet - 90, f: 'entree' },
    ],
  ),
];

const passe = (qui: QuiPapier, retard: number): PistePapier[] => [
  surLaVague(
    qui,
    'p8_sk_roule',
    [0, mesures(2)],
    [
      { t: 0, s: 90 - retard },
      { t: mesures(2), s: 760 - retard },
    ],
  ),
];

const GLISSER = lecon({
  lieu: 'plage',
  legende: 'lani',
  place: { x: 12, z: -44 },
  camera: { x: 10, y: 44, dist: 275 },
  parcours: BOSSES,
  demo: {
    surPiste: true,
    cles: [
      { t: 0, s: 170 },
      { t: mesures(1), s: 640 },
    ],
  },
  rates: [
    { numero: 1, pistes: recule('mat', 338) },
    { numero: 17, pistes: recule('mar-1', 505) },
  ],
  reussi: { numero: 52, a: 1.3, sons: [[0.1, 'boost']], pistes: [...passe('mat', 0), ...passe('mar-1', 56)] },
});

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
  plans: [VUES, ARRIVEE, LANI, ...GLISSER, LOOPING, check({ lieu: 'plage', gestes: 4, video: 4 })],
};
