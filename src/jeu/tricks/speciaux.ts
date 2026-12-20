/* Figures spéciales : quand le public est en feu (jauge pleine), le bouton Trick tapé en l'air fait une
   figure exagérée au lieu d'un flip. Une seule pose clé (planche p8_skate_speciaux), tenue un instant ;
   tirée au hasard, jamais deux fois la même de suite. */
import { TRICKS as R } from '../reglages';
import { type Cap, type DefTrick, choisitFlip } from './catalogue';
import { type Combo } from './combo';
import { composee } from './composees';
import { type Hasard, varie } from './hasard';

const special = (id: string, nom: string, points: number): DefTrick => ({
  id,
  nom,
  famille: 'special',
  points,
  anim: `p8_sk_${id}`,
  images: [0],
});

export const SPECIAUX: readonly DefTrick[] = [
  special('etoile', "L'ÉTOILE", 500),
  special('superman', 'SUPERMAN', 450),
  special('christ', 'CHRIST AIR', 500),
  special('helico', "L'HÉLICO", 550),
  special('ange', "SAUT DE L'ANGE", 600),
  special('pogo', 'POGO FOU', 450),
];

/** Figure courte (jouée d'un bloc, sans tenir) : flip ou figure spéciale. */
export const estCourte = (d: DefTrick): boolean => d.famille === 'flip' || d.famille === 'special';

/** Durée d'une figure courte. */
export const dureeCourte = (d: DefTrick, dureeFlip: number): number =>
  d.famille === 'special' ? R.dureeSpecial : dureeFlip;

/** Une figure spéciale au hasard, différente de la précédente. */
function choisitSpecial(h: Hasard, precedente: string | null): DefTrick {
  const choix = SPECIAUX.filter((d) => d.id !== precedente);
  return choix[Math.min(choix.length - 1, Math.floor(h.tire() * choix.length))]!;
}

/** Trick tapé en l'air : un flip (composé s'il n'est pas la première figure du saut), ou une figure
    spéciale si le public est en feu. */
export function figureCourte(h: Hasard, enFeu: number, cap: Cap, combo: Combo, dejaFigure = false): DefTrick {
  const precedente = combo.elements.at(-1)?.id ?? null;
  if (enFeu > 0) return choisitSpecial(h, precedente);
  const flip = choisitFlip(varie(h, cap));
  return dejaFigure ? composee(h, flip, precedente) : flip;
}
