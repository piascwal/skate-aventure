/* Description d'un niveau : ses tracés, ses objets, son décor. Données pures, sans dessin. */
import { type Trace } from '../geometrie/trace';

export type Ambiance = 'jour' | 'couchant' | 'nuit' | 'neige' | 'hangar' | 'plage' | 'fise';

export type GenrePnj = 'trottinette' | 'roller' | 'skateur';

export type ObjetNiveau =
  | { genre: 'etoile'; x: number; y: number }
  | { genre: 'ressort'; x: number; y: number; angle: number; force?: number }
  | { genre: 'boost'; trace: number; s: number; sens: 1 | -1 }
  | { genre: 'balise'; trace: number; s: number }
  | { genre: 'arrivee'; trace: number; s: number }
  | { genre: 'pnj'; pnj: GenrePnj; trace: number; s0: number; s1: number }
  | { genre: 'pigeon'; x: number; y: number };

/** Objet de décor de la banque (props/), posé au sol, devant ou derrière le skateur. */
export interface Decor {
  prop: string;
  variante: number;
  x: number;
  y: number;
  /** échelle relative à la largeur de la fiche (1 = taille normale) */
  echelle: number;
  /** 1 = au niveau du skateur, < 1 = au loin (défile plus lentement) */
  profondeur: number;
  /** largeur imposée dans le monde (module dont le tracé suit l'image), à la place de celle de la fiche */
  largeur?: number;
  /** dessiné derrière la piste, au plan du skateur (façade de mur) : les plus petits d'abord */
  fond?: number;
  /** part de la largeur de l'image montrée, depuis la gauche (bout de mur) */
  coupe?: number;
}

/** Saut spécial nommé : décoller avant x0 et se poser après x1 (sur le tracé `vers`, s'il est donné). */
export interface Gap {
  nom: string;
  x0: number;
  x1: number;
  vers?: number;
  points: number;
}

/** Zone de public derrière une barrière, au bord de la piste (décor). */
export interface Public {
  x0: number;
  /** écart entre deux spectateurs */
  pas: number;
  /** hauteur du sol sous chaque spectateur */
  ys: number[];
}

export interface Niveau {
  numero: number;
  nom: string;
  ambiance: Ambiance;
  /** lieu illustré dans la banque (props « <lieu>-ciel », « -sol »…) ; sinon, fond dessiné en code */
  lieu?: string;
  traces: Trace[];
  objets: ObjetNiveau[];
  decors: Decor[];
  /** tracés dessinés par une image de la banque (module illustré) : le terrain ne les dessine pas */
  illustres: number[];
  gaps: Gap[];
  publics: Public[];
  depart: { trace: number; s: number };
  /** arène fermée par deux murs verticaux : en l'air sous le haut des murs (y), on reste entre x0 et x1 */
  arene?: { x0: number; x1: number; y: number };
  /** run chronométré (s) : la partie s'arrête au bout de ce temps, sans ligne d'arrivée ni bonus de temps */
  chrono?: number;
  /** temps de référence (s) : en dessous, bonus de temps */
  tempsReference: number;
  /** totaux à atteindre pour les rangs B, A et S */
  paliers: [number, number, number];
  /** limites horizontales du monde */
  xMin: number;
  xMax: number;
  /** en dessous de cette hauteur, on est tombé dans un trou */
  yChute: number;
}
