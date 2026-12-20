/* Modules illustrés du centre-ville (images de la banque, vues de trois quarts) : quarter et tremplin
   lancent, l'escalier descend avec sa main courante (le mobilier à slider est dans kit-rue.ts). Profils relevés sur les images (u vers la droite, v vers
   le bas, « pied » = ligne de roulage). */
import { type Gabarit } from './modules-illustres';

export const QUARTER_VILLE: Gabarit = {
  prop: 'ville-quarter',
  rapport: 121 / 179,
  profil: [
    [0.12, 0.88],
    [0.25, 0.85],
    [0.38, 0.76],
    [0.49, 0.57],
    [0.55, 0.34],
    [0.58, 0.14],
  ],
  genre: 'module',
  pied: 0.88,
};

export const KICKER: Gabarit = {
  prop: 'ville-kicker',
  rapport: 100 / 174,
  profil: [
    [0.2, 0.78],
    [0.4, 0.63],
    [0.55, 0.42],
    [0.66, 0.22],
    [0.72, 0.09],
  ],
  genre: 'module',
  pied: 0.78,
};

/** Escalier : main courante (le tracé), le sol descend avec les marches (voir ESCALIER_VILLE). */
export const MAIN_COURANTE: Gabarit = {
  prop: 'ville-escalier',
  rapport: 121 / 185,
  profil: [
    [0.34, 0.06],
    [0.77, 0.5],
  ],
  genre: 'rail',
  pied: 0.8,
};

/** L'escalier dans l'image : haut des marches (u), bas des marches (u), haut du palier (v). */
export const ESCALIER_VILLE = { haut: 0.42, bas: 0.92, palier: 0.35 } as const;
