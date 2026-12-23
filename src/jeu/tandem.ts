/* Les grabs à deux corps : après un relais du duo, le bouton Grab accroche les deux riders l'un à l'autre. Une seule
   image de la banque les montre ensemble (planches `p8_skate_tandem…`, skates compris). Elles sortent toutes, l'une
   après l'autre dans le désordre, avant de revenir : on ne sait jamais laquelle arrive.
   Ajouter une figure : une ligne dans `NOMS`, une fois son image dans la banque. */
import { tireDuSac } from './sac';

export interface Tandem {
  id: string;
  nom: string;
  anim: string;
  /** couleur de l'étoile et du nom */
  couleur: string;
}

/** début du nom des animations où ils sont dessinés à deux */
export const A_DEUX_CORPS = 'p8_sk_tandem_';

export const TANDEM = {
  /** ses points, par rapport au grab ; en feu, la spéciale rapporte déjà beaucoup */
  bonus: 2.5,
  bonusSpecial: 1.5,
  /** ce qu'elle ajoute au multiplicateur */
  poids: 2,
  /** elle se voit au moins ce temps-là (s) */
  duree: 0.4,
} as const;

/** fin du nom de l'animation dans la banque (`p8_sk_tandem_…`), et nom de la figure */
const NOMS: Readonly<Record<string, string>> = {
  piggyback: 'PIGGYBACK GRAB',
  cross: 'CROSS GRAB',
  superman: 'DOUBLE SUPERMAN',
  brouette: 'WHEELBARROW',
  helico: 'HELICOPTER',
  mouton: 'LEAPFROG',
  guitare: 'HUMAN GUITAR',
  surf: 'DAD SURFER',
  bowling: 'DAD BOWLING',
  canape: 'COUCH POTATOES',
  yinyang: 'YIN YANG',
  totem: 'TOTEM POLE',
  fusee: 'ROCKET LAUNCH',
  drapeau: 'HUMAN FLAG',
  zombies: 'ZOMBIE TRAIN',
  tortue: 'TURTLE SHELL',
  disco: 'DISCO FEVER',
  penseurs: 'DOUBLE THINKER',
  peche: 'CATCH OF THE DAY',
  papa: 'REVERSE DAD',
  semelles: 'SOLE MATES',
  bombe: 'DOUBLE CANNONBALL',
  crabes: 'CRAB STACK',
  sieste: 'NAP TIME',
};

const COULEURS = ['#ffd84a', '#ff6a8a', '#3ae0ff', '#8aff5a', '#ff8a2a', '#c08aff'];

export const TANDEMS: readonly Tandem[] = Object.entries(NOMS).map(([id, nom], i) => ({
  id,
  nom,
  anim: `${A_DEUX_CORPS}${id}`,
  couleur: COULEURS[i % COULEURS.length]!,
}));

export const tireTandem = (sac: string[], dernier: string | null, tire: () => number): Tandem =>
  tireDuSac(TANDEMS, sac, dernier, tire);
