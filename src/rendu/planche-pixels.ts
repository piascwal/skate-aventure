/* Planche de skate en vrai pixel art, calculée en code : un petit modèle en volume (plateau aux bouts arrondis et
   relevés, trucks, roues) tourné selon le flip, puis posé sur une grille de pixels (deux par unité du monde, ceux du
   tampon du jeu : à un seul, les bouts paraissaient carrés), avec un contour noir comme les sprites 8 bits.
   Aucune dépendance au canvas : le résultat est une grille de couleurs. */
import { type Mouvement, type Planche } from '../jeu/planches';
import { type Couleurs, melange } from './pinceau';
import { DECK, contoure, demiLargeur, dessousDe } from './planche-deck';

/** côté de la grille (unités du monde) : la planche y tient dans tous les sens */
export const COTE = 40;
/** pixels de la grille par unité du monde */
export const FINESSE = 2;
/** côté de la grille (pixels) */
export const PIXELS = COTE * FINESSE;
const DEMI_LONGUEUR = 15;
const DEMI_LARGEUR = 4;
/** début des bouts relevés (nose et tail), et leur hauteur tout au bout */
const DEBUT_BOUT = 9;
const HAUT_DU_BOUT = 2.8;
const EPAISSEUR = 1;
/** ce que la tranche dépasse tout autour */
const TRANCHE = 0.5;
const AXE_TRUCK = 9;
const PAS = 0.5 / FINESSE;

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

/** Les bouts se relèvent en courbe, sans cassure. */
const hauteurPlateau = (x: number) =>
  HAUT_DU_BOUT * (Math.max(0, Math.abs(x) - DEBUT_BOUT) / (DEMI_LONGUEUR - DEBUT_BOUT)) ** 1.6;

/** L'illustration du dessous, à cette place de la planche (de -1 à 1 en travers, de 0 à 1 le long). */
function couleurDessous(p: Planche, u: number, travers: number): string {
  const i = Math.min(DECK.l - 1, Math.floor(((travers + 1) / 2) * DECK.l));
  const j = Math.min(DECK.h - 1, Math.floor(u * DECK.h));
  return dessousDe(p)[j * DECK.l + i] ?? p.dominante;
}

function plateau(p: Planche, points: Point[]): void {
  const pas = Math.round(DEMI_LONGUEUR / PAS);
  for (let n = -pas; n <= pas; n++) {
    const x = n * PAS;
    const u = (x / DEMI_LONGUEUR + 1) / 2;
    const y0 = hauteurPlateau(x);
    const demi = DEMI_LARGEUR * demiLargeur(u);
    for (let z = -demi; z <= demi; z += PAS) {
      points.push({ x, y: y0 + EPAISSEUR, z, couleur: p.grip });
      points.push({ x, y: y0, z, couleur: couleurDessous(p, u, z / DEMI_LARGEUR) });
    }
  }
}

/** La tranche, de la couleur dominante : elle dépasse un peu tout autour, on la voit même côté grip. */
function tranche(p: Planche, points: Point[]): void {
  const long = DEMI_LONGUEUR + TRANCHE;
  const pas = Math.round(long / PAS);
  for (let n = -pas; n <= pas; n++) {
    const x = n * PAS;
    const demi = (DEMI_LARGEUR + TRANCHE) * demiLargeur((x / long + 1) / 2);
    const dedans = DEMI_LARGEUR * demiLargeur((x / DEMI_LONGUEUR + 1) / 2) - PAS;
    for (let z = Math.max(0, dedans); z <= demi; z += PAS)
      for (let y = PAS; y < EPAISSEUR; y += PAS) {
        const haut = hauteurPlateau(x) + y;
        points.push({ x, y: haut, z, couleur: p.dominante }, { x, y: haut, z: -z, couleur: p.dominante });
      }
  }
}

/** Une roue : un disque, plus sombre au milieu. */
function roue(p: Planche, points: Point[], cx: number, cz: number): void {
  const moyeu = melange(p.roues, '#1a1020', 0.4);
  for (let x = -1.5; x <= 1.5; x += PAS)
    for (let y = -1.5; y <= 1.5; y += PAS) {
      const r = Math.hypot(x, y);
      if (r > 1.6) continue;
      for (let z = -0.75; z <= 0.75; z += PAS)
        points.push({ x: cx + x, y: y - 2, z: cz + z, couleur: r < 0.6 ? moyeu : p.roues });
    }
}

function trains(p: Planche, points: Point[]): void {
  for (const cx of [-AXE_TRUCK, AXE_TRUCK]) {
    for (let z = -3; z <= 3; z += PAS)
      for (let x = -0.5; x <= 0.5; x += PAS) points.push({ x: cx + x, y: -1.25, z, couleur: p.trucks });
    for (const z of [-3.5, 3.5]) roue(p, points, cx, z);
  }
}

const modeles = new Map<string, readonly Point[]>();

/** Le modèle, dans le repère de la planche (x le long, y vers le haut, z en travers vers nous). */
export function modele(p: Planche): readonly Point[] {
  const deja = modeles.get(p.id);
  if (deja) return deja;
  const points: Point[] = [];
  plateau(p, points);
  tranche(p, points);
  trains(p, points);
  modeles.set(p.id, points);
  return points;
}

type Ligne = readonly [number, number, number];

/** Où vont x, y et z après le roulis (autour de x), puis le lacet (autour de y), puis le tangage (autour de z). */
function matrice(r: Rotation): readonly [Ligne, Ligne, Ligne] {
  const [cr, sr] = [Math.cos(r.roulis), Math.sin(r.roulis)];
  const [cl, sl] = [Math.cos(r.lacet), Math.sin(r.lacet)];
  const [ct, st] = [Math.cos(r.tangage), Math.sin(r.tangage)];
  // après roulis et lacet
  const x: Ligne = [cl, sl * sr, sl * cr];
  const y: Ligne = [0, cr, -sr];
  return [
    [ct * x[0] - st * y[0], ct * x[1] - st * y[1], ct * x[2] - st * y[2]],
    [st * x[0] + ct * y[0], st * x[1] + ct * y[1], st * x[2] + ct * y[2]],
    [-sl, cl * sr, cl * cr],
  ];
}

/** Pose les points sur la grille : le plus proche de nous gagne. */
function grille(points: readonly Point[], r: Rotation): Couleurs {
  const [mx, my, mz] = matrice(r);
  const couleurs: Couleurs = new Array<string | null>(PIXELS * PIXELS).fill(null);
  const profondeur = new Float32Array(PIXELS * PIXELS).fill(-Infinity);
  for (const { x, y, z, couleur } of points) {
    const i = Math.round((mx[0] * x + mx[1] * y + mx[2] * z) * FINESSE) + PIXELS / 2;
    const j = Math.round(-(my[0] * x + my[1] * y + my[2] * z) * FINESSE) + PIXELS / 2;
    if (i < 3 || j < 3 || i >= PIXELS - 3 || j >= PIXELS - 3) continue;
    const k = j * PIXELS + i;
    const pres = mz[0] * x + mz[1] * y + mz[2] * z;
    if (pres > profondeur[k]!) {
      profondeur[k] = pres;
      couleurs[k] = couleur;
    }
  }
  return couleurs;
}

/** La planche, tournée, en grille de PIXELS × PIXELS couleurs (null = transparent), centre au milieu. */
export function pixelsPlanche(p: Planche, r: Rotation): Couleurs {
  const c = grille(modele(p), r);
  // aussi épais que le contour du personnage : un pixel par unité du monde
  for (let n = 0; n < FINESSE; n++) contoure(c, PIXELS);
  return c;
}
