/* Contest de tricks : plusieurs runs courts, notés sur 100 par le jury, et seule la meilleure note compte
   (comme au vrai FISE). Le jury regarde la variété des figures posées, le plus gros combo, la hauteur au-dessus
   du coping et la propreté. Logique pure ; le dessin est dans rendu/hud-contest.ts. */

export interface ReglesContest {
  /** nombre de runs */
  runs: number;
  /** durée d'un run (s) */
  duree: number;
  /** hauteur du coping dans le monde : les sauts se mesurent à partir de là */
  coping: number;
  /** ce qu'il faut faire pour avoir le maximum de chaque critère */
  objectifs: Objectifs;
  /** les adversaires, du plus fort au plus faible */
  rivaux: readonly Rival[];
}

/** Figures différentes, points du plus gros combo, hauteur au-dessus du coping, figures posées. */
export interface Objectifs {
  variete: number;
  combo: number;
  hauteur: number;
  posees: number;
}

export interface Rival {
  nom: string;
  note: number;
}

export interface Note {
  variete: number;
  combo: number;
  hauteur: number;
  proprete: number;
  total: number;
}

/** Maximum de chaque critère du jury, et ce que coûte une chute. */
export const JURY = { variete: 35, combo: 35, hauteur: 15, proprete: 15 } as const;
export const COUT_CHUTE = 5;

/** temps laissé pour lire la note entre deux runs (s) */
export const PAUSE_NOTE = 4.5;

export interface Contest {
  regles: ReglesContest;
  /** run en cours, à partir de 0 */
  run: number;
  /** figures différentes posées pendant ce run */
  figures: Set<string>;
  posees: number;
  plusGrosCombo: number;
  /** plus haut saut posé, et hauteur du saut en cours */
  hauteur: number;
  saut: number;
  /** hauteur (y) d'où l'on a décollé : au-dessus du coping, le saut se mesure à partir de là */
  appel: number;
  chutes: number;
  /** score du run en cours (celui de la partie repart de zéro à chaque run) */
  scores: number[];
  notes: Note[];
  /** temps restant avant le run suivant (la note est affichée), ou null pendant un run */
  pause: number | null;
}

export const creeContest = (regles: ReglesContest): Contest => ({
  regles,
  run: 0,
  figures: new Set(),
  posees: 0,
  plusGrosCombo: 0,
  hauteur: 0,
  saut: 0,
  appel: 0,
  chutes: 0,
  scores: [],
  notes: [],
  pause: null,
});

const part = (valeur: number, cible: number): number => Math.min(1, Math.max(0, valeur / cible));

/** Note du run en cours, telle que le jury la donnerait maintenant. */
export function noteDe(c: Contest): Note {
  const vise = c.regles.objectifs;
  const variete = Math.round(JURY.variete * part(c.figures.size, vise.variete));
  // racine : un combo moyen compte déjà, le maximum demande un très gros combo
  const combo = Math.round(JURY.combo * Math.sqrt(part(c.plusGrosCombo, vise.combo)));
  const hauteur = Math.round(JURY.hauteur * part(c.hauteur, vise.hauteur));
  const propre = JURY.proprete * part(c.posees, vise.posees);
  const proprete = Math.max(0, Math.round(propre) - COUT_CHUTE * c.chutes);
  return { variete, combo, hauteur, proprete, total: variete + combo + hauteur + proprete };
}

/** Combo encaissé : ses figures sont posées, elles comptent pour le jury. */
export function noteCombo(c: Contest, ids: readonly string[], points: number): void {
  for (const id of ids) c.figures.add(id);
  c.posees += ids.length;
  c.plusGrosCombo = Math.max(c.plusGrosCombo, points);
}

/** Suit la hauteur du saut ; elle ne compte qu'une fois posé, sans tomber. */
export function suitHauteur(c: Contest, y: number, enLAir: boolean, tombe: boolean): void {
  if (enLAir) {
    c.saut = Math.max(c.saut, Math.min(c.regles.coping, c.appel) - y);
    return;
  }
  c.appel = y;
  if (!tombe) c.hauteur = Math.max(c.hauteur, c.saut);
  c.saut = 0;
}

/** Fin d'un run : la note est donnée. Renvoie vrai s'il reste un run. */
export function finDeRun(c: Contest, score: number): boolean {
  c.notes.push(noteDe(c));
  c.scores.push(score);
  c.pause = PAUSE_NOTE;
  return c.notes.length < c.regles.runs;
}

export function runSuivant(c: Contest): void {
  c.run++;
  c.figures.clear();
  c.posees = 0;
  c.plusGrosCombo = 0;
  c.hauteur = 0;
  c.saut = 0;
  c.chutes = 0;
  c.pause = null;
}

export const meilleureNote = (c: Contest): number => Math.max(0, ...c.notes.map((n) => n.total));

/** Place au classement (1 = premier) ; à égalité, le joueur passe devant. */
export const placeDe = (note: number, rivaux: readonly Rival[]): number =>
  1 + rivaux.filter((r) => r.note > note).length;

/** Le classement complet, le joueur à sa place. */
export function classementDe(note: number, rivaux: readonly Rival[]): (Rival & { joueur: boolean })[] {
  const lignes = rivaux.map((r) => ({ ...r, joueur: false }));
  lignes.splice(placeDe(note, rivaux) - 1, 0, { nom: 'TOI', note, joueur: true });
  return lignes;
}

/** Totaux des rangs B (moitié du classement), A (podium) et S (victoire). */
export const paliersDe = (rivaux: readonly Rival[]): [number, number, number] => [
  rivaux[4]!.note,
  rivaux[2]!.note,
  rivaux[0]!.note,
];
