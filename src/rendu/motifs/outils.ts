/* Ce que partagent les illustrations de la collection. Elles couvrent toute la planche (32 × 120, nose en haut) ; les trucks
   cachent le milieu vers y = 17 à 34 et y = 86 à 103, le sujet principal tient donc entre les deux. */
import { type Planche } from '../../jeu/planches';
import { type Coin, Pinceau, melange } from '../pinceau';

export const L = 32;
export const H = 120;
/** milieu de la planche */
export const MX = L / 2;
export const MY = H / 2;
export const ENCRE = '#17131f';
export const BLANC = '#fff8ec';

export type Motif = (d: Pinceau, p: Planche) => void;

export const clair = (c: string, part = 0.3) => melange(c, '#ffffff', part);
export const sombre = (c: string, part = 0.3) => melange(c, '#1a1020', part);

const nombres = (texte: string) => texte.split(' ').map((t) => t.split(',').map(Number));
/** Des points écrits à la suite : « 3,4 10,12 ». */
export const pts = (texte: string) => nombres(texte) as unknown as Coin[];
/** Pareil, trois nombres à la fois (un point et une taille). */
export const trios = (texte: string) => nombres(texte) as unknown as (readonly [number, number, number])[];

/** Un sujet dessiné à part, puis posé avec son contour d'un pixel. */
export function cerne(d: Pinceau, encre: string, dessine: (c: Pinceau) => void): void {
  const c = new Pinceau(L, H);
  dessine(c);
  const plein = (x: number, y: number) => x >= 0 && x < L && y >= 0 && y < H && c.grille[y * L + x] !== null;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const ici = c.grille[y * L + x];
      if (ici) d.point(x, y, ici);
      else if (plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1)) d.point(x, y, encre);
    }
}

/** Un pixel sur deux, en damier : le demi-ton du pixel art. */
export function trame(d: Pinceau, couleur: string, dedans: (x: number, y: number) => boolean): void {
  d.forme(couleur, (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0 && dedans(x, y));
}

/** Un petit dessin écrit en lettres, une couleur par lettre (« . » ne peint rien). */
export function tampon(
  d: Pinceau,
  x: number,
  y: number,
  lignes: readonly string[],
  couleurs: Readonly<Record<string, string>>,
  gros = 1,
): void {
  lignes.forEach((ligne, j) =>
    [...ligne].forEach((lettre, i) => {
      const c = couleurs[lettre];
      if (c) d.rect(c, x + i * gros, y + j * gros, gros, gros);
    }),
  );
}

/** Rayons qui partent d'un point. */
export function rayons(d: Pinceau, couleur: string, nombre: number, cx = MX, cy = MY): void {
  d.forme(
    couleur,
    (x, y) => Math.floor(((Math.atan2(y - cy, x - cx) / Math.PI + 1) / 2) * nombre * 2) % 2 === 0,
  );
}

export function etoile(cx: number, cy: number, r: number, pointes = 5, creux = 0.42): Coin[] {
  return Array.from({ length: pointes * 2 }, (_, i): Coin => {
    const a = (i * Math.PI) / pointes - Math.PI / 2;
    const q = i % 2 ? r * creux : r;
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  });
}

/** Un corps qui ondule de haut en bas : dedans, à `gros` pixels de son axe ; `epais` peut changer en route. */
export const ondule =
  (axe: (y: number) => number, y0: number, y1: number, epais: (y: number) => number) =>
  (x: number, y: number): boolean => {
    if (y < y0 || y > y1) return false;
    const pente = axe(y + 0.5) - axe(y - 0.5);
    return Math.abs(x - axe(y)) / Math.hypot(1, pente) <= epais(y);
  };
