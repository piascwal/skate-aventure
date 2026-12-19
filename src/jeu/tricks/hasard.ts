/* Figures au hasard : la plupart des joueurs tiennent le joystick vers l'avant (ou ne le touchent pas).
   Dans ces deux cas, la figure est tirée au hasard, sans répéter la précédente ; les autres directions
   gardent leur figure, pour qui veut choisir. */
import { type Cap } from './catalogue';

const TOUS: readonly Cap[] = ['neutre', 'avant', 'arriere', 'haut', 'bas'];
/** le 50-50 est sous deux directions : on n'en garde qu'une */
const TOUS_GRINDS: readonly Cap[] = ['neutre', 'avant', 'arriere', 'haut'];

export interface Hasard {
  /** tirage entre 0 et 1 (Math.random en jeu, fixé dans les tests) */
  tire: () => number;
  dernier: Cap | null;
}

export const hasardDuJeu = (): Hasard => ({ tire: Math.random, dernier: null });

export const estVariable = (cap: Cap): boolean => cap === 'neutre' || cap === 'avant';

/** Direction de la figure : celle du joystick, ou une au hasard (jamais deux fois la même de suite). */
export function varie(h: Hasard, cap: Cap, grind = false): Cap {
  if (!estVariable(cap)) return cap;
  const choix = (grind ? TOUS_GRINDS : TOUS).filter((c) => c !== h.dernier);
  const tire = choix[Math.min(choix.length - 1, Math.floor(h.tire() * choix.length))]!;
  h.dernier = tire;
  return tire;
}
