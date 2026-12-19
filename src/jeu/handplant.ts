/* Handplant : sorti à la verticale d'une rampe, joystick vers le haut pose la main sur le coping. Le skateur reste
   en équilibre la tête en bas, planche en l'air, puis retombe dans la rampe. Ça compte dans le combo. */
import { TRICKS as R } from './reglages';
import { type Skateur } from './skateur';
import { ajoute } from './tricks/combo';

/** distance maximale au coping pour poser la main */
const PORTEE_HANDPLANT = 120;

export const HANDPLANT = { id: 'handplant', nom: 'Handplant', anim: 'p8_sk_handplant' } as const;

/** Commence un handplant si l'on vient de sortir d'une rampe à la verticale ; vrai s'il commence. */
export function tenteHandplant(sk: Skateur, demande: boolean): boolean {
  const c = sk.corps;
  if (!demande || !c.rentree || sk.handplant > 0 || sk.chute > 0) return false;
  // seulement près du coping : pas de retour en arrière si l'on a filé loin de la rampe
  if (Math.hypot(c.x - c.rentree.x, c.y - c.rentree.y) > PORTEE_HANDPLANT) return false;
  sk.handplant = R.dureeHandplant;
  c.x = c.rentree.x;
  c.y = c.rentree.y;
  c.vx = 0;
  c.vy = 0;
  ajoute(sk.tricks.combo, HANDPLANT.id, HANDPLANT.nom, R.pointsHandplant * sk.talents.points);
  sk.tricks.evenements.push({ type: 'trick', nom: HANDPLANT.nom });
  sk.tricks.figure = null;
  return true;
}

/** Tient le handplant ; vrai tant qu'il dure (le corps reste posé sur le coping). */
export function tientHandplant(sk: Skateur, dt: number): boolean {
  if (sk.handplant <= 0) return false;
  sk.handplant = Math.max(0, sk.handplant - dt);
  // à la fin, il retombe tout droit dans la rampe (la physique le reprend par la « rentrée »)
  if (sk.handplant === 0) sk.corps.vy = R.relanceHandplant;
  return sk.handplant > 0;
}

/** Image du handplant : appui, équilibre (tenu), puis retour. */
export function imageHandplant(sk: Skateur): number {
  const f = 1 - sk.handplant / R.dureeHandplant;
  if (f < 0.15) return 0;
  if (f < 0.85) return f < 0.5 ? 1 : 2;
  return 3;
}
