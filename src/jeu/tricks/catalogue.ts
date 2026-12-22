/* Les tricks du jeu : nom affiché, points, et animation de la banque (planches p8_skate_*).
   Le bouton choisit la famille (flip, grab, slide) et la direction du joystick choisit la figure. */
import { type Mouvement } from '../planches';

export type Famille = 'flip' | 'grab' | 'grind' | 'manual' | 'air' | 'special';

/** Un morceau de figure composée : une pose du corps, et la planche dessinée en code dessous. */
export interface Etape {
  /** affiché pendant l'étape : la pose, et le flip avec la dernière */
  nom: string;
  anim: string;
  images: readonly number[];
  mouvement: Mouvement;
  /** en nombre de flips simples */
  duree: number;
}

export interface DefTrick {
  id: string;
  nom: string;
  famille: Famille;
  points: number;
  /** animation de la banque */
  anim: string;
  /** images de l'animation à montrer (dans l'ordre) */
  images: readonly number[];
  /** figure composée : ses poses, l'une après l'autre */
  etapes?: readonly Etape[];
  /** figure spéciale sans planche dans l'image : ce que fait la planche dessinée en code */
  mouvement?: Mouvement;
}

/** Direction du joystick par rapport au sens du skateur (la verticale l'emporte en diagonale). */
export type Cap = 'neutre' | 'avant' | 'arriere' | 'haut' | 'bas';

type Table = Record<Cap, DefTrick>;

const flip = (id: string, nom: string, points: number): DefTrick => ({
  id,
  nom,
  famille: 'flip',
  points,
  anim: `p8_sk_${id}`,
  images: [1, 2, 3],
});

const grab = (id: string, nom: string, points: number): DefTrick => ({
  id,
  nom,
  famille: 'grab',
  points,
  anim: `p8_sk_${id}`,
  images: [1],
});

const grind = (id: string, nom: string, anim: string): DefTrick => ({
  id,
  nom,
  famille: 'grind',
  points: 100,
  anim,
  images: [0, 1],
});

export const FLIPS: Table = {
  neutre: flip('kickflip', 'KICKFLIP', 100),
  avant: flip('treflip', '360 FLIP', 250),
  arriere: flip('heelflip', 'HEELFLIP', 120),
  haut: flip('impossible', 'IMPOSSIBLE', 300),
  bas: flip('shoveit', 'POP SHOVE-IT', 80),
};

/** Flip de plus, sans direction à lui : il remplace parfois le kickflip tiré au hasard. */
export const HARDFLIP: DefTrick = flip('hardflip', 'HARDFLIP', 200);

export const GRABS: Table = {
  neutre: grab('indy', 'INDY', 80),
  avant: grab('melon', 'MELON', 90),
  arriere: grab('method', 'METHOD', 110),
  haut: grab('stalefish', 'STALEFISH', 120),
  bas: grab('tailgrab', 'TAIL GRAB', 90),
};

export const GRINDS: Table = {
  neutre: grind('5050', '50-50', 'p8_sk_5050'),
  avant: grind('noseslide', 'NOSESLIDE', 'p8_sk_noseslide'),
  arriere: grind('boardslide', 'BOARDSLIDE', 'p8_sk_boardslide'),
  haut: grind('crooked', 'CROOKED', 'p8_sk_crooked'),
  bas: grind('5050', '50-50', 'p8_sk_5050'),
};

export const MANUAL: DefTrick = {
  id: 'manual',
  nom: 'MANUAL',
  famille: 'manual',
  points: 50,
  anim: 'p8_sk_manual',
  images: [0, 1],
};

export const GROS_AIR: DefTrick = {
  id: 'air',
  nom: 'AIR',
  famille: 'air',
  points: 0,
  anim: 'p8_sk_ollie',
  images: [3],
};

export const choisitFlip = (cap: Cap): DefTrick => FLIPS[cap];
export const choisitGrab = (cap: Cap): DefTrick => GRABS[cap];
export const choisitGrind = (cap: Cap): DefTrick => GRINDS[cap];

/** Toutes les animations de tricks (pour vérifier que la banque les fournit). */
export const ANIMS_TRICKS: readonly string[] = [
  ...new Set(
    [...[FLIPS, GRABS, GRINDS].flatMap((t) => Object.values(t)), HARDFLIP, MANUAL].map((d) => d.anim),
  ),
];

export function capDe(dirX: -1 | 0 | 1, dirY: -1 | 0 | 1, sens: 1 | -1): Cap {
  if (dirY !== 0) return dirY < 0 ? 'haut' : 'bas';
  if (dirX === 0) return 'neutre';
  return dirX === sens ? 'avant' : 'arriere';
}
