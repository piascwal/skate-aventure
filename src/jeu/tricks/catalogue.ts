/* Les tricks du jeu : nom affiché, points, et animation de la banque (planches p8_skate_*).
   Le trick dépend de la direction tenue (vers l'avant, vers l'arrière, aucune) et du bouton Saut
   tenu en même temps (« variante »). */

export type Famille = 'flip' | 'grab' | 'grind' | 'manual' | 'air';

export interface DefTrick {
  id: string;
  nom: string;
  famille: Famille;
  points: number;
  /** animation de la banque */
  anim: string;
  /** images de l'animation à montrer (dans l'ordre) */
  images: readonly number[];
}

/** Direction tenue par rapport au sens du skateur. */
export type Cap = 'neutre' | 'avant' | 'arriere';

type Table = Record<Cap, DefTrick>;

const flip = (id: string, nom: string, points: number): DefTrick => ({
  id,
  nom,
  famille: 'flip',
  points,
  anim: `p8_sk_${id}`,
  images: [1, 2, 3],
});

const grab = (id: string, nom: string, points: number, anim = `p8_sk_${id}`): DefTrick => ({
  id,
  nom,
  famille: 'grab',
  points,
  anim,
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
};

export const FLIPS_VARIANTE: Table = {
  neutre: flip('shoveit', 'POP SHOVE-IT', 80),
  avant: flip('impossible', 'IMPOSSIBLE', 300),
  arriere: flip('hardflip', 'HARDFLIP', 220),
};

export const GRABS: Table = {
  neutre: grab('indy', 'INDY', 80),
  avant: grab('melon', 'MELON', 90),
  arriere: grab('method', 'METHOD', 110),
};

export const GRABS_VARIANTE: Table = {
  neutre: grab('tailgrab', 'TAIL GRAB', 90),
  avant: grab('stalefish', 'STALEFISH', 120),
  arriere: grab('boneless', 'BONELESS', 130, 'p8_sk_boneless'),
};

export const GRINDS: Table = {
  neutre: grind('5050', '50-50', 'p8_sk_5050'),
  avant: grind('noseslide', 'NOSESLIDE', 'p8_sk_noseslide'),
  arriere: grind('boardslide', 'BOARDSLIDE', 'p8_sk_boardslide'),
};

export const GRIND_VARIANTE: DefTrick = grind('crooked', 'CROOKED', 'p8_sk_crooked');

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

export const choisitFlip = (cap: Cap, variante: boolean): DefTrick =>
  (variante ? FLIPS_VARIANTE : FLIPS)[cap];
export const choisitGrab = (cap: Cap, variante: boolean): DefTrick =>
  (variante ? GRABS_VARIANTE : GRABS)[cap];
export const choisitGrind = (cap: Cap, variante: boolean): DefTrick =>
  variante ? GRIND_VARIANTE : GRINDS[cap];

/** Toutes les animations de tricks (pour vérifier que la banque les fournit). */
export const ANIMS_TRICKS: readonly string[] = [
  ...[FLIPS, FLIPS_VARIANTE, GRABS, GRABS_VARIANTE, GRINDS].flatMap((t) =>
    Object.values(t).map((d) => d.anim),
  ),
  GRIND_VARIANTE.anim,
  MANUAL.anim,
];

export function capDe(dir: -1 | 0 | 1, sens: 1 | -1): Cap {
  if (dir === 0) return 'neutre';
  return dir === sens ? 'avant' : 'arriere';
}
