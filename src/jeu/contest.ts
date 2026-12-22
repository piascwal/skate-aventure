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
}

export interface Note {
  variete: number;
  combo: number;
  hauteur: number;
  proprete: number;
  total: number;
}

/** Réglages du jury : maximum de chaque critère, et ce qu'il faut faire pour l'atteindre. */
export const JURY = {
  variete: { max: 35, figures: 16 },
  combo: { max: 35, points: 50000 },
  hauteur: { max: 15, unites: 200 },
  proprete: { max: 15, figures: 8, parChute: 5 },
} as const;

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
  chutes: 0,
  scores: [],
  notes: [],
  pause: null,
});

const part = (valeur: number, cible: number): number => Math.min(1, Math.max(0, valeur / cible));

/** Note du run en cours, telle que le jury la donnerait maintenant. */
export function noteDe(c: Contest): Note {
  const variete = Math.round(JURY.variete.max * part(c.figures.size, JURY.variete.figures));
  // racine : un combo moyen compte déjà, le maximum demande un très gros combo
  const combo = Math.round(JURY.combo.max * Math.sqrt(part(c.plusGrosCombo, JURY.combo.points)));
  const hauteur = Math.round(JURY.hauteur.max * part(c.hauteur, JURY.hauteur.unites));
  const propre = JURY.proprete.max * part(c.posees, JURY.proprete.figures);
  const proprete = Math.max(0, Math.round(propre) - JURY.proprete.parChute * c.chutes);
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
    c.saut = Math.max(c.saut, c.regles.coping - y);
    return;
  }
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

/** Les adversaires (inventés) et leur note : la dernière à battre est celle du champion en titre. */
export const RIVAUX: readonly { nom: string; note: number }[] = [
  { nom: 'NINO', note: 86 },
  { nom: 'JADE', note: 79 },
  { nom: 'CLEM', note: 72 },
  { nom: 'TAO', note: 64 },
  { nom: 'RORO', note: 55 },
  { nom: 'LOU', note: 46 },
  { nom: 'SACHA', note: 35 },
];

/** Place au classement (1 = premier) ; à égalité, le joueur passe devant. */
export const placeDe = (note: number): number => 1 + RIVAUX.filter((r) => r.note > note).length;

/** Totaux des rangs B (moitié du classement), A (podium) et S (victoire). */
export const PALIERS_CONTEST: [number, number, number] = [RIVAUX[4]!.note, RIVAUX[2]!.note, RIVAUX[0]!.note];
