/* Niveau 2 : le mobilier de la rue. Chaque zone aligne, à la suite, des objets du kit de rue (banc,
   jardinière, barrière, main courante, slidables sur toute leur longueur), des barres, et des lanceurs
   illustrés (tremplin, quarter : le quarter donne un transfert). */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { type ObjetRue, longueurRue, objetRue } from './kit-rue';
import { moduleSur } from './modules-illustres';
import { KICKER, QUARTER_VILLE } from './modules-ville';

export type PieceRue = 'banc' | 'bac' | 'barriere' | 'main' | 'kicker' | 'quarter' | 'barre' | 'longue';

/** vide entre deux pièces d'une zone */
const ECART = 420;
/** milieux de chaque objet du kit (sa longueur) */
const MILIEUX: Record<ObjetRue, number> = { banc: 2, bac: 3, barriere: 2, main: 4 };
const LANCEURS = { kicker: 140, quarter: 210 } as const;

function objet(k: Constructeur, sol: Trace, x: number, o: ObjetRue): number {
  const arete = objetRue(k, sol, o, x, MILIEUX[o]);
  const a = arete.points[0]!;
  const l = longueurRue(o, MILIEUX[o]);
  k.etoilesLigne(a.x + 20, a.y - 40, Math.floor(l / 44), 44);
  return l;
}

function lanceur(k: Constructeur, sol: Trace, x: number, p: 'kicker' | 'quarter', nom: string): number {
  const m = moduleSur(k, sol, p === 'kicker' ? KICKER : QUARTER_VILLE, x, LANCEURS[p]);
  const lip = m.points[m.points.length - 1]!;
  k.etoilesArc(lip.x, lip.y - 100, 7, 480, 160);
  if (p === 'quarter') k.gaps.push({ nom, x0: lip.x, x1: lip.x + 260, vers: sol.id, points: 800 });
  return LANCEURS[p] + (p === 'quarter' ? 300 : 200);
}

/** Pose la pièce en x ; renvoie la place qu'elle prend. */
function piece(k: Constructeur, sol: Trace, x: number, p: PieceRue, nom: string): number {
  if (p === 'barre') {
    k.railSur(sol, x, 50, 360, 14);
    k.etoilesAuDessus(sol, x + 20, 90, 8, 42);
    return 360;
  }
  if (p === 'longue') {
    k.railSur(sol, x, 60, 620, 16);
    k.etoilesAuDessus(sol, x + 20, 100, 12, 48);
    return 620;
  }
  if (p === 'kicker' || p === 'quarter') return lanceur(k, sol, x, p, nom);
  return objet(k, sol, x, p);
}

/** Une zone de rue : ses pièces à la suite ; `nom` est celui du transfert par-dessus son quarter.
    Renvoie l'abscisse de sa fin. */
export function rue(k: Constructeur, sol: Trace, x: number, pieces: readonly PieceRue[], nom = ''): number {
  return pieces.reduce((xi, p) => xi + piece(k, sol, xi, p, nom) + ECART, x);
}
