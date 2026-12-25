/* Ouverture des films 2 et suivants : la vidéo d'avant est en ligne. Son sticker claque sur la planche, puis on la
   voit à l'écran : elle joue, ses vues grimpent vers le million, et les commentaires disent où aller ensuite. */
import { mesures } from '../../musique/partition';
import { foule } from './foule';
import { claque, joue } from './outils';
import { scene } from './scenes';
import { type Commentaire, type GenreExtrait, type LieuPapier, type PlanPapier, type Sticker } from './types';

export interface Bilan {
  /** numéro de la vidéo qui vient d'être tournée */
  video: number;
  titre: string;
  /** ce qu'ils savent faire depuis ce lieu : écrit au-dessus du sticker */
  acquis: string;
  extrait: GenreExtrait;
  /** les stickers déjà gagnés, celui de la vidéo en dernier */
  stickers: readonly Sticker[];
  /** où ils regardent leur vidéo (là où ils l'ont tournée, sinon) */
  ou?: LieuPapier;
  de: number;
  vers: number;
  /** instants comptés depuis l'arrivée de l'écran */
  commentaires: readonly Commentaire[];
}

const MESURES = 5;
const COLLE = 0.5;
const ECRAN = mesures(1.5);
/** les vues s'arrêtent de grimper un peu avant le dernier commentaire */
const GRIMPE = 2.2;

export function bilan(x: Bilan): PlanPapier {
  const lieu = x.stickers.at(-1)!;
  const fin = mesures(MESURES);
  const commentaires = x.commentaires.map((c) => ({ ...c, t: ECRAN + c.t }));
  return {
    duree: fin,
    musique: [{ genre: 'ska', mesures: MESURES }],
    decors: [scene(x.ou ?? lieu)],
    pistes: [
      joue('mat', 'p8_fierte', [0, fin], { x: 36, z: -14 }, { sens: -1, boucle: true }),
      joue('mar-1', 'p8_repos', [0, COLLE], { x: -40, y: 3, z: -4 }),
      joue('mar-1', 'p8_victoire', [COLLE, fin], { x: -40, y: 3, z: -4 }, { boucle: true }),
    ],
    planche: { x: 0, y: 15, z: 22, stickers: x.stickers, colle: COLLE },
    ecran: {
      debut: ECRAN,
      numero: x.video,
      lieu,
      titre: x.titre,
      extrait: x.extrait,
      de: x.de,
      vers: x.vers,
      jusque: ECRAN + GRIMPE,
      commentaires,
      foule: foule(x.video),
    },
    camera: [
      { t: 0, x: 0, y: 30, dist: 178, tour: -10, haut: 4 },
      { t: ECRAN, x: 0, y: 28, dist: 152, tour: -3, haut: 3, f: 'lineaire' },
      { t: fin, x: 0, y: 30, dist: 175, tour: 6, haut: 3, f: 'lineaire' },
    ],
    secousses: [COLLE],
    sons: [
      [COLLE, 'paf'],
      ...commentaires.map((c) => [c.t, 'balise'] as const),
      [ECRAN + GRIMPE, 'acclamation'],
    ],
    mots: [claque(x.acquis, COLLE, ECRAN, { taille: Math.min(3, 280 / (x.acquis.length * 6)) })],
  };
}
