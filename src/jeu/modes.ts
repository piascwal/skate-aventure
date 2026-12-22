/* Les modes du jeu à plusieurs. Chrono : finir le niveau le plus vite possible (les niveaux sans arrivée n'y
   sont pas). Tricks : deux minutes pour marquer le plus de points en combos, sur n'importe quel niveau ; si
   l'on passe l'arrivée avant la fin, on repart du début et le compteur continue. Logique pure. */
import { NIVEAUX } from './niveaux';
import { type Niveau } from './niveaux/types';

export const MODES = ['chrono', 'tricks'] as const;
export type Mode = (typeof MODES)[number];

export const NOMS_MODES: Readonly<Record<Mode, string>> = { chrono: 'Chrono', tricks: 'Tricks' };

/** durée d'une partie de tricks (s) */
export const DUREE_TRICKS = 120;

/** Le niveau, réglé pour ce mode (le jury du contest et du hangar laisse la place au score). */
export function regleNiveau(niveau: Niveau, mode: Mode): Niveau {
  if (mode === 'chrono') return niveau;
  const regle: Niveau = { ...niveau, chrono: DUREE_TRICKS, boucle: niveau.chrono === undefined };
  delete regle.contest;
  return regle;
}

export interface ChoixNiveau {
  numero: number;
  nom: string;
}

let fiches: (ChoixNiveau & { fini: boolean })[] | null = null;

/** Les niveaux proposés dans ce mode. */
export function niveauxDuMode(mode: Mode): readonly ChoixNiveau[] {
  fiches ??= NIVEAUX.map((creer, i) => {
    const n = creer();
    return { numero: i + 1, nom: n.nom, fini: n.chrono === undefined };
  });
  return fiches.filter((f) => mode === 'tricks' || f.fini).map(({ numero, nom }) => ({ numero, nom }));
}

/** Résultat d'un joueur ; tant qu'il n'a pas fini, ses chiffres sont à zéro. */
export interface Resultat {
  fini: boolean;
  score: number;
  combos: number;
  meilleurCombo: number;
  temps: number;
}

/** Le premier d'abord : au temps en chrono, aux points en tricks ; ceux qui jouent encore à la fin. */
export function classe<T extends Resultat>(lignes: readonly T[], mode: Mode): T[] {
  return [...lignes].sort((a, b) => {
    if (a.fini !== b.fini) return a.fini ? -1 : 1;
    return mode === 'chrono' ? a.temps - b.temps : b.score - a.score || b.meilleurCombo - a.meilleurCombo;
  });
}
