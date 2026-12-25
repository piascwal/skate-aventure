/* 3. Barcelone. La gamelle a plu, et quelqu'un a dit « le vieux ». Chez Tomás, toute la rue est un module : ils
   apprennent à slider, puis le fils s'en sert contre son père. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { echange } from './echange';
import { CHUTE, auSol, lecon } from './lecon';
import { bouge, claque, dit, joue } from './outils';
import { ligne, traversee } from './scenes';
import { type FilmPapier, type PistePapier, type QuiPapier } from './types';

const VUES = bilan({
  video: 2,
  titre: 'HANGAR 13',
  acquis: 'ON SAIT TOMBER',
  extrait: 'gamelle',
  stickers: ['port', 'hangar'],
  de: 12,
  vers: 843,
  commentaires: [
    { t: 0.6, de: 'INÈS', texte: 'LE PÈRE TOMBE TRÈS BIEN.' },
    { t: 1.8, de: 'NURIA', texte: 'QUE LE VIEUX VIENNE SLIDER CHEZ TOMÁS, À BARCELONE !' },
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
    ...dit('mat', '« LE VIEUX » ? PRENDS TON CASQUE.', 0.1, 2.1),
    ...dit('mar-1', 'JE L’AI DÉJÀ.', 2.1, mesures(3)),
    claque('BARCELONE', 2.3, mesures(3), { taille: 4 }),
  ],
});

const TOMAS = echange({
  lieu: 'ville',
  mesures: 3,
  genre: 'ska',
  legende: 'tomas',
  repliques: [
    { t: 0.05, qui: 'tomas', texte: 'ICI, TOUT SE SLIDE.', mat: 'p8_repos', mar1: 'p8_repos' },
    { t: 1.48, qui: 'mar-1', texte: 'MÊME LES BANCS ?', mat: 'p8_repos', mar1: 'p8_victoire' },
    { t: 2.83, qui: 'tomas', texte: 'SURTOUT.', montre: true, mat: 'p8_reflexion', mar1: 'p8_repos' },
  ],
});

/** Le banc : son dessus, et ses deux bouts. */
const BANC = { haut: 21, bout: 78 };
const [MONTE, POSE] = [0.3, 0.55];

/** Il s'élance et se pose en slide au bout du banc. */
const monte = (qui: QuiPapier, retard: number, z: number): PistePapier[] => {
  const [a, b] = [MONTE + retard, POSE + retard];
  return [
    bouge(
      qui,
      'p8_sk_pousse',
      [0, a],
      [
        { t: 0, x: -190 - retard * 260, z },
        { t: a, x: -122, z },
      ],
    ),
    bouge(
      qui,
      'p8_sk_ollie',
      [a, b],
      [
        { t: a, x: -122, z },
        { t: b, x: -BANC.bout + 6, y: BANC.haut, z, arc: 16 },
      ],
    ),
  ];
};

const glisse = (qui: QuiPapier, de: number, a: number, x: number, z: number): PistePapier =>
  bouge(
    qui,
    'p8_sk_boardslide',
    [de, a],
    [
      { t: de, x: -BANC.bout + 6, y: BANC.haut, z },
      { t: a, x, y: BANC.haut, z },
    ],
  );

function rate(qui: QuiPapier, lache: number, x: number): PistePapier[] {
  const z = 10;
  return [
    ...monte(qui, 0, z),
    glisse(qui, POSE, lache, x, z),
    bouge(
      qui,
      CHUTE[qui],
      [lache, lache + 0.25],
      [
        { t: lache, x, y: BANC.haut, z },
        { t: lache + 0.25, x: x + 34, z: z + 14, arc: 6 },
      ],
    ),
    auSol(qui, lache + 0.25, x + 34, z + 14),
  ];
}

function reussi(qui: QuiPapier, retard: number, z: number, arrive: number): PistePapier[] {
  const bout = 1.35 + retard;
  const sol = bout + 0.35;
  return [
    ...monte(qui, retard, z),
    glisse(qui, POSE + retard, bout, BANC.bout, z),
    bouge(
      qui,
      'p8_sk_ollie',
      [bout, sol],
      [
        { t: bout, x: BANC.bout, y: BANC.haut, z },
        { t: sol, x: arrive, z, arc: 14, f: 'sortie' },
      ],
    ),
    joue(
      qui,
      qui === 'mat' ? 'p8_joie' : 'p8_victoire',
      [sol, mesures(2)],
      { x: arrive, z },
      { boucle: true },
    ),
  ];
}

const SLIDER = lecon({
  lieu: 'ville',
  legende: 'tomas',
  place: { x: 8, z: -26 },
  camera: { x: 0, y: 36, dist: 265 },
  objets: [{ prop: 'ville-kit-rue', morceaux: [0, 1, 2], x: 0, z: 0, h: 21 }],
  demo: {
    cles: [
      { t: 0, x: -190, z: 9 },
      { t: MONTE, x: -122, z: 9 },
      { t: POSE, x: -BANC.bout + 6, y: BANC.haut, z: 9, arc: 16 },
      { t: 0.95, x: BANC.bout, y: BANC.haut, z: 9 },
      { t: 1.2, x: 128, z: 9, arc: 12 },
      { t: mesures(1), x: 156, z: 9 },
    ],
  },
  rates: [
    { numero: 1, tombe: 0.9, pistes: rate('mat', 0.65, -56) },
    { numero: 14, tombe: 1.05, pistes: rate('mar-1', 0.8, -8) },
  ],
  reussi: { numero: 38, a: 1.7, pistes: [...reussi('mat', 0, 6, 136), ...reussi('mar-1', 0.24, 12, 104)] },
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
  plans: [VUES, ARRIVEE, TOMAS, ...SLIDER, COURSE, check({ lieu: 'ville', gestes: 3, video: 3 })],
};
