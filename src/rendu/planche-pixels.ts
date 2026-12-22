/* Planche de skate en vrai pixel art, calculée en code : un petit modèle en volume (plateau avec ses deux
   bouts relevés, trucks, roues) tourné selon le flip, puis posé sur une grille de gros pixels (un pixel par
   unité du monde, la taille des pixels de MAT), avec un contour noir d'un pixel comme les sprites 8 bits.
   Aucune dépendance au canvas : le résultat est une grille de couleurs. */
import { type Mouvement, type Planche } from '../jeu/planches';

/** côté de la grille (pixels) : la planche y tient dans tous les sens */
export const COTE = 40;
const CENTRE = COTE / 2;
const DEMI_LONGUEUR = 15;
const DEMI_LARGEUR = 3.5;
/** début des bouts relevés (nose et tail), et leur pente */
const DEBUT_BOUT = 11;
const PENTE_BOUT = 0.6;
const EPAISSEUR = 1;
const AXE_TRUCK = 9.5;
const PAS = 0.5;
const CONTOUR = '#111114';

interface Point {
  x: number;
  y: number;
  z: number;
  couleur: string;
}

export interface Rotation {
  /** autour de la longueur (kickflip) */
  roulis: number;
  /** autour de la verticale (shove-it) */
  lacet: number;
  /** dans le plan de l'écran (impossible) */
  tangage: number;
}

const TOUR = Math.PI * 2;

/** Tours complets de la planche pendant chaque mouvement : [roulis, lacet, tangage]. */
const TOURS: Readonly<Record<Mouvement, readonly [number, number, number]>> = {
  kickflip: [1, 0, 0],
  heelflip: [-1, 0, 0],
  shoveit: [0, 0.5, 0],
  treflip: [1, 1, 0],
  impossible: [0, 0, -1],
  hardflip: [1, -0.5, 0],
  varial: [1, 0.5, 0],
  'varial-heelflip': [-1, -0.5, 0],
  laser: [-1, -1, 0],
  'shoveit-360': [0, 1, 0],
  'shoveit-540': [0, 1.5, 0],
  'flip-720': [2, 2, 0],
  'double-kickflip': [2, 0, 0],
  'double-heelflip': [-2, 0, 0],
  'double-impossible': [0, 0, -2],
};

/** Rotation de la planche à un moment du flip (progrès de 0 à 1). */
export function rotationDe(m: Mouvement, t: number): Rotation {
  const [roulis, lacet, tangage] = TOURS[m];
  return { roulis: TOUR * roulis * t, lacet: TOUR * lacet * t, tangage: TOUR * tangage * t };
}

const hauteurPlateau = (x: number) => Math.max(0, Math.abs(x) - DEBUT_BOUT) * PENTE_BOUT;

function couleurDessous(p: Planche, x: number, z: number): string {
  if (Math.abs(x) > DEBUT_BOUT + 1) return p.bouts;
  // emblème : un losange au centre, deux ailes de chaque côté
  if (Math.abs(x) + Math.abs(z) * 1.6 < 4.5) return p.motif;
  if (Math.abs(z) < 1 && Math.abs(x) < 8 && Math.abs(x) > 5) return p.motif;
  return p.dominante;
}

function plateau(p: Planche, points: Point[]): void {
  for (let x = -DEMI_LONGUEUR; x <= DEMI_LONGUEUR; x += PAS) {
    const y0 = hauteurPlateau(x);
    for (let z = -DEMI_LARGEUR; z <= DEMI_LARGEUR; z += PAS) {
      points.push({ x, y: y0 + EPAISSEUR, z, couleur: p.grip });
      points.push({ x, y: y0, z, couleur: couleurDessous(p, x, z) });
    }
    for (const z of [-DEMI_LARGEUR - 0.5, DEMI_LARGEUR + 0.5])
      for (let y = 0; y <= EPAISSEUR; y += PAS) points.push({ x, y: y0 + y, z, couleur: p.dominante });
  }
}

function trains(p: Planche, points: Point[]): void {
  for (const cx of [-AXE_TRUCK, AXE_TRUCK]) {
    for (let z = -3; z <= 3; z += PAS) points.push({ x: cx, y: -1, z, couleur: p.trucks });
    for (const z of [-3.5, -3, 3, 3.5])
      for (let x = cx - 1; x <= cx + 1; x += PAS)
        for (let y = -3; y <= -1.5; y += PAS) points.push({ x, y, z, couleur: p.roues });
  }
}

/** Le modèle, dans le repère de la planche (x le long, y vers le haut, z en travers vers nous). */
export function modele(p: Planche): readonly Point[] {
  const points: Point[] = [];
  plateau(p, points);
  trains(p, points);
  return points;
}

function tourne(pt: Point, r: Rotation): Point {
  // roulis (autour de x), puis lacet (autour de y), puis tangage (autour de z)
  let { x, y, z } = pt;
  [y, z] = [y * Math.cos(r.roulis) - z * Math.sin(r.roulis), y * Math.sin(r.roulis) + z * Math.cos(r.roulis)];
  [x, z] = [x * Math.cos(r.lacet) + z * Math.sin(r.lacet), -x * Math.sin(r.lacet) + z * Math.cos(r.lacet)];
  [x, y] = [
    x * Math.cos(r.tangage) - y * Math.sin(r.tangage),
    x * Math.sin(r.tangage) + y * Math.cos(r.tangage),
  ];
  return { x, y, z, couleur: pt.couleur };
}

/** Pose les points sur la grille : le plus proche de nous gagne. */
function grille(points: readonly Point[], r: Rotation): (string | null)[] {
  const couleurs: (string | null)[] = new Array<string | null>(COTE * COTE).fill(null);
  const profondeur = new Float32Array(COTE * COTE).fill(-Infinity);
  for (const pt of points) {
    const q = tourne(pt, r);
    const i = Math.round(q.x) + CENTRE;
    const j = Math.round(-q.y) + CENTRE;
    if (i < 1 || j < 1 || i >= COTE - 1 || j >= COTE - 1) continue;
    const k = j * COTE + i;
    if (q.z > profondeur[k]!) {
      profondeur[k] = q.z;
      couleurs[k] = q.couleur;
    }
  }
  return couleurs;
}

/** Contour noir d'un pixel autour de la silhouette. */
function contoure(c: (string | null)[]): void {
  const plein = c.map((x) => x !== null && x !== CONTOUR);
  for (let j = 0; j < COTE; j++)
    for (let i = 0; i < COTE; i++) {
      const k = j * COTE + i;
      if (plein[k]) continue;
      const voisin = [k - 1, k + 1, k - COTE, k + COTE].some((v) => plein[v] === true);
      if (voisin && i > 0 && i < COTE - 1) c[k] = CONTOUR;
    }
}

/** La planche, tournée, en grille de COTE × COTE couleurs (null = transparent), centre au milieu. */
export function pixelsPlanche(p: Planche, r: Rotation): (string | null)[] {
  const c = grille(modele(p), r);
  contoure(c);
  return c;
}
