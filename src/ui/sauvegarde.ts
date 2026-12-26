/* Ce que le joueur a gagné, gardé dans le navigateur. Deux modes séparés : l'histoire (où l'on en est, sans
   missions ni stats à gagner) et l'arcade, où chaque personnage a sa propre progression. */
import { type Article, type Caisse, caisseVide, rayon } from '../jeu/boutique';
import { type Acquis, acquisVide } from '../jeu/missions/types';
import { paliersDuRang } from '../jeu/missions/liste';
import { type Suivi } from '../jeu/missions/suivi';
import { MAT, PERSOS, persoDe } from '../jeu/persos';
import { STATS_DEPART, type Stats, meilleurRang, placeStats } from '../jeu/progression';
import { type Rang } from '../jeu/sequences';
import { ecris, lis } from '../moteur/stockage';

/** Résultats par numéro de niveau. */
export interface Resultats {
  records: Record<string, number>;
  /** meilleur rang obtenu sur chaque niveau */
  rangs: Record<string, Rang>;
}

/** En arcade : tout ce qu'un personnage a gagné. */
export interface Progression extends Resultats {
  stats: Stats;
  /** points de stats pas encore dépensés */
  libres: number;
  /** missions réussies et points de stats trouvés, par niveau */
  acquis: Record<string, Acquis>;
  /** planche choisie, dans les deux modes (vide : celle du personnage) */
  planche: string;
}

export interface Sauvegarde {
  histoire: Resultats;
  /** par personnage */
  arcade: Record<string, Progression>;
  /** la boutique, commune aux deux modes et aux deux personnages */
  boutique: Caisse;
  /** ordre des niveaux avec lequel cette progression est rangée (voir `remetEnOrdre`) */
  parcours: number;
}

/** Avant la v0.84, une seule progression pour l'histoire et les missions, commune aux personnages. */
type Ancienne = Partial<Progression> & { parcours?: number };

/** ordre actuel des niveaux. 2 (v0.64) : l'ancien niveau 6 (San Francisco) passe avant l'ancien 5 (The Big One). */
export const PARCOURS = 2;

/** numéro du hangar dans l'histoire */
const HANGAR = '2';
const CLE = 'skate-aventure:progression';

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
function remetEnOrdre(p: Ancienne): Ancienne {
  if ((p.parcours ?? 1) >= PARCOURS) return p;
  return {
    ...p,
    records: echange(p.records, '5', '6'),
    rangs: echange(p.rangs, '5', '6'),
    acquis: echange(p.acquis, '5', '6'),
  };
}

const complete = (p: Partial<Progression> = {}): Progression => ({
  records: { ...p.records },
  rangs: { ...p.rangs },
  stats: { ...STATS_DEPART, ...p.stats },
  libres: p.libres ?? 0,
  acquis: acquisAvec(p.acquis ?? {}, p.rangs ?? {}),
  planche: p.planche ?? '',
});

/** Une ancienne progression ne perd rien : l'histoire garde ses niveaux finis et ses records, et tout le reste
    (missions, stats, planches trouvées) revient à MAT en arcade. */
function separe(ancienne: Ancienne): Partial<Sauvegarde> {
  const p = remetEnOrdre(ancienne);
  // le hangar est noté sur 100 depuis la v0.38 : un ancien record en points serait imbattable
  if ((p.records?.[HANGAR] ?? 0) > 100) delete p.records![HANGAR];
  return { histoire: { records: p.records ?? {}, rangs: p.rangs ?? {} }, arcade: { [MAT.id]: complete(p) } };
}

export function chargeSauvegarde(): Sauvegarde {
  const lue = lis<Partial<Sauvegarde> & Ancienne>(CLE, {});
  const s = lue.arcade ? lue : separe(lue);
  return {
    histoire: { records: { ...s.histoire?.records }, rangs: { ...s.histoire?.rangs } },
    arcade: Object.fromEntries(PERSOS.map((p) => [p.id, complete(s.arcade?.[p.id])])),
    boutique: { ...caisseVide(), ...s.boutique },
    parcours: PARCOURS,
  };
}

export const enregistreSauvegarde = (s: Sauvegarde): void => ecris(CLE, s);

/** La progression d'un personnage en arcade. */
export const progressionDe = (s: Sauvegarde, perso: string): Progression => s.arcade[persoDe(perso).id]!;

/** Le mur de la boutique pour ce personnage. */
export const articlesDe = (s: Sauvegarde, perso: string): Article[] =>
  rayon(
    persoDe(perso),
    s.boutique,
    Object.values(s.arcade).map((p) => p.acquis),
  );

/** Note un résultat : record et meilleur rang. Renvoie vrai pour un nouveau record. */
export function noteResultat(r: Resultats, niveau: number, total: number, rang: Rang): boolean {
  const record = total > (r.records[niveau] ?? 0);
  if (record) r.records[niveau] = total;
  r.rangs[niveau] = meilleurRang(r.rangs[niveau], rang);
  return record;
}

/** Points de stats trouvés dans tous les niveaux. */
export const pointsRamasses = (p: Progression): number =>
  Object.values(p.acquis).reduce((n, a) => n + a.stats.length, 0);

/** Missions réussies dans tous les niveaux. */
export const missionsReussies = (p: Progression): number =>
  Object.values(p.acquis).reduce((n, a) => n + a.missions.length, 0);

/** L'histoire et l'arcade repartent de zéro pour tout le monde (les points et les planches sont à retrouver). Les records restent. */
export function reinitialise(s: Sauvegarde): void {
  s.histoire.rangs = {};
  s.boutique = caisseVide();
  for (const [id, { records }] of Object.entries(s.arcade)) s.arcade[id] = { ...complete(), records };
  enregistreSauvegarde(s);
}

/** Les missions réussies et les points de stats trouvés pendant la partie. */
export function noteMissions(p: Progression, niveau: number, s: Suivi): void {
  const a = p.acquis[niveau] ?? acquisVide();
  const trouves = s.statsTrouvees.filter((n) => !a.stats.includes(n));
  p.libres += Math.min(trouves.length, placeStats(p.stats, p.libres));
  p.acquis[niveau] = { missions: [...s.faites], stats: [...a.stats, ...trouves] };
  s.aEnregistrer = false;
}
