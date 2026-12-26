/* Le skate coin, la monnaie du jeu : une mini planche en or qui tourne sur elle-même (`skate-coin` de la banque, un tour en
   huit images). Chaque taille est calculée une seule fois, à ses vrais pixels : jamais réduite au moment de dessiner. */
import { type ImageRognee } from '../moteur/images';
import { type Pixels, cerne, reduit } from '../moteur/reduction';
import { UNITE_PAR_PIXEL } from './pixels';

const ENCRE = [26, 16, 32] as const;
/** tours par seconde */
const VITESSE = 0.9;
/** hauteur dans le monde, en unités, et en pixels des illustrations */
const COTE = 27;
const PIXELS = Math.round(COTE / UNITE_PAR_PIXEL);

let modele: readonly ImageRognee[] = [];
const tours = new Map<number, HTMLCanvasElement[]>();

/** À appeler une fois la banque chargée. */
export function donneJeton(images: readonly ImageRognee[] | undefined): void {
  modele = images ?? [];
  tours.clear();
}

/** Une étape du tour, au milieu d'un carré : toutes tournent autour du même axe. */
function auCarre(img: ImageRognee): Pixels {
  const cote = img.hauteur;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = cote;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const x = Math.round((cote - img.largeur) / 2);
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, cote, x, 0, img.largeur, cote);
  return { largeur: cote, hauteur: cote, data: ctx.getImageData(0, 0, cote, cote).data };
}

function etapes(pixels: number): HTMLCanvasElement[] {
  const deja = tours.get(pixels);
  if (deja) return deja;
  const images = modele.map((img) => {
    const p = cerne(reduit(auCarre(img), pixels - 2, pixels - 2), ENCRE);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = pixels;
    canvas.getContext('2d')?.putImageData(new ImageData(p.data, pixels, pixels), 0, 0);
    return canvas;
  });
  tours.set(pixels, images);
  return images;
}

/** L'image du moment : `tour` compte les tours faits. */
const etape = (pixels: number, tour: number): HTMLCanvasElement | undefined => {
  const images = etapes(pixels);
  return images[Math.floor((tour - Math.floor(tour)) * images.length)];
};

/** Posé dans le monde, centré en (x, y) ; il flotte doucement, et ses voisins ne tournent pas tout à fait ensemble. */
export function dessineJeton(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, k = 1): void {
  const pixels = Math.round(PIXELS * k);
  const image = etape(pixels, t * VITESSE + x * 0.004);
  const l = pixels * UNITE_PAR_PIXEL;
  if (image) ctx.drawImage(image, x - l / 2, y - l / 2 + Math.sin(t * 4 + x) * 2, l, l);
}

/** À côté d'un nombre, dans l'interface : `h` pixels de haut, de face. */
export function dessineIconeJeton(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  const image = etapes(Math.round(h))[0];
  if (image) ctx.drawImage(image, x, y);
}
