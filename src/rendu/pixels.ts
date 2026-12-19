/* Rendu en vrais pixels : la scène se dessine dans un petit tampon où un pixel de la banque vaut un
   pixel de l'image, puis le tampon est agrandi sans lissage à la taille de l'écran. Tout (MAT, décors,
   public, interface) partage ainsi la même grille de pixels. */
import { HAUTEUR_SKATEUR } from '../jeu/reglages';

/** hauteur de MAT debout, en pixels de sa planche 8 bits */
export const PIXELS_SKATEUR = 41;
/** taille visible du monde dans la plus petite dimension de l'écran (voir vuePour) */
const UNITES_VISIBLES = 330;
/** les illustrations du lieu ont des pixels deux fois plus fins que ceux de MAT */
export const DENSITE = 2;
/** plus petite dimension du tampon, en pixels (pixels des illustrations) */
export const PIXELS_ECRAN = Math.round((UNITES_VISIBLES * PIXELS_SKATEUR * DENSITE) / HAUTEUR_SKATEUR);
/** taille, en unités du monde, d'un pixel des illustrations du lieu */
export const UNITE_PAR_PIXEL = HAUTEUR_SKATEUR / PIXELS_SKATEUR / DENSITE;
/** échelle de l'interface dans le tampon (1 = écran de 282 pixels de haut) */
export const echelleInterface = (largeur: number, hauteur: number): number =>
  Math.max(1, Math.round(Math.min(largeur, hauteur) / (PIXELS_ECRAN / DENSITE)));

export interface Tampon {
  ctx: CanvasRenderingContext2D;
  largeur: number;
  hauteur: number;
}

export class TamponPixels {
  private readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d', { alpha: false })!;

  /** Tampon aux proportions de l'écran, remis à la bonne taille si besoin. */
  prepare(largeur: number, hauteur: number): Tampon {
    const k = PIXELS_ECRAN / Math.min(largeur, hauteur);
    const l = Math.max(1, Math.round(largeur * k));
    const h = Math.max(1, Math.round(hauteur * k));
    if (this.canvas.width !== l || this.canvas.height !== h) {
      this.canvas.width = l;
      this.canvas.height = h;
    }
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    return { ctx: this.ctx, largeur: l, hauteur: h };
  }

  /** Agrandit le tampon sur tout l'écran, sans lissage. */
  affiche(ecran: CanvasRenderingContext2D, largeur: number, hauteur: number): void {
    ecran.setTransform(1, 0, 0, 1, 0, 0);
    ecran.imageSmoothingEnabled = false;
    ecran.drawImage(this.canvas, 0, 0, largeur, hauteur);
  }
}
