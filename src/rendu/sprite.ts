/* Dessin d'une image d'animation de la banque, posée sur ses pieds, tournée et retournée. */
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { FLIPS, GRABS, HARDFLIP } from '../jeu/tricks/catalogue';
import { SPECIAUX } from '../jeu/tricks/speciaux';
import { type Anim } from '../moteur/banque';
import { echelleGabarit } from './gabarits';
import { DENSITE, PIXELS_SKATEUR } from './pixels';

export interface Placement {
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  alpha?: number;
}

/** Figures tirées d'images IA détaillées (pas sur la grille de MAT) : réduites en lissant, sinon la réduction
    au plus proche pixel en perd la moitié. */
const FINES = new Set(
  [...Object.values(FLIPS), ...Object.values(GRABS), ...SPECIAUX, HARDFLIP].map((d) => d.anim),
);

/** taille de MAT debout dans le tampon, en pixels ; les planches (cases de 256) sont réduites une fois à peine
    plus que cette échelle : cinq fois moins de mémoire d'image (le téléphone ramait en enchaînant les niveaux) */
const PIXELS_DEBOUT = PIXELS_SKATEUR * DENSITE;
const MARGE_REDUCTION = 1.05;

interface Reduite {
  toile: CanvasImageSource;
  /** rapport case réduite / case de la planche, en x et en y */
  rx: number;
  ry: number;
}

const reduites = new WeakMap<CanvasImageSource, Map<string, Reduite>>();

/** La planche de l'animation réduite à l'échelle d'affichage (lissée pour les figures fines), créée une fois. */
function reduite(a: Anim, lisse: boolean): Reduite {
  let parCase = reduites.get(a.image);
  if (!parCase) reduites.set(a.image, (parCase = new Map()));
  const cle = `${a.largeur}x${a.hauteur}-${lisse}`;
  const deja = parCase.get(cle);
  if (deja) return deja;
  const cible = Math.min(1, (PIXELS_DEBOUT / a.hauteurDebout) * MARGE_REDUCTION);
  const cl = Math.ceil(a.largeur * cible);
  const ch = Math.ceil(a.hauteur * cible);
  const cols = Math.round(largeurDe(a.image) / a.largeur);
  const lignes = Math.round(hauteurDe(a.image) / a.hauteur);
  const toile = document.createElement('canvas');
  toile.width = cols * cl;
  toile.height = lignes * ch;
  const ctx = toile.getContext('2d');
  let r: Reduite = { toile: a.image, rx: 1, ry: 1 };
  if (ctx && cible < 1) {
    ctx.imageSmoothingEnabled = lisse;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(a.image, 0, 0, toile.width, toile.height);
    r = { toile, rx: cl / a.largeur, ry: ch / a.hauteur };
  }
  parCase.set(cle, r);
  return r;
}

const largeurDe = (i: CanvasImageSource): number =>
  i instanceof HTMLImageElement ? i.naturalWidth : (i as HTMLCanvasElement).width;
const hauteurDe = (i: CanvasImageSource): number =>
  i instanceof HTMLImageElement ? i.naturalHeight : (i as HTMLCanvasElement).height;

/** Échelle de l'animation : celle du personnage si elle est donnée, sinon celle mesurée pour MAT. */
export const echelleDe = (a: Anim): number =>
  (HAUTEUR_SKATEUR / a.hauteurDebout) * (a.echelle ?? echelleGabarit(a.name));

/** La case de la planche où se trouve l'image `image` de l'animation. */
export const caseDe = (a: Anim, image: number): number => a.cases?.[image] ?? image;

export function dessineImageAnim(ctx: CanvasRenderingContext2D, a: Anim, image: number, p: Placement): void {
  const k = echelleDe(a);
  const fine = FINES.has(a.name) && !a.net;
  const { toile, rx, ry } = reduite(a, fine);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (a.renverse) {
    ctx.translate(0, -HAUTEUR_SKATEUR);
    ctx.rotate(Math.PI);
  }
  ctx.scale((p.sens * k) / rx, k / ry);
  if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
  if (fine) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  const l = a.largeur * rx;
  const h = a.hauteur * ry;
  ctx.drawImage(toile, caseDe(a, image) * l, a.row * h, l, h, -l / 2, -a.sol * ry, l, h);
  ctx.restore();
}

/** Planche posée au sol (quand le skateur est descendu) : dessinée en pixels, comme celle des planches. */
export function dessinePlancheAuSol(ctx: CanvasRenderingContext2D, x: number, y: number, sens: 1 | -1): void {
  const px = x + sens * 26;
  ctx.fillStyle = '#1c1c22';
  ctx.fillRect(px - 13, y - 6, 26, 3);
  ctx.fillRect(px - 15, y - 7, 3, 2);
  ctx.fillRect(px + 12, y - 7, 3, 2);
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(px - 10, y - 3, 3, 3);
  ctx.fillRect(px + 7, y - 3, 3, 3);
}
