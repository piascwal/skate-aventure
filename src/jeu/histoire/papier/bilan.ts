/* Ouverture des films 2 et suivants : le clip d'avant est en ligne. Son sticker claque sur la planche, les vues
   grimpent sur le téléphone, et les commentaires les chambrent. */
import { mesures } from '../../musique/partition';
import { joue } from './outils';
import { scene } from './scenes';
import { type PlanPapier, type Sticker } from './types';

export interface Bilan {
  /** clip qui vient d'être tourné */
  clip: number;
  titre: string;
  /** les stickers déjà gagnés, celui du clip en dernier */
  stickers: readonly Sticker[];
  de: number;
  vers: number;
  commentaires: readonly { t: number; de: string; texte: string }[];
}

const MESURES = 4;

export function bilan(x: Bilan): PlanPapier {
  const lieu = x.stickers.at(-1)!;
  const colle = mesures(1);
  const fin = mesures(MESURES);
  const joie = mesures(3);
  return {
    duree: fin,
    musique: [{ genre: 'ska', mesures: MESURES }],
    decors: [scene(lieu)],
    pistes: [
      joue('mat', 'p8_reflexion', [0, joie], { x: 12, z: -34 }, { boucle: true }),
      joue('mat', 'p8_joie', [joie, fin], { x: 12, z: -34 }, { boucle: true }),
      joue('mar-1', 'p8_repos', [0, joie], { x: -66, z: -30 }),
      joue('mar-1', 'p8_victoire', [joie, fin], { x: -66, z: -30 }, { boucle: true }),
    ],
    planche: { x: -28, y: 13, z: 22, stickers: x.stickers, colle },
    telephone: {
      debut: colle + 0.5,
      clip: x.clip,
      lieu,
      titre: x.titre,
      de: x.de,
      vers: x.vers,
      jusque: joie,
      commentaires: x.commentaires,
    },
    camera: [
      { t: 0, x: -26, y: 15, dist: 118, tour: -14, haut: 6 },
      { t: colle, x: -26, y: 15, dist: 106, tour: -4, haut: 4, f: 'lineaire' },
      { t: colle + 0.7, x: 14, y: 32, dist: 205, tour: 0, haut: 4 },
      { t: fin, x: 16, y: 32, dist: 190, tour: 6, haut: 3, f: 'lineaire' },
    ],
    secousses: [colle],
    sons: [[colle, 'paf'], ...x.commentaires.map((c) => [c.t, 'balise'] as const), [joie, 'acclamation']],
    mots: [],
  };
}
