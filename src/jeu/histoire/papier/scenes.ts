/* Scènes qui reviennent d'un film à l'autre : rouler d'un lieu au suivant, une ligne pleine de figures, et le rituel
   du poing contre poing avant de jouer. */
import { type GenreMusique, mesures } from '../../musique/partition';
import { type Mot } from '../clip';
import { bouge, claque, joue, roule } from './outils';
import {
  type DecorPapier,
  type LieuPapier,
  type PisteDuo,
  type PlanPapier,
  type PriseCamera,
  type Saut,
} from './types';

const VITESSE = 330;
const DEPART = 200;
/** le sol continue bien au-delà de l'arrêt : la caméra, de biais, ne doit pas en voir le bout */
const MARGE = 900;
/** écart entre les deux planches, et leurs profondeurs */
const ECART = 60;

/** Un lieu seul, intime (sans public) sauf si la foule se lève à l'instant `foule`. */
export const scene = (lieu: LieuPapier, foule: number | null = null): DecorPapier => ({
  lieu,
  x0: -MARGE,
  x1: MARGE,
  foule,
});

export interface Traversee {
  de: LieuPapier;
  vers: LieuPapier;
  mesures: number;
  genre: GenreMusique;
  mots: readonly Mot[];
  /** sauts du père ; le fils saute juste après (ou juste avant s'il mène) */
  sauts: PisteDuo;
  mene?: 'mat' | 'mar-1';
  camera: readonly PriseCamera[];
}

/** Bruitages d'une série de sauts : le pop, puis les roues qui retombent. */
const sonsDesSauts = (sauts: readonly Saut[]) =>
  sauts.flatMap((s) => [[s.t, 'ollie'] as const, [s.t + s.duree, 'reception'] as const]);

/** Ils roulent d'un lieu à l'autre : le premier se replie derrière eux, le suivant se déplie devant. */
export function traversee(x: Traversee): PlanPapier {
  const duree = mesures(x.mesures);
  const frontiere = DEPART + (duree * VITESSE) / 2;
  const bout = DEPART + duree * VITESSE + MARGE;
  const passe = duree / 2;
  const mene = x.mene ?? 'mat';
  const place = (qui: 'mat' | 'mar-1') => ({
    x: DEPART + (qui === mene ? ECART / 2 : -ECART / 2),
    z: qui === 'mat' ? 4 : 26,
    vitesse: VITESSE,
  });
  return {
    duree,
    musique: [{ genre: x.genre, mesures: x.mesures }],
    ferveur: 0.8,
    decors: [
      { lieu: x.de, x0: -MARGE, x1: frontiere, ferme: passe - 0.2 },
      { lieu: x.vers, x0: frontiere, x1: bout, ouvre: passe - 0.8 },
    ],
    pistes: [
      ...roule('mat', [0, duree], place('mat'), x.sauts.mat),
      ...roule('mar-1', [0, duree], place('mar-1'), x.sauts.mar1),
    ],
    suit: mene,
    camera: x.camera,
    sons: sonsDesSauts(x.sauts.mat),
    mots: x.mots,
  };
}

export interface Ligne {
  lieu: LieuPapier;
  mesures: number;
  mots: readonly Mot[];
  sauts: PisteDuo;
  camera: readonly PriseCamera[];
}

/** Une ligne pleine de figures dans un seul lieu, devant le public. */
export function ligne(x: Ligne): PlanPapier {
  const duree = mesures(x.mesures);
  return {
    duree,
    musique: [{ genre: 'refrain', mesures: x.mesures }],
    ferveur: 1,
    decors: [{ lieu: x.lieu, x0: -MARGE, x1: DEPART + duree * VITESSE + MARGE }],
    pistes: [
      ...roule('mat', [0, duree], { x: DEPART + ECART / 2, z: 4, vitesse: VITESSE }, x.sauts.mat),
      ...roule('mar-1', [0, duree], { x: DEPART - ECART / 2, z: 26, vitesse: VITESSE }, x.sauts.mar1),
    ],
    suit: 'mat',
    camera: x.camera,
    sons: sonsDesSauts([...x.sauts.mat, ...x.sauts.mar1]),
    mots: x.mots,
  };
}

const ELAN = 0.12;

/** Le rituel : poing contre poing sur le dernier accord, puis à toi de jouer. */
export function poings(lieu: LieuPapier, gros: string, legende: readonly Mot[], n = 3): PlanPapier {
  const choc = mesures(n - 2);
  const fin = mesures(n);
  return {
    duree: fin,
    musique: [{ genre: 'final', mesures: n }],
    decors: [scene(lieu, choc)],
    ferveur: 1,
    pistes: [
      joue('mat', 'p8_fierte', [0, choc - ELAN], { x: 26, z: 8 }, { sens: -1 }),
      joue('mat', 'p8_coup', [choc - ELAN, fin], { x: 16, z: 8 }, { sens: -1, images: [0, 1, 1, 1] }),
      joue('mar-1', 'p8_repos', [0, choc - ELAN], { x: -26, z: 8 }),
      bouge(
        'mar-1',
        'p8_coup',
        [choc - ELAN, fin],
        [
          { t: choc - ELAN, x: -15, z: 8 },
          { t: choc, x: -15, y: 5, z: 8 },
        ],
        { images: [0, 1, 1, 1] },
      ),
    ],
    camera: [
      { t: 0, x: 0, y: 30, dist: 200, tour: 18, haut: 5 },
      { t: choc - ELAN, x: 0, y: 27, dist: 160, tour: 8, haut: 3 },
      { t: choc + 0.04, x: 0, y: 26, dist: 88, tour: 0, haut: 1, f: 'sortie' },
      { t: choc + 0.9, x: 0, y: 27, dist: 96, tour: -6, haut: 1, roulis: -2, f: 'lineaire' },
      { t: fin, x: 0, y: 66, dist: 400, tour: -14, haut: 7 },
    ],
    secousses: [choc],
    flashs: [choc],
    sons: [
      [choc, 'paf'],
      [choc + 0.18, 'acclamation'],
    ],
    mots: [...legende, claque(gros, choc + 0.9, fin)],
  };
}
