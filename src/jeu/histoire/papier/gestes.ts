/* Les gestes de leur check, un par lieu. Chacun va d'un contact au suivant ; le dernier peut durer. */
import { bouge, joue } from './outils';
import { type PistePapier, type QuiPapier } from './types';

/** les corps bougent juste avant le contact */
export const ELAN = 0.13;

type Geste = (qui: QuiPapier, de: number, a: number) => PistePapier[];

export const Z = 8;
const cote = (qui: QuiPapier) => (qui === 'mat' ? { s: 1, sens: -1 as const } : { s: -1, sens: 1 as const });

/** Poing contre poing. */
const poing: Geste = (qui, de, a) => {
  const { sens } = cote(qui);
  const x = qui === 'mat' ? 16 : -15;
  const y = qui === 'mat' ? 0 : 5;
  return [joue(qui, 'p8_coup', [de, a], { x, y, z: Z }, { sens, images: [1] })];
};

/** Paume en l'air : le petit saute pour l'atteindre. */
const paume: Geste = (qui, de, a) => {
  if (qui === 'mat') return [joue(qui, 'p8_tope', [de, a], { x: 14, z: Z }, { sens: -1, images: [1] })];
  const cles = [
    { t: de, x: -13, z: Z },
    { t: Math.min(a, de + 0.42), x: -11, z: Z, arc: 16 },
  ];
  return [bouge(qui, 'p8_victoire', [de, a], cles, { images: [1] })];
};

/** Un tour complet sur soi-même : les feuilles de papier tournent sur leur tranche. */
const tour: Geste = (qui, de, a) => {
  const { s, sens } = cote(qui);
  const anim = qui === 'mat' ? 'p8_joie' : 'p8_victoire';
  const place = { x: 20 * s, y: 4, z: Z };
  const milieu = de + 0.3;
  return [
    joue(qui, anim, [de, milieu], place, { sens: sens === 1 ? -1 : 1, images: [1] }),
    joue(qui, anim, [milieu, a], place, { sens, images: [1] }),
  ];
};

/** Épaule contre épaule, en l'air ; ils retombent les bras levés. */
const epaule: Geste = (qui, de, a) => {
  const { s, sens } = cote(qui);
  const sol = Math.min(a, de + 0.5);
  const cles = [
    { t: de, x: 22 * s, y: 4, z: Z },
    { t: de + ELAN, x: 11 * s, y: 15, z: Z, f: 'sortie' as const },
    { t: sol, x: 20 * s, y: 0, z: Z, f: 'entree' as const },
  ];
  const fete = qui === 'mat' ? 'p8_joie' : 'p8_victoire';
  return [
    bouge(qui, 'p8_saut', [de, sol], cles, { sens, images: [1] }),
    joue(qui, fete, [sol, a], { x: 20 * s, z: Z }, { sens, boucle: true }),
  ];
};

/** Dos à dos, bras croisés. */
const dos: Geste = (qui, de, a) =>
  qui === 'mat'
    ? [joue(qui, 'p8_bouder', [de, a], { x: 10, z: Z }, { images: [0] })]
    : [joue(qui, 'p8_repos', [de, a], { x: -9, z: Z }, { sens: -1, images: [0] })];

/** La gamelle du Big One, rejouée : ils tombent raides, tous les deux. */
const gamelle: Geste = (qui, de, a) => {
  const { s, sens } = cote(qui);
  const [anim, image] = qui === 'mat' ? ['p8_sk_gamelle_rail', 3] : ['p8_ko', 2];
  return [joue(qui, anim, [de, a], { x: 28 * s, z: Z }, { sens, images: [image] })];
};

/** Un petit saut sur la planche, chacun la sienne. */
const planche: Geste = (qui, de, a) => {
  const { s, sens } = cote(qui);
  const cles = [
    { t: de, x: 24 * s, z: Z },
    { t: Math.min(a, de + 0.42), x: 22 * s, z: Z, arc: 14 },
  ];
  return [bouge(qui, qui === 'mat' ? 'p8_sk_fete' : 'p8_sk_ollie', [de, a], cles, { sens, images: [1] })];
};

/** Le père soulève le fils, bras tendus. */
const porte: Geste = (qui, de, a) => {
  if (qui === 'mat') {
    const pas = [
      { t: de, x: 14, z: Z },
      { t: de + ELAN, x: 0, z: Z },
    ];
    return [bouge(qui, 'p8_soulever', [de, a], pas, { sens: -1, images: [2] })];
  }
  const cles = [
    { t: de, x: -21, y: 0, z: Z + 2 },
    { t: de + ELAN, x: 0, y: 49, z: Z + 2 },
  ];
  return [bouge(qui, 'p8_victoire', [de, a], cles, { images: [1] })];
};

export const GESTES: readonly Geste[] = [poing, paume, tour, epaule, dos, gamelle, planche, porte];

/** rang de la gamelle parmi les gestes */
export const GAMELLE = 6;

/** Gros plan sur le dernier geste, selon la place qu'il prend : [hauteur visée, distance]. */
export const GROS_PLAN: readonly (readonly [number, number])[] = [
  [30, 100],
  [30, 100],
  [30, 100],
  [30, 100],
  [29, 105],
  [16, 135],
  [32, 135],
  [50, 205],
];
