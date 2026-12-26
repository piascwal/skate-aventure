/* Progression d'un personnage en arcade : des points de stats trouvés dans les niveaux (chacun une seule
   fois), répartis par le joueur entre quatre talents qui changent vraiment la façon de rouler. Logique pure. */

export type Stat = 'vitesse' | 'pop' | 'equilibre' | 'style';

export type Stats = Record<Stat, number>;

export const STATS: readonly { id: Stat; nom: string; effet: string }[] = [
  { id: 'vitesse', nom: 'Vitesse', effet: 'Va plus vite' },
  { id: 'pop', nom: 'Pop', effet: 'Saute plus haut' },
  { id: 'equilibre', nom: 'Équilibre', effet: 'Manuals stables' },
  { id: 'style', nom: 'Style', effet: 'Plus de points' },
];

export const STAT_MAX = 6;
export const STATS_DEPART: Stats = { vitesse: 1, pop: 1, equilibre: 1, style: 1 };
/** Dans l'histoire, les deux riders ont tout dès le début : aucun point à chercher. */
export const STATS_PLEINES: Stats = {
  vitesse: STAT_MAX,
  pop: STAT_MAX,
  equilibre: STAT_MAX,
  style: STAT_MAX,
};

/** Multiplicateurs appliqués aux réglages de base, selon les stats. */
export interface Talents {
  pousse: number;
  ollie: number;
  /** dérive de l'équilibre en manual (plus petit = plus stable) */
  derive: number;
  points: number;
  dureeFlip: number;
}

export const TALENTS_NEUTRES: Talents = { pousse: 1, ollie: 1, derive: 1, points: 1, dureeFlip: 1 };

/** Chaque point au-dessus de 1 améliore le talent d'un cran. */
export function talentsDe(s: Stats): Talents {
  const cran = (n: number) => Math.max(0, Math.min(STAT_MAX, n) - 1);
  return {
    pousse: 1 + 0.07 * cran(s.vitesse),
    ollie: 1 + 0.06 * cran(s.pop),
    derive: 1 - 0.12 * cran(s.equilibre),
    points: 1 + 0.1 * cran(s.style),
    dureeFlip: 1 - 0.06 * cran(s.style),
  };
}

type Rang = 'C' | 'B' | 'A' | 'S';

const ORDRE: readonly Rang[] = ['C', 'B', 'A', 'S'];

/** Le meilleur des deux rangs. */
export const meilleurRang = (ancien: Rang | undefined, nouveau: Rang): Rang =>
  ancien && ORDRE.indexOf(ancien) >= ORDRE.indexOf(nouveau) ? ancien : nouveau;

export const totalStats = (s: Stats): number => s.vitesse + s.pop + s.equilibre + s.style;

/** Points qu'il faut pour remplir toutes les stats en partant de zéro. Un niveau ou une stat de plus change
    l'équilibre avec les points cachés : ajuster `STAT_MAX` ou les points des fiches (`missions/fiches.ts`). */
export const POINTS_A_REMPLIR = STATS.length * STAT_MAX - totalStats(STATS_DEPART);

/** Points encore utiles : au-delà, toutes les stats seraient déjà au maximum. */
export const placeStats = (s: Stats, libres: number): number =>
  Math.max(0, STATS.length * STAT_MAX - totalStats(s) - libres);

/** Ajoute un point à une stat si c'est possible ; renvoie vrai si le point a été dépensé. */
export function depense(s: Stats, libres: number, stat: Stat): boolean {
  if (libres <= 0 || s[stat] >= STAT_MAX) return false;
  s[stat]++;
  return true;
}
