/* Les grabs à deux corps : après un relais du duo, le bouton Grab accroche les deux riders l'un à l'autre. Une seule
   image de la banque les montre ensemble (planche `p8_skate_tandem`, planches de skate comprises) ; la direction du
   joystick choisit la figure, comme pour un grab. */
import { type DefTrick, GRABS } from './tricks/catalogue';

export interface Tandem {
  id: string;
  nom: string;
  anim: string;
}

export const TANDEM = {
  /** ses points, par rapport au grab du joystick, et ce qu'elle ajoute au multiplicateur */
  bonus: 2.5,
  poids: 2,
  /** elle se voit au moins ce temps-là (s) */
  duree: 0.4,
} as const;

const tandem = (id: string, nom: string): Tandem => ({ id, nom, anim: `p8_sk_tandem_${id}` });

const PIGGYBACK = tandem('piggyback', 'PIGGYBACK GRAB');
const BROUETTE = tandem('brouette', 'WHEELBARROW');

const PAR_GRAB: Readonly<Record<string, Tandem>> = {
  [GRABS.avant.id]: tandem('superman', 'DOUBLE SUPERMAN'),
  [GRABS.arriere.id]: tandem('helico', 'HELICOPTER'),
  [GRABS.haut.id]: tandem('mouton', 'LEAPFROG'),
  [GRABS.bas.id]: tandem('cross', 'CROSS GRAB'),
};

export const TANDEMS: readonly Tandem[] = [PIGGYBACK, BROUETTE, ...Object.values(PAR_GRAB)];

/** La figure à deux corps de ce grab ; joystick au repos, deux figures alternent d'un relais à l'autre. */
export const tandemDe = (grab: DefTrick, relais: number): Tandem =>
  PAR_GRAB[grab.id] ?? (relais % 2 ? PIGGYBACK : BROUETTE);
