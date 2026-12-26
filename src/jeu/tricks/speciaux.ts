/* Figures spéciales : quand le public est en feu (jauge pleine), le bouton Trick TENU en l'air fait une
   figure exagérée au lieu d'un grab (tapé, il fait toujours des flips). La jauge retombe à zéro à la chute. Une seule pose clé (planche p8_skate_speciaux),
   tirée au hasard, jamais deux fois la même de suite ; elle reste tant que le bouton est appuyé : pour en changer,
   on lâche et on rappuie. */
import { TRICKS as R } from '../reglages';
import { type Cap, type DefTrick, HARDFLIP, choisitFlip, choisitGrab } from './catalogue';
import { type Combo } from './combo';
import { composee, dureeEnFlips } from './composees';
import { type Hasard, estVariable, varie } from './hasard';
import { type PoseCorps } from './poses';

const special = (id: string, nom: string, points: number): DefTrick => ({
  id,
  nom,
  famille: 'special',
  points,
  anim: `p8_sk_${id}`,
  images: [0],
});

export const SPECIAUX: readonly DefTrick[] = [
  special('etoile', 'STARFISH', 500),
  special('superman', 'SUPERMAN', 450),
  special('christ', 'CHRIST AIR', 500),
  special('helico', 'HELICOPTER', 550),
  special('ange', 'SWAN DIVE', 600),
  special('pogo', 'CRAZY POGO', 450),
];

/** Figure qui se joue au moins d'un bloc : flip, ou figure spéciale (qui dure ensuite tant qu'on la tient). */
export const estCourte = (d: DefTrick): boolean => d.famille === 'flip' || d.famille === 'special';

/** Durée d'une figure courte (la plus petite, pour une spéciale). */
export const dureeCourte = (d: DefTrick, dureeFlip: number): number =>
  d.famille === 'special' ? R.dureeSpecial : dureeFlip * dureeEnFlips(d);

/** Une figure spéciale au hasard, différente de la précédente. */
function choisitSpecial(h: Hasard, precedente: string | null, speciaux: readonly DefTrick[]): DefTrick {
  const choix = speciaux.filter((d) => d.id !== precedente);
  return choix[Math.min(choix.length - 1, Math.floor(h.tire() * choix.length))]!;
}

/** Le saut où l'on tape Trick : a-t-on déjà fait une figure, combien de temps reste-t-il en l'air ? */
export interface Saut {
  dejaFigure: boolean;
  reste: number;
  dureeFlip: number;
  /** poses du personnage pour les figures composées (celles de MAT par défaut) */
  poses?: readonly PoseCorps[];
}

/** Trick tapé en l'air : la première figure du saut est un flip de base, parfois une figure composée ; les
    suivantes sont toujours composées (même en feu : les flips s'enchaînent toujours au tapé). */
export function figureCourte(h: Hasard, cap: Cap, combo: Combo, saut: Saut): DefTrick {
  const flip = choisitFlip(varie(h, cap));
  if (saut.dejaFigure || h.tire() >= 1 - R.chanceInventeeAuPremier)
    return composee(h, flip, combo.elements.at(-1)?.id ?? null, saut.reste, saut.dureeFlip, saut.poses);
  return estVariable(cap) && flip.id === 'kickflip' && h.tire() >= 0.5 ? HARDFLIP : flip;
}

/** Trick tenu en l'air : un grab, ou une figure spéciale si le public est en feu. */
export function figureTenue(
  h: Hasard,
  enFeu: number,
  cap: Cap,
  combo: Combo,
  speciaux: readonly DefTrick[] = SPECIAUX,
): DefTrick {
  if (enFeu > 0) return choisitSpecial(h, combo.elements.at(-1)?.id ?? null, speciaux);
  return choisitGrab(varie(h, cap));
}
