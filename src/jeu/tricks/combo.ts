/* Le combo en cours : la suite des tricks enchaînés sans toucher le sol « normalement »
   (réceptions en manual ou en grind comprises). Score = somme des points × nombre de tricks. */
import { TRICKS as R } from '../reglages';

/** au-delà, le nom du combo est abrégé */
const NOMS_COMPLETS = 4;

export interface ElementCombo {
  id: string;
  nom: string;
  points: number;
}

export interface Combo {
  elements: ElementCombo[];
  /** bonus de réception parfaite déjà gagnés */
  bonus: number;
}

export const comboVide = (): Combo => ({ elements: [], bonus: 0 });

/** Points d'un trick, divisés s'il a déjà été fait dans ce combo. */
export function pointsAvecRepetition(combo: Combo, id: string, points: number): number {
  const fois = combo.elements.filter((e) => e.id === id).length;
  return Math.round(points * R.facteurRepetition ** fois);
}

export function ajoute(combo: Combo, id: string, nom: string, points: number): ElementCombo {
  const e = { id, nom, points: pointsAvecRepetition(combo, id, points) };
  combo.elements.push(e);
  return e;
}

/** Ajoute des points au dernier élément (grab tenu, manual, grind qui dure). */
export function prolonge(combo: Combo, points: number): void {
  const dernier = combo.elements[combo.elements.length - 1];
  if (dernier) dernier.points += points;
}

export const multiplicateur = (combo: Combo): number => combo.elements.length;

export const base = (combo: Combo): number =>
  combo.elements.reduce((somme, e) => somme + Math.round(e.points), 0) + Math.round(combo.bonus);

export const total = (combo: Combo): number => base(combo) * multiplicateur(combo);

/** Nom du combo pour l'affichage : les derniers tricks, du plus ancien au plus récent. */
/** Nom d'un combo pour le bilan : tous ses tricks s'il y en a peu, sinon le début et la fin. */
export function nomComplet(combo: Combo): string {
  const noms = combo.elements.map((e) => e.nom);
  if (noms.length <= NOMS_COMPLETS) return noms.join(' + ');
  return [noms[0], '…', ...noms.slice(-2)].join(' + ') + ` (${noms.length} TRICKS)`;
}

export function libelle(combo: Combo, max = 3): string {
  const noms = combo.elements.map((e) => e.nom);
  const debut = noms.length > max ? ['…'] : [];
  return [...debut, ...noms.slice(-max)].join(' + ');
}
