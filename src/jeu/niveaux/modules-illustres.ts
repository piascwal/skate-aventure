/* Modules illustrés : une image de la banque (funbox, quarter, muret, rambarde) posée sur le quai, avec un
   tracé qui suit sa surface de roulage. Les profils sont relevés sur les images (coordonnées de 0 à 1 :
   u vers la droite, v vers le bas ; v = 1 est le bas de l'image, posé sur le sol). */
import { type GenreTrace, type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { type Constructeur } from './constructeur';

export interface Gabarit {
  prop: string;
  /** hauteur / largeur de l'image */
  rapport: number;
  profil: readonly (readonly [number, number])[];
  genre: GenreTrace;
  /** hauteur (v) de la ligne de roulage au pied du module, vu de trois quarts (1 = bas de l'image) */
  pied?: number;
}

/** Funbox : montée, plateau, descente (milieu du dessus, vu de trois quarts). */
export const FUNBOX: Gabarit = {
  prop: 'port-funbox',
  rapport: 55 / 218,
  profil: [
    [0, 1],
    [0.04, 0.91],
    [0.14, 0.73],
    [0.4, 0.26],
    [0.7, 0.26],
    [0.95, 0.88],
    [1, 1],
  ],
  genre: 'module',
};

/** Quarter : la courbe s'arrête avant la verticale, on s'envole vers l'avant (transfert). */
export const QUARTER: Gabarit = {
  prop: 'port-quarter',
  rapport: 101 / 175,
  profil: [
    [0, 1],
    [0.17, 0.92],
    [0.31, 0.82],
    [0.43, 0.68],
    [0.51, 0.52],
    [0.57, 0.37],
    [0.61, 0.25],
  ],
  genre: 'module',
};

/** Muret rayé : on slide sur son arête. */
export const MURET: Gabarit = {
  prop: 'port-muret',
  rapport: 35 / 190,
  profil: [
    [0.02, 0.15],
    [0.98, 0.15],
  ],
  genre: 'rail',
};

/** Rambarde de l'escalier : elle descend avec les marches. */
export const RAMBARDE: Gabarit = {
  prop: 'port-rail',
  rapport: 90 / 154,
  profil: [
    [0.21, 0.03],
    [0.97, 0.46],
  ],
  genre: 'rail',
};

/** l'image descend un peu sous la piste : son pied est posé sur le dessus du quai, pas au bord */
const ENFONCEMENT = 4;
/** distance entre deux points du tracé lissé */
const PAS = 6;

/** Courbe lisse (Catmull-Rom) passant par les points, échantillonnée tous les PAS environ. */
export function lisse(points: readonly Vec[]): Vec[] {
  const res: Vec[] = [];
  // la courbe ne passe jamais sous son point le plus bas (sous le sol, on ne pourrait plus s'y reposer)
  const yBas = Math.max(...points.map((p) => p.y));
  for (let i = 0; i + 1 < points.length; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    const n = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / PAS));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3);
      res.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: Math.min(yBas, f(p0.y, p1.y, p2.y, p3.y)) });
    }
  }
  res.push(points[points.length - 1]!);
  return res;
}

/** Pose le module : image en décor, tracé sur sa surface ; x = bord gauche de l'image, y = sol. */
export function poseModule(k: Constructeur, g: Gabarit, x: number, y: number, largeur: number): Trace {
  const h = largeur * g.rapport;
  const pied = g.pied ?? 1;
  const pts = g.profil.map(([u, v]) => ({ x: x + u * largeur, y: y - (pied - v) * h }));
  const t = k.ajoutePoints(g.genre === 'rail' ? pts : lisse(pts), g.genre);
  k.illustres.push(t.id);
  k.decors.push({
    prop: g.prop,
    variante: 0,
    echelle: 1,
    profondeur: 1,
    largeur,
    x: x + largeur / 2,
    y: y + ENFONCEMENT + (1 - pied) * h,
  });
  return t;
}

/** Module posé sur le sol (on y monte en roulant, on en redescend sur le sol). */
export function moduleSur(k: Constructeur, sol: Trace, g: Gabarit, x: number, largeur: number): Trace {
  const m = poseModule(k, g, x, k.yA(sol, x), largeur);
  const sDebut = k.sA(sol, x);
  sol.liens.push({ s: sDebut, sens: 1, vers: m.id, sVers: 0 });
  m.liens.push({ s: 0, sens: -1, vers: sol.id, sVers: sDebut });
  const fin = m.points[m.points.length - 1]!;
  if (Math.abs(fin.y - k.yA(sol, fin.x)) < 1) k.relie(m, sol, m.longueur, k.sA(sol, fin.x));
  return m;
}
