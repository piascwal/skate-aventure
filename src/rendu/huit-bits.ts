/* Passants et animaux de la banque ramenés au style de MAT : même grille de gros pixels (un pixel
   d'art = un pixel de MAT), couleurs franches et peu nombreuses, contour d'encre d'un pixel. Fait une
   fois par image et par taille, au premier dessin. */
import { type ImageRognee, pixelise } from '../moteur/images';

const ENCRE = [26, 16, 32] as const;
/** niveaux par canal de couleur (palette réduite, sans dégradé) */
const NIVEAUX = 5;

const caches = new WeakMap<CanvasImageSource, Map<number, ImageRognee>>();

function posterise(d: Uint8ClampedArray): void {
  const pas = 255 / (NIVEAUX - 1);
  for (let i = 0; i < d.length; i += 4) {
    for (let k = 0; k < 3; k++) d[i + k] = Math.round(Math.round(d[i + k]! / pas) * pas);
  }
}

/** Contour : tout pixel vide qui touche un pixel plein devient encre. */
function contour(d: Uint8ClampedArray, l: number, h: number): void {
  const plein = (x: number, y: number) => x >= 0 && y >= 0 && x < l && y < h && d[(y * l + x) * 4 + 3]! > 0;
  const bords: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++)
      if (!plein(x, y) && (plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1)))
        bords.push((y * l + x) * 4);
  for (const i of bords) {
    d.set(ENCRE, i);
    d[i + 3] = 255;
  }
}

/** Version 8 bits de l'image, `pixels` gros pixels de haut (bordure d'encre comprise). */
export function huitBits(img: ImageRognee, pixels: number): ImageRognee {
  const h = Math.max(4, Math.round(pixels));
  let parTaille = caches.get(img.source);
  if (!parTaille) caches.set(img.source, (parTaille = new Map()));
  const deja = parTaille.get(h);
  if (deja) return deja;
  const petit = pixelise(img, h - 2);
  const toile = document.createElement('canvas');
  toile.width = petit.width + 2;
  toile.height = petit.height + 2;
  const ctx = toile.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img;
  ctx.drawImage(petit, 1, 1);
  const donnees = ctx.getImageData(0, 0, toile.width, toile.height);
  posterise(donnees.data);
  contour(donnees.data, toile.width, toile.height);
  ctx.putImageData(donnees, 0, 0);
  const r = { source: toile, sx: 0, sy: 0, largeur: toile.width, hauteur: toile.height };
  parTaille.set(h, r);
  return r;
}
