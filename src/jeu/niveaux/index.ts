/* Les niveaux, dans l'ordre de l'histoire. */
import { niveauHangar } from './hangar';
import { niveau1 } from './niveau1';
import { niveau2 } from './niveau2';
import { niveau3 } from './niveau3';
import { niveau4 } from './niveau4';
import { niveauPlage } from './plage';
import { type Niveau } from './types';

export const NIVEAUX: readonly (() => Niveau)[] = [
  niveau1,
  niveauHangar,
  niveau2,
  niveauPlage,
  niveau3,
  niveau4,
];
