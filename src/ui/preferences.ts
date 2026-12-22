/* Préférences et progression du joueur, gardées dans le navigateur. */
import { persoDe } from '../jeu/persos';
import { paliersDuRang } from '../jeu/missions/liste';
import { type Suivi } from '../jeu/missions/suivi';
import { type Acquis, acquisVide } from '../jeu/missions/types';
import { STATS_DEPART, type Stats, meilleurRang, placeStats } from '../jeu/progression';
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
  /** vidéos et replay en 3D (désactivable pour la batterie et les téléphones lents) */
  troisD: boolean;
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
  /** missions réussies et points de stats trouvés, par niveau */
  acquis: Record<string, Acquis>;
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
    troisD: true,
    ...lis<Partial<Preferences>>(CLE_PREFS, {}),
  };
  return { ...p, perso: persoDe(p.perso).id };
};
export const enregistrePreferences = (p: Preferences): void => ecris(CLE_PREFS, p);

/** Acquis enregistrés, complétés par les paliers de score que le meilleur rang prouve déjà. */
function acquisAvec(acquis: Progression['acquis'], rangs: Progression['rangs']): Progression['acquis'] {
  const tous = { ...acquis };
  for (const [n, rang] of Object.entries(rangs)) {
    const a = tous[n] ?? acquisVide();
    tous[n] = { ...a, missions: [...new Set([...a.missions, ...paliersDuRang(rang)])] };
  }
  return tous;
}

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
    acquis: acquisAvec(p.acquis ?? {}, p.rangs ?? {}),
  };
};
export const enregistreProgression = (p: Progression): void => ecris(CLE_PROGRES, p);

/** Note un résultat : record, meilleur rang, niveau suivant débloqué. Renvoie vrai pour un nouveau record. */
export function noteResultat(
  p: Progression,
  niveau: number,
  total: number,
  rang: Rang,
  nbNiveaux: number,
): boolean {
  p.debloque = Math.min(nbNiveaux, Math.max(p.debloque, niveau + 1));
  const record = total > (p.records[niveau] ?? 0);
  if (record) p.records[niveau] = total;
  p.rangs[niveau] = meilleurRang(p.rangs[niveau], rang);
  enregistreProgression(p);
  return record;
}

/** Points de stats trouvés dans tous les niveaux. */
export const pointsRamasses = (p: Progression): number =>
  Object.values(p.acquis).reduce((n, a) => n + a.stats.length, 0);

/** Stats au départ, et tous les points à retrouver dans les niveaux. Records, rangs et missions sont gardés. */
export function remetStatsAZero(p: Progression): void {
  p.stats = { ...STATS_DEPART };
  p.libres = 0;
  for (const a of Object.values(p.acquis)) a.stats = [];
  enregistreProgression(p);
}

/** Enregistre tout de suite les missions réussies et les points de stats trouvés pendant la partie. */
export function noteMissions(p: Progression, niveau: number, s: Suivi): void {
  const a = p.acquis[niveau] ?? acquisVide();
  const trouves = s.statsTrouvees.filter((n) => !a.stats.includes(n));
  p.libres += Math.min(trouves.length, placeStats(p.stats, p.libres));
  p.acquis[niveau] = { missions: [...s.faites], stats: [...a.stats, ...trouves] };
  s.aEnregistrer = false;
  enregistreProgression(p);
}
