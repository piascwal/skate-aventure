/* Dessin d'une image d'animation de la banque, posée sur ses pieds, tournée et retournée. */
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { FLIPS, GRABS, HARDFLIP } from '../jeu/tricks/catalogue';
import { SPECIAUX } from '../jeu/tricks/speciaux';
import { type Anim } from '../moteur/banque';
import { echelleGabarit } from './gabarits';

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

export function dessineImageAnim(ctx: CanvasRenderingContext2D, a: Anim, image: number, p: Placement): void {
  const k = (HAUTEUR_SKATEUR / a.hauteurDebout) * echelleGabarit(a.name);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.sens * k, k);
  if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
  if (FINES.has(a.name)) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(
    a.image,
    image * a.largeur,
    a.row * a.hauteur,
    a.largeur,
    a.hauteur,
    -a.largeur / 2,
    -a.sol,
    a.largeur,
    a.hauteur,
  );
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
