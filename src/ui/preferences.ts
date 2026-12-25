/* Réglages et choix du joueur, gardés dans le navigateur (sa progression est dans `sauvegarde.ts`). */
import { persoDe } from '../jeu/persos';
import { ecris, lis } from '../moteur/stockage';

export interface Preferences {
  son: boolean;
  volume: number;
  pseudo: string;
  /** personnage choisi dans le jeu à plusieurs */
  perso: string;
  /** personnage incarné dans l'histoire (l'autre suit et filme) */
  rider: string;
  /** personnage choisi en arcade (chacun a ses missions, ses stats et ses planches) */
  arcade: string;
  /** les vidéos de l'histoire avant les niveaux */
  histoire: boolean;
  /** les vidéos en 3D (Three.js) ; sinon en 2D, pour ménager la batterie */
  troisD: boolean;
  /** plein écran et écran à l'horizontale en lançant une partie (désactivable pour jouer en portrait) */
  paysage: boolean;
  /** le téléphone vibre sur les moves à deux */
  vibration: boolean;
}

const CLE_PREFS = 'skate-aventure:preferences';

export const chargePreferences = (): Preferences => {
  const p: Preferences = {
    son: true,
    volume: 0.7,
    pseudo: '',
    perso: 'mat',
    rider: 'mat',
    arcade: 'mat',
    histoire: true,
    paysage: true,
    troisD: true,
    vibration: true,
    ...lis<Partial<Preferences>>(CLE_PREFS, {}),
  };
  return { ...p, perso: persoDe(p.perso).id, rider: persoDe(p.rider).id, arcade: persoDe(p.arcade).id };
};
export const enregistrePreferences = (p: Preferences): void => ecris(CLE_PREFS, p);
