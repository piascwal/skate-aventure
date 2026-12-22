/* Préférences et progression du joueur, gardées dans le navigateur. */
import { persoDe } from '../jeu/persos';
import { STATS_DEPART, type Stats, pointsGagnes } from '../jeu/progression';
import { type Rang } from '../jeu/sequences';
import { ecris, lis } from '../moteur/stockage';

export interface Preferences {
  son: boolean;
  volume: number;
  pseudo: string;
  /** personnage choisi dans le jeu à plusieurs */
  perso: string;
  /** préparer l'ollie avec le joystick vers le bas (au lieu du bouton Saut) */
  ollieJoystick: boolean;
  /** l'histoire entre les niveaux */
  histoire: boolean;
  /** plein écran et écran à l'horizontale en lançant une partie (désactivable pour jouer en portrait) */
  paysage: boolean;
}

export interface Progression {
  /** dernier niveau débloqué (1 = le premier) */
  debloque: number;
  records: Record<string, number>;
  /** meilleur rang obtenu sur chaque niveau */
  rangs: Record<string, Rang>;
  stats: Stats;
  /** points de stats pas encore dépensés */
  libres: number;
}

/** numéro du hangar dans l'histoire */
const HANGAR = '2';
const CLE_PREFS = 'skate-aventure:preferences';
const CLE_PROGRES = 'skate-aventure:progression';

export const chargePreferences = (): Preferences => {
  const p: Preferences = {
    son: true,
    volume: 0.7,
    pseudo: '',
    perso: 'mat',
    ollieJoystick: false,
    histoire: true,
    paysage: true,
    ...lis<Partial<Preferences>>(CLE_PREFS, {}),
  };
  return { ...p, perso: persoDe(p.perso).id };
};
export const enregistrePreferences = (p: Preferences): void => ecris(CLE_PREFS, p);

export const chargeProgression = (): Progression => {
  const p = lis<Partial<Progression>>(CLE_PROGRES, {});
  // le hangar est noté sur 100 depuis la v0.38 : un ancien record en points serait imbattable
  if ((p.records?.[HANGAR] ?? 0) > 100) delete p.records![HANGAR];
  return {
    debloque: p.debloque ?? 1,
    records: p.records ?? {},
    rangs: p.rangs ?? {},
    stats: { ...STATS_DEPART, ...p.stats },
    libres: p.libres ?? 0,
  };
};
export const enregistreProgression = (p: Progression): void => ecris(CLE_PROGRES, p);

/** Note un résultat : record, niveau suivant débloqué, points de stats gagnés. */
export function noteResultat(
  p: Progression,
  niveau: number,
  total: number,
  rang: Rang,
  nbNiveaux: number,
): { record: boolean; points: number } {
  p.debloque = Math.min(nbNiveaux, Math.max(p.debloque, niveau + 1));
  const record = total > (p.records[niveau] ?? 0);
  if (record) p.records[niveau] = total;
  const points = pointsGagnes(p.rangs[niveau] ?? null, rang);
  if (points > 0) p.rangs[niveau] = rang;
  p.libres += points;
  enregistreProgression(p);
  return { record, points };
}
