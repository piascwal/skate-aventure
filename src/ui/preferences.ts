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
  /** personnage incarné dans l'histoire (l'autre suit et filme) */
  rider: string;
  /** les vidéos de l'histoire avant les niveaux */
  histoire: boolean;
  /** les vidéos en 3D (Three.js) ; sinon en 2D, pour ménager la batterie */
  troisD: boolean;
  /** plein écran et écran à l'horizontale en lançant une partie (désactivable pour jouer en portrait) */
  paysage: boolean;
  /** le téléphone vibre sur les moves à deux */
  vibration: boolean;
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
  /** ordre des niveaux avec lequel cette progression est rangée (voir `remetEnOrdre`) */
  parcours: number;
}

/** ordre actuel des niveaux. 2 (v0.64) : l'ancien niveau 6 (San Francisco) passe avant l'ancien 5 (The Big One). */
export const PARCOURS = 2;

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
    rider: 'mat',
    histoire: true,
    paysage: true,
    troisD: true,
    vibration: true,
    ...lis<Partial<Preferences>>(CLE_PREFS, {}),
  };
  return { ...p, perso: persoDe(p.perso).id, rider: persoDe(p.rider).id };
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

const echange = <T>(r: Record<string, T> | undefined, a: string, b: string): Record<string, T> =>
  Object.fromEntries(Object.entries(r ?? {}).map(([n, v]) => [n === a ? b : n === b ? a : n, v]));

/** Une progression d'avant la v0.64 suit ses niveaux : records, rangs, missions et points de stats des niveaux 5
    et 6 changent de numéro avec eux, une seule fois. */
function remetEnOrdre(p: Partial<Progression>): Partial<Progression> {
  if ((p.parcours ?? 1) >= PARCOURS) return p;
  return {
    ...p,
    records: echange(p.records, '5', '6'),
    rangs: echange(p.rangs, '5', '6'),
    acquis: echange(p.acquis, '5', '6'),
    parcours: PARCOURS,
  };
}

export const chargeProgression = (): Progression => {
  const p = remetEnOrdre(lis<Partial<Progression>>(CLE_PROGRES, {}));
  // le hangar est noté sur 100 depuis la v0.38 : un ancien record en points serait imbattable
  if ((p.records?.[HANGAR] ?? 0) > 100) delete p.records![HANGAR];
  return {
    debloque: p.debloque ?? 1,
    records: p.records ?? {},
    rangs: p.rangs ?? {},
    stats: { ...STATS_DEPART, ...p.stats },
    libres: p.libres ?? 0,
    acquis: acquisAvec(p.acquis ?? {}, p.rangs ?? {}),
    parcours: PARCOURS,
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

/** L'histoire, les défis et les stats repartent de zéro (les points sont à retrouver). Les records restent. */
export function reinitialise(p: Progression): void {
  Object.assign(p, { debloque: 1, rangs: {}, stats: { ...STATS_DEPART }, libres: 0, acquis: {} });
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
