/* Les moves à deux : à chaque relais, les deux riders se rejoignent en l'air et font un geste ensemble (tape dans la
   main, accolade, dos à dos…). Chaque move est une figure du combo, avec son nom et ses points. On les voit tous
   avant d'en revoir un, et jamais deux fois le même de suite. Règles pures, sans dessin.
   Chaque geste est la moitié du move (planche `p8_skate_duo` de la banque) : le dessin met les deux face à face. */

export interface Geste {
  anim: string;
  image: number;
}

/** L'autre est devant et lui fait face, derrière et lui tourne le dos, ou à côté dans le même sens. */
export type Place = 'face' | 'dos' | 'cote';

export interface Move {
  id: string;
  nom: string;
  place: Place;
  /** distance entre les deux (u) */
  ecart: number;
  /** de combien ce rider est plus haut que l'autre (u) */
  monte?: Readonly<Record<string, number>>;
  /** hauteur du contact au-dessus des pieds (u) */
  contact: number;
  couleur: string;
  gestes: Readonly<Record<string, Geste>>;
}

/** Les deux font le même geste, dessiné pour chacun dans la banque. */
const ensemble = (nom: string): Move['gestes'] => ({
  mat: { anim: `p8_sk_duo_${nom}`, image: 0 },
  'mar-1': { anim: `p8_sk_duo_${nom}`, image: 0 },
});

export const MOVES: readonly Move[] = [
  {
    ...{ id: 'high-five', nom: 'HIGH FIVE', place: 'face', ecart: 41, contact: 39 },
    ...{ couleur: '#ffd84a', gestes: ensemble('tope') },
  },
  {
    ...{ id: 'bear-hug', nom: 'BEAR HUG', place: 'face', ecart: 18, contact: 28 },
    ...{ couleur: '#ff6a8a', gestes: ensemble('calin') },
  },
  {
    ...{ id: 'fist-bump', nom: 'FIST BUMP', place: 'face', ecart: 45, contact: 29 },
    ...{ couleur: '#ff8a2a', gestes: ensemble('poing') },
  },
  {
    // MAT porte la planche de son fils, et son fils dessus ; un peu plus bas que le saut, pour rester sous le score
    ...{ id: 'human-elevator', nom: 'HUMAN ELEVATOR', place: 'cote', ecart: 0, contact: 34 },
    ...{ couleur: '#8aff5a', gestes: ensemble('porte') },
    monte: { mat: -12, 'mar-1': 35 },
  },
  {
    ...{ id: 'chest-bump', nom: 'CHEST BUMP', place: 'face', ecart: 22, contact: 26 },
    ...{ couleur: '#ff4a4a', gestes: ensemble('torse') },
  },
  {
    ...{ id: 'back-to-back', nom: 'BACK TO BACK', place: 'dos', ecart: 15, contact: 28 },
    ...{ couleur: '#3ae0ff', gestes: ensemble('dos') },
  },
  {
    ...{ id: 'high-ten', nom: 'HIGH TEN', place: 'face', ecart: 33, contact: 45 },
    ...{ couleur: '#ffd84a', gestes: ensemble('porte') },
  },
  {
    ...{ id: 'poster-pose', nom: 'POSTER POSE', place: 'cote', ecart: 34, contact: 30 },
    ...{ couleur: '#c08aff' },
    gestes: { mat: { anim: 'p8_sk_fete', image: 0 }, 'mar-1': { anim: 'p8_sk_indy', image: 1 } },
  },
];

export const TEMPS_MOVE = {
  /** ils se rejoignent, puis tiennent la pose (s de jeu) */
  contact: 0.14,
  /** une figure demandée plus tôt attend que le geste ait été vu */
  vu: 0.24,
  fin: 0.44,
} as const;

/** Au contact, le temps se fige puis repart : facteur appliqué au jeu, d'après le temps réel depuis le contact (s). */
export function ralentiDuMove(depuis: number): number {
  if (depuis < 0.09) return 0.06;
  if (depuis < 0.3) return 0.35;
  return Math.min(1, 0.35 + (depuis - 0.3) * 5);
}

export interface MoveEnCours {
  move: Move;
  temps: number;
}

/** Tire le prochain move du sac ; vide, le sac est rempli de tous les moves (sauf que le dernier ne revient pas aussitôt). */
export function tireMove(sac: string[], dernier: string | null, tire: () => number): Move {
  if (!sac.length) sac.push(...MOVES.map((m) => m.id));
  const choix = sac.filter((id) => id !== dernier);
  const id = choix[Math.min(choix.length - 1, Math.floor(tire() * choix.length))]!;
  sac.splice(sac.indexOf(id), 1);
  return MOVES.find((m) => m.id === id)!;
}
