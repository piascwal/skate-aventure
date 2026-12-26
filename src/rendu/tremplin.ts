/* Le petit tremplin illustré du kit de street (« <lieu>-kit-street », pièce kicker) : l'image monte vers la droite ;
   chaque colonne est posée sous la courbe du module, qui garde donc exactement sa forme de jeu. */
import { type Trace } from '../jeu/geometrie/trace';
import { type ImageRognee } from '../moteur/images';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Cadre } from './vue';

/** au-delà, c'est une vraie rampe (bande de bois et échafaudage) */
const HAUTEUR_MAX = 64;
/** la fin plate de l'image (la lèvre) n'est pas dans la courbe du module */
const PART_COURBE = 0.88;
const toiles = new WeakMap<Trace, { toile: HTMLCanvasElement; x: number; y: number }>();

/** Haut de l'image dans chaque colonne (premier pixel plein). */
function hautsDe(img: ImageRognee): number[] {
  const c = document.createElement('canvas');
  c.width = img.largeur;
  c.height = img.hauteur;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img.source, img.sx, img.sy, c.width, c.height, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  return Array.from({ length: c.width }, (_, x) => {
    let y = 0;
    while (y < c.height - 1 && data[(y * c.width + x) * 4 + 3]! < 128) y++;
    return y;
  });
}

function yDuModule(t: Trace, x: number): number {
  const i = Math.max(
    1,
    t.points.findIndex((p) => p.x >= x),
  );
  const a = t.points[i - 1]!;
  const b = t.points[i]!;
  return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(0.01, b.x - a.x);
}

function monte(t: Trace, img: ImageRognee): { toile: HTMLCanvasElement; x: number; y: number } {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const l = Math.round((b.x - a.x) / UNITE_PAR_PIXEL);
  const h = Math.round((a.y - b.y) / UNITE_PAR_PIXEL) + 3;
  const toile = document.createElement('canvas');
  toile.width = l;
  toile.height = h;
  const ctx = toile.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const hauts = hautsDe(img);
  for (let x = 0; x < l; x++) {
    const sx = Math.floor((x / l) * img.largeur * PART_COURBE);
    const haut = Math.round((yDuModule(t, a.x + (x + 0.5) * UNITE_PAR_PIXEL) - b.y) / UNITE_PAR_PIXEL);
    const sy = hauts[sx]!;
    ctx.drawImage(img.source, img.sx + sx, img.sy + sy, 1, img.hauteur - sy, x, haut, 1, h - haut);
  }
  return { toile, x: a.x, y: b.y };
}

/** Dessine le module en tremplin illustré ; faux s'il est trop haut, trop raide ou monte vers la gauche. */
export function tremplinIllustre(c: Cadre, t: Trace, img: ImageRognee): boolean {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  if (b.x <= a.x || a.y - b.y < 12 || a.y - b.y > HAUTEUR_MAX || a.y - b.y > (b.x - a.x) * 0.8) return false;
  let m = toiles.get(t);
  if (!m) toiles.set(t, (m = monte(t, img)));
  c.ctx.drawImage(m.toile, m.x, m.y, m.toile.width * UNITE_PAR_PIXEL, m.toile.height * UNITE_PAR_PIXEL);
  return true;
}
