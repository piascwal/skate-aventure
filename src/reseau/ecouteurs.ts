/* Ce que le jeu veut savoir du réseau, côté hôte comme côté invité. */
import { type Instantane, type Joueur, type Ligne } from './protocole';

export interface Ecouteurs {
  salon: (joueurs: Joueur[], moi: number) => void;
  depart: (niveau: number) => void;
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
