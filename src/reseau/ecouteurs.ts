/* Ce que le jeu veut savoir du réseau, côté hôte comme côté invité. */
import { type Depart, type Instantane, type Joueur, type Ligne, type Reglages } from './protocole';

export interface Ecouteurs {
  salon: (joueurs: Joueur[], moi: number, reglages: Reglages) => void;
  depart: (d: Depart) => void;
  instantane: (i: Instantane) => void;
  classement: (lignes: Ligne[]) => void;
  coupure: () => void;
}

export const ecouteursVides = (): Ecouteurs => ({
  salon: () => {},
  depart: () => {},
  instantane: () => {},
  classement: () => {},
  coupure: () => {},
});
