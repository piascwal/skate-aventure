/* Le cadre de dessin d'une image : contexte, zoom, caméra ; passage monde → écran. */
import { type Camera, type Vue } from '../jeu/camera';

export interface Cadre {
  ctx: CanvasRenderingContext2D;
  largeur: number;
  hauteur: number;
  zoom: number;
  cam: Camera;
  vue: Vue;
  temps: number;
  /** hauteur du sol autour du skateur (lissée) : le fond s'y accroche, même en haut d'une montagne */
  sol?: number;
}

/** Place le repère du monde (unités) sur l'écran, avec un effet de profondeur (1 = premier plan). */
export function repereMonde(c: Cadre, profondeur = 1): void {
  const z = c.zoom * profondeur;
  c.ctx.setTransform(z, 0, 0, z, c.largeur / 2 - c.cam.x * z, c.hauteur / 2 - c.cam.y * z);
}

export const repereEcran = (c: Cadre): void => c.ctx.setTransform(1, 0, 0, 1, 0, 0);

/** Bornes horizontales visibles dans le monde (avec une marge). */
export function visibleX(c: Cadre, marge = 200): [number, number] {
  return [c.cam.x - c.vue.largeur / 2 - marge, c.cam.x + c.vue.largeur / 2 + marge];
}

/** Échelle des objets de la banque : un personnage y mesure 21 unités, ici 48. */
export const ECHELLE_BANQUE = 48 / 21;
