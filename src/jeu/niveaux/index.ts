/* Les niveaux, dans l'ordre de l'histoire. */
import { niveauContest } from './contest-fise';
import { niveauFise } from './fise';
import { niveauHangar } from './hangar';
import { niveau1 } from './niveau1';
import { niveau2 } from './niveau2';
import { niveau3 } from './niveau3';
import { niveau4 } from './niveau4';
import { niveauPlage } from './plage';
import { type Niveau } from './types';

const AVANT_LA_FINALE: readonly (() => Niveau)[] = [
  niveau1,
  niveauHangar,
  niveau2,
  niveauPlage,
  niveau3,
  niveau4,
];

/** Le FISE est toujours la finale, quel que soit le nombre de niveaux avant lui : le parcours l'après-midi,
    puis le contest de tricks le soir, devant la mairie. */
export const NIVEAUX: readonly (() => Niveau)[] = [
  ...AVANT_LA_FINALE,
  () => niveauFise(AVANT_LA_FINALE.length + 1),
  () => niveauContest(AVANT_LA_FINALE.length + 2),
];
