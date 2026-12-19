/* Verticalité façon jeu de vitesse des années 90 : trajectoires de ressorts calculées d'avance.
   Un ressort pose le skateur sur sa base et le lance sans contrôle en l'air : on peut donc placer
   exactement le mur sur lequel il se pose (murs.ts). */
import { JEU, PHYSIQUE } from '../reglages';
import { type Constructeur } from './constructeur';

/** même pas que la boucle du jeu : la trajectoire calculée est celle qui sera jouée */
const PAS = 1 / 120;
const DEGRE = Math.PI / 180;
const DUREE_MAX = 6;
const ETOILES_PAR_BOND = 3;

export interface Point {
  x: number;
  y: number;
}

export interface Bond {
  /** inclinaison du ressort en degrés : 0 = droit vers le haut, > 0 = vers la droite */
  angle: number;
  force?: number;
}

/** Points de la trajectoire depuis un ressort, jusqu'à ce que `fin` dise stop. */
function vole(depart: Point, b: Bond, fin: (p: Point, vy: number) => boolean): Point[] {
  const v = b.force ?? JEU.vitesseRessort;
  const vx = Math.sin(b.angle * DEGRE) * v;
  let vy = -Math.cos(b.angle * DEGRE) * v;
  const p = { ...depart };
  const points: Point[] = [];
  for (let t = 0; t < DUREE_MAX; t += PAS) {
    vy += PHYSIQUE.gravite * PAS;
    p.x += vx * PAS;
    p.y += vy * PAS;
    points.push({ ...p });
    if (fin(p, vy)) return points;
  }
  throw new Error('trajectoire sans fin');
}

/** Étoiles réparties sur l'arc (elles montrent le chemin). */
function etoilesSurArc(k: Constructeur, arc: Point[]): void {
  for (let i = 1; i <= ETOILES_PAR_BOND; i++) {
    const p = arc[Math.floor((arc.length * i) / (ETOILES_PAR_BOND + 1))]!;
    k.etoile(p.x, p.y - 20);
  }
}

/** Où retombe le bond lancé de `depart`, en redescendant à la hauteur y (pour y poser une plateforme). */
export function retombe(k: Constructeur, depart: Point, b: Bond, y: number): Point {
  const arc = vole(depart, b, (p, vy) => vy > 0 && p.y >= y);
  etoilesSurArc(k, arc);
  return arc[arc.length - 1]!;
}
