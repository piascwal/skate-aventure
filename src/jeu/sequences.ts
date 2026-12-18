/* Petites scènes autour du jeu : l'arrivée du skateur au début du niveau (il marche planche à la main,
   puis se lance dans la pente) et la fête à l'arrivée selon le résultat. */
import { type Pose } from './animation';

export const INTRO = { marche: 1.6, drop: 0.55, distance: 110 } as const;

export const dureeIntro = INTRO.marche + INTRO.drop;

/** Pose et recul (unités à gauche du départ) pendant l'intro, ou null quand on joue. */
export function poseIntro(t: number): { pose: Pose; recul: number } | null {
  if (t >= dureeIntro) return null;
  if (t < INTRO.marche) {
    const recul = INTRO.distance * (1 - t / INTRO.marche);
    return { pose: { anim: 'p8_sk_porte', cle: 'intro-marche', boucle: true, horsPlanche: false }, recul };
  }
  return { pose: { anim: 'p8_sk_drop', cle: 'intro-drop', boucle: false, horsPlanche: false }, recul: 0 };
}

export type Rang = 'S' | 'A' | 'B' | 'C';

export function rangDe(total: number, paliers: readonly [number, number, number]): Rang {
  if (total >= paliers[2]) return 'S';
  if (total >= paliers[1]) return 'A';
  if (total >= paliers[0]) return 'B';
  return 'C';
}

/** Après l'arrivée : il freine, descend de la planche, puis réagit à son résultat. */
export function poseArrivee(t: number, rang: Rang): Pose | null {
  if (t < 1.2) return null;
  if (t < 1.6) return { anim: 'p8_sk_kickup', cle: 'fin-kickup', boucle: false, horsPlanche: false };
  const anim = { S: 'p8_victoire', A: 'p8_joie', B: 'p8_fierte', C: 'p8_gratte_tete' }[rang];
  return { anim, cle: `fin-${rang}`, boucle: true, horsPlanche: true };
}
