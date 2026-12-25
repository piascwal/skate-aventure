/* Quelques répliques, à deux ou devant la légende du lieu. La caméra passe de l'un à l'autre. */
import { type GenreMusique, mesures } from '../../musique/partition';
import { LEGENDES, type QuiLegende } from './legendes';
import { dit, joue, presente } from './outils';
import { scene } from './scenes';
import { type Figurant, type LieuPapier, type PlanPapier, type PriseCamera, type QuiPapier } from './types';

export interface Replique {
  t: number;
  qui: QuiPapier | QuiLegende;
  texte: string;
  /** ce que joue chacun pendant la réplique */
  mat: string;
  mar1: string;
  /** la légende dit ça en montrant du doigt */
  montre?: boolean;
}

export interface Echange {
  lieu: LieuPapier;
  mesures: number;
  genre: GenreMusique;
  repliques: readonly Replique[];
  /** la légende qu'ils rencontrent : elle est en face d'eux, et son nom claque */
  legende?: QuiLegende;
  /** sans son nom : on la connaît déjà, ou elle n'est pas encore une légende */
  anonyme?: boolean;
}

/** À deux ils se font face ; devant une légende, ils sont côte à côte. */
const PLACES = {
  deux: { mat: 27, 'mar-1': -28, legende: 0 },
  trois: { mat: -14, 'mar-1': -50, legende: 40 },
} as const;
type Places = (typeof PLACES)[keyof typeof PLACES];

const estLegende = (qui: QuiPapier | QuiLegende): qui is QuiLegende => qui in LEGENDES;

/** Plan serré sur celui qui parle, un peu de côté. */
function prise(places: Places, qui: QuiPapier | QuiLegende, t: number, loin: number): PriseCamera {
  if (estLegende(qui)) {
    const y = qui === 'enfant' ? 28 : 36;
    return { t, x: places.legende - 16, y, dist: 158 - loin, tour: -16, haut: 2 };
  }
  return qui === 'mat'
    ? { t, x: places.mat - 13, y: 35, dist: 150 - loin, tour: -18, haut: 3 }
    : { t, x: places['mar-1'] + 16, y: 29, dist: 138 - loin, tour: 18, haut: -2 };
}

function figurant(x: Echange, apres: (i: number) => number): Figurant[] {
  if (!x.legende) return [];
  const dites = x.repliques.flatMap((r, i) =>
    r.qui === x.legende ? [{ montre: r.montre ?? false, quand: [r.t, apres(i)] as const }] : [],
  );
  const parle = dites.map((d) => d.quand);
  const montre = dites.filter((d) => d.montre).map((d) => d.quand);
  return [{ qui: x.legende, cles: [{ t: 0, x: PLACES.trois.legende, z: 6 }], sens: -1, parle, montre }];
}

export function echange(x: Echange): PlanPapier {
  const fin = mesures(x.mesures);
  const apres = (i: number) => x.repliques[i + 1]?.t ?? fin;
  const places = x.legende ? PLACES.trois : PLACES.deux;
  const sens = x.legende ? 1 : -1;
  return {
    duree: fin,
    musique: [{ genre: x.genre, mesures: x.mesures }],
    decors: [scene(x.lieu)],
    figurants: figurant(x, apres),
    pistes: x.repliques.flatMap((r, i) => {
      const quand = [i ? r.t : 0, apres(i)] as const;
      return [
        joue('mat', r.mat, quand, { x: places.mat, z: 2 }, { sens, boucle: true }),
        joue('mar-1', r.mar1, quand, { x: places['mar-1'], z: 14 }, { boucle: true }),
      ];
    }),
    camera: x.repliques.flatMap((r, i) => [
      { ...prise(places, r.qui, i ? r.t + 0.15 : 0, 0), f: 'sortie' as const },
      { ...prise(places, r.qui, apres(i) - 0.02, 14), f: 'lineaire' as const },
    ]),
    mots: [
      ...(x.legende && !x.anonyme ? presente(x.legende, 0) : []),
      ...x.repliques.flatMap((r, i) => dit(r.qui, r.texte, r.t, apres(i))),
    ],
  };
}
