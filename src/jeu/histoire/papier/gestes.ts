/* Les gestes de leur check, un par lieu. Chacun a ses deux images, l'élan puis le contact, et va d'un contact au
   suivant ; dans le contact, ce qui touche est le bord de l'image : `portee` colle les deux au même endroit. */
import { bouge, joue } from './outils';
import { type PistePapier, type QuiPapier } from './types';

/** les corps prennent leur élan juste avant le contact */
export const ELAN = 0.13;
export const Z = 8;

interface Geste {
  anim: string;
  /** du milieu du corps au point de contact */
  portee: Record<QuiPapier, number>;
  /** hauteur des pieds au contact : le petit saute pour les gestes hauts */
  y?: Partial<Record<QuiPapier, number>>;
  /** une fois touché, il retombe */
  retombe?: boolean;
  /** gros plan quand c'est le dernier geste : [hauteur visée, distance] */
  plan: readonly [number, number];
}

export const GESTES: readonly Geste[] = [
  { anim: 'poing', portee: { mat: 19, 'mar-1': 19 }, y: { 'mar-1': 4 }, plan: [27, 105] },
  { anim: 'paume', portee: { mat: 18, 'mar-1': 19 }, y: { 'mar-1': 9 }, retombe: true, plan: [33, 110] },
  { anim: 'paume_basse', portee: { mat: 21, 'mar-1': 20 }, plan: [24, 110] },
  { anim: 'coude', portee: { mat: 14, 'mar-1': 14 }, y: { 'mar-1': 5 }, plan: [28, 105] },
  {
    anim: 'epaule',
    portee: { mat: 15, 'mar-1': 14 },
    y: { mat: 12, 'mar-1': 16 },
    retombe: true,
    plan: [34, 115],
  },
  { anim: 'dos', portee: { mat: 10, 'mar-1': 9 }, plan: [30, 110] },
  { anim: 'pied', portee: { mat: 21, 'mar-1': 16 }, y: { 'mar-1': 7 }, plan: [24, 115] },
  { anim: 'final', portee: { mat: 19, 'mar-1': 17 }, plan: [34, 125] },
];

const RECUL = 7;
const CHUTE = 0.22;

/** Un geste, de l'élan (`de`) jusqu'à l'élan suivant (`a`). */
export function geste(rang: number, qui: QuiPapier, de: number, a: number): PistePapier[] {
  const g = GESTES[rang]!;
  const [cote, sens] = qui === 'mat' ? ([1, -1] as const) : ([-1, 1] as const);
  const anim = `p8_check_${g.anim}`;
  const touche = de + ELAN;
  const x = g.portee[qui] * cote;
  const y = g.y?.[qui] ?? 0;
  const loin = { x: x + RECUL * cote, y: 0, z: Z };
  const contact = { x, y, z: Z };
  const elan = bouge(
    qui,
    anim,
    [de, touche],
    [
      { t: de, ...loin },
      { t: touche, ...contact, f: 'entree' },
    ],
    { sens, images: [0] },
  );
  if (!g.retombe) return [elan, joue(qui, anim, [touche, a], contact, { sens, images: [1] })];
  const sol = Math.min(a, touche + CHUTE);
  const cles = [
    { t: touche, ...contact },
    { t: sol, x: x + 3 * cote, y: 0, z: Z, f: 'entree' as const },
  ];
  return [elan, bouge(qui, anim, [touche, a], cles, { sens, images: [1] })];
}
