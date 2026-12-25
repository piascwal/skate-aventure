/* La leçon d'une légende, en montage rapide : elle montre, puis un essai raté, un autre bien plus tard, et enfin le bon. Un essai par
   mesure ; c'est là qu'on les voit progresser. */
import { mesures } from '../../musique/partition';
import { type QuiLegende } from './legendes';
import { bouge, claque, dit, joue } from './outils';
import { scene } from './scenes';
import { type Figurant, type LieuPapier, type PistePapier, type PlanPapier, type QuiPapier } from './types';

export interface Essai {
  /** le combientième : il en faut beaucoup */
  numero: number;
  pistes: readonly PistePapier[];
  /** instant de la chute (raté) */
  tombe?: number;
  sons?: PlanPapier['sons'];
}

export interface Lecon {
  lieu: LieuPapier;
  legende: QuiLegende;
  /** où elle les regarde faire */
  place: { x: number; z: number };
  /** elle leur montre d'abord, sur sa planche ; eux regardent, de là où elle les regardera */
  demo?: Omit<Figurant, 'qui'>;
  rates: readonly Essai[];
  /** l'essai réussi, à l'instant `a` ; sans lui, la leçon se termine dans un autre plan */
  reussi?: Essai & { a: number };
  camera: { x: number; y: number; dist: number };
  objets?: PlanPapier['objets'];
  parcours?: PlanPapier['parcours'];
}

const REUSSI = 2;

const ECART = 34;

/** Pendant que l'un rate, l'autre le filme au téléphone, à côté de la légende. */
function filme(x: Lecon, e: Essai, fin: number): PistePapier[] {
  if (e === x.reussi) return [];
  const qui = e.pistes.some((p) => p.qui === 'mat') ? 'mar-1' : 'mat';
  const place = { ...x.place, x: x.place.x + ECART };
  const sens = x.place.x > 0 ? -1 : 1;
  // une fois l'autre par terre, il se baisse pour mieux le cadrer
  const baisse = e.tombe ?? fin / 2;
  return [
    joue(qui, 'p8_telephone', [0, baisse], place, { sens, images: [0] }),
    joue(qui, 'p8_telephone', [baisse, fin], place, { sens, images: [1] }),
  ];
}

function plan(x: Lecon, e: Essai, i: number, longueur: number, fete?: number): PlanPapier {
  const fin = mesures(longueur);
  const cote = i % 2 ? 1 : -1;
  const figurant: Figurant = {
    qui: x.legende,
    cles: [{ t: 0, ...x.place }],
    sens: x.place.x > 0 ? -1 : 1,
    ...(fete === undefined ? {} : { crie: [[fete, fin]] }),
    ...(e.tombe === undefined ? {} : { montre: [[e.tombe + 0.1, fin]] }),
  };
  const { dist, ...vise } = x.camera;
  return {
    duree: fin,
    musique: [{ genre: fete === undefined ? 'montee' : 'refrain', mesures: longueur }],
    raccord: i > 0 || x.demo !== undefined,
    decors: [scene(x.lieu, null)],
    figurants: [figurant],
    pistes: [...e.pistes, ...filme(x, e, fin)],
    ...module(x),
    camera: [
      { t: 0, ...vise, dist, tour: 14 * cote, haut: 4 },
      { t: fin, ...vise, dist: dist - 26, tour: 5 * cote, haut: 3, f: 'lineaire' },
    ],
    secousses: e.tombe === undefined ? [] : [e.tombe],
    sons: [
      ...(e.sons ?? []),
      ...(e.tombe === undefined ? [] : [[e.tombe, 'chute'] as const]),
      ...(fete === undefined ? [] : [[fete, 'acclamation'] as const]),
    ],
    mots: [claque(`ESSAI ${e.numero}`, 0.05, fin, { taille: 3 })],
  };
}

const module = (x: Lecon): Partial<PlanPapier> => ({
  ...(x.objets ? { objets: x.objets } : {}),
  ...(x.parcours ? { parcours: x.parcours, plein: true } : {}),
});

function montre(x: Lecon, demo: NonNullable<Lecon['demo']>): PlanPapier {
  const fin = mesures(1);
  const { dist, ...vise } = x.camera;
  const sens = x.place.x > 0 ? -1 : 1;
  return {
    duree: fin,
    musique: [{ genre: 'montee', mesures: 1 }],
    decors: [scene(x.lieu, null)],
    figurants: [{ roule: [[0, fin]], ...demo, qui: x.legende }],
    pistes: [
      joue('mat', 'p8_repos', [0, fin], x.place, { sens }),
      joue('mar-1', 'p8_repos', [0, fin], { ...x.place, x: x.place.x + ECART }, { sens }),
    ],
    ...module(x),
    camera: [
      { t: 0, ...vise, dist: dist + 10, tour: -14, haut: 5 },
      { t: fin, ...vise, dist: dist - 6, tour: -4, haut: 4, f: 'lineaire' },
    ],
    sons: [[0.1, 'boost']],
    mots: dit(x.legende, 'COMME ÇA.', 0.05, fin),
  };
}

export const lecon = (x: Lecon): PlanPapier[] => [
  ...(x.demo ? [montre(x, x.demo)] : []),
  ...x.rates.map((e, i) => plan(x, e, i, 1)),
  ...(x.reussi ? [plan(x, x.reussi, x.rates.length, REUSSI, x.reussi.a)] : []),
];

/** Ce qu'il joue pendant qu'il tombe. */
export const CHUTE = 'p8_rate_vol';

/** Assis par terre, sonné, jusqu'à la fin de l'essai. */
export const auSol = (qui: QuiPapier, de: number, x: number, z: number): PistePapier =>
  joue(qui, 'p8_rate_sonne', [de, mesures(1)], { x, z });

/** Il arrive en roulant, vacille, et tombe à l'instant `tombe`, en `x`. */
export function gamelle(qui: QuiPapier, tombe: number, x: number): PistePapier[] {
  const [vacille, z] = [tombe - 0.35, 10];
  const doute = qui === 'mat' ? 'p8_sk_wobble' : 'p8_sk_manual';
  return [
    bouge(
      qui,
      'p8_sk_pousse',
      [0, vacille],
      [
        { t: 0, x: x - 210, z },
        { t: vacille, x: x - 60, z },
      ],
    ),
    bouge(
      qui,
      doute,
      [vacille, tombe],
      [
        { t: vacille, x: x - 60, z },
        { t: tombe, x: x - 10, z, a: 14 },
      ],
    ),
    bouge(
      qui,
      CHUTE,
      [tombe, tombe + 0.3],
      [
        { t: tombe, x: x - 10, z },
        { t: tombe + 0.3, x: x + 30, z, arc: 10 },
      ],
    ),
    auSol(qui, tombe + 0.3, x + 30, z),
  ];
}
