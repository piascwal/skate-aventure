/* Leur check : ils y ajoutent un geste par lieu, toujours dans le même ordre. Le film ne l'explique jamais. */
import { TEMPS, mesures } from '../../musique/partition';
import { bouge, claque, joue } from './outils';
import { scene } from './scenes';
import { type LieuPapier, type PistePapier, type PlanPapier, type QuiPapier } from './types';

/** un geste tous les deux temps */
const PAS = 2 * TEMPS;
/** les corps bougent juste avant le contact */
const ELAN = 0.13;

type Geste = (qui: QuiPapier, de: number, a: number) => PistePapier[];

const Z = 8;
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

const GESTES: readonly Geste[] = [poing, paume, tour, epaule];

export interface Check {
  lieu: LieuPapier;
  /** combien de gestes : un de plus à chaque lieu */
  gestes: number;
  /** « CLIP 2 : À TOI ! » */
  clip: number;
}

const DUREE_FINALE = 3;

/** Le check complet, puis à toi de jouer. Le dernier geste tombe sur le dernier accord. */
export function check({ lieu, gestes, clip }: Check): PlanPapier {
  const avant = gestes > 1 ? 1 : 0;
  const dernier = mesures(avant + DUREE_FINALE - 2);
  const fin = mesures(avant + DUREE_FINALE);
  const contacts = Array.from({ length: gestes }, (_, i) => dernier - (gestes - 1 - i) * PAS);
  const premier = contacts[0]! - ELAN;
  const suite = (qui: QuiPapier) =>
    contacts.flatMap((c, i) => GESTES[i]!(qui, c - ELAN, (contacts[i + 1] ?? fin + ELAN) - ELAN));
  return {
    duree: fin,
    musique: [
      ...(avant ? [{ genre: 'refrain' as const, mesures: avant }] : []),
      { genre: 'final', mesures: DUREE_FINALE },
    ],
    decors: [scene(lieu, dernier)],
    ferveur: 1,
    pistes: [
      joue('mat', 'p8_repos', [0, premier], { x: 28, z: Z }, { sens: -1 }),
      joue('mar-1', 'p8_repos', [0, premier], { x: -28, z: Z }),
      ...suite('mat'),
      ...suite('mar-1'),
    ],
    camera: [
      { t: 0, x: 0, y: 32, dist: 190, tour: 16, haut: 4 },
      { t: Math.max(0.1, premier), x: 0, y: 30, dist: 165, tour: 8, haut: 3 },
      { t: dernier - ELAN, x: 0, y: 32, dist: 150, tour: -6, haut: 2, f: 'lineaire' },
      { t: dernier + 0.05, x: 0, y: 30, dist: 100, tour: -8, haut: 0, f: 'sortie' },
      { t: dernier + 0.7, x: 0, y: 31, dist: 108, tour: -10, haut: 0, roulis: -2, f: 'lineaire' },
      { t: fin, x: 0, y: 66, dist: 400, tour: 12, haut: 7 },
    ],
    secousses: contacts,
    flashs: [dernier],
    sons: [...contacts.map((c) => [c, 'paf'] as const), [dernier + 0.15, 'acclamation']],
    mots: [claque(`CLIP ${clip} : À TOI !`, dernier + 0.6, fin)],
  };
}
