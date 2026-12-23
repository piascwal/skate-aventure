/* Leur check : ils y ajoutent un geste par lieu, toujours dans le même ordre. Le film ne l'explique jamais. */
import { TEMPS, mesures } from '../../musique/partition';
import { ELAN, GAMELLE, GESTES, GROS_PLAN, Z } from './gestes';
import { claque, joue } from './outils';
import { scene } from './scenes';
import { type LieuPapier, type PlanPapier, type QuiPapier } from './types';

/** les quatre derniers gestes tombent tous les deux temps ; ceux d'avant, qu'ils connaissent par cœur, à chaque temps */
const POSES = 4;
/** temps entre le premier geste et le dernier */
const etendue = (gestes: number) => 2 * Math.min(gestes - 1, POSES - 1) + Math.max(0, gestes - POSES);
const TEMPS_PAR_MESURE = 4;

export interface Check {
  lieu: LieuPapier;
  /** combien de gestes : un de plus à chaque lieu */
  gestes: number;
  /** « VIDÉO 2 : À TOI ! » */
  video: number;
}

const DUREE_FINALE = 3;

/** Le check complet, puis à toi de jouer. Le dernier geste tombe sur le dernier accord. */
export function check({ lieu, gestes, video }: Check): PlanPapier {
  // assez de mesures avant le dernier accord pour tous les gestes, et un temps pour respirer
  const avant = gestes > 1 ? Math.max(1, Math.ceil((etendue(gestes) + 1) / TEMPS_PAR_MESURE) - 1) : 0;
  const dernier = mesures(avant + DUREE_FINALE - 2);
  const fin = mesures(avant + DUREE_FINALE);
  const contacts = Array.from({ length: gestes }, (_, i) => dernier - etendue(gestes - i) * TEMPS);
  // une fois la gamelle dans le check, on filme de plus loin et plus bas
  const bas = gestes > GAMELLE ? 6 : 0;
  const [y, dist] = GROS_PLAN[gestes - 1]!;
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
      { t: dernier - ELAN, x: 0, y: 32 - bas, dist: 150 + 5 * bas, tour: -6, haut: 2, f: 'lineaire' },
      { t: dernier + 0.05, x: 0, y, dist, tour: -8, haut: 0, f: 'sortie' },
      { t: dernier + 0.7, x: 0, y: y + 1, dist: dist + 8, tour: -10, haut: 0, roulis: -2, f: 'lineaire' },
      { t: fin, x: 0, y: 66, dist: 400, tour: 12, haut: 7 },
    ],
    secousses: contacts,
    flashs: [dernier],
    sons: [...contacts.map((c) => [c, 'paf'] as const), [dernier + 0.15, 'acclamation']],
    mots: [claque(`VIDÉO ${video} : À TOI !`, dernier + 0.6, fin)],
  };
}
