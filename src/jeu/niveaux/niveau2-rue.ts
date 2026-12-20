/* Niveau 2 : le mobilier de la rue. Chaque zone aligne des modules illustrés de la banque (banc, bac à
   fleurs, barrière, tremplin, quarter) et des barres, un tous les PAS ; le quarter donne un transfert. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { moduleSur, poseModule } from './modules-illustres';
import { BAC, BANC, BARRIERE, KICKER, QUARTER_VILLE } from './modules-ville';

export type PieceRue = 'banc' | 'bac' | 'barriere' | 'kicker' | 'quarter' | 'barre' | 'longue';

/** écart entre deux modules d'une zone */
const PAS = 700;
/** largeur dans le monde de chaque module illustré */
const LARGEUR = { banc: 140, bac: 130, barriere: 120, kicker: 140, quarter: 210 } as const;
const ARETES = { banc: BANC, bac: BAC, barriere: BARRIERE } as const;

function arete(k: Constructeur, sol: Trace, x: number, p: 'banc' | 'bac' | 'barriere'): void {
  const r = poseModule(k, ARETES[p], x, k.yA(sol, x), LARGEUR[p]);
  const a = r.points[0]!;
  k.etoilesLigne(a.x + 10, a.y - 40, 6, 36, (r.points[r.points.length - 1]!.y - a.y) / 6);
}

function lanceur(k: Constructeur, sol: Trace, x: number, p: 'kicker' | 'quarter', nom: string): void {
  const l = LARGEUR[p];
  const m = moduleSur(k, sol, p === 'kicker' ? KICKER : QUARTER_VILLE, x, l);
  const lip = m.points[m.points.length - 1]!;
  k.etoilesArc(lip.x, lip.y - 100, 7, 480, 160);
  if (p === 'quarter') k.gaps.push({ nom, x0: lip.x, x1: lip.x + 260, vers: sol.id, points: 800 });
}

function piece(k: Constructeur, sol: Trace, x: number, p: PieceRue, nom: string): void {
  if (p === 'barre') {
    k.railSur(sol, x, 50, 360, 14);
    k.etoilesAuDessus(sol, x + 20, 90, 8, 42);
  } else if (p === 'longue') {
    k.railSur(sol, x, 60, 620, 16);
    k.etoilesAuDessus(sol, x + 20, 100, 12, 48);
  } else if (p === 'kicker' || p === 'quarter') {
    lanceur(k, sol, x, p, nom);
  } else {
    arete(k, sol, x, p);
  }
}

/** Une zone de rue : ses modules dans l'ordre ; `nom` est celui du transfert par-dessus son quarter. */
export function rue(k: Constructeur, sol: Trace, x: number, pieces: readonly PieceRue[], nom = ''): number {
  pieces.forEach((p, i) => piece(k, sol, x + i * PAS, p, nom));
  return x + pieces.length * PAS;
}
