/* Les moves à deux : à chaque relais, les deux riders se rejoignent en l'air et font un geste ensemble (tape dans la
   main, accolade, dos à dos…). Chaque move est une figure du combo, avec son nom et ses points. On les voit tous
   avant d'en revoir un, et jamais deux fois le même de suite. Règles pures, sans dessin.
   Les gestes sont composés avec les images de la banque ; dès qu'elle a celle de la planche `p8_skate_duo`
   (`banque`), c'est elle qui sert. */

export interface Geste {
  anim: string;
  images: readonly number[];
  /** l'image n'a pas de planche : elle se dessine en code sous les pieds */
  sansPlanche?: boolean;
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
  /** image du move dans la banque, quand elle y sera */
  banque: string;
  gestes: Readonly<Record<string, Geste>>;
}

const corps = (anim: string, ...images: number[]): Geste => ({ anim, images, sansPlanche: true });
const surPlanche = (anim: string, ...images: number[]): Geste => ({ anim, images });

export const MOVES: readonly Move[] = [
  {
    ...{ id: 'high-five', nom: 'HIGH FIVE', place: 'face', ecart: 29, contact: 35 },
    ...{ couleur: '#ffd84a', banque: 'p8_sk_duo_tope' },
    gestes: { mat: corps('p8_tope', 1), 'mar-1': surPlanche('p8_sk_indy', 1) },
  },
  {
    ...{ id: 'bear-hug', nom: 'BEAR HUG', place: 'face', ecart: 15, contact: 28 },
    ...{ couleur: '#ff6a8a', banque: 'p8_sk_duo_calin' },
    gestes: { mat: corps('p8_calin', 1), 'mar-1': corps('p8_victoire', 1) },
  },
  {
    ...{ id: 'fist-bump', nom: 'FIST BUMP', place: 'face', ecart: 36, contact: 26 },
    ...{ couleur: '#ff8a2a', banque: 'p8_sk_duo_poing' },
    monte: { 'mar-1': 3 },
    gestes: { mat: corps('p8_coup', 1), 'mar-1': corps('p8_coup', 1) },
  },
  {
    ...{ id: 'human-elevator', nom: 'HUMAN ELEVATOR', place: 'cote', ecart: 0, contact: 44 },
    ...{ couleur: '#8aff5a', banque: 'p8_sk_duo_porte' },
    monte: { 'mar-1': 45 },
    gestes: { mat: corps('p8_victoire', 0), 'mar-1': corps('p8_victoire', 1) },
  },
  {
    ...{ id: 'chest-bump', nom: 'CHEST BUMP', place: 'face', ecart: 18, contact: 28 },
    ...{ couleur: '#ff4a4a', banque: 'p8_sk_duo_torse' },
    gestes: { mat: corps('p8_joie', 1), 'mar-1': corps('p8_saut', 1) },
  },
  {
    ...{ id: 'back-to-back', nom: 'BACK TO BACK', place: 'dos', ecart: 19, contact: 28 },
    ...{ couleur: '#3ae0ff', banque: 'p8_sk_duo_dos' },
    gestes: { mat: corps('p8_fierte', 0), 'mar-1': surPlanche('p8_sk_manual', 1) },
  },
  {
    ...{ id: 'high-ten', nom: 'HIGH TEN', place: 'face', ecart: 26, contact: 43 },
    ...{ couleur: '#ffd84a', banque: 'p8_sk_duo_tope' },
    monte: { 'mar-1': 9 },
    gestes: { mat: corps('p8_victoire', 1), 'mar-1': corps('p8_victoire', 1) },
  },
  {
    ...{ id: 'poster-pose', nom: 'POSTER POSE', place: 'cote', ecart: 32, contact: 30 },
    ...{ couleur: '#c08aff', banque: '' },
    gestes: { mat: surPlanche('p8_sk_fete', 0), 'mar-1': surPlanche('p8_sk_indy', 1) },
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

/** Le geste de ce rider, avec son image de la banque si elle existe. */
export function gesteDuMove(m: Move, perso: string, a: (anim: string) => boolean): Geste {
  if (m.banque && a(m.banque)) return { anim: m.banque, images: [0] };
  return m.gestes[perso] ?? surPlanche('p8_sk_ollie', 3);
}
