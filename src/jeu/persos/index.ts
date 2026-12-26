/* Les personnages jouables. Pour en ajouter un : ses planches dans la banque, puis sa fiche ici. */
import { PLANCHES } from '../planches';
import { POSES_CORPS } from '../tricks/poses';
import { SPECIAUX } from '../tricks/speciaux';
import { ECHELLES_MAR1, POSES_MAR1, REPLIS_MAR1, SPECIAUX_MAR1 } from './mar1';
import { type Perso } from './types';

export const MAT: Perso = {
  id: 'mat',
  nom: 'MAT',
  role: 'Le père',
  style: { poses: POSES_CORPS, speciaux: SPECIAUX },
  planche: PLANCHES[0]!,
  replis: {},
  echelles: {},
};

const MAR1: Perso = {
  id: 'mar-1',
  nom: 'MAR-1',
  role: 'Le fils',
  style: { poses: POSES_MAR1, speciaux: SPECIAUX_MAR1 },
  planche: PLANCHES[1]!,
  replis: REPLIS_MAR1,
  echelles: ECHELLES_MAR1,
  net: true,
  crosse: true,
};

export const PERSOS: readonly Perso[] = [MAT, MAR1];

/** L'autre rider de l'histoire : celui qui suit et filme. */
export const autrePerso = (id: string): Perso => PERSOS.find((p) => p.id !== id) ?? MAR1;

/** Le personnage de cet identifiant (MAT s'il est inconnu). */
export const persoDe = (id: string): Perso => PERSOS.find((p) => p.id === id) ?? MAT;
