/* Verticalité façon jeu de vitesse des années 90 : chaînes de ressorts calculées d'avance.
   Un ressort pose le skateur sur sa base et le lance sans contrôle en l'air : on peut donc placer le
   ressort suivant exactement sur la trajectoire (zigzag vers le haut, bonds au-dessus du vide). */
import { JEU, PHYSIQUE } from '../reglages';
import { type Constructeur } from './constructeur';

/** même pas que la boucle du jeu : la trajectoire calculée est celle qui sera jouée */
const PAS = 1 / 120;
const DEGRE = Math.PI / 180;
const DUREE_MAX = 6;
/** on touche le ressort suivant en redescendant, à cette vitesse de chute */
const CHUTE_CONTACT = 200;
const LARGEUR_CORNICHE = 70;
const ETOILES_PAR_BOND = 3;

export interface Point {
  x: number;
  y: number;
}

export interface Bond {
  /** inclinaison du ressort en degrés : 0 = droit vers le haut, > 0 = vers la droite */
  angle: number;
  force?: number;
  /** vitesse de chute au contact du ressort suivant (plus grande = ressort suivant plus bas) */
  chute?: number;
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

/** Ressort sur un conteneur suspendu à une grue (le skateur le touche à peine : le ressort le relance avant). */
function ressortSurCorniche(k: Constructeur, p: Point, angle: number, force?: number): void {
  k.plateforme(p.x - LARGEUR_CORNICHE / 2, p.y, LARGEUR_CORNICHE, 'caisse');
  k.ressortEn(p.x, p.y, angle, force);
}

/** Enchaîne les bonds depuis le ressort posé en `depart` ; renvoie le point d'envol du dernier bond. */
export function chaineRessorts(k: Constructeur, depart: Point, bonds: readonly Bond[]): Point {
  let p = depart;
  for (let i = 0; i + 1 < bonds.length; i++) {
    const b = bonds[i]!;
    const arc = vole(p, b, (_, vy) => vy >= (b.chute ?? CHUTE_CONTACT));
    etoilesSurArc(k, arc);
    p = arc[arc.length - 1]!;
    const suivant = bonds[i + 1]!;
    ressortSurCorniche(k, p, suivant.angle, suivant.force);
  }
  return p;
}

/** Où retombe le bond lancé de `depart`, en redescendant à la hauteur y (pour y poser une plateforme). */
export function retombe(k: Constructeur, depart: Point, b: Bond, y: number): Point {
  const arc = vole(depart, b, (p, vy) => vy > 0 && p.y >= y);
  etoilesSurArc(k, arc);
  return arc[arc.length - 1]!;
}
