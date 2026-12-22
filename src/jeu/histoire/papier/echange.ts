/* Deux ou trois répliques juste après avoir lu les commentaires : c'est là qu'ils décident de repartir. La caméra
   passe de l'un à l'autre. */
import { mesures } from '../../musique/partition';
import { type GenreMusique } from '../../musique/partition';
import { dit, joue } from './outils';
import { scene } from './scenes';
import { type LieuPapier, type PlanPapier, type PriseCamera, type QuiPapier } from './types';

export interface Replique {
  t: number;
  qui: QuiPapier;
  texte: string;
  /** ce que joue chacun pendant la réplique */
  mat: string;
  mar1: string;
}

export interface Echange {
  lieu: LieuPapier;
  mesures: number;
  genre: GenreMusique;
  repliques: readonly Replique[];
}

const X = { mat: 27, 'mar-1': -28 } as const;

/** Plan serré sur celui qui parle, un peu de côté. */
const prise = (qui: QuiPapier, t: number, loin: number): PriseCamera =>
  qui === 'mat'
    ? { t, x: 14, y: 35, dist: 150 - loin, tour: -18, haut: 3 }
    : { t, x: -12, y: 29, dist: 138 - loin, tour: 18, haut: -2 };

export function echange(x: Echange): PlanPapier {
  const fin = mesures(x.mesures);
  const apres = (i: number) => x.repliques[i + 1]?.t ?? fin;
  return {
    duree: fin,
    musique: [{ genre: x.genre, mesures: x.mesures }],
    decors: [scene(x.lieu)],
    pistes: x.repliques.flatMap((r, i) => {
      const quand = [i ? r.t : 0, apres(i)] as const;
      return [
        joue('mat', r.mat, quand, { x: X.mat, z: 2 }, { sens: -1, boucle: true }),
        joue('mar-1', r.mar1, quand, { x: X['mar-1'], z: 14 }, { boucle: true }),
      ];
    }),
    camera: x.repliques.flatMap((r, i) => [
      { ...prise(r.qui, i ? r.t + 0.15 : 0, 0), f: 'sortie' as const },
      { ...prise(r.qui, apres(i) - 0.02, 14), f: 'lineaire' as const },
    ]),
    mots: x.repliques.flatMap((r, i) => dit(r.qui, r.texte, r.t, apres(i))),
  };
}
