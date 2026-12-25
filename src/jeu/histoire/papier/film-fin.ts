/* La fin, après le contest : gagné ou non, le dernier sticker, puis Marseille, là où tout a commencé. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { echange } from './echange';
import { bouge, claque, dit, joue, roule } from './outils';
import { scene } from './scenes';
import { type FilmPapier, type PlanPapier, type Sticker } from './types';

const DUREE = mesures(4);
const [ANNONCE, REPLIQUE] = [1.6, 3.35];

const commun = {
  duree: DUREE,
  musique: [
    { genre: 'montee', mesures: 1 },
    { genre: 'refrain', mesures: 3 },
  ],
  ferveur: 1,
  decors: [scene('contest', -9)],
  secousses: [0.6],
  sons: [
    [0.6, 'paf'],
    [0.75, 'acclamation'],
  ],
} as const satisfies Partial<PlanPapier>;

const GAGNE: PlanPapier = {
  ...commun,
  affiche: { debut: 0.1, x: 62, z: -8, lignes: ['1ERS', 'LE CONTEST', 'PÈRE ET FILS'] },
  pistes: [
    joue('mat', 'p8_surprise', [0, ANNONCE - 0.3], { x: 12, z: 6 }, {}),
    joue('mat', 'p8_soulever', [ANNONCE - 0.3, ANNONCE], { x: 0, z: 6 }, { sens: -1, images: [1] }),
    joue('mat', 'p8_soulever', [ANNONCE, DUREE], { x: 0, z: 6 }, { sens: -1, images: [2] }),
    joue('mar-1', 'p8_repos', [0, ANNONCE - 0.3], { x: -24, z: 8 }),
    bouge(
      'mar-1',
      'p8_victoire',
      [ANNONCE - 0.3, DUREE],
      [
        { t: ANNONCE - 0.3, x: -20, z: 8 },
        { t: ANNONCE, x: 0, y: 49, z: 8, f: 'sortie' },
      ],
      { images: [1] },
    ),
  ],
  camera: [
    { t: 0, x: 20, y: 40, dist: 270, tour: 14, haut: 3 },
    { t: ANNONCE, x: 16, y: 48, dist: 235, tour: 4, haut: 0 },
    { t: DUREE, x: 14, y: 52, dist: 215, tour: -10, haut: -3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'TU PÈSES COMBIEN, DÉJÀ ?', ANNONCE, REPLIQUE),
    ...dit('mar-1', 'LE POIDS D’UN CHAMPION.', REPLIQUE, DUREE),
  ],
};

const PERDU: PlanPapier = {
  ...commun,
  affiche: { debut: 0.1, x: 0, z: -8, lignes: ['PRIX', 'DU PUBLIC', 'PÈRE ET FILS'] },
  pistes: [
    joue('mat', 'p8_surprise', [0, ANNONCE], { x: 50, z: 6 }, { sens: -1 }),
    joue('mat', 'p8_hausse_epaules', [ANNONCE, REPLIQUE], { x: 50, z: 6 }, { sens: -1 }),
    joue('mat', 'p8_rire', [REPLIQUE, DUREE], { x: 50, z: 6 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_repos', [0, REPLIQUE], { x: -50, z: 8 }),
    joue('mar-1', 'p8_reac_parle', [REPLIQUE, DUREE], { x: -50, z: 8 }, { boucle: true }),
  ],
  camera: [
    { t: 0, x: 0, y: 42, dist: 290, tour: 14, haut: 3 },
    { t: ANNONCE, x: 0, y: 36, dist: 195, tour: 4, haut: 1 },
    { t: DUREE, x: 0, y: 35, dist: 175, tour: -8, haut: 0, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'ON N’A PAS GAGNÉ.', ANNONCE, REPLIQUE),
    ...dit('mar-1', 'EUX, ILS TROUVENT QUE SI.', REPLIQUE, DUREE),
  ],
};

const VOYAGE: readonly Sticker[] = [
  'port',
  'hangar',
  'ville',
  'plage',
  'san-francisco',
  'big-one',
  'fise',
  'contest',
];

/** La planche est pleine, et on leur souffle déjà une idée. */
const DERNIERE = bilan({
  video: 8,
  titre: 'LE CONTEST',
  acquis: 'ON SAIT GAGNER ENSEMBLE',
  extrait: 'duo',
  stickers: VOYAGE,
  ou: 'port',
  de: 12000000,
  vers: 15000000,
  commentaires: [
    { t: 0.6, de: 'MAMIE', texte: 'JE N’AI PLUS DE VOIX.' },
    { t: 1.8, de: 'KENJI', texte: 'VENEZ À TOKYO. LES LÉGENDES, C’EST VOUS.' },
  ],
});

/** La boucle : quelqu'un vient apprendre chez eux. */
const SUITE = echange({
  lieu: 'port',
  mesures: 4,
  genre: 'calme',
  legende: 'enfant',
  anonyme: true,
  repliques: [
    {
      t: 0.1,
      qui: 'enfant',
      texte: 'C’EST ICI, LES LÉGENDES ? VOUS M’APPRENEZ ?',
      mat: 'p8_surprise',
      mar1: 'p8_repos',
    },
    { t: 2.5, qui: 'mat', texte: 'PRENDS TON CASQUE.', mat: 'p8_rire', mar1: 'p8_victoire' },
    { t: 3.95, qui: 'enfant', texte: 'JE L’AI DÉJÀ.', mat: 'p8_joie', mar1: 'p8_fou_rire' },
  ],
});

/** Ils s'éloignent vers le soleil ; la caméra les laisse partir. */
const GENERIQUE: PlanPapier = {
  duree: mesures(4),
  musique: [
    { genre: 'refrain', mesures: 1 },
    { genre: 'final', mesures: 3 },
  ],
  ferveur: 0,
  decors: [{ lieu: 'port', x0: -1200, x1: 2600, foule: null }],
  pistes: [
    ...roule('mat', [0, mesures(4)], { x: 0, z: 4, vitesse: 240 }, [
      { t: 1.3, duree: 0.8, hauteur: 46, anim: 'p8_sk_ollie' },
    ]),
    ...roule('mar-1', [0, mesures(4)], { x: -48, z: 24, vitesse: 240 }, [
      { t: 1.3, duree: 0.8, hauteur: 46, anim: 'p8_sk_ollie' },
    ]),
  ],
  camera: [
    { t: 0, x: 40, y: 36, dist: 280, tour: -30, haut: 4 },
    { t: 1.6, x: 400, y: 44, dist: 330, tour: -34, haut: 3, f: 'lineaire' },
    { t: mesures(4), x: 960, y: 100, dist: 600, tour: -30, haut: 7 },
  ],
  mots: [claque('SKATE AND SON', mesures(2), mesures(4))],
};

const film = (resultat: PlanPapier): FilmPapier => ({
  ton: 0,
  plans: [resultat, DERNIERE, SUITE, GENERIQUE],
});

export const FILM_FIN = { gagne: film(GAGNE), perdu: film(PERDU) };
